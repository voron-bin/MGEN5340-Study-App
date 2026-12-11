import re, sys, os, json, glob, html, shutil, subprocess
from urllib.parse import unquote
from bs4 import BeautifulSoup, NavigableString, Tag

SRC = sys.argv[1]
OUT = sys.argv[2]
APP = sys.argv[3]

ALLOWED = set('p div br strong em b i u sub sup ul ol li table tr td th thead tbody caption img span h1 h2 h3 h4 h5 h6 pre code blockquote a '
              'math mi mo mn mrow msup msub msubsup mfrac msqrt mroot mover munder munderover mtext mspace semantics mtable mtr mtd mstyle mpadded menclose mphantom'.split())
MATH_KEEP_ATTR = {'display','mathvariant','stretchy','fence','separator','lspace','rspace','accent','accentunder','linethickness','columnalign'}

img_map = {}

def clean(node, srcdir, prefix):
    """Return sanitized html string of node's children."""
    node = BeautifulSoup(str(node), 'lxml')
    for t in node(['script','style','svg','button','input','annotation','annotation-xml','noscript']):
        t.decompose()
    for t in node.select('.screenreader-only'):
        t.decompose()
    for t in node.find_all(True):
        if t.name in ('html','body'): continue
        if t.name not in ALLOWED:
            t.unwrap(); continue
        attrs = {}
        if t.name == 'img':
            src = t.get('src','')
            p = os.path.normpath(os.path.join(srcdir, unquote(src)))
            if os.path.exists(p):
                newname = prefix + '_' + os.path.basename(p)
                newname = re.sub(r'[^A-Za-z0-9._-]', '_', newname)
                shutil.copy(p, os.path.join(APP, 'files/img', newname))
                attrs['src'] = 'files/img/' + newname
            else:
                attrs['src'] = ''
                attrs['data-missing'] = os.path.basename(src)
            attrs['alt'] = t.get('alt','')
        elif t.name == 'b' and 'blank' in (t.get('class') or []):
            attrs['class'] = 'blank'
            attrs['data-k'] = t.get('data-k',''); attrs['data-y'] = t.get('data-y','')
        elif t.name in ('td','th'):
            for a in ('colspan','rowspan'):
                if t.get(a): attrs[a] = t[a]
        elif t.name == 'a':
            attrs = {}
            t.unwrap(); continue
        elif t.name.startswith('m') and t.name in ALLOWED:
            attrs = {k:v for k,v in t.attrs.items() if k in MATH_KEEP_ATTR}
        t.attrs = attrs
    body = node.body or node
    s = ''.join(str(c) for c in body.children)
    s = re.sub(r'(<span>)+\s*(</span>)+', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    # collapse empty divs
    s = re.sub(r'<div>\s*</div>', '', s)
    return s

def text_of(node):
    if node is None: return ''
    n = BeautifulSoup(str(node), 'lxml')
    for t in n(['script','style','svg','annotation']): t.decompose()
    return re.sub(r'\s+', ' ', n.get_text(' ')).strip()

def lines_of(node):
    n = BeautifulSoup(str(node), 'lxml')
    for t in n(['script','style','svg','annotation']): t.decompose()
    for br in n.find_all('br'): br.replace_with('\n')
    txt = n.get_text('\n')
    return [l.strip() for l in txt.split('\n') if l.strip()]

def parse_results(path, meta):
    srcdir = os.path.dirname(path)
    soup = BeautifulSoup(open(path, encoding='utf-8').read(), 'lxml')
    for t in soup(['script','style','svg']): t.decompose()
    full = soup.get_text(' ')
    m = re.search(r'([\d.]+) out of ([\d.]+) points', full)
    score = [float(m.group(1)), float(m.group(2))] if m else None
    due = re.search(r'Due Date\s+(.+?)\s+Time Limit', full)
    questions = []
    # ordered walk: collect stimulus blocks and questions in document order
    heads = [h for h in soup.find_all('h3') if h.get_text().strip().startswith('Results for question')]
    for h in heads:
        num = int(re.search(r'(\d+)', h.get_text()).group(1))
        c = h
        while c is not None and not (isinstance(c, Tag) and c.find(attrs={'data-automation':'sdk-item-wrapper'})):
            c = c.parent
        if c is None: continue
        hdr_texts = [x.get_text(strip=True) for x in c.find_all(class_=re.compile('css-whv25t-text'))]
        pts = None; qtype = ''
        for tx in hdr_texts:
            mm = re.match(r'([\d.]+)\s*/\s*([\d.]+)\s*points?', tx)
            if mm and pts is None: pts = [float(mm.group(1)), float(mm.group(2))]
            elif tx and pts is not None and not qtype and not re.match(r'[\d.]+\s*/', tx): qtype = tx
        wrapper = c.find(attrs={'data-automation':'sdk-item-wrapper'})
        prompt_el = wrapper.find(class_='css-1d7l768')
        area = wrapper.find(class_='css-1awl5k')
        # stimulus: find enclosing stimulus container
        stim_title = ''; stim_html = ''
        st = h.find_parent(attrs={'data-testid':'stimulus-item'})
        if st is not None:
            box = st
            # climb to the container holding title
            while box is not None and not box.find(class_='css-1affg1x') and not box.find(class_='css-zsxlz0', recursive=True):
                box = box.parent
            # find the stimulus header region (sibling before stimulus items)
            blk = st
            while blk is not None and not (isinstance(blk, Tag) and blk.find(class_='css-cv3fy0')):
                blk = blk.parent
            if blk is not None:
                cv = blk.find(class_='css-cv3fy0')
                cvc = BeautifulSoup(str(cv), 'lxml')
                t_el = cvc.find(class_='css-1affg1x')
                stim_title = t_el.get_text(' ', strip=True) if t_el else ''
                if t_el: t_el.extract()
                stim_html = clean(cvc, srcdir, meta['id'])
                # put back not needed
        # feedback
        feedback = ''
        ft = c.find(string=re.compile('Feedback from grader'))
        if ft:
            fb_container = ft.parent
            # feedback text is the next user_content after label
            nxt = fb_container.find_next(class_=re.compile('user_content'))
            if nxt is not None and c in nxt.parents:
                feedback = text_of(nxt)
        if prompt_el is not None and qtype.lower() == 'fill in the blank':
            prompt_el = BeautifulSoup(str(prompt_el), 'lxml')
            nblank = 0
            for sn in list(prompt_el.find_all(string=re.compile(r'^\s*(Correct|Incorrect) answer:\s*$'))):
                cur = sn.parent
                if cur is None or cur.find_parent('body') is None: continue
                while cur.parent is not None and cur.parent.name not in ('p','li','td','th','body') and not any(isinstance(ch, NavigableString) and ch.strip() for ch in cur.parent.children):
                    cur = cur.parent
                ls_ = [l.strip() for l in cur.get_text('\n').split('\n') if l.strip()]
                yours = None; corr = None; ok = True
                i_ = 0
                while i_ < len(ls_):
                    l = ls_[i_]
                    if l.startswith('Correct answer:') and i_+1 < len(ls_): yours = ls_[i_+1]; corr = corr or ls_[i_+1]; i_ += 2; continue
                    if l.startswith('Incorrect answer:') and i_+1 < len(ls_): yours = ls_[i_+1]; ok = False; i_ += 2; continue
                    if l.startswith('Correct Answer:') and i_+1 < len(ls_): corr = ls_[i_+1]; i_ += 2; continue
                    i_ += 1
                new = prompt_el.new_tag('b')
                new['class'] = 'blank'
                new['data-k'] = corr or yours or ''
                new['data-y'] = yours or ''
                if ok or not corr or corr == yours:
                    new.string = '[' + (yours or '?') + ']'
                else:
                    new.string = '[you: ' + str(yours) + ' | key: ' + str(corr) + ']'
                cur.replace_with(new)
                nblank += 1
        q = {'src': meta['id'], 'n': num, 'pts': pts, 'type': qtype,
             'stimTitle': stim_title, 'stim': stim_html,
             'prompt': clean(prompt_el, srcdir, meta['id']) if prompt_el else '',
             'promptText': text_of(prompt_el)}
        t = qtype.lower()
        if area is None:
            q['answer'] = ''
        elif t in ('multiple choice','multiple answer','true or false'):
            opts = []
            for inp in area.find_all('input', attrs={'type': re.compile('radio|checkbox')}):
                lab = inp.find_next('label')
                optbox = inp
                while optbox.parent is not None and len(optbox.parent.find_all('input')) == 1:
                    optbox = optbox.parent
                otext = text_of(lab.find(class_='user_content') or lab).replace(', Not Selected','').strip()
                otext = re.sub(r'^(Correct answer:|Incorrect answer:)\s*', '', otext)
                otext = re.sub(r'^Answer,\s*', '', otext)
                boxtext = text_of(optbox)
                selected = inp.has_attr('checked') or inp.get('data-checked') == 'true'
                correct = ('Correct answer:' in boxtext) or ('Missed Option' in boxtext)
                if 'Incorrect answer:' in boxtext and 'Missed Option' not in boxtext:
                    correct = False
                opts.append({'t': otext, 'c': correct, 's': selected})
            if t == 'true or false' and not opts:
                pass
            q['options'] = opts
        elif t == 'essay':
            ans = area.find(class_='css-xk1b0')
            q['answer'] = clean(ans, srcdir, meta['id']) if ans else ''
            q['answerText'] = text_of(ans)
        else:
            ls = lines_of(area)
            # drop feedback section lines
            if 'Feedback' in ls:
                ls = ls[:ls.index('Feedback')]
            q['lines'] = ls
        q['feedback'] = feedback
        # was answer flagged wrong?
        q['missed'] = bool(pts and pts[0] < pts[1])
        questions.append(q)
    return {'score': score, 'due': due.group(1) if due else '', 'questions': questions}

def parse_discussion(path, meta):
    soup = BeautifulSoup(open(path, encoding='utf-8').read(), 'lxml')
    for t in soup(['script','style','svg']): t.decompose()
    srcdir = os.path.splitext(path)[0] + '_files'
    prompt = soup.find(attrs={'data-testid':'discussion-topic-container'})
    prompt_html = ''
    if prompt is not None:
        msg = prompt.find(class_=re.compile('userMessage|user_content'))
        prompt_html = clean(msg or prompt, os.path.dirname(path), meta['id'])
    posts = []
    for e in soup.find_all(attrs={'data-testid':'discussion-entry-container'}):
        a = e.find(attrs={'data-testid':'author_name'})
        m = e.find(class_=re.compile('userMessage|user_content'))
        if not a or not m: continue
        author = a.get_text(strip=True)
        imgs = [os.path.normpath(os.path.join(os.path.dirname(path), unquote(i.get('src')))) for i in m.find_all('img') if i.get('src')] if author != 'Bradyn Bath' else []
        posts.append({'author': author, 'html': clean(m, os.path.dirname(path), meta['id']) if author == 'Bradyn Bath' else '',
                      'text': text_of(m), 'srcimgs': [x for x in imgs if os.path.exists(x)]})
    return {'prompt': prompt_html, 'posts': posts}

def docviewer_text(path):
    soup = BeautifulSoup(open(path, encoding='utf-8').read(), 'lxml')
    for t in soup(['script','style','svg']): t.decompose()
    txt = soup.get_text(' ')
    txt = re.sub(r'\s+', ' ', txt)
    txt = re.sub(r'^.*?Pages\s*', '', txt).replace('Annotations', '').strip()
    return txt

items = []
# --- Canvas quiz results
for res in sorted(glob.glob(os.path.join(SRC, '*_files/results_*.htm'))):
    folder = os.path.basename(os.path.dirname(res))
    title = folder.replace('_files','')
    title = re.sub(r'_ Bradyn Bath$', '', title).replace('_ ', ': ').replace('__', '?')
    m = re.match(r'(Module|Lab|Exam) (\d+)', title)
    kind = {'Module':'quiz','Lab':'lab','Exam':'exam'}[m.group(1)]
    num = int(m.group(2))
    iid = f'{kind}{num:02d}'
    if any(i['id']==iid for i in items):  # duplicate (Lab 01 saved twice)
        continue
    meta = {'id': iid}
    r = parse_results(res, meta)
    items.append({'id': iid, 'kind': kind, 'num': num, 'title': title, **r})

# --- Lab 06 document submission
lab6 = glob.glob(os.path.join(SRC, 'Lab 06*_files/view_*.htm'))
if lab6:
    items.append({'id':'lab06','kind':'lab','num':6,'title':'Lab 06: Defending a Composite Strategy',
                  'docText': docviewer_text(lab6[0]), 'score': None, 'questions': [],
                  'note': 'Only the submitted document text survived. The main Canvas page saved as a 26-byte error ("endpoint does not support"), so the grade and any instructor comments are missing.'})

# --- discussions
for d in sorted(glob.glob(os.path.join(SRC, 'Topic_*.htm'))):
    title = os.path.basename(d)[:-4].replace('Topic_ ','').replace('_ ', ': ').rstrip('_').replace('Model:', 'Model?')
    m = re.search(r'(Lab|Module) (\d+)', title)
    iid = 'disc' + m.group(1)[0] + m.group(2)
    r = parse_discussion(d, {'id': iid})
    items.append({'id': iid, 'kind':'discussion', 'num': int(m.group(2)), 'title': title, **r})

json.dump(items, open(OUT,'w'), indent=1, ensure_ascii=False)
print(len(items), 'items')
for i in items:
    print(i['id'], i['title'][:60], i.get('score'), len(i.get('questions',[])), len(i.get('posts',[])) if 'posts' in i else '')
