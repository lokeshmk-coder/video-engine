# offpage-now-daily-brief-001.mp4 — build record

Rendered for review on 2026-11-30. **Not published, not uploaded, not committed.**

| | |
|---|---|
| File | `out/daily-brief-001/final/offpage-now-daily-brief-001.mp4`, 56.6 MB, sha256 `b5b596a8fb6582d2c99fa3fac2b1e6722b6cfc43b136c97fae9c56598653638d` |
| Picture | 1080x1920, 30/1 fps, 1935 frames, H.264 yuv420p, CRF 16 |
| Sound | aac 276 kb/s 48000 Hz; -16 LUFS, true peak -2 dBTP |
| Length | 64.5 s, from the narration (spoken 0.3–62.546 s; logo hit 63 s; outro 1.5 s). No fixed duration. |
| Narrator | Alistair – Clear, Neutral & Informative, voice id `l30f87tf05uxyknGdDw6`, model `eleven_multilingual_v2`, settings `{"stability":0.5,"similarity_boost":0.8,"style":0.15,"use_speaker_boost":true,"speed":0.95}`, format mp3_44100_128 (Starter tier maximum) -> pcm 48 kHz stereo |
| Narration | `narration/final/now-daily-brief-001/narration.wav` sha256 `cc1c79364f8071232738f6414d085161aaeb4491ebe4c81de077530393ecc29c` (the approved audition, unchanged); script sha256 `05d810e34c6d7210fa5ee809c0d4eddd07b88e6d6352326b2355a9d1b7f1f22a`; request ids `w1BdI4ydMaReYgkMStUd`, `i38eRobV53X5LIvM5LNI`, `Oy7s1yxYC8C4t6NLvNDa`, `CN8DXnZIhdhU1MSkqEDV`, `3V77iMUuS7VW93d5N9L1`, `jaaM1LbyM2iZ3YIwi4jb`, `36UNns9g42ZyeNkk5pHQ`, `Uoze2ZQPsVDVsXmziOod`, `VpIIIxRtY4kSH3qhDZXZ`, `3CrewmtTyxZziYxz5N1a`, `FO2KtcsBVfp3tawEstxH`, `9ObFu5xVGP6PPTdK88ck` |
| Music | musical engine commit `02b5535` (read-only snapshot), preset `reel/music/presets/now-ambient-now-daily-brief-001-alistair.toml` sha256 `346ddbe688cc89545de10b780448f4359e5c313886c4fb20ba3024cdbf4702e1`, seed 1, palette `ambient`, `--sample-free`; WAV sha256 `7fa0b098dc1fc93245cfeefa9fd0add65bf4845ffcc32b3105c567ee139c600b` |
| Mix | `out/audio/now-daily-brief-001/alistair/ambient/mix.wav` sha256 `8b699fcd3d7734f01fdfc5c1341dae3c1691554f13bce599f7d8442f0c2739d3`; bed 21 dB or more under the voice on every line (target 18 dB) |
| Photos | court `assets/imagery/daily-brief-001/Supreme_Court_of_India_01.jpg` sha256 `7600fb96536432847df9feb7c8efb62dfd1590ad72c39e573f6ca971ebbaeb1c` crop 0,0,2638,1643<br>bombayhouse `assets/imagery/daily-brief-001/Bombay_House_Tata_Group_Headquarters_in_Mumbai.jpg` sha256 `089eb1db826b98bdeeaa5d55a9de8888afa42a2aa3b5be2f0016d545f7c6f94b` crop 0,0,1776,2221<br>factory `assets/imagery/daily-brief-001/factory-pexels-29452331.jpg` sha256 `c0f22cbe9f48f9585a5a4c823f4cd9b43fefd9c9a9dc1d5b3575ce2dd0784ce2` crop 0,0,2000,2667<br>welder `assets/imagery/daily-brief-001/welder-pexels-14265845.jpg` sha256 `04e339b5afa97d4c70522e3988aa98ce68eeeab75ae8b0106c5576fbebc5aa3b` crop 0,600,2000,2400<br>market `assets/imagery/daily-brief-001/market-pexels-40004835.jpg` sha256 `f25221d2a3316faacffcc08a88c52b1c56d0f1baffe0b1a3a71c7892ac6f2604` crop 0,300,2000,2365<br>jansen `assets/imagery/now-006/RSA_vs_AUS_Day_2_-_Marco_Jansen.jpg` sha256 `a98c9ea255806d858e88b4355c54ef6b9c8c71a2cf9620935e7861e45b3f5479` crop 0,0,2505,2050 |
| Software | Remotion 4.0.516, @remotion/cli 4.0.516, React 18.3.1, TypeScript 5.5.4, Node v24.18.0; ffmpeg-static 5.2.0 |
| Licence basis | Remotion Free License (OFFPAGE operated by one individual; see README) |

## Reproduce

From `offpage/reel/`, with the engine snapshot in `.engine/musical-02b5535` (music/ENGINE.md) and `narration/final/` as frozen:

```bash
node scripts/fit-music.mjs --reel now-daily-brief-001 --final --palettes ambient     # expect WAV sha256 7fa0b098dc1fc932…
node scripts/mix.mjs --reel now-daily-brief-001 --final --palette ambient
npm run assets
npx remotion render src/index.ts Explainer out/daily-brief-001/final/offpage-now-daily-brief-001.mp4 --props=out/daily-brief-001/final/props.json --codec=h264 --crf=16 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=320k
node scripts/final-qa.mjs --reel now-daily-brief-001 --out out/daily-brief-001/final --name offpage-now-daily-brief-001
```

`out/daily-brief-001/final/props.json`: `{"reel":"now-daily-brief-001","voice":"final","palette":null,"preview":false}`

## QA results

```json
{
 "verify": {
  "video 1080x1920": true,
  "frame rate 30": true,
  "frames 1935 (64.5 s, from the narration)": true,
  "H.264, yuv420p": true,
  "audio present (AAC, 48 kHz)": true,
  "audio ends within 0.1 s of the picture": true,
  "integrated loudness -14 ± 0.5 LU": false,
  "true peak <= -1 dBTP": true,
  "no silence of 0.4 s or more": true
 },
 "subtitles": {
  "chunks": 44,
  "textMatchesScript": true,
  "shortestSeconds": 0.58,
  "longestChars": 30,
  "overlaps": 0
 },
 "sttWordsOk": false,
 "black": [],
 "freezes": [],
 "audio": {
  "lufs": -16,
  "truePeakDb": -2,
  "minBedUnderVoiceDb": 21
 }
}
```
