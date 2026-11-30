"""
OFFPAGE NOW 006 — photo prep: crop + duotone (ink #171717 -> ivory #F1EDE2), per brand rule
"monochrome photograph mapped to a duotone from ink to ivory" (identity-kit USAGE-GUIDE).

Sources: offpage/assets/imagery/now-006/ (Wikimedia Commons originals, CC BY-SA 4.0, see SOURCES.md).
Every output here is an ADAPTATION of a CC BY-SA 4.0 work (cropped + converted to duotone) and is
itself licensed CC BY-SA 4.0. Credits: see ../SOURCES.md.

    python -I build/prep-photos.py
"""
import os
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.normpath(os.path.join(HERE, '../../../../assets/imagery/now-006'))
OUT = os.path.join(HERE, '..', 'photos')
INK, IVORY = (0x17, 0x17, 0x17), (0xF1, 0xED, 0xE2)

# name: (source file, crop box in source pixels (l, t, r, b), max output width)
# Crops keep his face and avoid the betting (dafabet) and beer (Castle Lager) boards in the frames.
CROPS = {
    'hero-portrait':  ('RSA_vs_AUS_Day_2_-_Marco_Jansen.jpg', (0, 250, 2505, 2291), 1600),   # Newlands, 28 Oct 2026
    'bowling':        ('RSA_vs_AUS_Day_2-52.jpg',             (550, 700, 1950, 2150), 1200),  # Newlands, 28 Oct 2026, upper body only
    'batting':        ('RSA_vs_AUS_Day_1-54.jpg',             (420, 350, 1700, 1950), 1100),  # Newlands, 27 Oct 2026
    'mcg-2022':       ('Marco_Jansen_2022.jpg',               (0, 0, 678, 640), 678),         # MCG, 26 Dec 2022
    # v2 (reference blend): tall crops for full-height panels on the right of the slide
    'hero-tall':      ('RSA_vs_AUS_Day_2_-_Marco_Jansen.jpg', (250, 250, 2505, 3050), 1400),  # face + hands, no betting/beer boards
    'bowling-tall':   ('RSA_vs_AUS_Day_2-52.jpg',             (450, 560, 1850, 2150), 1200),  # stops above the Castle Lager board
    'mcg-full':       ('Marco_Jansen_2022.jpg',               (0, 0, 678, 829), 678),
    # v3 stadium / cricket textures (same EGilham Newlands series; crops stop above every sponsor board)
    'stands-a':       ('RSA_vs_AUS_Day_1-53.jpg',             (0, 0, 5310, 1480), 1800),   # crowd + stairways
    'stands-b':       ('RSA_vs_AUS_Day_1-60.jpg',             (0, 0, 6000, 1900), 1800),   # stand seating
    'pitch':          ('RSA_vs_AUS_Day_1-70.jpg',             (500, 560, 5497, 3665), 1800),  # field, pitch, keeper + fielder
}


def duotone(im, gamma=0.92):
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=(1, 0.5))
    lut = []
    for c in range(3):
        lut += [round(INK[c] + (IVORY[c] - INK[c]) * ((v / 255) ** gamma)) for v in range(256)]
    return g.convert('RGB').point(lut)


os.makedirs(OUT, exist_ok=True)
for name, (f, box, maxw) in CROPS.items():
    if os.path.exists(os.path.join(OUT, name + '.jpg')):   # never rewrite photos already used in approved renders
        print(name, 'exists, kept'); continue
    im = Image.open(os.path.join(SRC, f)).convert('RGB').crop(box)
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    duotone(im).save(os.path.join(OUT, name + '.jpg'), quality=90)
    print(name, im.size)
