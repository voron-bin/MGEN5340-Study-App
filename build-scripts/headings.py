"""Mark section headings in PDF page text, using font size (or the PDF's own outline when it has one).

Usage: python3 headings.py build_pdfs.json app/files/pdf
Run after pdfs.py and mathfix.py, before build_data.py. Idempotent: lines already marked are left alone.
A heading line becomes '# Title' .. '#### Title' (level 1-4). The app renders these as headings and
builds a contents list per document.
"""
import sys, re, json, os, unicodedata, collections
import pymupdf

SRC, PDFDIR = sys.argv[1:3]
docs = json.load(open(SRC))

def key(s):
    s = unicodedata.normalize('NFKC', s).lower().replace('Ɵ', 'ti')
    s = re.sub(r'\\[a-z]+', '', s)  # TeX commands from mathfix
    return re.sub(r'[^a-z0-9]', '', s)

def is_bold(s):
    return bool(s['flags'] & 16) or 'bold' in s['font'].lower()

def lines_of(pdf):
    out = []
    for pn, pg in enumerate(pdf):
        H = pg.rect.height
        for b in pg.get_text('dict')['blocks']:
            for l in b.get('lines', []):
                sp = [s for s in l['spans'] if s['text'].strip()]
                if not sp: continue
                txt = re.sub(r'\s+', ' ', ''.join(s['text'] for s in l['spans'])).strip()
                n = sum(len(s['text'].strip()) for s in sp)
                size = sum(s['size'] * len(s['text'].strip()) for s in sp) / max(n, 1)
                out.append({'p': pn, 't': txt, 'size': size, 'y': l['bbox'][1], 'y1': l['bbox'][3], 'x': l['bbox'][0],
                            'bold': all(is_bold(s) for s in sp), 'edge': l['bbox'][1] < 0.06 * H or l['bbox'][3] > 0.95 * H})
    return out

def by_size(pdf):
    L = lines_of(pdf)
    if not L: return []
    chars = collections.Counter()
    for l in L: chars[round(l['size'] * 2) / 2] += len(l['t'])
    body = chars.most_common(1)[0][0]
    # text that repeats on 3+ pages is a running header/footer
    rep = collections.Counter(key(l['t']) for l in L)
    def ok(l):
        t = l['t']
        if l['size'] < body + 1.0 or l['edge']: return False
        if not (2 <= len(t) <= 110) or len(re.findall(r'[A-Za-z]', t)) < 3: return False
        if rep[key(t)] >= 3 and len(pdf) > 3: return False
        if re.match(r'^(figure|fig\.|table|source)\b', t, re.I): return False
        return True
    C = [l for l in L if ok(l)]
    sizes = sorted({round(l['size'] * 2) / 2 for l in C}, reverse=True)
    # a size class used on many lines per page is body text in a different font, not headings
    cnt = collections.Counter(round(l['size'] * 2) / 2 for l in C)
    sizes = [s for s in sizes if cnt[s] <= max(4, 3 * len(pdf))]
    lev = {s: min(i + 1, 4) for i, s in enumerate(sizes)}
    H = []
    for l in C:
        s = round(l['size'] * 2) / 2
        if s not in lev: continue
        h = {'p': l['p'], 'lvl': lev[s], 'parts': [l['t']], 'y1': l['y1']}
        prev = H[-1] if H else None
        if prev and prev['p'] == h['p'] and prev['lvl'] == h['lvl'] and 0 <= l['y'] - prev['y1'] < l['size'] * 0.8:
            prev['parts'].append(l['t']); prev['y1'] = l['y1']
        else:
            H.append(h)
    return H

def by_toc(pdf):
    H = []
    for lvl, title, page in pdf.get_toc():
        if page < 1 or not title.strip(): continue
        H.append({'p': page - 1, 'lvl': min(lvl, 4), 'parts': [re.sub(r'\s+', ' ', title).strip()]})
    return H

def mark(lines, h, start):
    want = key(' '.join(h['parts']))
    if len(want) < 3: return None
    n = len(h['parts'])
    for i in range(start, len(lines)):
        if lines[i].lstrip().startswith('#'): continue
        for span in ([n, 1] if n > 1 else [1, 2]):
            got = key(' '.join(lines[i:i + span]))
            if got == want or (len(want) >= 12 and got.startswith(want[:12]) and len(got) <= len(want) + 8 and span == 1 and n == 1):
                text = re.sub(r'\s+', ' ', ' '.join(x.strip() for x in lines[i:i + span])).strip()
                lines[i:i + span] = ['#' * h['lvl'] + ' ' + text]
                return i + 1
    return None

tot = 0
for d in docs:
    f = os.path.join(PDFDIR, os.path.basename(d.get('file', '')))
    if not f.endswith('.pdf') or not os.path.exists(f) or d.get('mono'): continue
    pdf = pymupdf.open(f)
    toc = pdf.get_toc()
    # Readings are typeset articles (pull quotes, logos, side bars): font size says little there.
    if len(toc) < 3 and d['kind'] == 'reading': continue
    H = by_toc(pdf) if len(toc) >= 3 else by_size(pdf)
    H = [h for h in H if not re.fullmatch(r'[A-Z]+', ' '.join(h['parts']).strip())]  # lone capitalised words are labels
    used = sorted({h['lvl'] for h in H})
    for h in H: h['lvl'] = used.index(h['lvl']) + 1
    # Deepest level holds nearly all headings (big title fonts above it): treat it as the main section level.
    cl = collections.Counter(h['lvl'] for h in H)
    if H and cl.most_common(1)[0][0] == max(cl) > 2 and len(H) - cl[max(cl)] <= 0.25 * len(H):
        top = max(cl)
        for h in H: h['lvl'] = 2 if h['lvl'] == top else 1
    pages = [p.split('\n') for p in d['pages']]
    ptr = collections.defaultdict(int)
    found = 0
    for h in H:
        if h['p'] >= len(pages): continue
        if pages[h['p']] and pages[h['p']][0].startswith('[Scanned page'): continue
        r = mark(pages[h['p']], h, ptr[h['p']])
        if r is None and len(toc) >= 3 and h['p'] + 1 < len(pages):
            r = mark(pages[h['p'] + 1], h, 0)  # outline entries sometimes point one page early
            if r is not None: found += 1; continue
        if r is not None: ptr[h['p']] = r; found += 1
    d['pages'] = ['\n'.join(p) for p in pages]
    tot += found
    print(f'{os.path.basename(f)[:40]:40s} {"toc" if len(toc) >= 3 else "size"} {found}/{len(H)}')
json.dump(docs, open(SRC, 'w'), ensure_ascii=False)
print('headings marked:', tot)
