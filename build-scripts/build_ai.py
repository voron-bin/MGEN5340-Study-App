"""Build app/ai.js from ai/questions.json + ai/answers_*.py (AI-written answers to the instructor's example questions)."""
import json, glob, hashlib, runpy, sys
Q = json.load(open('ai/questions.json'))
A, EXTRA = {}, []
for f in sorted(glob.glob('ai/answers_*.py')):
    ns = runpy.run_path(f); A.update(ns.get('A', {})); EXTRA += ns.get('EXTRA', [])
out = []
for n, v in sorted(A.items()):
    q = Q[n]; qt, a = v if isinstance(v, tuple) else (q['q'], v)
    out.append({'doc': q['doc'], 'page': q['page'], 'line': q['line'], 'q': qt, 'a': a})
for doc, page, anchor, qt, a in EXTRA:
    out.append({'doc': doc, 'page': page, 'line': anchor, 'q': qt, 'a': a, 'h': 1})
for o in out: o['id'] = hashlib.sha1((o['doc'] + '|' + o['q']).encode()).hexdigest()[:8]
assert len({o['id'] for o in out}) == len(out)
skipped = [n for n in range(len(Q)) if n not in A]
print('answers', len(out), 'skipped', skipped)
open('app/ai.js', 'w').write('// AI-written answers (Claude) to example questions in the course notes, labs and activities. Not from the instructor.\nwindow.AI=' + json.dumps({'model': 'Claude (Anthropic)', 'date': '2026-12-11', 'items': out}, ensure_ascii=False, separators=(',', ':')) + ';\n')
