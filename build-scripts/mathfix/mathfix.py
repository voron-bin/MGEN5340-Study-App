# Rebuilds the text of PDF pages that contain Word (Cambria Math) equations, replacing the equations with TeX.
# Word's PDF export maps equation glyphs to wrong code points, so pdftotext drops them. Run after pdfs.py.
# Usage: python3 mathfix.py build_pdfs.json /path/to/app/files/pdf
import sys, os, re, json, glob, unicodedata, statistics, pymupdf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from regions import regions
from hand import H, IMG
JS, PDFDIR = sys.argv[1], sys.argv[2]
SMALL = {0xb34:'0',0xb35:'1',0xb36:'2',0xb37:'3',0xb39:'5',0xb3e:'+',0xb3f:'-',0xb40:'=',0xbd4:'a',0xbd6:'c',0xbda:'g',0xbdb:'h',0xbdc:'i',0xbdd:'j',0xbde:'k',0xbe0:'m',0xbe1:'n',0xbe2:'o',0xbe6:'s',0xc08:r'\alpha',0xc0c:r'\varepsilon',0xc19:r'\sigma',0xc2e:'2'}
FULL = {0xd45:'+',0xd46:'-',0xd47:r'\pm',0xd4c:'=',0xd4e:r'\approx',0xd65:'|',0xd69:'|',0xd6b:'(',0xd6c:'(',0x123a:'(',0x1240:'(',0xd6f:')',0xd70:')',0x123b:')',0x1241:')',0xdcd:r'\sum',0x11f1:"'",0x2032:"'",0x2217:r'\ast',0x22ef:r'\cdots',0x2026:r'\ldots',0x221a:r'\sqrt',0x7e:r'\sim',0x210e:'h'}
BAR = {0x305, 0xd24}
def tok(ch):
    o = ord(ch)
    if o in SMALL: return SMALL[o], True
    if o in FULL: return FULL[o], False
    if 0x1D400 <= o <= 0x1D7FF:
        n = unicodedata.name(ch, '')
        m = re.search(r'(SMALL|CAPITAL) (ALPHA|BETA|GAMMA|DELTA|EPSILON|ZETA|ETA|THETA|IOTA|KAPPA|LAMDA|MU|NU|XI|OMICRON|PI|RHO|SIGMA|TAU|UPSILON|PHI|CHI|PSI|OMEGA)( SYMBOL)?$', n)
        if 'PARTIAL' in n: return r'\partial', False
        if m:
            g = m.group(2).lower().replace('lamda', 'lambda'); g = g.capitalize() if m.group(1) == 'CAPITAL' else g
            if m.group(3) and g == 'phi': g = 'varphi'
            return '\\' + g, False
        return unicodedata.normalize('NFKC', ch), False
    return ch, False
def auto(chars):
    """Linearize one line of equation glyphs: script-size glyphs become sub/superscripts by height."""
    full = [c for c in chars if ord(c['c']) not in SMALL and c['c'].strip()]
    base = statistics.median([(c['bbox'][1] + c['bbox'][3]) / 2 for c in full]) if full else None
    out, mode, buf = [], None, []
    def flush():
        nonlocal mode, buf
        if mode: out.append(mode + '{' + ''.join(buf) + '}')
        mode, buf = None, []
    for c in chars:
        o = ord(c['c'])
        if not c['c'].strip(): flush(); out.append(' '); continue
        if o in BAR:
            tgt = buf if mode else out
            if tgt: tgt[-1] = r'\bar{' + tgt[-1] + '}'
            continue
        t, small = tok(c['c'])
        if small and base is not None:
            cy = (c['bbox'][1] + c['bbox'][3]) / 2; m = '^' if cy < base - 1.0 else '_'
            if mode != m: flush(); mode = m
            buf.append(t + (' ' if t.startswith('\\') else ''))
        else:
            flush(); out.append(t + (' ' if t.startswith('\\') and t[-1].isalpha() else ''))
    flush()
    return re.sub(r'\s+', ' ', ''.join(out)).strip()
GROUP = {}
for k, v in H.items():
    ks = k if isinstance(k, tuple) else (k,)
    for i in ks: GROUP[i] = (ks, v)
D = json.load(open(JS)); byfile = {os.path.basename(d['file']): d for d in D}
files = sorted(glob.glob(os.path.join(PDFDIR, 'Module_*.pdf'))) + [os.path.join(PDFDIR, 'Lab_4.pdf')]
gi = 0; changed = []
OCRMARK_FIG = '[Text read from figures/screenshots on this page by OCR]'
for f in files:
    doc = pymupdf.open(f); jd = byfile[os.path.basename(f)]
    for pn, pg in enumerate(doc):
        regs = regions(pg); idx = list(range(gi, gi + len(regs))); gi += len(regs)
        imgs = [(pymupdf.Rect(b['bbox']), IMG[k]) for b in pg.get_text('dict')['blocks'] if b['type'] == 1 for k in IMG if k[0] == os.path.basename(f) and k[1] == pn + 1 and abs(b['bbox'][1] - k[2]) < 3]
        if not imgs and not any(i in GROUP for i in idx):
            # only pages with hand-checked equations, or auto ones with non-ASCII glyphs, are rebuilt
            nonascii = False
            for b in pg.get_text('rawdict')['blocks']:
                for l in b.get('lines', []):
                    for sp in l['spans']:
                        if 'Cambria' in sp['font'] and any(ord(c['c']) > 127 for c in sp['chars']): nonascii = True
            if not nonascii: continue
        def reg_of(bb):
            r = pymupdf.Rect(bb); mid = pymupdf.Point((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2)
            for k, (g, inl) in enumerate(regs):
                if pymupdf.Rect(g.x0 - 1, g.y0 - 1, g.x1 + 1, g.y1 + 1).contains(mid): return idx[k], inl
            return None, False
        emitted = set(); blocks = []
        raw = pg.get_text('rawdict')['blocks']
        # pre-collect auto chars per (region, line)
        autoch = {}
        for bi, b in enumerate(raw):
            for li, l in enumerate(b.get('lines', [])):
                for sp in l['spans']:
                    if 'Cambria' not in sp['font']: continue
                    ri, _ = reg_of(sp['bbox'])
                    if ri is not None and ri not in GROUP: autoch.setdefault((ri, bi, li), []).extend(sp['chars'])
        for bi, b in enumerate(raw):
            if b['type'] == 1:
                for r, tex in imgs:
                    if abs(b['bbox'][1] - r.y0) < 1 and ('img', tex) not in emitted: emitted.add(('img', tex)); blocks.append((b['bbox'][1], '\\[' + tex + '\\]'))
                continue
            lines = []
            for li, l in enumerate(b.get('lines', [])):
                s = ''
                for sp in l['spans']:
                    t = ''.join(c['c'] for c in sp['chars'])
                    if 'Cambria' not in sp['font']: s += t; continue
                    ri, inl = reg_of(sp['bbox'])
                    if ri is None: s += t; continue
                    if ri in GROUP:
                        ks, tex = GROUP[ri]
                        if ks in emitted: continue
                        emitted.add(ks); disp = not inl
                        s += ' \\(' + tex + '\\) '
                    else:
                        key = (ri, bi, li)
                        if key in emitted: continue
                        emitted.add(key); ch = autoch[key]; txt = ''.join(c['c'] for c in ch)
                        if all(ord(c) < 128 for c in txt) and not re.search(r'[A-Za-z]', txt): s += txt
                        else:
                            tex = auto(ch); s += ' \\(' + tex + '\\) '
                s = re.sub(r'[ \t]+', ' ', s).strip().replace('\u019f', 'ti')
                m = re.fullmatch(r'\\\((.*)\\\)', s)
                if m and '\\(' not in m.group(1): s = '\\[' + m.group(1) + '\\]'
                lines.append(s)
            txt = '\n'.join(x for x in lines if x)
            if txt: blocks.append((b['bbox'][1], txt))
        new = '\n\n'.join(t for _, t in sorted(blocks, key=lambda x: x[0]))
        old = jd['pages'][pn]
        if OCRMARK_FIG in old: new += '\n\n' + old[old.index(OCRMARK_FIG):]
        jd['pages'][pn] = new; changed.append((jd['id'], pn + 1))
json.dump(D, open(JS, 'w'))
print('rebuilt', len(changed), 'pages:', changed)
