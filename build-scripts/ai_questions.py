"""Collect the instructor's example/reflection questions (lines ending in '?') from notes, lab and activity PDFs.
Writes ai/questions.json: [{id, doc, page, sec, q, ctx}]. id is stable: doc + normalized question text."""
import json, re, hashlib, sys
docs = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'build_pdfs.json'))
def norm(s): return re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()
out = []; seen = set()
for x in docs:
    if x['kind'] not in ('notes', 'labdoc', 'activity'): continue
    sec = ''
    for i, p in enumerate(x['pages']):
        L = p.split('\n')
        for j, l in enumerate(L):
            s = l.strip()
            m = re.match(r'(#{1,4}) (.*)', s)
            if m: sec = m.group(2); continue
            if not (s.endswith('?') and len(s) > 8): continue
            q = s; k = j
            # join wrapped lines: previous line not ending a sentence, and not a heading or bullet
            while k > 0 and L[k-1].strip() and not re.search(r'[.?:!)]$', L[k-1].strip()) and not L[k-1].lstrip().startswith(('#', '•', '▪')) and (q[0].islower() or len(q) < 60):
                k -= 1; q = L[k].strip() + ' ' + q
            q = re.sub(r'^\d+\.\s*', '', re.sub(r'^[•▪◦·-]\s*', '', q)).strip()
            if len(q) < 12: continue
            key = x['id'] + '|' + norm(q)
            if key in seen: continue
            seen.add(key)
            ctx = [c.strip() for c in L[max(0, k-6):k] if c.strip() and not c.strip().startswith('#')][-4:]
            out.append({'id': hashlib.sha1(key.encode()).hexdigest()[:10], 'doc': x['id'], 'title': x['title'], 'page': i + 1, 'sec': sec, 'q': q, 'line': s, 'ctx': ctx})
json.dump(out, open('ai/questions.json', 'w'), ensure_ascii=False, indent=0)
print(len(out))
