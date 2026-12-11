"""Dump the student's own written work (answers, feedback, posts, submitted doc) to ai/student_src.json for rewording."""
import json, re, html
items = json.load(open('build_items.json'))
def h2t(a):
    k = [0]
    def img(m): k[0] += 1; return f' [img{k[0]}] '
    a = re.sub(r'<img[^>]*>', img, a)
    a = re.sub(r'<li[^>]*>', '\n- ', a); a = re.sub(r'</(p|div|ul|ol|li)>|<br\s*/?>', '\n', a)
    a = html.unescape(re.sub(r'<[^>]+>', '', a))
    a = re.sub(r'[ \t]+', ' ', a); a = re.sub(r'\n\s*\n+', '\n\n', a)
    return '\n'.join(l.strip() for l in a.split('\n')).strip()
out = []
for it in items:
    for q in it.get('questions', []):
        qid = f"{it['id']}-q{q['n']}"
        if q.get('answer'): out.append({'k': 'ans', 'id': qid, 'pts': q['pts'], 'prompt': q['promptText'][:160], 't': h2t(q['answer'])})
        if q.get('feedback'): out.append({'k': 'fb', 'id': qid, 't': q['feedback']})
    for i, p in enumerate(it.get('posts') or []):
        if p['author'] == 'Bradyn Bath': out.append({'k': 'post', 'id': f"{it['id']}#{i}", 't': p['text']})
    if it.get('docText'): out.append({'k': 'doc', 'id': it['id'], 't': it['docText']})
json.dump(out, open('ai/student_src.json', 'w'), ensure_ascii=False, indent=0)
print(len(out))
