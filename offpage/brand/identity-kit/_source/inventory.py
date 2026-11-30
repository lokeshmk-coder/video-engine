"""Write ../INVENTORY.md: every deliverable with format, dimensions and size. Run from identity-kit/."""
import os, glob, re
from collections import Counter
from PIL import Image

rows = []
for p in sorted(glob.glob('**/*.*', recursive=True)):
    p = p.replace(os.sep, '/')
    if p.startswith('_source/') or p.endswith('.md'): continue
    ext = p.rsplit('.', 1)[1]; dim = ''
    if ext == 'png':
        im = Image.open(p)
        tr = im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] < 255
        dim = f'{im.width}×{im.height} px, {"transparent" if tr else "opaque"}'
    elif ext == 'svg':
        m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', open(p, encoding='utf-8').read())
        dim = f'viewBox {m.group(1)}×{m.group(2)}' if m else ''
    rows.append((p.split('/')[0], p, ext.upper(), dim, os.path.getsize(p)))
c = Counter(r[2] for r in rows)
out = ['# OFFPAGE identity kit: asset inventory', '',
       f'{len(rows)} deliverable files (not counting `_source/` and the .md notes): ' + ', '.join(f'{n} {k}' for k, n in c.most_common()) + '.', '',
       '| Area | File | Format | Dimensions | Bytes |', '|---|---|---|---|---|']
out += [f'| {a} | `{p}` | {e} | {d} | {b:,} |' for a, p, e, d, b in rows]
open('INVENTORY.md', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(len(rows), dict(c), dict(Counter(r[0] for r in rows)))
