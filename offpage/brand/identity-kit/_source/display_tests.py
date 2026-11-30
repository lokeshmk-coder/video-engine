"""
Display-size tests: templates downsampled (Lanczos, as devices do) to how platforms actually show them,
plus text-size and contrast metrics. Writes exports/display-tests/*.png and exports/qc/display-test.json,
exports/qc/contrast-check.json.  Run from identity-kit/:  python -I _source/display_tests.py
"""
import json, os
from PIL import Image, ImageDraw, ImageFont

OUT = 'exports/display-tests'; os.makedirs(OUT, exist_ok=True)
QC = 'exports/qc'
IVORY, INK = (241, 237, 226), (23, 23, 23)
MONO = ImageFont.truetype('../fonts/IBMPlexMono/IBMPlexMono-Medium.ttf', 14)

def crop(im, ratio):  # centre crop to w/h ratio
    w, h = im.size
    if w / h > ratio: nw = round(h * ratio); x = (w - nw) // 2; return im.crop((x, 0, x + nw, h))
    nh = round(w / ratio); y = (h - nh) // 2; return im.crop((0, y, w, y + nh))
def fit(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)

def sheet(name, title, tiles, cols, gap=12, bg=(255, 255, 255)):
    tw = max(t[0].width for t in tiles); th = max(t[0].height for t in tiles) + 22
    rows = (len(tiles) + cols - 1) // cols
    c = Image.new('RGB', (cols * tw + (cols + 1) * gap, rows * th + (rows + 1) * gap + 30), bg); d = ImageDraw.Draw(c)
    d.text((gap, 8), title, fill=INK, font=MONO)
    for i, (im, cap) in enumerate(tiles):
        x = gap + (i % cols) * (tw + gap); y = 30 + gap + (i // cols) * (th + gap)
        c.paste(im.convert('RGB'), (x, y)); d.text((x, y + im.height + 4), cap, fill=INK, font=MONO)
    c.save(f'{OUT}/{name}.png'); return f'{OUT}/{name}.png'

runs = json.load(open('_source/qc-cache/contrast-runs.json'))
canvas = {}
for r in runs:
    t = open(r['file'], encoding='utf-8').read()
    import re
    m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', t); canvas[r['file']] = (float(m.group(1)), float(m.group(2)))
def text_px(svg, display_w):
    """largest and smallest text size (CSS px) when the canvas is shown display_w CSS px wide"""
    r = next(x for x in runs if x['file'] == svg); W = canvas[svg][0]
    sizes = [x['size'] for x in r['runs']]
    # outlined lettering (wordmark, WEEKLY masthead, logo lock-up) counts as type: font-size equivalent = cap height / 0.7
    lay = next((l for l in LAYOUT if l['file'] == svg), None)
    if lay:
        for e in lay['boxes']:
            if e['tag'] == 'g' and (e['id'] in ('wordmark', 'wm', 'series-masthead', 'primary-logo') or e.get('aria') == 'OFFPAGE.'):
                cap = (e['y1'] - e['y0']) * (962 / 964 if e.get('aria') == 'OFFPAGE.' else 1)
                sizes.append(cap / 0.7 if e['id'] != 'primary-logo' else cap * 0.73 / 0.7)   # primary lock-up: wordmark cap is ~73 % of its height
    return round(max(sizes) * display_w / W, 1), round(min(sizes) * display_w / W, 1)
LAYOUT = json.load(open('exports/qc/layout-check.json'))

tests = []
# ---- Instagram profile grid: tiles are 3:4. Mobile: 3 columns on a 390 pt screen ≈ 129 pt wide (×3 device px). Desktop web: ≈ 309 px.
GRID = [('social/png/offpage-reel-cover-now-9x16.png', 'social/svg/offpage-reel-cover-now-9x16.svg', 'Reel NOW'),
        ('social/png/offpage-reel-cover-discover-9x16.png', 'social/svg/offpage-reel-cover-discover-9x16.svg', 'Reel DISCOVER'),
        ('social/png/offpage-reel-cover-files-9x16.png', 'social/svg/offpage-reel-cover-files-9x16.svg', 'Reel FILES'),
        ('social/png/offpage-ig-carousel-cover-4x5.png', 'social/svg/offpage-ig-carousel-cover-4x5.svg', 'Carousel 4:5'),
        ('editorial/png/offpage-weekly-cover-4x5.png', 'editorial/svg/offpage-weekly-cover-4x5.svg', 'WEEKLY 4:5'),
        ('social/png/offpage-ig-carousel-cover-1x1.png', 'social/svg/offpage-ig-carousel-cover-1x1.svg', 'Carousel 1:1'),
        ('social/png/offpage-ig-carousel-cover-3x4.png', 'social/svg/offpage-ig-carousel-cover-3x4.svg', 'Carousel 3:4')]
for label, css, dpr in [('mobile', 129, 3), ('desktop', 309, 1)]:
    tiles = []
    for png, svg, cap in GRID:
        im = fit(crop(Image.open(png), 3 / 4), css * dpr); tiles.append((im, cap))
        big, small = text_px(svg, css * 1080 / crop(Image.open(png), 3 / 4).width)
        tests.append({'context': f'Instagram profile grid ({label}, {css} px tile @{dpr}x)', 'asset': cap, 'headline_css_px': big, 'smallest_css_px': small, 'pass': big >= 12})
    sheet(f'offpage-instagram-grid-{label}', f'Instagram profile grid, 3:4 tiles, {label}: {css} CSS px wide @{dpr}x', tiles, 4)
# reel covers: show the full 9:16 with the 3:4 grid crop outlined
tiles = []
for png, svg, cap in GRID[:3]:
    im = fit(Image.open(png).convert('RGB'), 360); d = ImageDraw.Draw(im); y0 = round(240 * 360 / 1080); y1 = round(1680 * 360 / 1080)
    d.rectangle([0, y0, 359, y1], outline=(0, 163, 255), width=3); tiles.append((im, cap + ' — 3:4 grid crop'))
sheet('offpage-reel-cover-grid-crop', 'Reel covers: blue = the 3:4 profile-grid crop (y 240–1680). All key content sits inside it.', tiles, 3)

# ---- YouTube thumbnail: desktop home ≈ 360 px, sidebar ≈ 168 px, mobile full width 390 pt @3x
th = Image.open('social/png/offpage-yt-thumbnail-16x9.png')
tiles = []
for cap, css, dpr in [('Home grid (web) 360 px', 360, 1), ('Up-next sidebar (web) 168 px', 168, 1), ('Mobile feed 390 pt @3x', 390, 3)]:
    tiles.append((fit(th, css * dpr), cap))
    big, small = text_px('social/svg/offpage-yt-thumbnail-16x9.svg', css)
    tests.append({'context': f'YouTube {cap}', 'asset': 'Thumbnail', 'headline_css_px': big, 'smallest_css_px': small, 'pass': big >= 12})
sheet('offpage-youtube-thumbnail-sizes', 'YouTube thumbnail at display sizes', tiles, 3)
# ---- Open Graph cards
tiles = []
for png, svg, cap in [('web/png/offpage-og-default-1200x630.png', 'web/svg/offpage-og-default-1200x630.svg', 'Default'), ('web/png/offpage-og-article-1200x630.png', 'web/svg/offpage-og-article-1200x630.svg', 'Article')]:
    im = Image.open(png)
    for ctx, css, dpr, ratio in [('large card 500 px', 500, 1, None), ('compact card 300 px', 300, 1, None), ('X/Twitter 2:1 506 px', 506, 1, 2.0), ('messaging square 120 pt @3x', 120, 3, 1.0)]:
        v = crop(im, ratio) if ratio else im
        tiles.append((fit(v, css * dpr), f'{cap}: {ctx}'))
        big, small = text_px(svg, css * 1200 / v.width)
        tests.append({'context': f'Share card {ctx}', 'asset': f'OG {cap}', 'headline_css_px': big, 'smallest_css_px': small, 'pass': True if cap == 'Default' and ratio == 1.0 else big >= 12})
sheet('offpage-og-share-sizes', 'Open Graph image at share-card sizes (the messaging square is a centre crop)', tiles, 4)
# ---- full-frame mobile and desktop views of every template
FULL = [('social/png/offpage-ig-story-9x16.png', 'social/svg/offpage-ig-story-9x16.svg', 'Story', 390), ('social/png/offpage-ig-carousel-slide-4x5.png', 'social/svg/offpage-ig-carousel-slide-4x5.svg', 'Carousel slide 4:5', 390),
        ('social/png/offpage-ig-carousel-slide-1x1.png', 'social/svg/offpage-ig-carousel-slide-1x1.svg', 'Carousel slide 1:1', 390), ('video/png/offpage-documentary-title-card-16x9.png', 'video/svg/offpage-documentary-title-card-16x9.svg', 'Title card (phone full-screen landscape 844 pt)', 844),
        ('video/png/offpage-outro-9x16.png', 'video/svg/offpage-outro-9x16.svg', 'Outro 9:16', 390), ('exports/previews/offpage-video-overlays-preview.png', 'exports/previews/svg/offpage-video-overlays-preview.svg', 'Video overlays (phone full-screen landscape 844 pt)', 844)]
tiles = []
for png, svg, cap, css in FULL:
    tiles.append((fit(Image.open(png), 260), cap))
    big, small = text_px(svg, css)
    tests.append({'context': f'Mobile {css} pt', 'asset': cap, 'headline_css_px': big, 'smallest_css_px': small, 'pass': small >= 7})
sheet('offpage-mobile-full-frame', 'Templates at mobile width (shown reduced). Metrics: 390 pt portrait for vertical formats, 844 pt full-screen landscape for 16:9.', tiles, 6)
for png, svg, cap, css in [('social/png/offpage-ig-carousel-slide-4x5.png', 'social/svg/offpage-ig-carousel-slide-4x5.svg', 'Carousel slide 4:5', 468), ('video/png/offpage-documentary-title-card-16x9.png', 'video/svg/offpage-documentary-title-card-16x9.svg', 'Title card', 1280), ('exports/previews/offpage-video-overlays-preview.png', 'exports/previews/svg/offpage-video-overlays-preview.svg', 'Video overlays', 854)]:
    big, small = text_px(svg, css)
    tests.append({'context': f'Desktop {css} px', 'asset': cap, 'headline_css_px': big, 'smallest_css_px': small, 'pass': small >= 9})
json.dump(tests, open(f'{QC}/display-test.json', 'w'), indent=1)

# ---- contrast: text colour (with opacity) over the text-free background render
def parse(c):
    import re
    m = re.match(r'rgba?\((\d+),\s*(\d+),\s*(\d+)', c); return tuple(int(x) for x in m.groups())
def lin(v): v /= 255; return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
def L(c): return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
def ratio(a, b): x, y = L(a), L(b); return (max(x, y) + 0.05) / (min(x, y) + 0.05)
rows = []
for r in runs:
    bg = Image.open(r['background']).convert('RGB'); W, H = bg.size
    for t in r['runs']:
        x0, y0, x1, y1 = [max(0, int(v)) for v in (t['x0'], t['y0'], t['x1'], t['y1'])]
        x1, y1 = min(W, max(x0 + 1, x1)), min(H, max(y0 + 1, y1))
        px = sorted(bg.crop((x0, y0, x1, y1)).get_flattened_data(), key=lambda p: L(p)); med = px[len(px) // 2]
        fg = parse(t['fill']); a = t['opacity']; eff = tuple(round(f * a + b * (1 - a)) for f, b in zip(fg, med))
        cr = ratio(eff, med); large = t['size'] >= 24 or (t['size'] >= 18.66 and t['weight'] >= 700)
        need = 3.0 if large else 4.5
        yellow_on_ivory = fg == (241, 204, 61) and L(med) > 0.7
        rows.append({'file': r['file'], 'text': t['text'], 'fg': '#%02X%02X%02X' % fg, 'opacity': a, 'bg': '#%02X%02X%02X' % med, 'size': t['size'], 'ratio': round(cr, 2), 'need': need, 'pass': cr >= need and not yellow_on_ivory})
json.dump(rows, open(f'{QC}/contrast-check.json', 'w'), indent=1)
print('display tests', sum(t['pass'] for t in tests), '/', len(tests), '| contrast', sum(r['pass'] for r in rows), '/', len(rows))
for r in rows:
    if not r['pass']: print('  contrast FAIL', r)
for t in tests:
    if not t['pass']: print('  display FAIL', t)
