"""
OFFPAGE identity kit: automated quality control. Writes ../QC-REPORT.md.
Run: python -I _source/qc.py <identity-kit dir> <hashes-before.txt>
"""
import sys, os, re, json, hashlib, glob
import xml.etree.ElementTree as ET
from PIL import Image

KIT = sys.argv[1]; BEFORE = sys.argv[2]
BRAND = os.path.dirname(os.path.abspath(KIT))
J = lambda *p: os.path.join(KIT, *p)
res = []
def rec(area, check, ok, detail=''): res.append((area, check, bool(ok), detail))

wm = json.load(open(os.path.join(BRAND, 'logo', 'offpage-wordmark.json')))
man = json.load(open(J('_source', 'manifest.json')))
ALLOWED = {'#171717', '#F1EDE2', '#F1CC3D'}
def mix(a, b, t):
    x = [int(a[i:i+2], 16) for i in (1, 3, 5)]; y = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return '#' + ''.join('%02X' % round(max(0, min(255, v + (w - v) * t))) for v, w in zip(x, y))
I, K, S = '#F1EDE2', '#171717', '#F1CC3D'
DERIVED = {mix(I, '#FFFFFF', .45), mix(I, K, .05), mix(I, K, .11), mix(I, K, .18), mix(K, I, .06), mix(K, I, .12), mix(S, K, .14), mix(S, '#FFFFFF', .22)}
GUIDE = {'#FF00AA'}  # safe-area guide overlays only
MISUSE_NOTE = 'guidelines misuse examples are inline HTML and deliberately off-palette'

# 1. SVG well-formed, wordmark geometry verbatim, uniform scale
svgs = [s for s in sorted(glob.glob(J('**', '*.svg'), recursive=True)) if '_source' not in s]
bad_xml = []
for s in svgs:
    try: ET.parse(s)
    except Exception as e: bad_xml.append(f'{os.path.relpath(s, KIT)}: {e}')
rec('SVG', f'All {len(svgs)} SVG files parse as well-formed XML', not bad_xml, '; '.join(bad_xml))
geo_bad, geo_n, nonuni = [], 0, []
for s in svgs:
    t = open(s, encoding='utf-8').read()
    if 'aria-label="OFFPAGE."' not in t: continue
    for p in wm['paths']:
        if f'd="{p["d"]}"' not in t: geo_bad.append(f'{os.path.relpath(s, KIT)}: {p["name"]}')
    for m in re.finditer(r'transform="translate\([^)]*\) scale\(([^)]*)\)" aria-label="OFFPAGE\."', t):
        if ' ' in m.group(1).strip() or ',' in m.group(1): nonuni.append(os.path.relpath(s, KIT))
    fs = wm['fullStop']
    if f'cx="{fs["cx"]}" cy="{fs["cy"]}" r="{fs["r"]}"' not in t and 'badge' not in s and 'weekly' not in s and 'reel-cover' not in s and 'documentary' not in s and 'guide' not in s:
        geo_bad.append(f'{os.path.relpath(s, KIT)}: full stop')
    geo_n += 1
rec('Logo', f'Wordmark letter paths are byte-identical to offpage-wordmark.json in all {geo_n} files that place it; full stop identical wherever it appears', not geo_bad, '; '.join(geo_bad[:8]))
rec('Logo', 'Wordmark is only ever scaled uniformly (single scale factor)', not nonuni, ', '.join(nonuni))
prim = open(J('logos', 'svg', 'offpage-logo-horizontal-primary.svg')).read()
same = all(f'd="{p["d"]}"' in prim for p in wm['paths']) and 'viewBox="0 0 4425 964"' in prim
rec('Logo', 'Primary horizontal SVG has the same viewBox (4425x964) and geometry as brand/logo/offpage-wordmark.svg', same)

# 2. colours
def offpal(files, extra=set()):
    out = []
    for s in files:
        cols = {c.upper() for c in re.findall(r'(?:fill|stroke|stop-color|flood-color|lighting-color)="(#[0-9A-Fa-f]{6})"', open(s, encoding='utf-8').read())}
        x = cols - ALLOWED - DERIVED - extra
        if x: out.append(f'{os.path.basename(s)}: {sorted(x)}')
    return out
o = offpal(glob.glob(J('logos', 'svg', '*.svg')) + glob.glob(J('favicon', '*.svg')) + glob.glob(J('avatars', 'svg', '*.svg')))
rec('Colour', 'Logo, mark, badge, avatar and favicon SVGs use only the official palette (+ brand.mjs derived paper tones)', not o, '; '.join(o))
o = offpal(glob.glob(J('social', 'svg', '*.svg')) + glob.glob(J('editorial', 'svg', '*.svg')) + glob.glob(J('video', 'svg', '*.svg')) + glob.glob(J('elements', 'svg', '*.svg')))
rec('Colour', 'Social, editorial, video and element SVGs use only the official palette (+ derived paper tones)', not o, '; '.join(o))
im = Image.open(J('logos', 'png', 'offpage-logo-horizontal-primary-2000.png')).convert('RGBA')
sc = 2000 / 4425
dot = im.getpixel((round(4258 * sc), round(797 * sc))); stem = im.getpixel((round(900 * sc), round(700 * sc)))
rec('Colour', 'Rendered primary PNG: full stop = #F1CC3D and letters = #171717 (exact pixel sample)', dot[:3] == (0xF1, 0xCC, 0x3D) and stem[:3] == (0x17, 0x17, 0x17), f'dot {dot}, stem {stem}')
im = Image.open(J('logos', 'png', 'offpage-logo-horizontal-reverse-2000.png')).convert('RGBA')
stem = im.getpixel((round(900 * sc), round(700 * sc)))
rec('Colour', 'Rendered reverse PNG: letters = #F1EDE2', stem[:3] == (0xF1, 0xED, 0xE2), f'stem {stem}')

# 3. PNG dimensions and transparency
tbad, obad, dbad, n = [], [], [], 0
for item in man:
    vb = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', open(J(item['svg']), encoding='utf-8').read())
    VW, VH = float(vb.group(1)), float(vb.group(2))
    for r in item['renders']:
        p = J(r['out']); n += 1
        if not os.path.exists(p): dbad.append(r['out'] + ' missing'); continue
        im = Image.open(p); w, h = im.size
        if w != r['w'] or abs(h - round(r['w'] * VH / VW)) > 1: dbad.append(f"{r['out']} {w}x{h}")
        lo, hi = im.convert('RGBA').getchannel('A').getextrema()
        if r.get('opaque'):
            if lo != 255: obad.append(r['out'])
        else:
            name = os.path.basename(r['out'])
            if 'watermark' in name: good = im.mode == 'RGBA' and lo == 0 and 210 <= hi <= 222       # baked 85 % opacity
            elif 'label-' in name or 'favicon-small' in name: good = im.mode == 'RGBA' and hi == 255  # full-bleed shape, alpha only on edges/corners
            else: good = im.mode == 'RGBA' and lo == 0 and hi == 255
            if not good: tbad.append(f"{r['out']} mode={im.mode} alpha={lo}-{hi}")
rec('PNG', f'All {n} PNG exports exist with the expected pixel dimensions', not dbad, '; '.join(dbad[:10]))
rec('PNG', 'Transparent exports are RGBA with genuine transparency (alpha reaches 0) and solid artwork (alpha reaches 255)', not tbad, '; '.join(tbad[:10]))
rec('PNG', 'Opaque exports (templates, avatars, app icons) contain no transparent pixels', not obad, '; '.join(obad[:10]))
ratios = {'9x16': 9 / 16, '16x9': 16 / 9, '4x5': 4 / 5, '3x4': 3 / 4, '1x1': 1.0, '1200x630': 1200 / 630}
rb = []
for p in glob.glob(J('social', 'png', '*.png')) + glob.glob(J('editorial', 'png', '*.png')) + glob.glob(J('video', 'png', '*.png')) + glob.glob(J('web', 'png', '*.png')):
    m = re.search(r'-(9x16|16x9|4x5|3x4|1x1|1200x630)\.png$', p)
    if not m: continue
    w, h = Image.open(p).size
    if abs(w / h - ratios[m.group(1)]) > 0.002: rb.append(f'{os.path.basename(p)} {w}x{h}')
rec('Templates', 'Every social / editorial / web / video PNG matches the ratio in its name (9:16, 4:5, 3:4, 1:1, 16:9, 1200x630)', not rb, '; '.join(rb))

# 4. favicon package
ico = open(J('favicon', 'favicon.ico'), 'rb').read()
cnt = int.from_bytes(ico[4:6], 'little'); sizes = [ico[6 + i * 16] for i in range(cnt)]
rec('Favicon', 'favicon.ico contains 16, 32 and 48 px images', sizes == [16, 32, 48], str(sizes))
need = ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'android-chrome-192.png', 'android-chrome-512.png', 'maskable-512.png', 'site.webmanifest']
miss = [f for f in need if not os.path.exists(J('favicon', f))]
rec('Favicon', 'Favicon package complete (svg, ico, apple-touch 180, android 192/512, maskable 512, manifest)', not miss, ', '.join(miss))
w, h = Image.open(J('favicon', 'apple-touch-icon.png')).size
rec('Favicon', 'apple-touch-icon is 180x180', (w, h) == (180, 180), f'{w}x{h}')

# 5. naming
nb = []
for p in glob.glob(J('**', '*.*'), recursive=True):
    if '_source' in p or os.sep + 'qc' + os.sep in p: continue        # exports/qc holds test artefacts and JSON evidence
    b = os.path.basename(p)
    if b in ('README.md', 'AUDIT.md', 'QC-REPORT.md', 'INVENTORY.md', 'USAGE-GUIDE.md') or b in need: continue
    if not re.fullmatch(r'(offpage-[a-z0-9]+(-[a-z0-9]+)*|small-offpage-[a-z0-9-]+)\.(svg|png|html|pdf)|favicon-(small-)?\d+\.png', b): nb.append(os.path.relpath(p, KIT))
rec('Naming', 'Every deliverable uses lowercase kebab-case with the offpage- prefix (standard favicon names excepted)', not nb, ', '.join(nb[:10]))

# 6. legibility proxies
im = Image.open(J('exports', 'qc', 'small-offpage-logo-horizontal-primary-80.png')).convert('RGBA')
yel = sum(1 for px in im.get_flattened_data() if px[3] > 200 and px[0] > 200 and 150 < px[1] < 230 and px[2] < 120)
rec('Legibility', 'At 80 px wide the full stop still resolves (>= 4 solid signal-yellow pixels)', yel >= 4, f'{yel} px')
im = Image.open(J('favicon', 'favicon-small-16.png')).convert('RGBA')
yel = sum(1 for px in im.get_flattened_data() if px[3] > 200 and px[0] > 180 and px[2] < 140 and px[1] > 140)
ivo = sum(1 for px in im.get_flattened_data() if px[3] > 200 and min(px[:3]) > 170)
rec('Legibility', 'At 16 px the favicon small cut still shows the ivory O and the yellow dot', yel >= 2 and ivo >= 8, f'yellow {yel} px, ivory {ivo} px')
im = Image.open(J('favicon', 'favicon-16.png')).convert('RGBA')
yel2 = sum(1 for px in im.get_flattened_data() if px[3] > 200 and px[0] > 180 and px[2] < 140 and px[1] > 140)
rec('Legibility', 'At 16 px the full O-dot disc keeps a visible dot (informational; small cut recommended below 24 px)', True, f'yellow {yel2} px vs small cut {yel} px')


# 6b. every SVG has a render; no PNG is blank
rendered_svgs = {m['svg'].replace('/', os.sep) for m in man}
orphan = [os.path.relpath(s_, KIT) for s_ in svgs if os.path.relpath(s_, KIT) not in rendered_svgs and 'favicon' not in s_]
rec('SVG', f'Every SVG deliverable is rendered by the pipeline ({len(rendered_svgs)} sources in the manifest)', not orphan, ', '.join(orphan[:10]))
blank = []
pngs = [p for p in glob.glob(J('**', '*.png'), recursive=True) if '_source' not in p]
for p in pngs:
    ex = Image.open(p).convert('RGBA').getextrema()
    if all(a == b for a, b in ex[:3]) and ex[3][0] == ex[3][1]: blank.append(os.path.relpath(p, KIT))
rec('PNG', f'No PNG in the kit is blank or single-colour ({len(pngs)} files scanned)', not blank, ', '.join(blank[:10]))

# 8. domain references (public-facing)
OLD, NEW = 'offpage.in', 'offpagemedia.net'   # offpage.in was a superseded correction (v1.2); offpagemedia.net confirmed 2026-11-25
text_files = [p for p in glob.glob(J('**', '*.*'), recursive=True) if p.endswith(('.svg', '.html', '.md', '.webmanifest', '.json')) and '_source' not in p and os.path.basename(p) not in ('AUDIT.md', 'QC-REPORT.md')]
stale = [os.path.relpath(p, KIT) for p in text_files if OLD in open(p, encoding='utf-8', errors='ignore').read().lower()]
rec('Domain', f'No deliverable mentions the retired domain {OLD} ({len(text_files)} text files scanned; AUDIT/QC notes excepted)', not stale, ', '.join(stale))
src_stale = [p for p in glob.glob(J('_source', '*.*')) if p.endswith(('.mjs', '.py')) and OLD in open(p, encoding='utf-8').read() and not p.endswith('qc.py')]
rec('Domain', 'The kit generators carry no hard-coded retired domain', not src_stale, ', '.join(src_stale))
shows = {f: NEW.upper() in open(J(f), encoding='utf-8').read().upper() for f in ['web/svg/offpage-og-default-1200x630.svg', 'web/svg/offpage-og-article-1200x630.svg', 'social/svg/offpage-ig-story-9x16.svg', 'editorial/svg/offpage-weekly-cover-4x5.svg', 'guidelines/offpage-brand-guidelines.html', 'exports/board/offpage-master-brand-board.html', 'README.md', 'USAGE-GUIDE.md']}
rec('Domain', f'Every file that displays a domain shows {NEW} ({len(shows)} files)', all(shows.values()), ', '.join(k for k, v in shows.items() if not v))

# 9. evidence and layout gates (from build-tests.mjs / display_tests.py / build-docs.mjs)
JL = lambda f: json.load(open(J('exports', 'qc', f), encoding='utf-8'))
lay = JL('layout-check.json'); n_iss = sum(len(l['issues']) for l in lay)
rec('Layout', f'All readable elements of {len(lay)} templates sit inside the final safe areas, clear of platform UI and inside platform crops', n_iss == 0, '; '.join(i for l in lay for i in l['issues'])[:400])
con = JL('contrast-check.json'); bad = [r for r in con if not r['pass']]
rec('Accessibility', f'All {len(con)} live text runs meet WCAG AA against their rendered background (lowest {min(r["ratio"] for r in con):.2f}:1)', not bad, '; '.join(f"{r['file']}: {r['text']}" for r in bad[:6]))
yi = [r for r in con if r['fg'] == '#F1CC3D' and r['bg'].upper() == '#F1EDE2']
rec('Accessibility', 'No signal-yellow text on ivory anywhere in the templates', not yi, str(yi[:3]))
dis = JL('display-test.json'); bad = [d for d in dis if not d['pass']]
rec('Display', f'All {len(dis)} display-size tests pass (profile grid mobile/desktop, YouTube sizes, share cards, phone and desktop full frame)', not bad, '; '.join(f"{d['context']} / {d['asset']}" for d in bad))
av = JL('avatar-display-test.json')
yt = [a for a in av if a['avatar'] == 'youtube']; igw = [a for a in av if a['avatar'] == 'instagram-wordmark' and a['platform'] == 'Instagram' and a['dpr'] > 1]
rec('Avatars', f'Recommended YouTube avatar (O-dot) is legible at all {len(yt)} tested display sizes', all(a['legible'] for a in yt), str([a['place'] for a in yt if not a['legible']]))
rec('Avatars', f'Recommended Instagram avatar (wordmark) is legible at every Instagram app size ({len(igw)})', all(a['legible'] for a in igw), str([a['place'] for a in igw if not a['legible']]))
board_fail = sorted({a['platform'] + ' ' + a['place'] for a in av if a['avatar'] == 'instagram' and not a['legible']})
rec('Avatars', 'Board avatar limits recorded (informational)', True, 'not legible at: ' + ', '.join(board_fail))
sw = JL('size-sweep.json')
rec('Min size', f'Documented wordmark minimum (80 px) is at or above the tested floor ({sw["minimum"]["wordmarkPrimary"]} px primary, {sw["minimum"]["wordmarkReverse"]} px reverse)', sw['minimum']['wordmarkPrimary'] <= 80 and sw['minimum']['wordmarkReverse'] <= 80)
rec('Min size', f'O-dot full disc and small cut pass all pixel probes at their documented minimums (24 / 16 px); tested floors {sw["minimum"]["odot"]} / {sw["minimum"]["odotSmallCut"]} px', sw['minimum']['odot'] <= 24 and sw['minimum']['odotSmallCut'] <= 16)
cl = JL('clearance-check.json')
wm_min = min(min(c['edge'], c['near'] if c['near'] is not None else 99) for c in cl if c['kind'] == 'wordmark')
bd_min = min(min(c['edge'], c['near'] if c['near'] is not None else 99) for c in cl if c['kind'] == 'badge')
rec('Clear space', f'Every wordmark placement in the templates keeps the 3/4 X standard (lowest {wm_min:.2f} X); every badge keeps 1/2 cap (lowest {bd_min:.2f})', wm_min >= 0.75 and bd_min >= 0.5)
dc = JL('docs-check.json')
rec('Docs', f'Board and guidelines: 0 font errors, 0 broken images, no page overflow ({dc["pages"]} guideline pages)', not dc['boardFontErrors'] and not dc['boardBrokenImages'] and not dc['guidelinesFontErrors'] and not dc['guidelinesBrokenImages'] and not dc['overflowPages'], json.dumps(dc))
pdf = open(J('guidelines', 'offpage-brand-guidelines.pdf'), 'rb').read()
npages = len(re.findall(rb'/Type\s*/Page[^s]', pdf))
rec('Docs', f'Guidelines PDF has one page per section ({npages} pages)', npages == dc['pages'], f'{npages} vs {dc["pages"]}')

# 7. source untouched
before = {}
for line in open(BEFORE):
    h, f = line.strip().split(None, 1); before[f.lstrip('*').replace('./', '', 1)] = h
changed = []
for f, h in before.items():
    p = os.path.join(BRAND, f)
    if not os.path.exists(p): changed.append(f + ' (missing)'); continue
    if hashlib.sha256(open(p, 'rb').read()).hexdigest() != h: changed.append(f)
new_outside = []
for p in glob.glob(os.path.join(BRAND, '**', '*'), recursive=True):
    if os.path.isdir(p): continue
    r = os.path.relpath(p, BRAND).replace('\\', '/')
    if not r.startswith('identity-kit/') and r not in before: new_outside.append(r)
rec('Source', f'All {len(before)} original files in brand/ are byte-identical to the pre-work snapshot (SHA-256)', not changed, ', '.join(changed))
rec('Source', 'No files were added to brand/ outside identity-kit/', not new_outside, ', '.join(new_outside))

ok = sum(1 for r in res if r[2])
out = ['# OFFPAGE identity kit: QC report', '', f'Automated checks: **{ok} / {len(res)} passed**. Generated by `_source/qc.py`.', '',
       '| Area | Check | Result | Detail |', '|---|---|---|---|']
for a, c, o, d in res: out.append(f'| {a} | {c} | {"PASS" if o else "**FAIL**"} | {d.replace("|", "/")} |')
out += ['', '## Visual checks (by eye, on the renders)', '',
        '- Reverse variants on ink grounds: `exports/board/offpage-master-brand-board.png`, guidelines pp. 3 and 14.',
        '- Small sizes: `exports/qc/small-*` and `sweep-*` (pixel-probe evidence in size-sweep.json; guidelines section 6).',
        '- Safe areas: `exports/guides/` (final values in `_source/safe-areas.mjs`; guidelines section 15).',
        '- Display sizes: `exports/display-tests/` (Instagram grid mobile and desktop, YouTube thumbnail sizes, share cards, mobile full frame).',
        '- Avatars at platform sizes: `exports/qc/avatars/` (guidelines section 17).',
        '- Templates with live text were rendered with the brand fonts from brand/fonts; the board and guidelines report 0 font-load errors and 0 broken images.',
        f'- Note: the guidelines misuse examples are deliberately wrong (off-palette colours, retyped logo); they exist only inline in the guidelines HTML/PDF.']
open(J('QC-REPORT.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(f'{ok}/{len(res)} passed')
for a, c, o, d in res:
    if not o: print('FAIL', a, c, d)
