import json, re, sys
items = json.load(open('build_items.json'))
pdfs = json.load(open('build_pdfs.json'))
TOPICS = {
 0: 'Raven Ridge database, validation and Vulcan labs',
 1: 'Ore, resources and reserves',
 2: 'Project context, mapping and drilling',
 3: 'Engineering studies (PEA/PFS/FS) and bias',
 4: 'Bre-X, fraud and professional ethics',
 5: 'Disclosure rules, QP, NI 43-101 / S-K 1300',
 6: 'Compositing, density, block models, IDW',
 7: 'Descriptive statistics and regression',
 8: 'Inferential statistics and confidence intervals',
 9: 'Grade-tonnage curves, normal vs lognormal',
 10: 'Spatial thinking and anisotropy',
 11: 'Variograms',
 12: 'Kriging (SK / OK) vs inverse distance',
 13: 'Conditional bias, classification and reporting',
}
KW = [
 (0, r'\b(database|collar|survey table|assay table|geology table|validation|vulcan|raven ridge|drillholes are included|header table|block explain|block inquiry|lithology codes)\b'),
 (1, r'\b(resource classes|reserve classes|ore\b|modifying factor|inferred|indicated|measured|proven|probable|reserve|define exploration|define development|define production)'),
 (2, r'\b(context|mine map|drill lines|drilling density|land cover|drainage|county|remote)'),
 (3, r'\b(pea|pfs|feasibility|engineering stud|capital cost|preliminary economic)'),
 (4, r'\b(bre.?x|salting|fraud|sme code|ethic|reasonable professional)'),
 (5, r'\b(disclosure|43.?101|s.?k 1300|qualified person|\bqp\b|equivalent|press release|transparency|three .es)'),
 (6, r'\b(composit|density|tonnage of a single block|block model|sub.?block|inverse distance|\bids\b|topography boundar|boundaries? (to|in) a block|priorit|block size|volume of a single block|contained copper|recoverable copper|total tonnage)'),
 (7, r'\b(correlation|regression|r\s?2|coefficient of determination|stdev|standard deviation|median|residual|variability)'),
 (8, r'\b(confidence interval|standard error|t-distribution|margin of error|sample size|population mean|95%)'),
 (9, r'\b(grade.?tonnage|cutoff|cut-off|lognormal|normal model)'),
 (10, r'\b(spatially related|anisotrop|global mean|nearby samples|redundant samples)'),
 (11, r'\b(variogram|nugget|sill|semi.?variance)'),
 (12, r'\b(kriging|krig)'),
 (13, r'\b(classif|conditional bias|smooth|reporting|centroid|proportional|support effect)'),
]
DEFAULT = {
 'quiz': lambda n: [n],
 'lab': lambda n: {1:[0],6:[6],7:[6],8:[6,10],9:[7,11],10:[12],11:[13]}.get(n,[0]),
 'exam': lambda n: [],
 'discussion': lambda n: [0,2] if n in (2,3) else ([0,5] if n==4 else [0,2]),
}
def tags_for(text, base):
    t = set(base)
    low = text.lower()
    for k, rx in KW:
        if re.search(rx, low):
            t.add(k)
    return sorted(t)

def strip(h):
    return re.sub(r'\s+',' ', re.sub(r'<[^>]+>',' ', h or '')).strip()

for it in items:
    base = DEFAULT[it['kind']](it['num'])
    if it['kind'] == 'quiz' and it['num'] == 13: base = [1]  # commodity value quiz
    it['mods'] = base[:] if base else []
    prev_stim = ''; prev_title = ''
    for q in it.get('questions', []):
        if q['stim'] and q['stim'] == prev_stim and not q['stimTitle']:
            q['stimTitle'] = prev_title
        prev_stim = q['stim'] or prev_stim
        prev_title = q['stimTitle'] or prev_title
        txt = ' '.join([q['stimTitle'], strip(q['stim']), q['promptText'], q.get('answerText',''), ' '.join(o['t'] for o in q.get('options',[]))])
        if it['kind'] == 'exam' or it['kind'] == 'lab':
            q['t'] = tags_for(txt, base if it['kind']=='lab' else [])
            if not q['t']: q['t'] = [0] if it['kind']=='lab' else []
        else:
            q['t'] = sorted(set(base) | set(tags_for(q['promptText'] + ' ' + q['stimTitle'], [])) & set(base + [base[0]])) if base else []
        q['id'] = f"{it['id']}-q{q['n']}"
    if it['kind'] == 'exam':
        it['mods'] = sorted({t for q in it['questions'] for t in q['t']})
# Shared copy: reworded student work + anonymized names (scripts/generalize.py). Set MGEN_PRIVATE=1 for an original-text build.
if not __import__('os').environ.get('MGEN_PRIVATE'):
    import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__))); import generalize; items = generalize.apply(items)
DB = {'topics': TOPICS, 'items': items, 'docs': pdfs}
# Symbol/Wingdings fonts in some PDFs extract as private-use characters (U+F0xx). Map them to real ones.
PUA = {0xF0B7: '\u2022', 0xF0A7: '\u25aa', 0xF076: '\u2756', 0xF0D8: '\u27a2', 0xF0E0: '\u2192', 0xF0FC: '\u2713', 0xF06E: '\u25a0', 0xF071: '\u25a1', 0xF0A8: '\u25cb'}
def fixpua(t):
    def m(c):
        o = ord(c)
        if o in PUA: return PUA[o]
        if 0xF020 <= o <= 0xF07E: return chr(o - 0xF000)
        if 0xE000 <= o <= 0xF8FF: return '\u2022'
        return c
    return ''.join(m(c) for c in t) if any(0xE000 <= ord(c) <= 0xF8FF for c in t) else t
def fixall(x):
    if isinstance(x, str): return fixpua(x)
    if isinstance(x, list): return [fixall(v) for v in x]
    if isinstance(x, dict): return {k: fixall(v) for k, v in x.items()}
    return x
DB = fixall(DB)
# Page text clean-up: dropped ligatures, math-italic letters, stray bullet-only lines
import unicodedata
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import ligscan
LIGFIX = ligscan.find([p for d in DB['docs'] for p in d['pages']])
BUL = '\u2022\u25aa\u25ab\u25e6\u00b7\u2013\u2756\u27a2\u25a0\u25a1\u25cb'
def mathplain(t):
    return re.sub('[\U0001D400-\U0001D7FF\u210e\ufb00-\ufb06]', lambda m: unicodedata.normalize('NFKC', m.group(0)), t).replace('\u0131', 'i')
def bullets(t):
    lines = t.split('\n'); out = []; i = 0
    while i < len(lines):
        l = lines[i]; st = l.strip()
        if st and all(c in BUL or c.isspace() for c in st):
            nxt = lines[i + 1] if i + 1 < len(lines) else ''
            ns = nxt.strip()
            if ns and not all(c in BUL or c.isspace() for c in ns):
                out.append(st[0] + ' ' + ns); i += 2; continue
            i += 1; continue
        out.append(l); i += 1
    return re.sub('\n{3,}', '\n\n', '\n'.join(out))
for d in DB['docs']:
    d['pages'] = [bullets(mathplain(ligscan.apply(p, LIGFIX))) for p in d['pages']]
for _ in range(3):  # a second pass catches splits that only show up after clean-up
    more = ligscan.find([p for d in DB['docs'] for p in d['pages']])
    if not more: break
    LIGFIX.update(more)
    for d in DB['docs']: d['pages'] = [ligscan.apply(p, more) for p in d['pages']]
print('ligature fixes:', len(LIGFIX))
s = json.dumps(DB, ensure_ascii=False, separators=(',',':'))
open('app/data.js','w').write('window.DB=' + s + ';\n')
print(len(s))
for it in items:
    if it['kind']=='exam':
        for q in it['questions']: print(it['id'], q['n'], q['t'], q['promptText'][:60])
