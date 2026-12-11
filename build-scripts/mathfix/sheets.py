import pymupdf, json
from PIL import Image, ImageDraw
R = json.load(open('regions.json')); docs = {}
cells = []
for i, r in enumerate(R):
    d = docs.setdefault(r['f'], pymupdf.open('/home/user/work/app/files/pdf/' + r['f']))
    g = pymupdf.Rect(r['bb']); g = pymupdf.Rect(g.x0 - 3, g.y0 - 2, g.x1 + 3, g.y1 + 2)
    pix = d[r['p']].get_pixmap(clip=g, dpi=220); im = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    im.thumbnail((400, 110)); cells.append((f"{i} {r['f'][:-4]} p{r['p']+1}{' in' if r['inline'] else ''}", im))
W, H, cols, rows = 420, 135, 3, 7
for s in range(0, len(cells), cols * rows):
    sh = Image.new('RGB', (cols * W, rows * H), 'white'); dr = ImageDraw.Draw(sh)
    for j, (lab, im) in enumerate(cells[s:s + cols * rows]):
        x, y = j % cols * W, j // cols * H; dr.rectangle([x, y, x + W - 1, y + H - 1], outline=(220, 220, 220)); dr.text((x + 4, y + 2), lab, fill=(0, 0, 200)); sh.paste(im, (x + 6, y + 18))
    sh.save(f'eq_{s // (cols * rows):02d}.png')
print(len(cells))
