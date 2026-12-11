"""Find words split by ligatures the PDF text layer dropped (e.g. Calibri "ti": "con nuity" -> "continuity").
Used by build_data.py; run directly to list fixes: python3 ligscan.py app/data.js"""
import json, re, collections, sys
words = set(w.strip().lower() for w in open('/usr/share/dict/words') if w.strip().isalpha())
LIGS = ['ti', 'tt', 'ft', 'fi', 'fl', 'ff', 'ffi', 'ffl']
COMMON = set('a an the to in on of or and men is it as at be by we he me my no so up us do go if all any are can for has her his its not one our out she was who you'.split())
PAIR = re.compile(r'(?=\b([A-Za-z]+)[  ]([a-z]+)\b)')
def find(pages):
    corpus = collections.Counter(); bigr = collections.Counter()
    for p in pages:
        corpus.update(w.lower() for w in re.findall(r'[A-Za-z]+', p))
        for m in PAIR.finditer(p): bigr[(m.group(1), m.group(2))] += 1
    fixes = {}
    for (a, b), n in bigr.items():
        aw, bw = a.lower() in words, b.lower() in words
        for L in LIGS:
            w = (a + L + b).lower()
            if len(w) < 5: continue
            if not (corpus[w] >= 1 or w in words): continue
            if aw and bw and not (len(a) <= 3 and a.lower() not in COMMON and corpus[w] >= 3) and (corpus[a.lower()] > n or corpus[w] == 0): continue  # real word pair, e.g. "men on"
            fixes[a + ' ' + b] = a + L + b; break
    return fixes
def apply(text, fixes):
    if not fixes: return text
    for k, v in fixes.items():
        a, b = k.split(' ')
        text = re.sub(r'\b' + re.escape(a) + '[ \u00a0]' + re.escape(b) + r'\b', v, text)
    return text
if __name__ == '__main__':
    s = open(sys.argv[1], encoding='utf-8').read(); j = json.loads(s[s.index('{'):s.rindex('}') + 1])
    f = find([p for d in j['docs'] for p in d['pages']])
    for k, v in sorted(f.items()): print(repr(k), '->', v)
    print(len(f))
