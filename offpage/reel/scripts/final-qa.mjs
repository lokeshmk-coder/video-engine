/*
 * Final QA and delivery pack for a rendered OFFPAGE NOW reel (after the final render). Nothing is
 * published or uploaded.
 *
 *   node scripts/final-qa.mjs [--reel <id>] [--no-stt]
 *   reads  out/final/offpage-now-<id>.mp4, the frozen narration, the music plan
 *   writes out/final/
 *     offpage-now-<id>.srt           subtitles (the same chunks as burned in)
 *     cover.png                      1080x1920 cover still (no subtitles), plus cover-grid-4x5.png / -3x4.png crops
 *     iphone-final.png, iphone-final-safezones.png
 *     qa/sheet-NN.png                every 3rd frame (10 per second), 30 per sheet, for frame-by-frame review
 *     qa.json                        subtitle text check, speech-to-text of the final audio, black/freeze scan
 *     verify.json                    scripts/verify.mjs
 *     BUILD.md                       everything needed to reproduce the file, with hashes
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, FFPROBE, sh, ensureDir, sha256File, chromium, elevenLabsKey, MODULE_SOURCES } from '../../tools/lib/common.mjs';
import { compareText } from '../../tools/lib/stt-compare.mjs';
import { iphoneSheet } from './lib/iphone.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', '2026-11-19-shenzhen');
const reel = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${id}.json`), 'utf8'));
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const explainer = reel.mode === 'explainer', COMP = explainer ? 'Explainer' : 'Reel';   // "mode": "explainer" -> the Explainer composition
const OUT = ensureDir(join(REEL, arg('--out', join('out', 'final')))), QA = ensureDir(join(OUT, 'qa'));
const name = arg('--name', `offpage-now-${id}`), MP4 = join(OUT, `${name}.mp4`);
const rel = (p) => p.replace(REEL, '').replace(/^[\\/]/, '').replaceAll('\\', '/');
if (!fs.existsSync(MP4)) { console.error(`[qa] missing ${MP4}: render it first (README, "Final render")`); process.exit(1); }
const NAR = join(REEL, 'narration', 'final', id), nt = JSON.parse(fs.readFileSync(join(NAR, 'timing.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${voices.primary}.json`), 'utf8'));
const palette = reel.audio.palette, mixDir = join(REEL, 'out', 'audio', id, voices.primary, palette);
const { buildSubtitles, resolveTimeline } = await import(pathToFileURL(join(REEL, 'src', 'timeline.ts')).href);
const T = explainer ? null : resolveTimeline(reel, nt, plan), subs = buildSubtitles(nt, reel.subtitles);
const lineMid = (k) => { const l = nt.lines.find((x) => x.key === k); return (l.start + l.end) / 2; };
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx', qa = {};
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// 1. subtitles: file, and the text check against the script
const tc = (s) => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
fs.writeFileSync(join(OUT, `${name}.srt`), subs.map((s, i) => `${i + 1}\n${tc(s.start)} --> ${tc(s.end)}\n${s.text}\n`).join('\n'));
const scriptText = nt.lines.map((l) => l.text).join(' ');
qa.subtitles = { chunks: subs.length, textMatchesScript: norm(subs.map((s) => s.text).join(' ')) === norm(scriptText), shortestSeconds: +Math.min(...subs.map((s) => s.end - s.start)).toFixed(2), longestChars: Math.max(...subs.map((s) => s.text.length)), overlaps: subs.filter((s, i) => i && s.start < subs[i - 1].end - 1e-6).length };
console.log(`[qa] subtitles: ${subs.length} chunks; text = script: ${qa.subtitles.textMatchesScript}; shortest ${qa.subtitles.shortestSeconds} s; overlaps ${qa.subtitles.overlaps}`);

// 2. speech-to-text of the final file's audio, against the script
if (!argv.includes('--no-stt')) {
  const KEY = elevenLabsKey();
  if (!KEY) { qa.stt = { skipped: 'no ELEVENLABS_API_KEY' }; console.log('[qa] STT skipped: no key'); }
  else {
    const wav = join(QA, '_final-audio.wav');
    sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', MP4, '-vn', '-ac', '1', '-ar', '16000', wav]);
    const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('file', new Blob([fs.readFileSync(wav)]), 'final.wav');
    const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd });
    fs.unlinkSync(wav);
    if (!r.ok) { qa.stt = { error: `${r.status} ${(await r.text()).slice(0, 200)}` }; }
    else {
      // the transcriber tags non-speech sounds in brackets (e.g. the logo hit); they are not words
      const heard = (await r.json()).text, soundTags = heard.match(/\[[^\]]*\]/g) || [];
      const c = compareText(scriptText, heard.replace(/\[[^\]]*\]/g, ' ').replace(/\bU\.S\./g, 'US'));
      qa.stt = { heard, soundTags, wordsOk: c.wordsOk, diff: c.diff };
    }
    console.log(`[qa] STT of the final audio: ${qa.stt.wordsOk ? 'matches the script word for word' : JSON.stringify(qa.stt).slice(0, 300)}`);
  }
}

// 3. black frames and freezes over the whole video (outside the deliberate holds they would be faults)
const scan = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', MP4, '-vf', 'blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.0005:d=2.5', '-an', '-f', 'null', '-'], { allowFail: true }).stderr;
qa.black = [...scan.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
qa.freezes = [...scan.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => +m[1]);
console.log(`[qa] black segments: ${qa.black.length}; freezes of 2.5 s or more: ${qa.freezes.length ? qa.freezes.join(', ') : 'none'}`);

// 4. contact sheets: every 3rd frame (10 per second), 30 frames (3 s) per sheet
for (const f of fs.readdirSync(QA)) if (/^sheet-\d+\.png$/.test(f)) fs.unlinkSync(join(QA, f));
sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', MP4, '-vf', "select='not(mod(n\\,3))',scale=216:-1,tile=10x3:padding=4:color=0x333333", '-vsync', 'vfr', join(QA, 'sheet-%02d.png')]);
qa.sheets = fs.readdirSync(QA).filter((f) => /^sheet-\d+\.png$/.test(f)).length;

// 5. cover: the full page before the WHAT TO WATCH note lands, without subtitles
const coverT = reel.coverAt != null ? reel.coverAt : explainer ? nt.lines[0].end + 0.5 : T.watch - 0.4, coverFrame = Math.round(coverT * reel.fps), coverProps = join(OUT, 'cover-props.json');
fs.writeFileSync(coverProps, JSON.stringify({ reel: id, voice: 'final', palette: null, preview: false, cover: true }));
sh(npx, ['remotion', 'still', 'src/index.ts', COMP, join(OUT, 'cover.png'), `--frame=${coverFrame}`, `--props=${coverProps}`], { cwd: REEL, shell: true });
for (const [tag, h] of [['4x5', 1350], ['3x4', 1440]]) sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', join(OUT, 'cover.png'), '-vf', `crop=1080:${h}:0:${(1920 - h) / 2}`, '-frames:v', '1', '-update', '1', join(OUT, `cover-grid-${tag}.png`)]);
qa.cover = { seconds: +coverT.toFixed(2), frame: coverFrame, gridCrops: ['4:5 (1080x1350)', '3:4 (1080x1440)'] };

// 6. iPhone mock from the final file
const keys = reel.qaKeys   // optional per reel: [name, line, offset from the line's end]
  ? [...reel.qaKeys.map(([n, k, off]) => [n, nt.lines.find((l) => l.key === k).end + off]), ['outro', plan.hit + 1.2]]
  : explainer
  ? [['hook', nt.lines[0].end + 0.4], ['networks', lineMid('L2')], ['dns', nt.lines[3].end - 0.3], ['outro', plan.hit + 1.2]]
  : [['hook', T.headline[1] + 0.6], ['who', T.portraits[2] + 0.9], ['watch', T.watchLines[2] + 0.9], ['outro', T.outro + 1.2]];
for (const [n, t] of keys) sh(FFMPEG, ['-y', '-loglevel', 'error', '-ss', Math.min(t, plan.end - 0.05).toFixed(3), '-i', MP4, '-frames:v', '1', '-update', '1', join(QA, `${n}.png`)]);
const browser = await chromium.launch();
for (const [file, guides] of [['iphone-final.png', false], ['iphone-final-safezones.png', true]]) await iphoneSheet(browser, { title: `${reel.title ?? 'OFFPAGE NOW'} — final (${plan.end.toFixed(2)} s)${guides ? ' — safe zones' : ''}`, note: 'Final render, for review; not published.', frames: keys.map(([n, t]) => [join(QA, `${n}.png`), `${n} · ${t.toFixed(1)} s`]), guides, out: join(OUT, file) });
await browser.close();

// 7. technical verification
const v = spawnSync(process.execPath, [join(REEL, 'scripts', 'verify.mjs'), MP4, '--reel', id, '--voice', 'final', '--json', join(OUT, 'verify.json')], { encoding: 'utf8' });
process.stdout.write(v.stdout);
const verify = JSON.parse(fs.readFileSync(join(OUT, 'verify.json'), 'utf8'));
const mixReport = JSON.parse(fs.readFileSync(join(mixDir, 'mix.report.json'), 'utf8'));
qa.audio = { mix: mixReport.mix, bedUnderVoiceDb: mixReport.bedUnderVoiceDb, minBedUnderVoiceDb: mixReport.minBedUnderVoiceDb, target: mixReport.bedUnderVoiceTarget };
fs.writeFileSync(join(OUT, 'qa.json'), JSON.stringify(qa, null, 1) + '\n');

// 8. build record
const rmPkg = (p) => JSON.parse(fs.readFileSync(join(REEL, 'node_modules', p, 'package.json'), 'utf8')).version;
const probe = JSON.parse(sh(FFPROBE, ['-v', 'error', '-show_streams', '-of', 'json', MP4]).stdout);
const vs = probe.streams.find((s) => s.codec_type === 'video'), as = probe.streams.find((s) => s.codec_type === 'audio');
const row = (k, val) => `| ${k} | ${val} |`;
const md = [
  `# ${name}.mp4 — build record`, '',
  `Rendered for review on ${new Date().toISOString().slice(0, 10)}. **Not published, not uploaded, not committed.**`, '',
  '| | |', '|---|---|',
  row('File', `\`${rel(MP4)}\`, ${(fs.statSync(MP4).size / 1048576).toFixed(1)} MB, sha256 \`${sha256File(MP4)}\``),
  row('Picture', `${vs.width}x${vs.height}, ${vs.r_frame_rate} fps, ${vs.nb_frames} frames, H.264 ${vs.pix_fmt}, CRF 16`),
  row('Sound', `${as.codec_name} ${Math.round(as.bit_rate / 1000)} kb/s ${as.sample_rate} Hz; ${verify.lufs} LUFS, true peak ${verify.truePeakDb} dBTP`),
  row('Length', `${plan.end} s, from the narration (spoken ${nt.lines[0].start}–${nt.lines.at(-1).end} s; logo hit ${plan.hit} s; outro ${plan.outroSeconds} s). No fixed duration.`),
  row('Narrator', `${nt.voice.name}, voice id \`${nt.voice.voiceId}\`, model \`${nt.model}\`, settings \`${JSON.stringify(nt.settings)}\`, format ${nt.outputFormat}`),
  row('Narration', `\`narration/final/${id}/narration.wav\` sha256 \`${nt.sha256}\` (the approved audition, unchanged); script sha256 \`${nt.script.sha256}\`; request ids ${nt.lines.map((l) => `\`${l.requestId}\``).join(', ')}`),
  row('Music', `musical engine commit \`02b5535\` (read-only snapshot), preset \`${plan.preset}\` sha256 \`${plan.presetSha256}\`, seed ${plan.seed}, palette \`${palette}\`, \`--sample-free\`; WAV sha256 \`${plan.renders[palette].sha256}\``),
  row('Mix', `\`out/audio/${id}/${voices.primary}/${palette}/mix.wav\` sha256 \`${sha256File(join(mixDir, 'mix.wav'))}\`; bed ${mixReport.minBedUnderVoiceDb} dB or more under the voice on every line (target ${mixReport.bedUnderVoiceTarget} dB)`),
  row('Photos', !reel.portraits.length ? 'none' : reel.portraits.map((p) => `${p.key} \`${p.source}\` sha256 \`${p.sha256}\` crop ${p.crop.join(',')}`).join('<br>')),
  row('Software', `Remotion ${rmPkg('remotion')}, @remotion/cli ${rmPkg('@remotion/cli')}, React ${rmPkg('react')}, TypeScript ${rmPkg('typescript')}, Node ${process.version}; ffmpeg-static ${MODULE_SOURCES['ffmpeg-static']?.version ?? '?'}`),
  row('Licence basis', 'Remotion Free License (OFFPAGE operated by one individual; see README)'),
  '', '## Reproduce', '', 'From `offpage/reel/`, with the engine snapshot in `.engine/musical-02b5535` (music/ENGINE.md) and `narration/final/` as frozen:', '', '```bash',
  `node scripts/fit-music.mjs --reel ${id} --final --palettes ${palette}${plan.buildAt && plan.buildAt !== 'first' ? ` --build-at ${plan.buildAt}` : ''}     # expect WAV sha256 ${plan.renders[palette].sha256.slice(0, 16)}…`,
  `node scripts/mix.mjs --reel ${id} --final --palette ${palette}`,
  'npm run assets',
  `npx remotion render src/index.ts ${COMP} ${rel(MP4)} --props=${rel(join(OUT, 'props.json'))} --codec=h264 --crf=16 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=320k`,
  `node scripts/final-qa.mjs --reel ${id}${arg('--out') ? ` --out ${arg('--out')} --name ${name}` : ''}`, '```', '',
  `\`${rel(join(OUT, 'props.json'))}\`: \`` +fs.readFileSync(join(OUT, 'props.json'), 'utf8').trim() + '`', '',
  '## QA results', '', '```json', JSON.stringify({ verify: verify.checks, subtitles: qa.subtitles, sttWordsOk: qa.stt?.wordsOk, black: qa.black, freezes: qa.freezes, audio: { lufs: verify.lufs, truePeakDb: verify.truePeakDb, minBedUnderVoiceDb: qa.audio.minBedUnderVoiceDb } }, null, 1), '```', '',
].join('\n');
fs.writeFileSync(join(OUT, 'BUILD.md'), md);
console.log(`[qa] wrote ${['srt', 'cover.png', 'cover-grid-*.png', 'iphone-final*.png', `qa/sheet-01..${String(qa.sheets).padStart(2, '0')}.png`, 'qa.json', 'verify.json', 'BUILD.md'].join(', ')}`);
