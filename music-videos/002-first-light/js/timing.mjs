/*
 * The film's timing model: config.mjs (bars, beats) → seconds/frames.
 * Pure functions only; imported by the browser renderer AND the Node
 * scripts so both resolve the config identically.
 *
 * At 72 BPM and 30 fps one bar is exactly 100 frames and one beat 25, so
 * every bar line (and therefore every cut and label change) lands on a
 * whole frame: bar n starts on frame 100·n.
 */
export function resolveConfig(raw, { metadata, artist } = {}) {
  const cfg = structuredClone(raw);
  // track facts from the engine's render record + the shared artist identity
  if (!metadata || !artist) throw new Error('resolveConfig needs { metadata, artist } (engine metadata JSON + ../artist.mjs)');
  const vars = {
    title: metadata.arguments.title, engine: metadata.engine_version,
    preset: metadata.arguments.preset, seed: metadata.arguments.seed, ...artist,
  };
  for (const [k, v] of Object.entries(vars)) if (v === undefined || v === null || v === '') throw new Error(`template value {${k}} is empty`);
  Object.assign(cfg.track, { title: vars.title, engine: vars.engine, preset: vars.preset, seed: vars.seed });
  const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => { if (!(k in vars)) throw new Error(`unknown placeholder {${k}} in "${s}"`); return String(vars[k]); });
  cfg.type.title.text = fill(cfg.type.title.text);
  cfg.type.endCard.lines = cfg.type.endCard.lines.map(fill);
  cfg.vars = vars;
  const { bpm, beatsPerBar, audioSeconds } = cfg.track;
  const beat = 60 / bpm, bar = beat * beatsPerBar, fps = cfg.fps;
  const framesPerBar = Math.round(bar * fps);
  if (Math.abs(framesPerBar - bar * fps) > 1e-6) console.warn(`[timing] a bar is ${bar * fps} frames — bar lines will not all land on whole frames`);
  const frames = Math.ceil(audioSeconds * fps - 1e-6);
  const duration = frames / fps;
  const barT = (b) => b * bar;

  const sections = cfg.sections.map(([label, start, bars, romans], k) => {
    const rn = romans.trim().split(/\s+/);
    if (rn.length !== bars) throw new Error(`section ${label}: ${rn.length} chords for ${bars} bars`);
    const isLast = k === cfg.sections.length - 1;
    return {
      label, startBar: start, bars, t0: barT(start), t1: isLast ? duration : barT(start + bars),
      chords: rn.map((r, j) => {
        const name = cfg.chordNames[r];
        if (!name) throw new Error(`unknown numeral ${r}`);
        return { bar: start + j, roman: r, name, t0: barT(start + j), t1: barT(start + j + 1) };
      }),
    };
  });
  for (let k = 1; k < sections.length; k++) if (sections[k].startBar !== sections[k - 1].startBar + sections[k - 1].bars) throw new Error(`gap/overlap before section ${sections[k].label}`);

  const xf = (s) => (s.xfade ?? cfg.xfadeBeats) * beat;
  const shots = cfg.shots.map((s, k) => {
    const t0 = barT(s.bar), t1 = Math.min(duration, barT(s.bar + s.bars));
    const xin = k === 0 ? 0 : xf(s);
    const xout = k === cfg.shots.length - 1 ? 0 : xf(cfg.shots[k + 1]);
    return { ...s, t0, t1, xin, xout, p0: Math.max(0, t0 - xin / 2), p1: Math.min(duration, t1 + xout / 2) };
  });
  for (let k = 1; k < shots.length; k++) if (Math.abs(shots[k].t0 - shots[k - 1].t1) > 1e-9) throw new Error(`shot ${shots[k].id} does not start where ${shots[k - 1].id} ends`);
  if (shots[0].t0 !== 0 || Math.abs(shots[shots.length - 1].t1 - duration) > 1e-9) throw new Error('shots must cover the whole film');

  return { ...cfg, beat, bar, framesPerBar, frames, duration, sections, shots, barT };
}

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, u) => a + (b - a) * u;

/** Index-safe bar lookups: t is always i/fps, so bias by a hair against float error. */
export function sectionAt(R, t) {
  for (let k = R.sections.length - 1; k >= 0; k--) if (t >= R.sections[k].t0 - 1e-6) return R.sections[k];
  return R.sections[0];
}
export function chordAt(R, t) {
  const s = sectionAt(R, t);
  const j = Math.floor(t / R.bar + 1e-6) - s.startBar;
  return s.chords[Math.max(0, Math.min(s.chords.length - 1, j))];
}

/** Active shots at t with their weight (top layer last). Dissolves are centred on the bar line. */
export function shotsAt(R, t) {
  const out = [];
  for (const s of R.shots) {
    if (t < s.p0 - 1e-9 || t >= s.p1 - 1e-9) continue;
    let w = 1;
    if (s.xin > 0 && t < s.t0 + s.xin / 2) w = smooth((t - (s.t0 - s.xin / 2)) / s.xin);
    out.push({ shot: s, w });
  }
  return out;
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixGrade = (a, b, u) => ({
  exposure: lerp(a.exposure, b.exposure, u), contrast: lerp(a.contrast, b.contrast, u), saturation: lerp(a.saturation, b.saturation, u),
  tint: [hex(a.tint[0]).map((c, i) => lerp(c, hex(b.tint[0])[i], u)), lerp(a.tint[1], b.tint[1], u)],
  lift: [hex(a.lift[0]).map((c, i) => lerp(c, hex(b.lift[0])[i], u)), lerp(a.lift[1], b.lift[1], u)],
  bloom: lerp(a.bloom ?? 1, b.bloom ?? 1, u),
});
/** Section grade, eased from the previous section's over gradeBlendBars after each section start. */
export function gradeAt(R, t) {
  const k = R.sections.indexOf(sectionAt(R, t));
  const cur = R.grades[R.sections[k].label];
  if (k === 0) return mixGrade(cur, cur, 0);
  const prev = R.grades[R.sections[k - 1].label];
  return mixGrade(prev, cur, smooth((t - R.sections[k].t0) / (R.gradeBlendBars * R.bar)));
}
