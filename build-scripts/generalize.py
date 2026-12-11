"""Generalize the student's graded work for sharing (Boris, 2026-12-11):
- the student's answers, submitted document, discussion posts and grader feedback are replaced by lightly
  reworded versions written by AI (ai/general_*.py, keyed by index in ai/student_src.json) and flagged
  (gen / fbgen / docgen / post.gen) so the app shows a 'Generalized (AI)' tag on them;
- names: the student becomes 'Student', classmates become 'Classmate 1..n' (authors and mentions in post text).
Scores are kept unchanged. Original text stays in build_items.json (source), not in the shipped app."""
import json, re, glob, runpy, html as H, os
OWN = 'Bradyn Bath'
def load():
    base = os.path.dirname(os.path.abspath(__file__)) + '/../ai/'
    S = json.load(open(base + 'student_src.json')); R = {}
    for f in sorted(glob.glob(base + 'general_*.py')): R.update(runpy.run_path(f)['R'])
    return {(s['k'], s['id']): R[i] for i, s in enumerate(S) if i in R}
def to_html(t, imgs):
    out = []
    for para in re.split(r'\n\s*\n', t.strip()):
        L = [l for l in para.split('\n') if l.strip()]
        if L and all(l.startswith('- ') for l in L):
            out.append('<ul>' + ''.join(f'<li>{H.escape(l[2:])}</li>' for l in L) + '</ul>')
        else:
            out.append('<p>' + '<br>'.join(H.escape(l) for l in L) + '</p>')
    s = ''.join(out)
    return re.sub(r'\[img(\d+)\]', lambda m: imgs[int(m.group(1)) - 1] if int(m.group(1)) <= len(imgs) else '', s)
def plain(t): return re.sub(r'\s*\[img\d+\]\s*', ' ', t).strip()
def apply(items):
    G = load(); n = 0
    for it in items:
        for q in it.get('questions', []):
            qid = f"{it['id']}-q{q['n']}"
            if ('ans', qid) in G and q.get('answer'):
                imgs = re.findall(r'<img[^>]*>', q['answer'])
                q['answer'] = to_html(G[('ans', qid)], imgs); q['answerText'] = plain(G[('ans', qid)]); q['gen'] = 1; n += 1
            if ('fb', qid) in G and q.get('feedback'):
                q['feedback'] = G[('fb', qid)]; q['fbgen'] = 1; n += 1
        if ('doc', it['id']) in G and it.get('docText'):
            it['docText'] = G[('doc', it['id'])]; it['docgen'] = 1; n += 1
    # names
    authors = []
    for it in items:
        for p in it.get('posts') or []:
            if p['author'] not in authors: authors.append(p['author'])
    label = {}; k = 0
    for a in authors:
        if a == OWN: label[a] = 'Student'
        else: k += 1; label[a] = f'Classmate {k}'
    pats = []
    for a, l in label.items():
        pats.append((re.compile(r'\b' + re.escape(a) + r'\b', re.I), l))
    for a, l in label.items():
        first = a.split()[0]
        if len(first) >= 3: pats.append((re.compile(r'\b' + re.escape(first) + r'\b(?!\s+\w+\s*(?:Mine|Mountain|Ridge))', re.I), l))
    def scrub(s):
        for rx, l in pats: s = rx.sub(l, s)
        return s
    for it in items:
        for i, p in enumerate(it.get('posts') or []):
            own = p['author'] == OWN
            if own and ('post', f"{it['id']}#{i}") in G:
                imgs = re.findall(r'<img[^>]*>', p.get('html', ''))
                t = G[('post', f"{it['id']}#{i}")]
                p['text'] = t; p['html'] = to_html(t, []) + ''.join(f'<p>{x}</p>' for x in imgs); p['gen'] = 1; n += 1
            p['author'] = label[p['author']]
            if own: p['own'] = 1
            p['text'] = scrub(p.get('text', '')); p['html'] = scrub(p.get('html', ''))
            if p.get('ocr'): p['ocr'] = scrub(p['ocr'])
    print('generalized:', n, 'authors anonymized:', len(label))
    return items
