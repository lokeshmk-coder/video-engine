"""
Extract glyph outlines from the official OFFPAGE brand fonts (brand/fonts) so that
logo lock-ups (MEDIA, BEYOND THE OBVIOUS, pillar words) can be shipped as vector
artwork that does not depend on an installed font.

Output: glyphs.json  { "<style>": { "capHeight": 1000, "glyphs": { "A": {"d": "...", "adv": n} } } }
Coordinates are normalised so cap height = 1000 units, baseline at y = 0, y pointing down
(caps occupy y -1000..0). Pair kerning is read from the GPOS-flattened 'kern' data where
available via fontTools' simple pair lookup; otherwise 0.

Run:  python -I _source/outline-glyphs.py <brand/fonts dir> <out.json>
"""
import json, sys, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FONTS, OUT = sys.argv[1], sys.argv[2]
STYLES = {
    "spacegrotesk-500": ("SpaceGrotesk/SpaceGrotesk[wght].ttf", {"wght": 500}),
    "spacegrotesk-700": ("SpaceGrotesk/SpaceGrotesk[wght].ttf", {"wght": 700}),
    "barlowcondensed-800": ("BarlowCondensed/BarlowCondensed-ExtraBold.ttf", None),
    "playfair-italic-700": ("PlayfairDisplay/PlayfairDisplay-Italic[wght].ttf", {"wght": 700}),
    "playfair-700": ("PlayfairDisplay/PlayfairDisplay[wght].ttf", {"wght": 700}),
    "inter-400": ("Inter/Inter[opsz,wght].ttf", {"wght": 400, "opsz": 32}),
    "inter-600": ("Inter/Inter[opsz,wght].ttf", {"wght": 600, "opsz": 32}),
    "plexmono-400": ("IBMPlexMono/IBMPlexMono-Regular.ttf", None),
    "plexmono-500": ("IBMPlexMono/IBMPlexMono-Medium.ttf", None),
    "plexmono-600": ("IBMPlexMono/IBMPlexMono-SemiBold.ttf", None),
}
CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;-@&'?!/()’—·№"

def pair_kerning(font):
    """Collect class/pair kerning from GPOS PairPos (format 1 and 2), lookup type 2 only."""
    kern = {}
    if "GPOS" not in font: return kern
    gpos = font["GPOS"].table
    for lookup in gpos.LookupList.Lookup:
        subs = lookup.SubTable
        if lookup.LookupType == 9: subs = [s.ExtSubTable for s in subs]
        for st in subs:
            if getattr(st, "LookupType", 2) != 2 and lookup.LookupType != 9: continue
            if not hasattr(st, "Format") or not hasattr(st, "Coverage"): continue
            cov = st.Coverage.glyphs
            if st.Format == 1:
                for i, g1 in enumerate(cov):
                    for pvr in st.PairSet[i].PairValueRecord:
                        v = pvr.Value1.XAdvance if pvr.Value1 and hasattr(pvr.Value1, "XAdvance") else 0
                        if v: kern.setdefault((g1, pvr.SecondGlyph), v)
            elif st.Format == 2:
                cd1, cd2 = st.ClassDef1.classDefs, st.ClassDef2.classDefs
                for g1 in cov:
                    c1 = cd1.get(g1, 0)
                    for g2, c2 in list(cd2.items()):
                        rec = st.Class1Record[c1].Class2Record[c2]
                        v = rec.Value1.XAdvance if rec.Value1 and hasattr(rec.Value1, "XAdvance") else 0
                        if v: kern.setdefault((g1, g2), v)
    return kern

out = {}
for key, (rel, loc) in STYLES.items():
    f = TTFont(os.path.join(FONTS, rel))
    if loc: f = instancer.instantiateVariableFont(f, loc)
    cap = f["OS/2"].sCapHeight
    s = 1000.0 / cap
    cmap, gs, hmtx = f.getBestCmap(), f.getGlyphSet(), f["hmtx"]
    kern = pair_kerning(f)
    names = {}
    glyphs = {}
    for ch in CHARS:
        gn = cmap.get(ord(ch))
        if not gn: continue
        names[ch] = gn
        pen = SVGPathPen(gs, ntos=lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
        gs[gn].draw(TransformPen(pen, (s, 0, 0, -s, 0, 0)))
        glyphs[ch] = {"d": pen.getCommands(), "adv": round(hmtx[gn][0] * s, 1)}
    kp = {}
    for a in names:
        for b in names:
            v = kern.get((names[a], names[b]))
            if v: kp[a + b] = round(v * s, 1)
    out[key] = {"capHeight": 1000, "sourceCapHeightUnits": cap, "unitsPerEm": f["head"].unitsPerEm,
                "file": rel, "location": loc, "glyphs": glyphs, "kerning": kp}
    print(key, "cap", cap, "glyphs", len(glyphs), "kern pairs", len(kp))

json.dump(out, open(OUT, "w"), indent=0)
