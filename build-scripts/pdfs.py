import sys, os, re, json, subprocess, shutil, glob
SRC, OUT, APP = sys.argv[1:4]
meta = {
 'Module 1': ('notes', [1], 'Module 01 notes: What Is Ore?'),
 'Module 2': ('notes', [2], 'Module 02 notes: Project Context, Mapping, and Exploration'),
 'Module 3': ('notes', [3], 'Module 03 notes: Engineering Studies, Bias, and Geostatistical Foundations'),
 'Module 4': ('notes', [4], 'Module 04 notes: Bre-X: Fraud, Detection Failure, and Professional Judgment'),
 'Module 5': ('notes', [5], 'Module 05 notes: Mining Disclosure Rules, Reporting, and Professional Responsibility'),
 'Module 6': ('notes', [6], 'Module 06 notes: Compositing, Tonnage, and Block Models'),
 'Module 7': ('notes', [7], 'Module 07 notes: Descriptive Statistics and Linear Relationships'),
 'Module 8': ('notes', [8], 'Module 08 notes: Inferential Statistics and Confidence Intervals'),
 'Module 9': ('notes', [9], 'Module 09 notes: Grade–Tonnage Relationships and Skewed Data'),
 'Module 10': ('notes', [10], 'Module 10 notes: From Statistics to Spatial Thinking'),
 'Module 11': ('notes', [11], 'Module 11 notes: Variograms and Kriging'),
 'Module 12': ('notes', [12], 'Module 12 notes: Kriging and Optimal Estimation'),
 'Module 13': ('notes', [13], 'Module 13 notes: Conditional Bias, Resource Classification, and Reporting'),
 'Lab 1': ('labdoc', [0], 'Lab 1 instructions: Data Familiarization'),
 'Lab 2': ('labdoc', [0,2], 'Lab 2 instructions: Interpreting Raven Ridge'),
 'Lab 3': ('labdoc', [0,2], 'Lab 3 instructions: Can You Trust the Model?'),
 'Lab 4': ('labdoc', [0,4,5], 'Lab 4 instructions: Validation and Verification'),
 'Lab 5': ('labdoc', [0,2], 'Lab 5 instructions: Defending a Geological Model'),
 'Lab 6': ('labdoc', [0,6], 'Lab 6 instructions: Compositing'),
 'Lab 7': ('labdoc', [0,6], 'Lab 7 instructions: Block Modeling'),
 'Lab 8': ('labdoc', [0,6,10], 'Lab 8 instructions: Grade Estimation (IDS)'),
 'Lab 9': ('labdoc', [0,7,9,11], 'Lab 9 instructions: Resource Model Statistics and Variograms'),
 'Lab 10': ('labdoc', [0,12], 'Lab 10 instructions: Kriging'),
 'Lab 11': ('labdoc', [0,13], 'Lab 11 instructions: Classification and Reporting'),
 '1998326_o20x_Lawrence': ('reading', [4,5], 'Reading: Lawrence (Bre-X / disclosure)'),
 'Drill Program Design Challenge_Prompt': ('activity', [2,13], 'Activity: Drill Program Design Challenge (Black Canyon)'),
 'Qualified Person Review Board Prompt-1': ('activity', [5,13], 'Activity: Qualified Person Review Board (Eagle Mountain)'),
 'Rickard_Salting': ('reading', [4], 'Reading: Rickard, Salting (scanned; text by OCR)'),
 'RPMGlobal Perspectives - 146 - 2023 - An Update on Minimum Engineering Study Requirements': ('reading', [3], 'Reading: RPMGlobal, Minimum Engineering Study Requirements (2023)'),
 'Silver Peak Resource Estimate Review': ('activity', [12,13], 'Activity: Silver Peak Resource Estimate Review'),
 'Silver Peak Worksheet': ('activity', [12,13], 'Activity: Silver Peak Worksheet'),
 'SME-Code-of-Ethics-2024': ('reading', [4,5], 'Reading: SME Code of Ethics (2024)'),
 'jorc_code2012': ('guide', [1,5,13], 'Reporting code: JORC Code 2012 (Australasia)'),
 'cim-definition-standards_2014': ('guide', [1,5,13], 'Reporting code: CIM Definition Standards 2014 (Canada)'),
 'smeguidereporting_updatedmay2021': ('guide', [1,5,13], 'Reporting code: SME Guide 2017 (May 2021 update, USA)'),
 'Stinnett_MiningScams': ('reading', [4], 'Reading: Stinnett, Mining Scams'),
}
docs = []
OCR = json.load(open('build_ocr.json')) if os.path.exists('build_ocr.json') else {}
OCRMARK_FULL = '[Scanned page: text below was read by OCR and may contain errors]'
OCRMARK_FIG = '[Text read from figures/screenshots on this page by OCR]'
VOCAB = set(w.strip().lower() for w in open('/usr/share/dict/words') if len(w.strip()) >= 2) if os.path.exists('/usr/share/dict/words') else set()
def goodline(l):
    toks = re.findall(r'[A-Za-z]+|\d[\d.,]*', l)
    if len(toks) < 2: return False
    good = sum(1 for t in toks if t[0].isdigit() or (t.lower() in VOCAB and (len(t) >= 3 or t.isupper())))
    return good / len(toks) >= 0.7 and re.search(r'[A-Za-z]{3,}', l)
for f in sorted(glob.glob(os.path.join(SRC, '*.pdf'))):
    base = os.path.basename(f)[:-4]
    kind, mods, title = meta.get(base, ('reading', [], base))
    safe = re.sub(r'[^A-Za-z0-9._-]+', '_', base) + '.pdf'
    shutil.copy(f, os.path.join(APP, 'files/pdf', safe))
    n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', f], capture_output=True, text=True).stdout).group(1))
    pages = []
    for p in range(1, n+1):
        t = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), f, '-'], capture_output=True, text=True).stdout
        t = re.sub(r'[ \t]+', ' ', t)
        t = re.sub(r'\n\s*\n+', '\n\n', t).strip()
        pages.append(t)
    o = OCR.get(base, {})
    for k, v in o.items():
        i = int(k) - 1
        if v['mode'] == 'full' and len(v['text']) > len(pages[i]):
            paras = [re.sub(r'-\n(?=[a-z])', '', para).replace('\n', ' ') for para in re.split(r'\n\s*\n', v['text'])]
            pages[i] = OCRMARK_FULL + '\n' + '\n\n'.join(p_.strip() for p_ in paras if p_.strip())
        elif v['mode'] == 'fig':
            lines = [l for l in v['text'].splitlines() if goodline(l)]
            if lines: pages[i] = pages[i] + '\n\n' + OCRMARK_FIG + '\n' + '\n'.join(lines)
    sid = re.sub(r'[^a-z0-9]+', '', base.lower())[:24]
    docs.append({'id': 'pdf_' + sid, 'kind': kind, 'mods': mods, 'title': title, 'file': 'files/pdf/' + safe, 'pages': pages})
    print(kind, n, title, sum(len(x) for x in pages))
# Jupyter notebooks (Boris's own Python work)
NBNOTE = 'Check before reusing: in the Module 08 section, se = s / len(sampleGrades) divides by n instead of the square root of n. The correct SE is 0.03362 / sqrt(5) = 0.01503. The scipy confidence-interval cell after it is correct (0.3823 to 0.4657), and the Exam 2 section uses s / n**0.5 correctly.'
for f in sorted(glob.glob(os.path.join(SRC, '*.ipynb'))):
    nb = json.load(open(f))
    cells = nb.get('cells', [])
    if not any(''.join(c.get('source', [])).strip() for c in cells): continue  # empty notebook
    os.makedirs(os.path.join(APP, 'files/notebook'), exist_ok=True)
    shutil.copy(f, os.path.join(APP, 'files/notebook', os.path.basename(f)))
    pages, cur, heads = [], [], []
    for c in cells:
        src = ''.join(c.get('source', []))
        if c['cell_type'] == 'markdown':
            if src.lstrip().startswith('#') and cur:
                pages.append('\n'.join(cur).strip()); cur = []
            cur.append(src.strip())
        elif src.strip():
            cur.append('>>> ' + src.strip().replace('\n', '\n... '))
            for o in c.get('outputs', []):
                t = ''.join(o.get('text', '')) or ''.join(o.get('data', {}).get('text/plain', ''))
                if t.strip(): cur.append('Out: ' + t.strip())
    if cur: pages.append('\n'.join(cur).strip())
    base = os.path.basename(f)[:-6]
    docs.append({'id': 'nb_' + re.sub(r'[^a-z0-9]+', '', base.lower()), 'kind': 'notebook', 'mods': [6, 8, 12], 'mono': True,
                 'note': NBNOTE, 'title': 'Student Python notebook: ' + os.path.basename(f), 'file': 'files/notebook/' + os.path.basename(f), 'pages': pages})
    print('notebook', len(pages))
json.dump(docs, open(OUT, 'w'), ensure_ascii=False)
