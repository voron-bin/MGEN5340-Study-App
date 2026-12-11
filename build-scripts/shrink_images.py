"""Run after build_data.py: converts PNG figures over 1 MB (photos) to JPEG and
rewrites their references in app/data.js, so the zip stays under 25 MB."""
import os, sys
from PIL import Image
APP = sys.argv[1] if len(sys.argv) > 1 else '/home/user/work/app'
img = os.path.join(APP, 'files', 'img'); dj = os.path.join(APP, 'data.js')
data = open(dj, encoding='utf-8').read(); n = 0
for f in sorted(os.listdir(img)):
    p = os.path.join(img, f)
    if f.lower().endswith('.png') and os.path.getsize(p) > 1_000_000:
        j = f[:-4] + '.jpg'
        im = Image.open(p)
        bg = Image.new('RGB', im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1] if im.mode in ('RGBA', 'LA') else None)
        bg.save(os.path.join(img, j), quality=88, optimize=True)
        os.chmod(p, 0o644); os.remove(p)
        data = data.replace('files/img/' + f, 'files/img/' + j); n += 1
        print(f, '->', j, os.path.getsize(os.path.join(img, j)))
# already-converted images (re-run after build_data.py restores .png references)
for f in sorted(os.listdir(img)):
    if f.endswith('.jpg') and not os.path.exists(os.path.join(img, f[:-4] + '.png')):
        data = data.replace('files/img/' + f[:-4] + '.png', 'files/img/' + f)
open(dj, 'w', encoding='utf-8').write(data)
print('converted', n)
