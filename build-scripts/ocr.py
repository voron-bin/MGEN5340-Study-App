# OCR pass: full-page OCR for scanned pages, figure-text OCR for pages with images.
import sys, os, re, json, subprocess, glob
from concurrent.futures import ThreadPoolExecutor
SRC, OUT, TMP = sys.argv[1:4]
def words(s): return set(w.lower() for w in re.findall(r'[A-Za-z]{3,}', s))
jobs = []
for f in sorted(glob.glob(os.path.join(SRC, '*.pdf'))):
    base = os.path.basename(f)[:-4]
    n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', f], capture_output=True, text=True).stdout).group(1))
    lst = subprocess.run(['pdfimages', '-list', f], capture_output=True, text=True).stdout.splitlines()[2:]
    imgpages = {}
    for l in lst:
        c = l.split()
        try:
            pg, w, h = int(c[0]), int(c[3]), int(c[4])
        except: continue
        if w * h >= 40000: imgpages[pg] = 1
    for p in range(1, n + 1):
        t = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), f, '-'], capture_output=True, text=True).stdout
        if len(t.strip()) < 200: jobs.append((base, f, p, 'full', t))
        elif p in imgpages: jobs.append((base, f, p, 'fig', t))
def run(j):
    base, f, p, mode, t = j
    stem = os.path.join(TMP, re.sub(r'[^A-Za-z0-9]+', '_', base) + f'_{p}')
    subprocess.run(['pdftoppm', '-r', '250', '-f', str(p), '-l', str(p), '-singlefile', '-gray', '-png', f, stem], check=True)
    o = subprocess.run(['tesseract', stem + '.png', '-', '--psm', '3'], capture_output=True, text=True).stdout
    os.remove(stem + '.png')
    o = re.sub(r'[ \t]+', ' ', o)
    if mode == 'full':
        return base, p, mode, re.sub(r'\n\s*\n+', '\n\n', o).strip()
    have = words(t)
    keep = []
    for line in o.splitlines():
        ws = re.findall(r'[A-Za-z]{3,}', line)
        if len(ws) < 1 or len(line.strip()) < 4: continue
        new = [w for w in ws if w.lower() not in have]
        if len(new) >= max(1, 0.6 * len(ws)): keep.append(line.strip())
    return base, p, mode, '\n'.join(keep)
res = {}
with ThreadPoolExecutor(4) as ex:
    for base, p, mode, txt in ex.map(run, jobs):
        res.setdefault(base, {})[str(p)] = {'mode': mode, 'text': txt}
        print(mode, base, p, len(txt), flush=True)
json.dump(res, open(OUT, 'w'), ensure_ascii=False, indent=0)
