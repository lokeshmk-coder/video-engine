/**
 * Narration-led timing. Everything on screen is placed on a word of the narration (reel.cues);
 * the outro starts on the music's logo hit and the reel ends where the music plan says. Nothing
 * here is a fixed duration: a different narration gives a different timeline.
 */
import type { ReelData } from './reels';

export type Word = { w: string; start: number; end: number };
export type NarrationLine = { key: string; scene: string; text: string; clipStart: number; start: number; end: number; words: Word[] };
export type NarrationTiming = { voice: { key: string; name: string; voiceId: string }; model: string; settings: Record<string, unknown>; duration: number; sha256: string; lines: NarrationLine[] };
export type MusicPlan = { hit: number; end: number; outroSeconds: number; narration: { sha256: string } };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');

/** Seconds for a cue [line, word]: "word" = its start, "word>" = its end, "@start" / "@end" = the line's. */
export function cueTime(nt: NarrationTiming, [lineKey, word]: [string, string] | string[]): number {
  const line = nt.lines.find((l) => l.key === lineKey);
  if (!line) throw new Error(`cue: no narration line "${lineKey}"`);
  if (word === '@start') return line.start;
  if (word === '@end') return line.end;
  const atEnd = word.endsWith('>'), want = norm(word.replace(/>$/, ''));
  const w = line.words.find((x) => norm(x.w) === want);
  if (!w) throw new Error(`cue: "${want}" is not spoken in ${lineKey} ("${line.text}")`);
  return atEnd ? w.end : w.start;
}

export type Timeline = ReturnType<typeof resolveTimeline>;
export function resolveTimeline(reel: ReelData, nt: NarrationTiming, plan: MusicPlan) {
  if (plan.narration.sha256 !== nt.sha256) throw new Error('the music plan was fitted to a different narration');
  const c = reel.cues, at = (q: string[]) => cueTime(nt, q);
  const headline = c.headline.map((q, i) => at(q) + (i === 2 ? 0.1 : -0.05));
  const hl = at(c.highlight), date = at(c.dateline), portraits = c.portraits.map(at);
  const T = {
    seconds: plan.end,
    headline,
    highlight: [hl, hl + 0.45] as [number, number],
    dateline: [date - 0.1, date + 0.7] as [number, number],
    strap: [at(c.strap) - 0.1, at(c.strap) + 0.25] as [number, number],
    portraits,
    portraitNameDelay: 0.3,
    photoNote: at(c.photoNote),
    watch: at(c.watch) - 0.15,
    watchLines: c.watchLines.map(at),
    credits: at(c.credits),
    camera: { startScale: reel.camera.startScale, settle: Math.max(2, portraits[0]) },
    tearOut: [plan.hit - 0.3, plan.hit] as [number, number],
    outro: plan.hit,
  };
  const order = [T.headline[0], T.portraits[0], T.photoNote, T.watch, T.credits, T.outro];
  for (let i = 1; i < order.length; i++) if (!(order[i] >= order[i - 1])) throw new Error(`cues out of order: ${order.map((x) => x.toFixed(2)).join(' < ')}`);
  return T;
}

export type Subtitle = { text: string; start: number; end: number; hl: string[] };
const WEAK = new Set('a an the to of in on at for and or but has have had is are was were be will would can could with by from as that this its their our'.split(' '));
/**
 * Short subtitle chunks from the word timestamps. Each sentence is split into the fewest chunks that
 * respect maxChars / maxWords / fitsWidth, balanced in length; a chunk never ends on a weak word
 * ("an", "the", "to"...) and prefers to end at a comma. Each chunk stays up at least minSeconds
 * and until the next one starts (gaps under 0.35 s are bridged).
 */
export function buildSubtitles(nt: NarrationTiming, o: ReelData['subtitles'], fitsWidth: (s: string) => boolean = () => true): Subtitle[] {
  const out: Subtitle[] = [];
  const sentences: Word[][] = [];
  for (const line of nt.lines) { let cur: Word[] = []; for (const w of line.words) { cur.push(w); if (/[.?!]$/.test(w.w)) { sentences.push(cur); cur = []; } } if (cur.length) sentences.push(cur); }
  for (const ws of sentences) {
    const n = ws.length, text = (i: number, j: number) => ws.slice(i, j).map((w) => w.w).join(' ');
    const ok = (i: number, j: number) => j - i === 1 || (text(i, j).length <= o.maxChars && j - i <= o.maxWords && fitsWidth(text(i, j)));
    const total = text(0, n).length;
    // word boundaries inside a keep-together phrase (names, highlighted phrases) are not break points
    const joined = ws.map((w) => norm(w.w)), noBreak = new Set<number>();
    for (const p of [...(o.keepTogether ?? []), ...o.highlight]) { const pw = p.split(' ').map(norm); for (let i = 0; i + pw.length <= n; i++) if (pw.every((x, k) => joined[i + k] === x)) for (let k = 1; k < pw.length; k++) noBreak.add(i + k); }
    // Rules, strictest first; a sentence that cannot be split under them relaxes them in this order:
    // no chunk shown under minSeconds, no chunk ending on a weak word. Kept phrases are never split.
    const shownFor = (i: number, j: number) => (j < n ? ws[j].start : ws[j - 1].end + 0.2) - ws[i].start;
    const allowed = (i: number, j: number, level: number) => ok(i, j) && !(j < n && noBreak.has(j))
      && (level >= 2 || !(j < n && WEAK.has(norm(ws[j - 1].w)))) && (level >= 1 || shownFor(i, j) >= o.minSeconds);
    let done = false;
    for (let level = 0; level <= 2 && !done; level++) {
      // fewest chunks, then the most balanced split, preferring commas (dynamic programming)
      for (let k = 1; k <= n && !done; k++) {
        const target = total / k, best: ({ c: number; prev: number } | null)[][] = Array.from({ length: k + 1 }, () => Array(n + 1).fill(null));
        best[0][0] = { c: 0, prev: -1 };
        for (let m = 1; m <= k; m++) for (let j = 1; j <= n; j++) for (let i = 0; i < j; i++) {
          const p = best[m - 1][i];
          if (!p || !allowed(i, j, level)) continue;
          const c = p.c + (text(i, j).length - target) ** 2 - (/,$/.test(ws[j - 1].w) && j < n ? 60 : 0);
          if (!best[m][j] || c < best[m][j]!.c) best[m][j] = { c, prev: i };
        }
        if (!best[k][n]) continue;
        const cuts: [number, number][] = []; let j = n;
        for (let m = k; m > 0; m--) { const i = best[m][j]!.prev; cuts.unshift([i, j]); j = i; }
        for (const [i, jj] of cuts) out.push({ text: text(i, jj), start: ws[i].start, end: ws[jj - 1].end, hl: [] });
        done = true;
      }
    }
    if (!done) throw new Error(`subtitles: cannot split "${text(0, n)}" (a kept phrase is longer than maxChars?)`);
  }
  // timing: hold each chunk to the next start (bridging short gaps), at least minSeconds
  for (let i = 0; i < out.length; i++) {
    const n = out[i + 1];
    if (n && n.start - out[i].end < 0.35) out[i].end = n.start;
    else out[i].end += 0.2;
  }
  for (const s of out) if (s.end - s.start < o.minSeconds) s.end = s.start + o.minSeconds;
  for (let i = 0; i + 1 < out.length; i++) if (out[i].end > out[i + 1].start) out[i].end = out[i + 1].start;   // never two on screen
  // a chunk still under minSeconds (a fast phrase that cannot be split otherwise) may appear up to LEAD s
  // before its first word, taken from the end of the previous chunk while that one keeps minSeconds
  const LEAD = 0.25;
  for (let i = 1; i < out.length; i++) {
    const s = out[i], p = out[i - 1], need = o.minSeconds - (s.end - s.start);
    if (need <= 0) continue;
    const take = Math.min(need, LEAD, Math.max(0, (p.end - p.start) - o.minSeconds), Math.max(0, s.start - p.start - o.minSeconds));
    if (take > 0) { s.start -= take; if (p.end > s.start) p.end = s.start; }
  }
  for (const s of out) s.hl = o.highlight.filter((p) => s.text.toLowerCase().includes(p.toLowerCase()));
  return out;
}
