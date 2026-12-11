import pymupdf, glob, os, json
def regions(pg):
    spans, other = [], []
    for b in pg.get_text('rawdict')['blocks']:
        for l in b.get('lines', []):
            for sp in l['spans']:
                t = ''.join(c['c'] for c in sp['chars'])
                if not t.strip(): continue
                (spans if 'Cambria' in sp['font'] else other).append(pymupdf.Rect(sp['bbox']))
    regs = []
    for r in spans:
        r2 = pymupdf.Rect(r.x0 - 4, r.y0 - 2.5, r.x1 + 4, r.y1 + 2.5)
        hit = [g for g in regs if g.intersects(r2)]
        for g in hit: regs.remove(g); r = r | g
        regs.append(pymupdf.Rect(r))
    # merge again until stable
    ch = True
    while ch:
        ch = False
        for i in range(len(regs)):
            for j in range(i + 1, len(regs)):
                a, b = regs[i], regs[j]
                if pymupdf.Rect(a.x0 - 4, a.y0 - 2.5, a.x1 + 4, a.y1 + 2.5).intersects(b):
                    regs[i] = a | b; del regs[j]; ch = True; break
            if ch: break
    out = []
    for g in regs:
        mid = (g.y0 + g.y1) / 2
        inline = any(o.y0 < mid < o.y1 and (abs(o.x1 - g.x0) < 15 or abs(o.x0 - g.x1) < 15) for o in other)
        out.append((g, inline))
    return sorted(out, key=lambda x: (round(x[0].y0), x[0].x0))
if __name__ == '__main__':
    allr = []
    for f in sorted(glob.glob('/home/user/work/app/files/pdf/Module_*.pdf')) + ['/home/user/work/app/files/pdf/Lab_4.pdf']:
        d = pymupdf.open(f)
        for pn, pg in enumerate(d):
            for k, (g, inl) in enumerate(regions(pg)):
                allr.append({'f': os.path.basename(f), 'p': pn, 'k': k, 'bb': list(g), 'inline': inl})
    json.dump(allr, open('regions.json', 'w'), indent=0)
    print(len(allr), sum(r['inline'] for r in allr), 'inline')
