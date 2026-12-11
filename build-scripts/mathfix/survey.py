import pymupdf, glob, collections, json, os
C = collections.Counter(); ex = {}; pages = collections.Counter(); fonts = collections.Counter()
for f in sorted(glob.glob('/home/user/work/app/files/pdf/*.pdf')):
    d = pymupdf.open(f)
    for pn, pg in enumerate(d):
        has = False
        for b in pg.get_text('rawdict')['blocks']:
            for l in b.get('lines', []):
                for sp in l['spans']:
                    if 'Cambria' not in sp['font'] and 'Math' not in sp['font']: continue
                    fonts[(os.path.basename(f), sp['font'])] += 1
                    for c in sp['chars']:
                        ch = c['c']; 
                        if ch.strip() == '': continue
                        has = True; C[ch] += 1
                        if ch not in ex: ex[ch] = (f, pn, c['bbox'], sp['size'])
        if has: pages[os.path.basename(f)] += 1
print(pages); print(fonts.most_common(20))
print(len(C)); print(' '.join(f'{hex(ord(k))}:{k}:{v}' for k, v in C.most_common()))
json.dump({k: v for k, v in ex.items()}, open('ex.json', 'w'))
