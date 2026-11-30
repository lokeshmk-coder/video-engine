/*
 * One-shot: VO -> measured timing -> frame capture -> MP4.
 *   node scripts/build.mjs                full pipeline
 *   node scripts/build.mjs --skip-tts     reuse existing vo.wav / timing.json
 *   node scripts/build.mjs --force-tts    override a vo.frozen:true config
 *                                         (passed through to tts.mjs)
 *   node scripts/build.mjs --scale 0.5    proof render at half res
 *   node scripts/build.mjs --skip-capture just re-mux existing frames
 *
 * FROZEN VO INTEGRITY CHECK: if the config sets `vo.frozen: true`, this
 * refuses to run (before capture OR mux — a corrupt/wrong vo.wav should
 * never even get frame-captured against, since the config's word-sync
 * constants would already be silently wrong) unless
 * audio/<id>/vo.wav's sha256 matches `vo.frozenSha256`. Added after an
 * incident (2026-09-26, the tickle Short) where running this script
 * without --skip-tts silently regenerated a frozen VO via the ElevenLabs
 * API (twice) — a comment alone didn't stop it; this does.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, AUDIO_DIR, loadConfig, sha256File } from './lib/common.mjs';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const passThrough = argv.filter((a) => ['--scale', '--fps'].includes(a) || /^-?\d*\.?\d+$/.test(a));
const ttsArgs = has('--force-tts') ? ['--force-tts'] : [];
// --crf <n>: forwarded to mux.mjs only (capture.mjs doesn't take it) —
// same "no flag, no change" contract as everything else here.
const crfIdx = argv.indexOf('--crf');
const muxArgs = crfIdx >= 0 ? ['--crf', argv[crfIdx + 1]] : [];

function run(script, extra = []) {
  console.log(`\n=== ${script} ${extra.join(' ')} ===`);
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', script), ...extra], { stdio: 'inherit' });
  if (r.status !== 0) { console.error(`\n${script} failed (${r.status}).`); process.exit(r.status || 1); }
}

function checkFrozenVoIntegrity() {
  const CONFIG = loadConfig();
  const vo = CONFIG.vo || {};
  if (!vo.frozen) return;
  const voPath = join(AUDIO_DIR, 'vo.wav');
  if (!fs.existsSync(voPath)) {
    console.error(`\n[build] REFUSING: vo.frozen:true but ${voPath} doesn't exist.`);
    process.exit(1);
  }
  const actual = sha256File(voPath);
  if (!vo.frozenSha256) {
    console.error(`\n[build] REFUSING: vo.frozen:true but the config has no frozenSha256 to check against.\n  actual sha256: ${actual}\n  Add it to vo.frozenSha256 once you've verified this is the right take.`);
    process.exit(1);
  }
  if (actual !== vo.frozenSha256) {
    console.error(
      `\n[build] REFUSING: audio/${CONFIG.meta.id}/vo.wav does NOT match vo.frozenSha256 — ` +
      `this is not the take every word-sync constant in the config was derived against.\n` +
      `  expected: ${vo.frozenSha256}\n  actual:   ${actual}\n` +
      `  If this vo.wav is intentionally a new take, re-derive every word-sync constant ` +
      `first, THEN update frozenSha256 (and vo.frozen.wav) to match.`
    );
    process.exit(1);
  }
  console.log(`[build] frozen VO integrity check passed (sha256 ${actual.slice(0, 12)}...)`);
}

// CTA frozen-integrity check — same pattern/reason as checkFrozenVoIntegrity
// above, for a config's OPTIONAL separately-generated CONFIG.cta clip (see
// scripts/gen-cta-clip.mjs). Absent for every config without CONFIG.cta ->
// no-op. mux.mjs re-checks this too (it can run standalone), but gating it
// here as well means a bad/missing cta.wav is caught before the expensive
// capture step runs, same rationale as the main VO check.
function checkFrozenCtaIntegrity() {
  const CONFIG = loadConfig();
  const cta = CONFIG.cta;
  if (!cta) return;
  const ctaPath = join(AUDIO_DIR, cta.file || 'cta.wav');
  if (!fs.existsSync(ctaPath)) {
    console.error(`\n[build] REFUSING: CONFIG.cta declared but ${ctaPath} doesn't exist.`);
    process.exit(1);
  }
  if (!cta.frozen) return;
  const actual = sha256File(ctaPath);
  if (!cta.frozenSha256) {
    console.error(`\n[build] REFUSING: CONFIG.cta.frozen:true but the config has no frozenSha256 to check against.\n  actual sha256: ${actual}`);
    process.exit(1);
  }
  if (actual !== cta.frozenSha256) {
    console.error(
      `\n[build] REFUSING: ${ctaPath} does NOT match CONFIG.cta.frozenSha256.\n` +
      `  expected: ${cta.frozenSha256}\n  actual:   ${actual}\n`
    );
    process.exit(1);
  }
  console.log(`[build] frozen CTA integrity check passed (sha256 ${actual.slice(0, 12)}...)`);
}

checkFrozenVoIntegrity();
checkFrozenCtaIntegrity();
if (!has('--skip-tts')) run('tts.mjs', ttsArgs);
if (!has('--skip-capture')) run('capture.mjs', passThrough);
checkFrozenVoIntegrity(); // re-check: tts.mjs (--force-tts) or a manual swap may have changed vo.wav since the first check
checkFrozenCtaIntegrity();
run('mux.mjs', muxArgs);
console.log('\n✔ build complete — see out/');
