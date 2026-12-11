# OCR every image attached to questions and discussion posts; adds 'ocr' fields to build_items.json
import json, os, re, subprocess, sys, hashlib
from concurrent.futures import ThreadPoolExecutor
APP = sys.argv[1]
items = json.load(open('build_items.json'))
CACHE = 'build_imgocr_cache.json'
cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
def srcs(h): return [os.path.join(APP, s) for s in re.findall(r'src="(files/img/[^"]+)"', h or '')]
VOCAB = set(w.strip().lower() for w in open('/usr/share/dict/words') if len(w.strip()) >= 2)
VOCAB |= set(w.lower() for w in re.findall(r'[A-Za-z]{3,}', open('build_pdfs.json').read()))
VOCAB |= {'drillhole','vulcan','alt','smk','rd','rdx','lith','bef','bmf','ids','ok','sk','sd','dh','xyz','lab','grade','tonnage'}
def tokscore(l):
    toks = re.findall(r'[A-Za-z]+|\d[\d.,]*', l)
    if not toks: return 0, 0
    good = sum(1 for t in toks if t[0].isdigit() or (len(t) >= 2 and t.lower() in VOCAB and (len(t) >= 4 or t.isupper() or t.lower() in VOCAB)))
    return good, len(toks)
def clean(t):
    out = []; G = N = 0
    for line in t.splitlines():
        l = re.sub(r'\s+', ' ', line).strip()
        if len(l) < 3: continue
        g, n = tokscore(l); G += g; N += n
        if n and g / n >= 0.6 and re.search(r'[A-Za-z]{3,}|\d\.\d|\d{2,}', l):
            out.append(l)
    if N == 0 or G / N < 0.45 or len(out) == 0: return ''
    return '\n'.join(out)
def ocr(path):
    k = hashlib.md5(open(path,'rb').read()).hexdigest()
    if k in cache: return k, clean(cache[k])
    # upscale small screenshots for better accuracy
    tmp = '/tmp/ocr_' + k + '.png'
    subprocess.run(['convert', path, '-resize', '200%', '-colorspace', 'Gray', tmp], capture_output=True)
    src = tmp if os.path.exists(tmp) else path
    t = subprocess.run(['tesseract', src, '-', '--psm', '11'], capture_output=True, text=True, env={**os.environ, 'OMP_THREAD_LIMIT':'1'}).stdout
    if os.path.exists(tmp): os.remove(tmp)
    return k, t
targets = []  # (obj, [paths])
for it in items:
    for q in it.get('questions', []):
        targets.append((q, srcs(q.get('prompt')) + srcs(q.get('answer'))))
        targets.append(({'_stim_of': q}, srcs(q.get('stim'))))
    if it.get('prompt'): targets.append((it, srcs(it['prompt'])))
    for p in it.get('posts', []):
        targets.append((p, srcs(p.get('html')) + p.pop('srcimgs', [])))
allp = sorted({p for _, ps in targets for p in ps if os.path.exists(p)})
print(len(allp), 'images')
res = {}
with ThreadPoolExecutor(4) as ex:
    for p, (k, t) in zip(allp, ex.map(ocr, allp)):
        cache[k] = t; res[p] = clean(t)
json.dump(cache, open(CACHE, 'w'))
n = 0
for obj, ps in targets:
    t = '\n'.join(res[p] for p in ps if res.get(p))
    if t.strip():
        if '_stim_of' in obj: obj['_stim_of']['ocrStim'] = t
        else: obj['ocr'] = t
        n += 1
json.dump(items, open('build_items.json', 'w'), indent=1, ensure_ascii=False)
print(n, 'objects got OCR text')
