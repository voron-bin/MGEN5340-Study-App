import pymupdf, glob, os, json
from PIL import Image, ImageDraw
cells = []; L = []
for f in sorted(glob.glob('/home/user/work/app/files/pdf/Module_*.pdf')) + sorted(glob.glob('/home/user/work/app/files/pdf/Lab_*.pdf')):
    d = pymupdf.open(f)
    for pn, pg in enumerate(d):
        for b in pg.get_text('dict')['blocks']:
            if b['type'] != 1: continue
            r = pymupdf.Rect(b['bbox'])
            if r.height < 70 and r.width > 2.2 * r.height:
                pix = pg.get_pixmap(clip=r, dpi=110); im = Image.frombytes('RGB', (pix.width, pix.height), pix.samples); im.thumbnail((400, 100))
                L.append({'f': os.path.basename(f), 'p': pn, 'bb': list(r)}); cells.append((f"{len(L)-1} {os.path.basename(f)[:-4]} p{pn+1}", im))
json.dump(L, open('imgeq.json', 'w'))
W, H, cols = 420, 125, 3; rows = (len(cells) + cols - 1) // cols
sh = Image.new('RGB', (cols * W, max(1, rows) * H), 'white'); dr = ImageDraw.Draw(sh)
for j, (lab, im) in enumerate(cells):
    x, y = j % cols * W, j // cols * H; dr.text((x + 4, y + 2), lab, fill=(0, 0, 200)); sh.paste(im, (x + 6, y + 18))
sh.save('imgeq.png'); print(len(cells))
