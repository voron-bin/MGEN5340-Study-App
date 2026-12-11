# Builds semx.js: general-English word -> closest course terms, using static word embeddings
# (model2vec potion-base-8M) at build time only. Run after exporting vocab.json from the app.
import json, os, re, numpy as np, sys
from model2vec import StaticModel
from wordfreq import top_n_list
V = json.load(open('vocab.json')); N = V['N']
STOP = set(open('stop.txt').read().split())
targets = []
for s, e in V['stems'].items():
    if e['df'] < 2 or e['df'] > 0.4 * N or not re.fullmatch(r'[a-z]{3,}', s): continue
    raws = sorted([r for r in e['raw'] if re.fullmatch(r'[a-z]{3,}', r) and r not in STOP], key=len)[:3]
    if raws: targets.append((s, raws))
corpus_raw = {r for s, e in V['stems'].items() for r in e['raw']}
m = StaticModel.from_pretrained('minishlab/potion-base-8M')
def enc(ws):
    x = m.encode(ws); return x / (np.linalg.norm(x, axis=1, keepdims=True) + 1e-9)
T = np.stack([enc(r).mean(0) for _, r in targets]); T /= np.linalg.norm(T, axis=1, keepdims=True)
src = [w for w in top_n_list('en', 25000) if re.fullmatch(r'[a-z]{3,}', w) and w not in STOP]
src = list(dict.fromkeys(src + sorted(r for r in corpus_raw if re.fullmatch(r'[a-z]{3,}', r) and r not in STOP)))
S = enc(src) @ T.T
tstem = [s for s, _ in targets]; traw = [set(r) for _, r in targets]
out = []
for i, w in enumerate(src):
    row = S[i]; idx = np.argsort(-row)[:6]
    thr = 0.47 if w in corpus_raw else 0.42
    def morph(st):
        cp = len(os.path.commonprefix([w, st]))
        return cp >= min(len(st), 5) or cp >= len(st) - 1
    keep = [(tstem[j], int(round(row[j] * 100))) for j in idx if row[j] >= thr and w not in traw[j] and not morph(tstem[j])][:3]
    if keep: out.append(w + ':' + ';'.join(f'{s},{v}' for s, v in keep))
js = '// General-English word -> closest course terms (stem,similarity%). Built with model2vec potion-base-8M static embeddings; see build-scripts/semx.\nwindow.SEMX = ' + json.dumps('|'.join(out)) + ';\n'
open('/home/user/work/app/semx.js', 'w').write(js)
print(len(targets), 'targets;', len(src), 'source words;', len(out), 'mapped;', len(js), 'bytes')
d = dict(l.split(':', 1) for l in out)
for w in ['sure', 'confident', 'money', 'worth', 'fake', 'cheat', 'guess', 'predict', 'average', 'mistake', 'spread', 'nearby', 'similar', 'profit', 'law', 'calling', 'dig', 'rock']:
    print(w, d.get(w))
