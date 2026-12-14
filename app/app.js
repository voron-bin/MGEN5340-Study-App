/* MGEN 5340 Study Database - offline single-page app */
(function(){
'use strict';
const DB = window.DB, $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// LaTeX (\( \) and \[ \]) to readable plain text, for search text and snippets
const TEXSYM = {alpha:'α', beta:'β', gamma:'γ', delta:'δ', Delta:'Δ', lambda:'λ', mu:'μ', sigma:'σ', rho:'ρ', varphi:'φ', phi:'φ', Phi:'Φ', pi:'π', sum:'Σ', times:'×', cdot:'·', pm:'±', le:'≤', ge:'≥', leq:'≤', geq:'≥', Rightarrow:'⇒', in:'∈', dots:'…', ln:'ln', min:'min', quad:' ', qquad:' ', varepsilon:'ε', epsilon:'ε', partial:'∂', omega:'ω', tau:'τ', approx:'≈', sim:'~', ast:'*', cdots:'⋯', vdots:'⋮', ldots:'…', varphi:'φ', infty:'∞'};
function texPlain(t){
  let s = t.replace(/\\(begin|end)\{(cases|aligned|bmatrix|matrix|pmatrix)\}/g, ' ').replace(/\{\}/g, ''), prev;
  do { prev = s; s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^{}]*)\}/g, '√($1)').replace(/\\(?:text|textbf|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, '$1').replace(/\\(?:bar|overline)\{([^{}]*)\}/g, '$1̄');
    if (s === prev) s = s.replace(/([_^])\{([^{}]*)\}/g, '$1$2').replace(/(^|[^\\a-zA-Z}])\{([^{}]*)\}/g, '$1$2'); } while (s !== prev);
  return s.replace(/\\displaystyle|\\left|\\right|\\[,;! ]|\\\\(\[[^\]]*\])?|&/g, ' ').replace(/\\bar ?(\w)/g, '$1̄').replace(/\\([A-Za-z]+)/g, (m, w) => (TEXSYM[w] ?? w) + ' ').replace(/\\([%$#{}])/g, '$1').replace(/[_^]/g, '').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\s+/g, ' ');
}
const untex = h => String(h || '').replace(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g, (m, a, b) => ' ' + texPlain(a ?? b) + ' ');
const strip = h => untex(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g, ' ').trim();
const norm = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[‐-―−]/g, '-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').toLowerCase();
const TOPICS = DB.topics;
const KIND_LABEL = {mine:'Your file', guide:'Reporting code', notebook:'Student notebook', exam:'Exam', quiz:'Module quiz', lab:'Lab', discussion:'Discussion', notes:'Module notes', labdoc:'Lab instructions', reading:'Reading', activity:'Activity'};
const ITEMS = {}; DB.items.forEach(it => ITEMS[it.id] = it);
const DOCS = {}; DB.docs.forEach(d => DOCS[d.id] = d);
const QBYID = {}; DB.items.forEach(it => (it.questions || []).forEach(q => { q._it = it; QBYID[q.id] = q; }));
const shortTitle = it => it.title.replace(/^(Module \d+|Lab \d+|Exam \d+): .*/, '$1').replace(/^Module/, 'Module').trim();
const itemOrder = it => ({exam:0, quiz:1, lab:2, discussion:3}[it.kind] * 100 + it.num);

// ---------- local storage ----------
const LS = {
  get(k, d){ try { return JSON.parse(localStorage.getItem('mgen5340.' + k)) ?? d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('mgen5340.' + k, JSON.stringify(v)); } catch(e){} }
};
// ---------- theme: auto / night / paper ----------
// Voronezh has two palettes: night (the default, on :root in voronezh.css) and paper
// (applied by the class "paper" on <html>). "auto" follows the system light/dark setting.
// The choice is saved as mgen5340.theme. calc.html repeats the same few lines.
const THEMES = ['auto', 'night', 'paper'];
const lightQuery = window.matchMedia('(prefers-color-scheme: light)');
function applyTheme(){
  const t = LS.get('theme', 'auto');
  const paper = t === 'paper' || (t === 'auto' && lightQuery.matches);
  document.documentElement.classList.toggle('paper', paper);
  const btn = document.getElementById('theme');
  if (btn) btn.textContent = t[0].toUpperCase() + t.slice(1);
}
lightQuery.addEventListener('change', applyTheme);
applyTheme();

// ---------- bookmarks & highlights (stored in this browser) ----------
const MARKS = { bm: () => LS.get('bookmarks', {}), setBm: v => LS.set('bookmarks', v), hl: () => LS.get('highlights', []), setHl: v => LS.set('highlights', v) };
const BM_KIND = {question: 'Questions', bank: 'Practice bank', formula: 'Formulas', calc: 'Calculators', summary: 'Topic summaries', page: 'Pages'};
function bmBtn(key, title, href, kind){ return `<button class="bm" type="button" data-bm="${esc(key)}" data-bt="${esc(title)}" data-bh="${esc(href)}" data-bk="${kind}" title="Bookmark" aria-label="Bookmark">☆</button>`; }
function syncBm(root){ const bm = MARKS.bm(); (root || document).querySelectorAll('.bm').forEach(b => { const on = !!bm[b.dataset.bm]; b.classList.toggle('on', on); b.textContent = on ? '★' : '☆'; b.title = on ? 'Remove bookmark' : 'Bookmark'; b.setAttribute('aria-pressed', on); }); }
document.addEventListener('click', e => {
  const a = e.target.closest('[data-jump]'); if (!a) return;
  const el = document.getElementById(a.dataset.jump); if (!el) return;
  e.preventDefault(); el.scrollIntoView({block: 'start', behavior: 'smooth'}); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
});
document.addEventListener('click', e => {
  const b = e.target.closest('.bm'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const bm = MARKS.bm(), k = b.dataset.bm;
  if (bm[k]) delete bm[k]; else bm[k] = {t: b.dataset.bt, h: b.dataset.bh, k: b.dataset.bk, at: Date.now()};
  MARKS.setBm(bm); syncBm(document);
}, true);
// where a highlight lives: title and link for each data-hk key
function hkMeta(hk){
  const [kind, a, b] = hk.split(':');
  if (kind === 'q' && QBYID[a]){ const q = QBYID[a]; return {t: `${shortTitle(q._it)} Q${q.n}: ${q.promptText.slice(0, 80)}`, h: `#item/${q._it.id}/${q.id}`}; }
  if (kind === 'doc' && DOCS[a]) return {t: `${DOCS[a].title}, p. ${b}`, h: `#doc/${a}/${b}`};
  if (kind === 'f'){ const f = FORMULAS.find(x => x.id === a); return {t: 'Formula: ' + (f ? f.title : a), h: '#formulas/' + a}; }
  if (kind === 'sum') return {t: `Topic summary: ${+a === 0 ? 'Labs' : 'Module ' + a}`, h: '#topic/' + a};
  if (kind === 'b'){ const x = BANK.find(y => y.id === a); return {t: 'Practice: ' + (x ? x.q.slice(0, 80) : a), h: '#search?q=' + encodeURIComponent(x ? '"' + x.q.slice(0, 40).replace(/"/g, '') + '"' : a)}; }
  if ((kind === 'sub' || kind === 'post') && ITEMS[a]) return {t: ITEMS[a].title + (kind === 'post' ? ` (post by ${(ITEMS[a].posts[+b] || {}).author || '?'})` : ' (your submission)'), h: '#item/' + a};
  return {t: hk, h: '#saved'};
}
// Text model of a highlight host. Equations (KaTeX) count as one unit, written as ⟨TeX⟩.
function hkText(host){
  const units = []; let text = '';
  const walk = el => {
    for (let c = el.firstChild; c; c = c.nextSibling){
      if (c.nodeType === 3){ units.push({n: c, s: text.length}); text += c.nodeValue; }
      else if (c.nodeType === 1){
        if (c.matches('.bm, button, script, style, .katex-mathml')) continue;
        if (c.matches('.katex-display, .katex')){ const ann = c.querySelector('annotation'); const t = '⟨' + (ann ? ann.textContent.trim() : c.textContent) + '⟩'; units.push({el: c, s: text.length, len: t.length}); text += t; continue; }
        walk(c);
      }
    }
  };
  walk(host);
  return {text, nodes: units};
}
function textOffset(info, c, o, isEnd){
  const el = c.nodeType === 1 ? c : c.parentElement;
  const math = el && el.closest('.katex-display, .katex');
  if (math){ const top = math.closest('.katex-display') || math; const u = info.nodes.find(z => z.el === top || z.el === math); if (u) return isEnd ? u.s + u.len : u.s; }
  if (c.nodeType === 3){ const x = info.nodes.find(z => z.n === c); if (x) return x.s + o; }
  const pos = document.createRange(); pos.setStart(c, o); pos.collapse(true);
  for (const z of info.nodes) if (pos.comparePoint(z.n || z.el, 0) >= 0) return z.s;
  return info.text.length;
}
function selInfo(){
  const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed) return null;
  const r = sel.getRangeAt(0); const ca = r.commonAncestorContainer; const el = ca.nodeType === 1 ? ca : ca.parentElement;
  const host = el && el.closest('[data-hk]'); if (!host || el.closest('input, textarea')) return null;
  const info = hkText(host);
  let a = textOffset(info, r.startContainer, r.startOffset, false), b = textOffset(info, r.endContainer, r.endOffset, true);
  while (a < b && /\s/.test(info.text[a])) a++; while (b > a && /\s/.test(info.text[b - 1])) b--;
  if (b - a < 2) return null;
  return {host, hk: host.dataset.hk, text: info.text.slice(a, b), pre: info.text.slice(Math.max(0, a - 30), a), rect: r.getBoundingClientRect()};
}
function unwrapHl(m){ const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); }
function wrapHl(host, h){
  const info = hkText(host); const t = info.text; let idx = -1, first = -1, from = 0, i;
  while ((i = t.indexOf(h.text, from)) >= 0){ if (first < 0) first = i; if (!h.pre || t.slice(Math.max(0, i - h.pre.length), i) === h.pre){ idx = i; break; } from = i + 1; }
  if (idx < 0) idx = first; if (idx < 0) return false;
  const A = idx, B = idx + h.text.length;
  const mk = block => { const m = document.createElement('mark'); m.className = 'hl hl-' + (h.c || 'amber') + (block ? ' hlblock' : ''); m.dataset.hid = h.id; if (h.note) m.title = h.note; return m; };
  info.nodes.forEach(u => {
    if (u.el){ if (u.s < B && u.s + u.len > A){ const m = mk(u.el.matches('.katex-display')); u.el.parentNode.insertBefore(m, u.el); m.appendChild(u.el); } return; }
    const n = u.n, st = u.s, len = n.nodeValue.length, ls = Math.max(A - st, 0), le = Math.min(B - st, len); if (ls >= le) return;
    let target = n; if (le < len) target.splitText(le); if (ls > 0) target = target.splitText(ls);
    const m = mk(false); target.parentNode.replaceChild(m, target); m.appendChild(target);
  });
  return true;
}
function applyHl(root){
  const all = MARKS.hl(); if (!root || !root.querySelectorAll) return;
  const hosts = []; if (root.matches && root.matches('[data-hk]')) hosts.push(root); hosts.push(...root.querySelectorAll('[data-hk]'));
  hosts.forEach(host => { host.querySelectorAll('mark.hl').forEach(unwrapHl); host.normalize(); all.filter(h => h.hk === host.dataset.hk).forEach(h => wrapHl(host, h)); });
}
function refreshHl(hk){ document.querySelectorAll(hk ? `[data-hk="${CSS.escape(hk)}"]` : '[data-hk]').forEach(applyHl); }
// floating highlight toolbar
const hlTool = document.createElement('div'); hlTool.id = 'hltool'; hlTool.hidden = true; document.body.appendChild(hlTool);
let hlSel = null, hlEdit = null;
const HL_COLORS = ['amber', 'lime', 'rose', 'cyan'];
function showTool(rect, html){
  hlTool.innerHTML = html; hlTool.hidden = false;
  const w = hlTool.offsetWidth, x = Math.min(Math.max(8, rect.left + rect.width / 2 - w / 2), window.innerWidth - w - 8);
  let y = rect.top - hlTool.offsetHeight - 8; if (y < 70) y = rect.bottom + 8;
  hlTool.style.left = x + 'px'; hlTool.style.top = y + 'px';
}
function hideTool(){ hlTool.hidden = true; hlSel = hlEdit = null; }
hlTool.addEventListener('mousedown', e => e.preventDefault());
hlTool.addEventListener('click', e => {
  const btn = e.target.closest('button'); if (!btn) return;
  const all = MARKS.hl();
  if (btn.dataset.c && hlSel){ const meta = hkMeta(hlSel.hk); all.push({id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), hk: hlSel.hk, text: hlSel.text, pre: hlSel.pre, c: btn.dataset.c, note: '', t: meta.t, h: meta.h, at: Date.now()}); MARKS.setHl(all); const hk = hlSel.hk; getSelection().removeAllRanges(); hideTool(); refreshHl(hk); return; }
  if (hlEdit){
    const h = all.find(x => x.id === hlEdit); if (!h){ hideTool(); return; }
    if (btn.dataset.c) h.c = btn.dataset.c;
    else if (btn.dataset.act === 'note'){ const n = prompt('Note for this highlight:', h.note || ''); if (n === null) return; h.note = n.trim(); }
    else if (btn.dataset.act === 'del'){ all.splice(all.indexOf(h), 1); }
    MARKS.setHl(all); hideTool(); refreshHl(h.hk);
  }
});
const colorBtns = cur => HL_COLORS.map(c => `<button data-c="${c}" class="hlc hl-${c}${c === cur ? ' on' : ''}" title="${c}"></button>`).join('');
document.addEventListener('mouseup', e => {
  const tgt = e.target instanceof Element ? e.target : null;
  if (tgt && tgt.closest('#hltool')) return;
  setTimeout(() => {
    const m = tgt && tgt.closest('mark.hl');
    if (m && getSelection().isCollapsed){ const h = MARKS.hl().find(x => x.id === m.dataset.hid); if (!h) return; hlEdit = h.id; hlSel = null; showTool(m.getBoundingClientRect(), `${colorBtns(h.c)}<button data-act="note">${h.note ? 'Edit note' : 'Add note'}</button><button data-act="del">Remove</button>`); return; }
    const info = selInfo(); if (!info){ hideTool(); return; }
    hlSel = info; hlEdit = null; showTool(info.rect, `<span class="hll">Highlight</span>${colorBtns()}`);
  }, 0);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !hlTool.hidden) hideTool(); });
window.addEventListener('scroll', () => { if (!hlTool.hidden) hideTool(); }, true);


// ---------- answer helpers ----------
function keyOf(q){
  const L = q.lines || []; let key = null, yours = null;
  for (let i = 0; i < L.length - 1; i++){
    if (L[i].startsWith('Correct Answer:')) key = L[i+1];
    else if (L[i].startsWith('Correct answer:')) { yours = L[i+1]; if (key === null) key = L[i+1]; }
    else if (L[i].startsWith('Incorrect answer:')) yours = L[i+1];
  }
  return {key, yours};
}
function orderOf(q){ const L = q.lines || []; const out = []; for (let i = 0; i < L.length - 1; i++) if (L[i].startsWith('Correct Order Answer')) out.push(L[i+1]); return out; }
function parseNum(s){ if (s === null || s === undefined) return NaN; const t = String(s).replace(/[,\s$%]/g, '').replace(/[−–]/g,'-'); return t === '' ? NaN : Number(t); }
function decimals(s){ const m = String(s).replace(/,/g,'').match(/\.(\d+)/); return m ? m[1].length : 0; }
function numMatch(input, key, opts = {}){
  const a = parseNum(input), k = typeof key === 'number' ? key : parseNum(key);
  if (isNaN(a) || isNaN(k)) return false;
  let tol;
  if (typeof key === 'number') tol = opts.dec !== undefined ? Math.max(0.5 * Math.pow(10, -opts.dec), 0.005 * Math.abs(k)) : Math.max(0.01 * Math.abs(k), 0.002);
  else { const d = decimals(key); tol = Math.max(0.005 * Math.abs(k), d > 0 ? 0.5 * Math.pow(10, -Math.min(d, 6)) : 0.01); }
  return Math.abs(a - k) <= tol + 1e-12;
}
function qKind(q){
  const t = (q.type || '').toLowerCase();
  if (t === 'multiple choice' || t === 'true or false') return 'single';
  if (t === 'multiple answer') return 'multi';
  if (t === 'numeric' || t === 'formula') return keyOf(q).key !== null ? 'numeric' : 'written';
  if (t === 'fill in the blank') return /class="blank"/.test(q.prompt) ? 'fib' : 'written';
  if (t === 'ordering') return 'written';
  return 'written';
}

// ---------- rendering of past questions ----------
function ptsBadge(q){
  if (!q.pts) return '';
  const [a, b] = q.pts; const cls = a >= b ? 'ok' : (a > 0 ? 'part' : 'bad');
  return `<span class="pts ${cls}">${M.fmt(a,2)} / ${M.fmt(b,2)} pts</span>`;
}
function topicChips(ts){ return (ts || []).map(t => `<a class="chip" href="#topic/${t}">${t === 0 ? 'Labs/DB' : 'M' + t}</a>`).join(''); }
function renderAnswer(q){
  const k = qKind(q), t = (q.type || '').toLowerCase();
  if (q.options && q.options.length){
    return `<ul class="opts">${q.options.map(o => `<li class="${o.c ? 'correct' : ''} ${o.s ? 'picked' : ''} ${o.s && !o.c ? 'wrongpick' : ''}">${o.c ? '<span class="mk ok">✓</span>' : '<span class="mk">·</span>'} ${esc(o.t)}${o.s ? ' <span class="tag">student\'s pick</span>' : ''}${!o.s && o.c ? ' <span class="tag warnt">missed</span>' : ''}</li>`).join('')}</ul>`;
  }
  if (t === 'essay'){
    return q.answer ? `<div class="ans"><div class="lbl">Student answer${q.gen ? ' ' + GENTAG : ''}</div>${q.answer}</div>` : '<div class="ans muted">No answer text saved.</div>';
  }
  if (t === 'ordering'){ return `<div class="ans"><div class="lbl">Correct order</div><ol>${orderOf(q).map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>`; }
  if (k === 'numeric'){
    const {key, yours} = keyOf(q);
    const wrong = yours !== null && yours !== key;
    return `<div class="ans num"><div><span class="lbl">Answer key</span> <b class="key">${esc(key)}</b></div>${wrong ? `<div><span class="lbl">Student entered</span> <span class="bad">${esc(yours)}</span></div>` : ''}</div>`;
  }
  if (t === 'fill in the blank') return '';
  return q.lines && q.lines.length ? `<div class="ans">${q.lines.map(esc).join('<br>')}</div>` : '';
}
function renderFeedback(q){ return q.feedback ? `<div class="feedback"><div class="lbl">Grader feedback${q.fbgen ? ' ' + GENTAG : ''}</div>${esc(q.feedback)}</div>` : ''; }
function stimBlock(q, open){
  if (!q.stim && !q.stimTitle) return '';
  return `<details class="stim" ${open ? 'open' : ''}><summary>${esc(q.stimTitle || 'Context / given data')}</summary><div class="stimbody">${q.stim}</div></details>`;
}
function ocrBox(t, label){ return t ? `<details class="ocr"><summary>${label || 'Text read from figure (OCR)'}</summary><div class="ocrtext">${esc(t).replace(/\n/g, '<br>')}</div></details>` : ''; }
function qCard(q, opts = {}){
  const it = q._it;
  return `<div class="qcard ${q.missed ? 'missed' : ''}" id="${q.id}" data-hk="q:${q.id}">
    <div class="qhead">${bmBtn('q:' + q.id, `${shortTitle(it)} Q${q.n}: ${q.promptText.slice(0, 80)}`, `#item/${it.id}/${q.id}`, 'question')}<a href="#item/${it.id}/${q.id}" class="src">${esc(shortTitle(it))} · Q${q.n}</a><span class="qtype">${esc(q.type)}</span>${ptsBadge(q)}${q.missed ? '<span class="flag">missed points</span>' : ''}${q.feedback ? '<span class="flag fb">feedback</span>' : ''}<span class="chips">${topicChips(q.t)}</span></div>
    ${opts.noStim ? '' : stimBlock(q, opts.stimOpen)}
    <div class="prompt">${q.prompt}</div>
    ${ocrBox(q.ocr)}${opts.noStim ? '' : ocrBox(q.ocrStim)}
    ${renderAnswer(q)}${renderFeedback(q)}
  </div>`;
}

// ---------- bank / formula rendering ----------
function bankCard(b){
  let body = '';
  if (b.type === 'mc' || b.type === 'ma') body = `<ul class="opts">${b.o.map((o,i) => { const c = b.type === 'mc' ? i === b.a : b.a.includes(i); return `<li class="${c ? 'correct' : ''}">${c ? '<span class="mk ok">✓</span>' : '<span class="mk">·</span>'} ${esc(o)}</li>`; }).join('')}</ul>`;
  else if (b.type === 'tf') body = `<div class="ans"><span class="lbl">Answer</span> <b>${b.a ? 'True' : 'False'}</b></div>`;
  else body = `<div class="ans"><div class="lbl">Model answer</div>${esc(b.a)}</div>`;
  return `<div class="qcard bank" id="${b.id}" data-hk="b:${b.id}"><div class="qhead">${bmBtn('b:' + b.id, 'Practice: ' + b.q.slice(0, 90), `#search?q=${encodeURIComponent('"' + b.q.slice(0, 40).replace(/"/g, '') + '"')}`, 'bank')}<span class="src">Practice bank</span><span class="qtype">${({mc:'Multiple choice',ma:'Select all',tf:'True/False',short:'Short answer'})[b.type]}</span><span class="chips">${topicChips(b.t)}</span></div><div class="prompt"><p>${esc(b.q)}</p></div>${body}${b.ex ? `<div class="explain">${esc(b.ex)}</div>` : ''}<div class="ref">Source: ${esc(b.ref || '')}</div></div>`;
}
function formulaCard(f){ return `<div class="fcard" id="${f.id}" data-hk="f:${f.id}"><h3>${bmBtn('f:' + f.id, 'Formula: ' + f.title, '#formulas/' + f.id, 'formula')}${esc(f.title)} <span class="chips">${topicChips(f.t)}</span></h3>${f.html}</div>`; }

// ---------- search index ----------
const SD = [];
function addDoc(d){ d.ntext = norm(d.title + ' \n ' + d.text); d.ntitle = norm(d.title); SD.push(d); }
DB.items.forEach(it => {
  (it.questions || []).forEach(q => {
    const opts = (q.options || []).map(o => o.t).join(' | ');
    const k = keyOf(q).key;
    addDoc({type:'question', cat:'past', key:q.id, title:`${shortTitle(it)} Q${q.n}: ${q.promptText.slice(0,90)}${q.promptText.length > 90 ? '…' : ''}`, sub: `${KIND_LABEL[it.kind]} · ${q.type}`, topics:q.t,
      text: [q.stimTitle, strip(q.stim), strip(q.prompt), q.answerText || '', opts, k ? 'Answer: ' + k : '', orderOf(q).join(' '), q.feedback ? 'Grader feedback: ' + q.feedback : '', q.ocr ? 'Figure text (OCR): ' + q.ocr : '', q.ocrStim ? 'Figure text (OCR): ' + q.ocrStim : ''].join(' \n '), ref:q});
  });
  if (it.docText) addDoc({type:'doc', cat:'past', key:it.id, title:it.title + ' (your submission)', sub:'Lab submission', topics:it.mods, text:it.docText, ref:it});
  if (it.kind === 'discussion'){
    if (it.prompt) addDoc({type:'discprompt', cat:'disc', key:it.id + '-prompt', title:it.title + ': prompt', sub:'Discussion prompt', topics:it.mods, text:strip(it.prompt) + (it.ocr ? ' \n Figure text (OCR): ' + it.ocr : ''), ref:it});
    (it.posts || []).forEach((p, i) => addDoc({type:'post', cat:'disc', key:`${it.id}-p${i}`, title:`${it.title}: ${p.author}${p.own ? ' (graded copy)' : ''}`, sub:'Discussion post', topics:it.mods, text:p.text + (p.ocr ? ' \n Screenshot text (OCR): ' + p.ocr : ''), ref:{it, i}}));
  }
});
const HASTEX = /\\\[|\\\(/;
function texHl(p, groups){ return p.split(/(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/).map((x, i) => i % 2 ? esc(x) : highlight(x, groups)).join(''); }
// Section headings: build-scripts/headings.py marks heading lines in PDF page text as '# ' .. '#### '.
const HDR = /^(#{1,4}) (.+)$/gm;
function unhead(p){ return p.replace(HDR, '$2'); }
function headHtml(html, pre){ let k = 0; return html.replace(/^(#{1,4}) (.*)$\n?/gm, (m, h, t) => `<div class="ph ph${h.length}"${pre ? ` id="${pre}-${k++}"` : ''}>${t}</div>`); }
function docHeads(d){
  if (d.mono || d._heads) return d._heads || [];
  const out = []; d.pages.forEach((p, i) => { let k = 0; for (const m of p.matchAll(HDR)) out.push({page: i + 1, k: k++, lvl: m[1].length, t: m[2]}); });
  return (d._heads = out);
}
// sec: the main section(s) a page covers, e.g. '6. Simple Kriging → 7. Ordinary Kriging'
function addPages(d){ const H = docHeads(d); let cur = ''; d.pages.forEach((p, i) => { const on = H.filter(h => h.page === i + 1), main = on.filter(h => h.lvl <= 2).map(h => h.t); const top = /^#{1,2} /.test(d.pages[i]) ? [] : cur ? [cur] : []; const all = top.concat(main); if (main.length) cur = main[main.length - 1]; const sec = all.length > 1 ? all[0] + ' → ' + all[all.length - 1] : all[0] || (on[0] ? on[0].t : ''); p = d.mono ? p : unhead(p); if (p.trim()) addDoc({head: untex(on.map(h => h.t).join(' \n ')), sec, type:'page', cat: d.kind === 'mine' ? 'mine' : d.kind === 'notes' || d.kind === 'labdoc' ? 'notes' : (d.kind === 'notebook' ? 'past' : 'reading'), key:`${d.id}-${i+1}`, title: d.kind === 'mine' && !isPdf(d) ? `${d.title}, ${(d.unit || 'section').toLowerCase()} ${i+1}` : `${d.title}, p. ${i+1}`, sub: KIND_LABEL[d.kind], topics:d.mods, text:HASTEX.test(p) ? untex(p).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : p, ref:{d, page:i+1}}); }); }
DB.docs.forEach(addPages);
// ---- AI-written answers to the instructor's example questions (ai.js). Always tagged and disclaimed. ----
const AIX = ((window.AI || {}).items || []).filter(a => DOCS[a.doc]);
const AIBY = {}; AIX.forEach((a, i) => { a.i = i; a.d = DOCS[a.doc]; (AIBY[a.doc + '|' + a.page] = AIBY[a.doc + '|' + a.page] || []).push(a); });
const AI_DISC = 'Written by AI (Claude), not by the instructor and not graded. It can be wrong: check it against the course notes.';
const AITAG = '<span class="aitag" title="AI-generated">AI</span>';
// Student work in the shared copy is reworded by AI; always shown with this tag.
const GENTAG = '<span class="aitag gen" title="Lightly reworded and anonymized by AI (Claude) from the original graded work. Scores are unchanged.">Generalized (AI)</span>';
AIX.forEach(a => addDoc({type:'ai', cat:'ai', key:'ai-' + a.id, title:'AI answer: ' + a.q, sub:'AI answer', topics:a.d.mods, text:a.q + ' \n ' + a.a, ref:a}));
// Insert a marker line after each answered question's line in a page; aiFill turns markers into answer boxes after escaping.
function aiMark(raw, doc, page){
  const A = AIBY[doc + '|' + page]; if (!A) return raw;
  const L = raw.split('\n'), used = new Set();
  A.forEach(a => {
    let j = L.findIndex((l, k) => !used.has(k) && l.trim().replace(/^#{1,4} /, '') === a.line);
    if (j < 0) j = L.findIndex((l, k) => !used.has(k) && l.includes(a.line));
    if (j < 0) return;
    used.add(j);
    if (a.h) while (j + 1 < L.length && L[j + 1].trim() && !/^#{1,4} /.test(L[j + 1])) j++;  // heading question: put the box after its prompt lines
    L[j] += '\n\uE000' + String.fromCharCode(0xE100 + a.i) + '\uE001';
  });
  return L.join('\n');
}
function aiBox(a, open, groups){ return `<details class="aibox" id="ai-${a.id}"${open ? ' open' : ''}><summary>${AITAG} Suggested answer</summary><div class="aibody">${groups ? highlight(a.a, groups) : esc(a.a)}</div><div class="aidisc">${AI_DISC}</div></details>`; }
function aiFill(html){ return html.replace(/\n?\uE000([\uE100-\uEFFF])\uE001\n?/g, (m, c) => aiBox(AIX[c.charCodeAt(0) - 0xE100])); }
FORMULAS.forEach(f => addDoc({type:'formula', cat:'formula', key:f.id, title:'Formula: ' + f.title, sub:'Formula sheet', topics:f.t, text:strip(f.html), ref:f}));
const PG_REF = {id:'playground', t:[10, 11, 12], title:'Variogram and kriging playground (interactive)', inputs:[], pg:true};
addDoc({type:'calc', cat:'formula', key:'playground', title:'Tool: ' + PG_REF.title, sub:'Interactive tool', topics:PG_REF.t, text:'interactive variogram kriging playground drag samples ordinary kriging simple kriging inverse distance IDW weights kriging variance screen effect screening negative weights declustering clustered samples nugget effect anisotropy range sill Lagrange multiplier', ref:PG_REF});
CALCS.forEach(c => addDoc({type:'calc', cat:'formula', key:c.id, title:'Calculator: ' + c.title, sub:'Calculator', topics:c.t, text:c.title + ' ' + c.inputs.map(i => i.label).join(' '), ref:c}));
Object.entries(window.SUMMARY || {}).forEach(([k, S]) => addDoc({type:'summary', cat:'notes', key:'sum-' + k, title:`Topic summary: ${k === '0' ? 'Labs' : 'Module ' + k}: ${TOPICS[k]}`, sub:'Topic summary', topics:[+k], text:strip([S.big].concat(S.fast || [], S.nums || [], S.traps || []).join(' \n ')), ref:+k}));
BANK.forEach(b => addDoc({type:'bank', cat:'bank', key:b.id, title:'Practice: ' + b.q, sub:'Practice bank', topics:b.t, text:[b.q, (b.o || []).join(' | '), typeof b.a === 'string' ? b.a : '', b.ex || '', b.ref || ''].join(' \n '), ref:b}));

const SYN = {semivariogram:['variogram'], semivariance:['variogram'], cp:['competent person'], 'variogram':['semivariogram'], ok:['ordinary kriging'], sk:['simple kriging'], ids:['inverse distance'], idw:['inverse distance'], id2:['inverse distance'], ci:['confidence interval'], se:['standard error'], sd:['standard deviation'], qp:['qualified person'], pea:['preliminary economic'], pfs:['pre-feasibility','prefeasibility'], fs:['feasibility study'], cv:['coefficient of variation'], gt:['grade-tonnage','grade tonnage'], bm:['block model'], dh:['drillhole','drill hole'], qaqc:['qa/qc'], 'ni43-101':['43-101'], ni:['43-101'], sk1300:['s-k 1300'], var:['variance','variogram'], 'r2':['r 2','r²','coefficient of determination'], tf:['tonnage factor'], m:[], 'bre-x':['bre-x','bre x','busang']};
function escRe(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
// ---------- search (engine.js: BM25 + query language) ----------
function markKey(d){
  switch (d.type){ case 'question': return 'q:' + d.ref.id; case 'page': return `doc:${d.ref.d.id}:${d.ref.page}`; case 'formula': return 'f:' + d.ref.id; case 'calc': return 'c:' + d.ref.id; case 'summary': return 'sum:' + d.ref; case 'bank': return 'b:' + d.ref.id; case 'post': return `post:${d.ref.it.id}:${d.ref.i}`; case 'doc': return 'sub:' + d.ref.id; case 'ai': return 'ai:' + d.ref.id; }
  return '';
}
function srcOf(d){
  switch (d.type){
    case 'question': return {k: d.ref._it.kind, n: d.ref._it.num};
    case 'doc': case 'discprompt': return {k: (d.ref.kind || 'discussion'), n: d.ref.num};
    case 'post': return {k: 'discussion', n: d.ref.it.num};
    case 'page': { if (d.ref.d.kind === 'mine') return {k: 'mine'}; const m = d.ref.d.title.match(/(Module|Lab) (\d+)/); return {k: d.ref.d.kind, n: m ? +m[2] : null}; }
    case 'ai': return {k: 'ai'};
    case 'formula': return {k: 'formula'}; case 'calc': return {k: 'calculator'}; case 'bank': return {k: 'bank'}; case 'summary': return {k: 'summary', n: d.ref};
  }
  return {k: d.type};
}
function reindex(){
SD.forEach(d => { const s = srcOf(d); d.src = s.k; d.srcn = s.n; });
const TYPE_ALIASES = {question:['question','questions','q','past'], page:['page','pdf','pages'], formula:['formula','formulas'], calc:['calc','calculator','calculators','tool'], bank:['bank','practice'], post:['post','posts','discussion'], discprompt:['prompt'], summary:['summary','summaries'], doc:['doc','submission'], ai:['ai','aianswer','answer']};
const SRC_ALIASES = {mine:['mine','my','myfiles','added','user','upload','uploads'], exam:['exam','exams'], quiz:['quiz','quizzes','module'], lab:['lab','labs'], notes:['notes','note','lecture'], labdoc:['labdoc','instructions','instruction'], reading:['reading','readings','paper'], guide:['guide','guides','code','codes'], activity:['activity','activities'], notebook:['notebook','python','ipynb'], discussion:['discussion','discussions','disc'], formula:['formula'], calculator:['calculator','calc'], bank:['bank','practice'], summary:['summary'], ai:['ai']};
SE.build(SD, {
  boost: {summary:1.35, question:1.25, formula:1.3, calc:1.0, bank:0.95, page:1.0, post:0.75, doc:1.0, discprompt:0.8, ai:0.7},
  filters: {
    type: (d, v) => (TYPE_ALIASES[d.type] || [d.type]).includes(v),
    source: (d, v) => { const m = v.match(/^([a-z]+?)0*(\d+)?$/); if (!m) return false; const code = ['jorc','cim','sme'].includes(m[1]); const ok = code ? d.src === 'guide' && new RegExp('\\b' + m[1] + '\\b').test(norm(d.title)) : (SRC_ALIASES[d.src] || [d.src]).includes(m[1]); return ok && (!m[2] || d.srcn === +m[2]); },
    topic: (d, v) => { const n = /^(labs?|db|0)$/.test(v) ? 0 : parseInt(v.replace(/^m/, ''), 10); return (d.topics || []).includes(n); },
    cat: (d, v) => d.cat === v,
    has: (d, v) => v === 'highlight' || v === 'highlights' ? MARKS.hl().some(h => h.hk === markKey(d)) : v === 'feedback' ? !!(d.type === 'question' && d.ref.feedback) : v === 'ocr' ? /\(OCR\)|\[Scanned page|by OCR\]/.test(d.text) : v === 'figure' || v === 'image' ? /<img/.test((d.ref && (d.ref.prompt || d.ref.stim || '')) || '') : false,
    is: (d, v) => v === 'bookmarked' || v === 'saved' || v === 'starred' ? !!MARKS.bm()[markKey(d)] : v === 'missed' ? !!(d.type === 'question' && d.ref.missed) : v === 'ai' ? d.type === 'ai' : v === 'added' ? d.src === 'mine' : v === 'mine' ? d.src === 'mine' || (d.type === 'post' && d.ref.it.posts[d.ref.i].own) || d.type === 'doc' || d.src === 'notebook' : v === 'correct' ? d.type === 'question' && !d.ref.missed : false
  }
});
}
reindex();
// ---- user-added files (mine.js) ----
const MINE_URLS = [];
function mineDoc(r){
  let file = '';
  if (r.blob){ try { file = URL.createObjectURL(r.blob); MINE_URLS.push(file); } catch (e) {} }
  return {id: r.id, kind: 'mine', title: r.title, name: r.name, file, fmt: r.fmt, unit: r.unit || 'Section', mods: r.mods || [], pages: r.pages || [], added: r.added, size: r.size};
}
function loadMine(){
  if (!window.MINE) return Promise.resolve();
  return MINE.all().then(recs => {
    for (let i = SD.length - 1; i >= 0; i--) if (SD[i].type === 'page' && SD[i].ref.d.kind === 'mine') SD.splice(i, 1);
    for (let i = DB.docs.length - 1; i >= 0; i--) if (DB.docs[i].kind === 'mine'){ delete DOCS[DB.docs[i].id]; DB.docs.splice(i, 1); }
    MINE_URLS.splice(0).forEach(u => URL.revokeObjectURL(u));
    recs.sort((a, b) => a.added - b.added).forEach(r => { const d = mineDoc(r); DB.docs.push(d); DOCS[d.id] = d; addPages(d); });
    reindex();
    return recs.length;
  }, () => 0);
}
// ---- search by meaning (semantic.js): free text goes to LSA, filters and -exclusions to the keyword engine ----
function semSplit(q){
  const parts = q.match(/-?[a-z]+:"[^"]*"|-?[a-z]+:\([^)]*\)|-?"[^"]*"|[^\s()|]+/gi) || [], filt = [], text = [];
  parts.forEach(p => { if (/^-?(type|source|topic|module|m|cat|has|is|in):/i.test(p) || (/^-./.test(p))) filt.push(p); else if (!/^(OR|AND|NOT)$/.test(p)) text.push(p.replace(/^"|"$/g, '')); });
  return {filt: filt.join(' '), text: text.join(' ')};
}
function semRun(q){
  const sp = semSplit(q); let allow = null;
  if (sp.filt){ const r = SE.search(sp.filt, {aliases: SYN}); if (r.error) return {error: r.error}; allow = new Set(r.res.map(x => x.d)); }
  const docs = SE.index().docs, r = SEM.search(sp.text, 300);
  return {res: r.res.filter(x => !allow || allow.has(docs[x.i])).map(x => ({d: docs[x.i], s: x.s})), used: r.used, exp: r.exp, text: sp.text};
}
const rawOf = st => { const E = SE.index(); return (E.rawByStem.get(st) || [st]).slice(0, 6); };
function search(q, filt = {}){
  const mode = searchState.mode;
  let r = mode === 'meaning' ? {res: [], hl: [], phrases: [], partial: false} : SE.search(q, {aliases: SYN});
  if (r.error) return {res: [], partial: false, groups: [], error: r.error};
  let groups = r.hl.map(x => [x]).concat(r.phrases.map(p => [norm(p).trim()])), sem = null, fallback = false;
  const words = semSplit(q).text.split(/\s+/).filter(Boolean).length;
  let needSem = false;
  if (mode === 'words' && (r.partial || !r.res.length) && words >= 2 && !SEM.ready()) needSem = true;
  else if (mode !== 'words' || ((r.partial || !r.res.length) && words >= 2)){
    sem = semRun(q);
    if (sem.error) return {res: [], partial: false, groups: [], error: sem.error};
    fallback = mode === 'words';
    const mx = sem.res.length ? sem.res[0].s : 1, kmx = r.res.length ? r.res[0].s : 1, acc = new Map();
    const wK = mode === 'meaning' ? 0 : fallback ? 0.35 : 0.55;
    r.res.forEach(x => acc.set(x.d, {d: x.d, s: wK * x.s / kmx, tierOk: !r.partial}));
    sem.res.forEach(x => { const e = acc.get(x.d) || {d: x.d, s: 0, tierOk: false}; e.s += (1 - wK) * x.s / mx; if (x.s >= 0.75 * mx) e.tierOk = true; acc.set(x.d, e); });
    r = Object.assign({}, r, {res: [...acc.values()].filter(x => x.s > 0.08).sort((a, b) => b.s - a.s), partial: false});
    groups = groups.concat(sem.used.concat(sem.exp).map(rawOf));
  }
  const res = r.res.filter(x => (!filt.cat || filt.cat === 'all' || x.d.cat === filt.cat) && (filt.topic === undefined || filt.topic === '' || (x.d.topics || []).includes(+filt.topic)));
  return {res, all: r.res, partial: r.partial, groups, sem, fallback, needSem};
}
function groupRegexes(groups){ return groups.map(alts => alts.map(a => new RegExp((/^\w/.test(a) ? '\\b' : '') + escRe(a).replace(/\\ /g, '[\\s-]+').replace(/ /g,'[\\s-]+'), 'g'))); }
function snippet(text, groups, len = 260){
  const t = String(text).replace(/\s+/g, ' ');
  const nt = norm(t);
  const rx = groupRegexes(groups).flat();
  let pos = -1;
  for (const r of rx){ r.lastIndex = 0; const m = r.exec(nt); if (m && (pos < 0 || m.index < pos)) pos = m.index; }
  let start = Math.max(0, pos - 90); if (pos < 0) start = 0;
  let s = t.slice(start, start + len);
  return (start > 0 ? '…' : '') + highlight(s, groups) + (start + len < t.length ? '…' : '');
}
function highlight(s, groups){
  let out = esc(s);
  const terms = groups.flat().filter(x => x.length > 1).sort((a,b) => b.length - a.length);
  if (!terms.length) return out;
  // build index-preserving highlight on normalized copy
  const ns = norm(out); const marks = [];
  for (const t of terms){ const r = new RegExp((/^\w/.test(t) ? '\\b' : '') + escRe(esc(t)).replace(/ /g,'[\\s-]+'), 'g'); let m; while ((m = r.exec(ns))) { marks.push([m.index, m.index + m[0].length]); if (m[0].length === 0) r.lastIndex++; } }
  if (!marks.length) return out;
  marks.sort((a,b) => a[0]-b[0]); const merged = [];
  for (const m of marks){ if (merged.length && m[0] <= merged[merged.length-1][1]) merged[merged.length-1][1] = Math.max(merged[merged.length-1][1], m[1]); else merged.push(m.slice()); }
  if (ns.length !== out.length) return out; // normalization changed length; skip
  let r = '', last = 0; for (const [a,b] of merged){ r += out.slice(last, a) + '<mark>' + out.slice(a, b) + '</mark>'; last = b; } return r + out.slice(last);
}

// ---------- views ----------
const view = $('#view');
function setView(html, title){ document.body.classList.remove('searching', 'haspreview', 'pvwide'); view.innerHTML = html; document.title = (title ? title + ' · ' : '') + 'MGEN 5340 Study Database'; window.scrollTo(0,0); }
function navActive(name){ document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.v === name)); }

const CAT_LABEL = {all:'All', mine:'Your files', past:'Past questions & submissions', notes:'Notes, lab docs & summaries', bank:'Practice bank', formula:'Formulas & calculators', reading:'Readings & codes', disc:'Discussions', ai:'AI answers'};
let searchState = {q:'', cat:'all', topic:'', sel:0, sort:'rel', filters:false, mode: LS.get('smode', 'words')};
const RECENT = () => LS.get('recent', []);
function addRecent(q){ q = q.trim(); if (q.length < 3) return; const r = RECENT().filter(x => x !== q); r.unshift(q); LS.set('recent', r.slice(0, 12)); }
let recentTimer;
function viewSearch(){
  navActive('search');
  document.body.classList.add('searching');
  view.innerHTML = `<div class="split"><section class="rlist"><div class="rtool"><span id="rcount"></span><span class="rtool-btns"><button id="bfilt" class="${searchState.filters ? 'on' : ''}">Filters</button><select id="bmode" title="How to match the query"><option value="words">Match: words</option><option value="both">Match: words + meaning</option><option value="meaning">Match: meaning</option></select><select id="bsort" title="Sort"><option value="rel" title="Topic summaries first, then formulas, then everything else by relevance">Sort: best match</option><option value="pure">Sort: relevance only</option><option value="src">Sort: course order</option><option value="type">Sort: type</option></select><button id="bsyn">Syntax</button></span></div>
    <div id="fpanel" ${searchState.filters ? '' : 'hidden'}></div><div id="synhelp" hidden>${syntaxHelp()}</div><div id="results"></div></section>
    <aside class="preview" id="preview" hidden></aside></div>`;
  document.title = (searchState.q ? 'Search: ' + searchState.q + ' · ' : '') + 'MGEN 5340 Study Database';
  $('#bsort').value = searchState.sort;
  $('#bmode').value = searchState.mode; $('#bmode').onchange = e => { searchState.mode = e.target.value; LS.set('smode', searchState.mode); runSearch(); };
  $('#bsort').onchange = e => { searchState.sort = e.target.value; runSearch(); };
  $('#bfilt').onclick = () => { searchState.filters = !searchState.filters; $('#fpanel').hidden = !searchState.filters; $('#bfilt').classList.toggle('on', searchState.filters); };
  $('#bsyn').onclick = () => { const h = $('#synhelp'); h.hidden = !h.hidden; };
  runSearch();
}
function syntaxHelp(){
  const ex = (q, d) => `<tr><td><a href="#search?q=${encodeURIComponent(q)}"><code>${esc(q)}</code></a></td><td>${d}</td></tr>`;
  return `<table class="syn">${[
    ex('kriging variance', 'All words (any form: krige, kriged, kriging)'),
    ex('"conditional bias"', 'Exact phrase'),
    ex('nugget -lab', 'Exclude a word'),
    ex('reserve OR resource', 'Either word (also <code>|</code>)'),
    ex('(PEA | PFS) accuracy', 'Group alternatives'),
    ex('variogra*', 'Wildcard (<code>*</code> any letters, <code>?</code> one letter)'),
    ex('title:lognormal', 'Only in titles (<code>text:</code> only in body)'),
    ex('type:question is:missed', 'Type: question, page, formula, calc, bank, post, summary'),
    ex('source:exam2', 'Source: exam, quiz, lab, notes, instructions, reading, guide, jorc, cim, sme, notebook, discussion, mine (your added files); add a number'),
    ex('topic:12', 'Module 1–13 (<code>topic:labs</code> for Raven Ridge labs)'),
    ex('has:feedback', 'has:feedback, has:ocr, has:figure, has:highlight · is:missed, is:correct, is:mine, is:bookmarked, is:ai (or -is:ai to hide AI answers)'),
    ex('source:(jorc|cim) "reasonable prospects"', 'Field with alternatives')].join('')}</table><p class="small">Abbreviations expand automatically: OK, SK, IDS, CI, SE, SD, QP, PEA, PFS, CV, BM… Press <kbd>/</kbd> to search, <kbd>↓</kbd>/<kbd>↑</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close the preview.</p>`;
}
function sortRes(res){
  if (searchState.sort === 'pure') return res;
  if (searchState.sort === 'rel'){ const tier = x => x.tierOk === false ? 2 : x.d.type === 'summary' ? 0 : x.d.type === 'formula' ? 1 : 2; return res.map((x, i) => [x, i]).sort((a, b) => tier(a[0]) - tier(b[0]) || a[1] - b[1]).map(a => a[0]); }
  const order = {exam:0, quiz:1, lab:2, discussion:3, notes:4, labdoc:5, summary:6, formula:7, calculator:8, bank:9, guide:10, reading:11, activity:12, notebook:13};
  const tord = {summary:0, question:1, formula:2, calc:3, page:4, bank:5, post:6, discprompt:7, doc:8};
  return res.slice().sort(searchState.sort === 'src' ? (a, b) => (order[a.d.src] ?? 20) - (order[b.d.src] ?? 20) || (a.d.srcn || 0) - (b.d.srcn || 0) || b.s - a.s : (a, b) => (tord[a.d.type] ?? 20) - (tord[b.d.type] ?? 20) || b.s - a.s);
}
let LAST = null, semTimer = 0;
function semLine(sem){ const rel = SEM.related(sem.text, 6).map(x => x.stem).filter(st => !sem.exp.includes(st)); const w = st => rawOf(st)[0]; return `<div class="semline small">${sem.exp.length ? `Also matching: ${sem.exp.slice(0, 6).map(st => `<i>${esc(w(st))}</i>`).join(', ')}. ` : ''}${rel.length ? `Related: ${rel.map(st => `<a href="#search?q=${encodeURIComponent(w(st))}">${esc(w(st))}</a>`).join(' · ')}` : ''}</div>`; }
function runSearch(){
  const box = $('#results'); if (!box) return;
  const s = searchState;
  const fp = $('#fpanel');
  if (!s.q.trim()){
    $('#rcount').textContent = '';
    if (fp) fp.innerHTML = '';
    closePreview();
    const rec = RECENT();
    box.innerHTML = `<div class="home"><div class="homelogo"><svg class="logo" viewBox="0 0 28 28" aria-hidden="true"><path class="lt" d="M14 2 26 8.5 14 15 2 8.5Z"/><path class="ll" d="M2 8.5 14 15V27L2 20.5Z"/><path class="lr" d="M26 8.5 14 15V27L26 20.5Z"/><path class="lx" d="M8 5.2 20 11.8M20 5.2 8 11.8"/></svg>MGEN 5340</div><p class="homesub">Mineral Evaluation study database. Search every exam, quiz, lab, note, reading, reporting code, discussion, formula and calculator. <span class="small">v${APP_VERSION}</span></p>
      ${rec.length ? `<h4>Recent searches</h4><div class="recent">${rec.map(r => `<a href="#search?q=${encodeURIComponent(r)}">${esc(r)}</a>`).join('')}<button id="clrrec" class="linkbtn">clear</button></div>` : ''}
      <h4>Try</h4><div class="recent">${['equivalent grade', '"conditional bias"', 'nugget sill range', 'PFS reserves', 'type:question is:missed', 'source:jorc "competent person"', 'standard error', 'kriging -simple'].map(r => `<a href="#search?q=${encodeURIComponent(r)}">${esc(r)}</a>`).join('')}</div>
      <h4>Query syntax</h4>${syntaxHelp()}</div>`;
    const c = $('#clrrec'); if (c) c.onclick = () => { LS.set('recent', []); runSearch(); };
    return;
  }
  if (!SEM.ready() && s.mode !== 'words'){ $('#rcount').textContent = 'Building the meaning index (first search only)…'; $('#results').innerHTML = ''; clearTimeout(semTimer); semTimer = setTimeout(() => { SEM.search(''); runSearch(); }, 30); return; }
  const t0 = performance.now();
  const r = search(s.q, s);
  if (r.error){ $('#rcount').textContent = ''; box.innerHTML = `<div class="qerr"><b>Query error:</b> ${esc(r.error)}. Close every quote and bracket, and put a term after OR, AND or NOT. Quote a word to search for it literally, e.g. <code>"OR"</code>.</div>`; closePreview(); return; }
  const res = sortRes(r.res); LAST = {res, groups: r.groups};
  const counts = {}; r.all.forEach(x => counts[x.d.cat] = (counts[x.d.cat] || 0) + 1);
  const tcounts = {}; r.all.filter(x => !s.cat || s.cat === 'all' || x.d.cat === s.cat).forEach(x => (x.d.topics || []).forEach(t => tcounts[t] = (tcounts[t] || 0) + 1));
  if (fp) fp.innerHTML = `<div class="filters">${Object.entries(CAT_LABEL).map(([k, v]) => `<button class="fchip ${s.cat === k ? 'on' : ''}" data-cat="${k}">${v} <span>${k === 'all' ? r.all.length : (counts[k] || 0)}</span></button>`).join('')}</div><div class="filters">${['', ...Object.keys(TOPICS)].map(k => `<button class="fchip sm ${String(s.topic) === k ? 'on' : ''}" data-topic="${k}">${k === '' ? 'All topics' : k === '0' ? 'Labs' : 'M' + k}${k !== '' ? ` <span>${tcounts[k] || 0}</span>` : ''}</button>`).join('')}</div>`;
  if (fp){ fp.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { s.cat = b.dataset.cat; s.sel = 0; runSearch(); }); fp.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => { s.topic = b.dataset.topic; s.sel = 0; runSearch(); }); }
  const filt = (s.cat && s.cat !== 'all') || s.topic !== '';
  $('#rcount').innerHTML = `<b>${res.length}</b> result${res.length === 1 ? '' : 's'}${filt ? ' (filtered)' : ''} · ${(performance.now() - t0).toFixed(0)} ms${r.partial ? ' · <span class="warn">no result had every word; showing closest</span>' : ''}${r.fallback ? ' · <span class="warn">no result had every word; ranked by words + meaning</span>' : ''}${r.sem && r.sem.used.length + r.sem.exp.length ? semLine(r.sem) : ''}`;
  if (r.needSem){ clearTimeout(semTimer); semTimer = setTimeout(() => { SEM.search(''); if (searchState.q === s.q) runSearch(); }, 250); }
  const top = res.slice(0, 120);
  box.innerHTML = top.length ? top.map((x, i) => resultItem(x.d, i, r.groups)).join('') + (res.length > 120 ? `<p class="muted small">Showing the top 120. Add words or filters to narrow.</p>` : '') : (r.all.length ? `<div class="noresult"><b>${r.all.length}</b> result${r.all.length === 1 ? ' is' : 's are'} hidden by the filters. <button id="clrfilt" class="btn sm ghost">Clear filters</button></div>` : `<div class="noresult">No results for <b>${esc(s.q)}</b>. Try fewer words, a wildcard (<code>krig*</code>), or check the spelling.</div>`);
  const cf = $('#clrfilt'); if (cf) cf.onclick = () => { s.cat = 'all'; s.topic = ''; runSearch(); };
  box.querySelectorAll('.ritem').forEach(el => {
    el.addEventListener('click', e => { if (e.target.closest('a.rt') && !e.ctrlKey && !e.metaKey) return; if (e.target.closest('a')) return; selectResult(+el.dataset.i, true); });
  });
  if (top.length){ s.sel = Math.min(s.sel || 0, top.length - 1); if (window.innerWidth > 900) selectResult(s.sel, false); else closePreview(); } else closePreview();
  clearTimeout(recentTimer); if (res.length) recentTimer = setTimeout(() => addRecent(s.q), 1500);
}
function openHref(d){
  switch (d.type){
    case 'question': return `#item/${d.ref._it.id}/${d.ref.id}`;
    case 'page': return `#doc/${d.ref.d.id}/${d.ref.page}`;
    case 'ai': return `#doc/${d.ref.doc}/${d.ref.page}/ai-${d.ref.id}`;
    case 'formula': return `#formulas/${d.ref.id}`;
    case 'calc': return `#calc/${d.ref.id}`;
    case 'summary': return `#topic/${d.ref}`;
    case 'post': return `#item/${d.ref.it.id}`;
    case 'doc': case 'discprompt': return `#item/${d.ref.id}`;
    case 'bank': return `#topic/${(d.ref.t || [])[0] ?? ''}`;
  }
  return '#search';
}
function srcLabel(d){
  if (d.type === 'question') return `${KIND_LABEL[d.ref._it.kind]} · ${esc(d.ref.type)}${d.ref.missed ? ' · <span class="bad">missed</span>' : ''}${d.ref.feedback ? ' · feedback' : ''}`;
  if (d.type === 'ai') return `${AITAG} answer · ${KIND_LABEL[d.ref.d.kind]}: ${esc(d.ref.d.title.replace(/^[^:]*: /, ''))}, p. ${d.ref.page}`;
  if (d.type === 'page') return `${KIND_LABEL[d.ref.d.kind]} · ${d.ref.d.kind === 'mine' ? (d.ref.d.unit || 'section').toLowerCase() : 'page'} ${d.ref.page}${d.sec ? ` · <span class="secname">§ ${esc(d.sec)}</span>` : ''}`;
  return esc(d.sub);
}
function resultItem(d, i, groups){
  return `<div class="ritem t-${d.type}" data-i="${i}"><div class="rhead"><span class="rdot"></span><a class="rt" href="${openHref(d)}">${highlight(d.title, groups)}</a></div>
    <div class="rmeta">${srcLabel(d)} <span class="chips">${topicChips(d.topics)}</span></div>
    <div class="rsnip">${snippet(d.text, groups, 240)}</div></div>`;
}
function selectResult(i, user){
  if (!LAST) return; const x = LAST.res[i]; if (!x) return;
  searchState.sel = i;
  document.querySelectorAll('.ritem').forEach(el => el.classList.toggle('sel', +el.dataset.i === i));
  const el = document.querySelector(`.ritem[data-i="${i}"]`); if (el && user !== false) el.scrollIntoView({block: 'nearest'});
  const pv = $('#preview'); if (!pv) return;
  const d = x.d;
  pv.hidden = false; document.body.classList.add('haspreview');
  pv.innerHTML = `<div class="pvhead"><h2>${highlight(d.title, LAST.groups)}</h2><div class="pvbtns"><a href="${openHref(d)}" title="Open full page">↗</a><button id="pvexp" title="Expand">⤢</button><button id="pvclose" title="Close (Esc)">×</button></div></div><div class="pvmeta">${srcLabel(d)} <span class="chips">${topicChips(d.topics)}</span></div><div class="pvbody">${renderResultFull(d, LAST.groups)}</div>`;
  pv.scrollTop = 0;
  bindCalcs(pv);
  $('#pvclose').onclick = closePreview;
  $('#pvexp').onclick = () => document.body.classList.toggle('pvwide');
  if (d.type === 'page'){ const m = pv.querySelector('.pvbody mark'); if (m) m.scrollIntoView({block: 'center'}); pv.scrollTop = Math.max(0, pv.scrollTop - 10); }
}
function closePreview(){ const pv = $('#preview'); if (pv){ pv.hidden = true; pv.innerHTML = ''; } document.body.classList.remove('haspreview', 'pvwide'); document.querySelectorAll('.ritem.sel').forEach(e => e.classList.remove('sel')); }
document.addEventListener('keydown', e => {
  if (!document.body.classList.contains('searching') || !LAST) return;
  const inInput = /input|textarea|select/i.test(document.activeElement.tagName) && document.activeElement.id !== 'q';
  if (inInput || e.altKey || e.ctrlKey || e.metaKey) return;
  const n = Math.min(LAST.res.length, 120);
  if (e.key === 'ArrowDown' || (e.key === 'j' && document.activeElement.id !== 'q')){ e.preventDefault(); selectResult(Math.min(n - 1, (searchState.sel || 0) + (document.querySelector('.ritem.sel') ? 1 : 0))); }
  else if (e.key === 'ArrowUp' || (e.key === 'k' && document.activeElement.id !== 'q')){ e.preventDefault(); selectResult(Math.max(0, (searchState.sel || 0) - 1)); }
  else if (e.key === 'Enter' && document.querySelector('.ritem.sel')){ e.preventDefault(); location.hash = openHref(LAST.res[searchState.sel].d); }
  else if (e.key === 'Escape' && !$('#preview').hidden && document.activeElement.id !== 'q'){ closePreview(); }
});
function renderResultFull(d, groups){
  switch (d.type){
    case 'question': return qCard(d.ref, {stimOpen:true});
    case 'bank': return bankCard(d.ref);
    case 'formula': return formulaCard(d.ref);
    case 'calc': return calcCard(d.ref);
    case 'summary': return summaryCard(d.ref) + `<p><a href="#topic/${d.ref}">Open topic page</a></p>`;
    case 'page': { const raw = d.ref.d.pages[d.ref.page - 1] || ''; return `<div class="pagetext" data-hk="doc:${d.ref.d.id}:${d.ref.page}">${aiFill(headHtml(d.ref.d.mono ? highlight(d.text, groups) : HASTEX.test(raw) ? texHl(aiMark(raw, d.ref.d.id, d.ref.page), groups) : highlight(aiMark(raw, d.ref.d.id, d.ref.page), groups))).replace(/\n/g, '<br>')}</div><p>${!d.ref.d.file || d.ref.d.kind === 'notebook' ? '' : isPdf(d.ref.d) ? `<a class="btn" href="${d.ref.d.file}#page=${d.ref.page}" target="_blank">Open original PDF at page ${d.ref.page}</a>` : `<a class="btn" href="${d.ref.d.file}" target="_blank">Open original file</a>`} <a class="btn ghost" href="#doc/${d.ref.d.id}/${d.ref.page}">View all pages as text</a></p>`; }
    case 'post': { const p = d.ref.it.posts[d.ref.i]; return `<div class="post ${p.own ? 'mine' : ''}"><div data-hk="post:${d.ref.it.id}:${d.ref.i}">${p.html || highlight(p.text, groups)}</div></div><p><a href="#item/${d.ref.it.id}">Open discussion</a></p>`; }
    case 'discprompt': return `<div class="post">${d.ref.prompt}</div>`;
    case 'doc': return `<div class="pagetext">${highlight(d.text, groups)}</div><p><a href="#item/${d.ref.id}">Open</a></p>`;
    case 'ai': return `<p class="aiq"><b>Question</b> (${esc(d.ref.d.title)}, p. ${d.ref.page}): ${highlight(d.ref.q, groups)}</p>${aiBox(d.ref, true, groups)}<p><a class="btn ghost" href="${openHref(d)}">See the question in context</a></p>`;
  }
  return '';
}

function viewBrowse(){
  navActive('browse');
  const group = (title, list) => `<div class="bgroup"><h3>${title}</h3><ul>${list.join('')}</ul></div>`;
  const itemLi = it => `<li><a href="#item/${it.id}">${esc(it.title)}</a> ${it.score ? `<span class="pts ${it.score[0] >= it.score[1] ? 'ok' : 'part'}">${M.fmt(it.score[0],2)}/${M.fmt(it.score[1],2)}</span>` : ''}${(it.questions || []).some(q => q.missed || q.feedback) ? ' <span class="flag">missed/feedback</span>' : ''}</li>`;
  const docLi = d => `<li><a href="#doc/${d.id}">${esc(d.title)}</a> <a class="small" href="${d.file}" target="_blank">PDF</a></li>`;
  const byKind = k => DB.items.filter(i => i.kind === k).sort((a,b) => a.num - b.num);
  const docs = k => DB.docs.filter(d => d.kind === k).sort((a,b) => (a.title > b.title ? 1 : -1)).sort((a,b) => (parseInt(a.title.replace(/\D+/,'')) || 0) - (parseInt(b.title.replace(/\D+/,'')) || 0));
  setView(`<h2>Browse</h2>
  <div class="topicgrid">${Object.entries(TOPICS).map(([k, v]) => `<a class="topic" href="#topic/${k}"><b>${k === '0' ? 'Labs' : 'M' + k}</b> ${esc(v)}</a>`).join('')}</div>
  <div class="bcols">${group('Exams', byKind('exam').map(itemLi))}${group('Module quizzes', byKind('quiz').map(itemLi))}${group('Lab submissions', byKind('lab').map(itemLi))}${group('Discussions', byKind('discussion').map(itemLi))}
  ${group('Module notes (PDF)', docs('notes').map(docLi))}${group('Lab instructions (PDF)', docs('labdoc').map(docLi))}${group('Reporting codes (JORC, CIM, SME)', docs('guide').map(docLi))}${group('Readings', docs('reading').map(docLi))}${group('Activities', docs('activity').map(docLi))}${group('Your added files', docs('mine').map(d => `<li><a href="#doc/${d.id}">${esc(d.title)}</a> <span class="small muted">${esc(d.fmt.toUpperCase())}</span></li>`).concat([`<li><a href="#mine">Add or manage files…</a></li>`]))}${group('Student Python notebook', docs('notebook').map(d => `<li><a href="#doc/${d.id}">${esc(d.title.replace('Your Python notebook: ', ''))}</a></li>`))}</div>`, 'Browse');
}
function viewItem(id, anchor){
  navActive('browse');
  const it = ITEMS[id]; if (!it) return setView('<p>Not found.</p>');
  let html = `<p class="crumbs"><a href="#browse">Browse</a> › ${KIND_LABEL[it.kind]}</p><h2>${esc(it.title)}</h2>`;
  if (it.score) html += `<p class="meta">Score: <b>${M.fmt(it.score[0],2)} / ${M.fmt(it.score[1],2)}</b>${it.due ? ' · Due ' + esc(it.due) : ''} · ${it.questions.length} questions · <span class="chips">${topicChips(it.mods)}</span></p>`;
  if (it.note) html += `<div class="warnbox">${esc(it.note)}</div>`;
  if (it.questions && it.questions.length){
    html += `<p><label><input type="checkbox" id="hideans"> Hide answers (self-test)</label></p><div id="qlist">`;
    let lastStim = null;
    it.questions.forEach(q => {
      if (q.stim && q.stim !== lastStim){ html += `<div class="stimgroup"><h4>${esc(q.stimTitle || 'Given information')}</h4><div class="stimbody">${q.stim}</div>${ocrBox(q.ocrStim)}</div>`; lastStim = q.stim; }
      else if (!q.stim) lastStim = null;
      html += qCard(q, {noStim:true});
    });
    html += '</div>';
  }
  if (it.docText) html += `<h3>Submitted text${it.docgen ? ' ' + GENTAG : ''}</h3><div class="pagetext" data-hk="sub:${it.id}">${esc(it.docText)}</div>`;
  if (it.kind === 'discussion'){
    html += it.prompt ? `<details class="stim"><summary>Discussion prompt</summary><div class="stimbody">${it.prompt}</div>${ocrBox(it.ocr)}</details>` : '<div class="warnbox">This saved page contains no prompt or posts.</div>';
    const posts = (it.posts || []).slice().sort((a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0));
    posts.forEach(p => { const pi = it.posts.indexOf(p); html += p.own ? `<div class="post mine"><div class="lbl">Student post (graded copy)${p.gen ? ' ' + GENTAG : ''}</div><div data-hk="post:${it.id}:${pi}">${p.html}</div>${ocrBox(p.ocr, 'Text read from the screenshots (OCR)')}</div>` : `<details class="post"><summary>${esc(p.author)}</summary><div data-hk="post:${it.id}:${pi}">${esc(p.text)}</div>${ocrBox(p.ocr, 'Text read from their screenshots (OCR; images not included)')}</details>`; });
    if (posts.length) html += `<p class="muted">Only top-level posts were saved; replies and instructor comments are not in the files.</p>`;
  }
  setView(html, it.title);
  const hb = $('#hideans'); if (hb) hb.onchange = () => $('#qlist').classList.toggle('hideans', hb.checked);
  if (anchor){ const el = document.getElementById(anchor); if (el){ el.scrollIntoView({block:'start'}); el.classList.add('flash'); } }
}
function isPdf(d){ return d.kind !== 'notebook' && (d.kind !== 'mine' || d.fmt === 'pdf'); }
function viewDoc(id, page, anchor){
  navActive('browse');
  const d = DOCS[id]; if (!d) return setView('<p>Not found.</p>');
  let html = `<p class="crumbs"><a href="#browse">Browse</a> › ${KIND_LABEL[d.kind]}</p><h2>${esc(d.title)}</h2><p>${d.file ? `<a class="btn" href="${d.file}" target="_blank">${d.kind === 'notebook' ? 'Download original .ipynb' : isPdf(d) ? 'Open original PDF' : 'Open original file'}</a>` : ''} ${d.kind === 'mine' ? `<a class="btn ghost" href="#mine">Manage your files</a>` : ''} <span class="chips">${topicChips(d.mods)}</span></p>`;
  if (d.kind === 'mine' && !d.file) html += `<p class="small muted">Original file not stored (imported text only).</p>`;
  const H = docHeads(d).filter(h => h.lvl <= 3);
  if (H.length >= 3) html += `<details class="toc" open><summary>Contents <span class="muted small">(${H.length} sections)</span></summary><ol>${H.map(h => `<li class="tl${h.lvl}"><a href="#doc/${d.id}/${h.page}" data-jump="h${h.page}-${h.k}">${esc(h.t)}</a> <span class="muted small">p. ${h.page}</span></li>`).join('')}</ol></details>`;
  if (d.pages.every(p => !p.trim())) html += `<div class="warnbox">This ${isPdf(d) ? 'PDF is a scanned image with no text layer' : 'file has no readable text'}. Open the original to read it.</div>`;
  d.pages.forEach((p, i) => { html += `<div class="pageblock" id="p${i+1}"><div class="pagehead">${bmBtn(`doc:${d.id}:${i+1}`, `${d.title}, ${isPdf(d) ? 'p.' : (d.unit || 'section').toLowerCase()} ${i+1}`, `#doc/${d.id}/${i+1}`, 'page')}${d.kind === 'notebook' ? 'Section ' + (i+1) : !isPdf(d) ? (d.unit || 'Section') + ' ' + (i+1) : `Page ${i+1}${d.file ? ` <a href="${d.file}#page=${i+1}" target="_blank">open in PDF</a>` : ''}`}</div>${d.mono ? `<pre class="nb">${esc(p)}</pre>` : `<div class="pagetext" data-hk="doc:${d.id}:${i+1}">${aiFill(headHtml(esc(aiMark(p, d.id, i + 1)), `h${i+1}`)).replace(/^\[(Scanned page|Text read from figures)([^\]]*)\]$/gm, '<span class="ocrlbl">$1$2</span>').replace(/\n/g,'<br>')}</div>`}${d.note && i === 0 ? `<div class="warnbox">${esc(d.note)}</div>` : ''}</div>`; });
  setView(html, d.title);
  const ael = anchor && document.getElementById(anchor);
  if (ael){ if (ael.tagName === 'DETAILS') ael.open = true; ael.scrollIntoView({block: 'center'}); ael.classList.add('flash'); }
  else if (page){ const el = document.getElementById('p' + page); if (el) el.scrollIntoView(); }
}
function summaryCard(k){
  const S = (window.SUMMARY || {})[k]; if (!S) return '';
  const li = a => (a || []).map(x => `<li>${x}</li>`).join('');
  const fl = (S.f || []).map(id => { const f = FORMULAS.find(x => x.id === id); return f ? `<a href="#formulas/${id}">Formula: ${esc(f.title)}</a>` : ''; }).join('');
  const cl = (S.c || []).map(id => { const c = CALCS.find(x => x.id === id); return c ? `<a href="#calc/${id}" data-popcalc="${id}">Calculator: ${esc(c.title)}</a>` : ''; }).join('');
  return `<div class="sumcard" data-hk="sum:${k}"><div class="big">${bmBtn('sum:' + k, `Topic summary: ${+k === 0 ? 'Labs' : 'Module ' + k}: ${TOPICS[k]}`, '#topic/' + k, 'summary')}<b>Summary.</b> ${S.big}</div><div class="sumcols"><div><h4>Fast answers</h4><ul>${li(S.fast)}</ul></div><div>${S.nums && S.nums.length ? `<h4>Numbers and formulas</h4><ul>${li(S.nums)}</ul>` : ''}${S.traps && S.traps.length ? `<h4>Watch out (from graded work)</h4><ul class="traps">${li(S.traps)}</ul>` : ''}</div></div>${fl || cl ? `<div class="sumlinks">${fl}${cl}</div>` : ''}</div>`;
}
function viewTopic(k){
  navActive('browse');
  k = +k; const name = TOPICS[k];
  const qs = []; DB.items.forEach(it => (it.questions || []).forEach(q => { if ((q.t || []).includes(k)) qs.push(q); }));
  const docs = DB.docs.filter(d => d.mods.includes(k));
  const fs = FORMULAS.filter(f => f.t.includes(k)), cs = CALCS.filter(c => c.t.includes(k)), bs = BANK.filter(b => b.t.includes(k));
  const items = DB.items.filter(it => (it.mods || []).includes(k) && it.kind !== 'exam');
  setView(`<p class="crumbs"><a href="#browse">Browse</a> › Topic</p><h2>${k === 0 ? 'Labs' : 'Module ' + k}: ${esc(name)}</h2>
   ${summaryCard(k)}
   <p><a class="btn" href="#quiz/topic/${k}">Quiz me on this topic</a>${[10, 11, 12].includes(k) ? ' <a class="btn ghost" href="#calc/playground">Open the kriging playground</a>' : ''}</p>
   <div class="bcols"><div class="bgroup"><h3>Notes and documents</h3><ul>${docs.map(d => `<li><a href="#doc/${d.id}">${esc(d.title)}</a>${d.kind === 'mine' ? ' <span class="small muted">(your file)</span>' : ''}</li>`).join('') || '<li class="muted">None</li>'}</ul></div>
   <div class="bgroup"><h3>Assignments</h3><ul>${items.map(it => `<li><a href="#item/${it.id}">${esc(it.title)}</a></li>`).join('') || '<li class="muted">None</li>'}</ul></div>
   <div class="bgroup"><h3>Formulas and calculators</h3><ul>${fs.map(f => `<li><a href="#formulas/${f.id}">${esc(f.title)}</a></li>`).join('')}${cs.map(c => `<li><a href="#calc/${c.id}" data-popcalc="${c.id}">Calculator: ${esc(c.title)}</a></li>`).join('') || ''}</ul></div></div>
   <h3>Past questions tagged to this topic (${qs.length})</h3>${qs.map(q => qCard(q)).join('') || '<p class="muted">None</p>'}
   <h3>Practice bank (${bs.length})</h3>${bs.map(bankCard).join('')}`, name);
  bindCalcs(view);
}
function viewMissed(){
  navActive('missed');
  const qs = []; DB.items.slice().sort((a,b) => itemOrder(a) - itemOrder(b)).forEach(it => (it.questions || []).forEach(q => { if (q.missed || q.feedback) qs.push(q); }));
  const lost = qs.reduce((s, q) => s + (q.pts ? q.pts[1] - q.pts[0] : 0), 0);
  setView(`<h2>Missed points and grader feedback</h2><p class="meta">${qs.length} questions where you lost points or the grader left feedback (${M.fmt(lost,2)} points lost in total). Numeric answers that Canvas labels "Incorrect answer" but still gave full credit (rounding variants) are not counted here.</p>${qs.map(q => qCard(q, {stimOpen:false})).join('')}`, 'Missed');
}
function viewFormulas(id){
  navActive('formulas');
  setView(`<h2>Formula sheet</h2><p class="meta">Restated from the module notes with worked examples from the quizzes and exams. Equations in the PDFs do not extract cleanly, so use this page for formulas and the PDFs for context.</p><div class="toc">${FORMULAS.map(f => `<a href="#formulas/${f.id}">${esc(f.title)}</a>`).join('')}</div>${FORMULAS.map(formulaCard).join('')}
   <div class="fcard"><h3>t critical values (two-tailed)</h3>${tTable()}</div>`, 'Formulas');
  if (id){ const el = document.getElementById(id); if (el) el.scrollIntoView(); }
}
function tTable(){
  let h = '<table class="tt"><tr><th>df</th><th>90%</th><th>95%</th><th>99%</th></tr>';
  for (let df = 1; df <= 30; df++) h += `<tr><td>${df}</td><td>${M.tcrit(90, df)}</td><td>${M.tcrit(95, df)}</td><td>${M.tcrit(99, df)}</td></tr>`;
  [[40,'40'],[60,'60'],[120,'120'],[1e9,'∞']].forEach(([d, l]) => h += `<tr><td>${l}</td><td>${M.tcrit(90, d)}</td><td>${M.tcrit(95, d)}</td><td>${M.tcrit(99, d)}</td></tr>`);
  return h + '</table><p class="small">Excel: =T.INV.2T(0.05, df)</p>';
}
function calcCard(c){
  if (c.pg) return `<div class="calc pgcard" id="playground-card"><h3>${bmBtn('c:playground', 'Tool: ' + c.title, '#calc/playground', 'calc')}${esc(c.title)} <span class="chips">${topicChips(c.t)}</span></h3><p>Drag samples and the target on a map and watch ordinary kriging, simple kriging and IDW weights, the estimate and the kriging variance update live. Presets show the screen effect, declustering, a pure nugget, anisotropy and estimating beyond the range.</p><p><a class="btn" href="#calc/playground">Open the playground</a></p></div>`;
  return `<div class="calc" id="${c.id}" data-calc="${c.id}"><h3>${bmBtn('c:' + c.id, 'Calculator: ' + c.title, '#calc/' + c.id, 'calc')}${esc(c.title)} <span class="chips">${topicChips(c.t)}</span> <button class="btn sm ghost" data-popcalc="${c.id}">Open in floating calculator</button></h3><div class="cin">${c.inputs.map(i => `<label>${esc(i.label)}${i.type === 'area' ? `<textarea data-k="${i.k}" rows="${Math.min(8, Math.max(3, String(i.def).split('\n').length + 1))}">${esc(i.def)}</textarea>` : `<input data-k="${i.k}" value="${esc(i.def)}">`}</label>`).join('')}</div><div class="cout"></div></div>`;
}
function bindCalcs(root){
  root.querySelectorAll('.calc').forEach(el => {
    const c = CALCS.find(x => x.id === el.dataset.calc); if (!c) return;
    const run = () => { const v = {}; el.querySelectorAll('[data-k]').forEach(i => v[i.dataset.k] = i.value); try { el.querySelector('.cout').innerHTML = c.run(v); } catch(e){ el.querySelector('.cout').textContent = 'Check inputs (' + e.message + ')'; } };
    el.querySelectorAll('[data-k]').forEach(i => i.oninput = run); run();
  });
}
function viewCalc(id){
  if (id === 'playground') return viewPlayground();
  navActive('calc');
  setView(`<h2>Calculators</h2><p class="meta">Defaults reproduce problems from the quizzes and exams so you can check them. Edit any field; results update as you type. Every tool here is also in the floating <a href="#" data-popcalc="">Calculator</a> (Alt+C), which stays open while you read other pages.</p>${calcCard(PG_REF)}<div class="toc">${CALCS.map(c => `<a href="#calc/${c.id}">${esc(c.title)}</a>`).join('')}</div>${CALCS.map(calcCard).join('')}`, 'Calculators');
  bindCalcs(view);
  if (id){ const el = document.getElementById(id); if (el) el.scrollIntoView(); }
}
function viewPlayground(){
  navActive('calc');
  setView('<p class="crumbs"><a href="#calc">Tools</a> › Playground</p><div id="pgroot"></div>', 'Kriging playground');
  Playground.render(document.getElementById('pgroot'));
}
function viewIndex(){
  navActive('index');
  const letters = {}; TERMS.slice().sort((a, b) => a.localeCompare(b)).forEach(t => { const l = t[0].toUpperCase(); (letters[l] = letters[l] || []).push(t); });
  setView(`<h2>Index of key terms</h2><p class="meta">Each term runs a search across everything.</p><div class="index">${Object.entries(letters).map(([l, ts]) => `<div><h3>${l}</h3>${ts.map(t => `<a href="#search?q=${encodeURIComponent(/\s/.test(t) ? '"' + t + '"' : t)}">${esc(t)}</a>`).join('')}</div>`).join('')}</div>`, 'Index');
}
function viewMine(){
  navActive('mine');
  const fmtSize = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const mine = DB.docs.filter(d => d.kind === 'mine');
  const row = d => { const chars = d.pages.reduce((a, p) => a + p.length, 0); const empty = !chars;
    return `<tr data-id="${d.id}"><td><input class="mtitle" value="${esc(d.title)}" aria-label="Title"><div class="small muted">${esc(d.name)} · ${esc(d.fmt.toUpperCase())} · ${fmtSize(d.size || 0)}</div>${empty ? `<div class="small bad">No text found${d.fmt === 'pdf' ? ' (scanned PDF without a text layer, so it cannot be searched)' : ''}.</div>` : ''}</td>
      <td>${d.pages.length} ${esc((d.unit || 'section').toLowerCase())}${d.pages.length === 1 ? '' : 's'}<div class="small muted">${chars.toLocaleString()} characters</div></td>
      <td><input class="mmods" value="${(d.mods || []).map(m => m === 0 ? 'labs' : m).join(', ')}" placeholder="e.g. 8, 11" aria-label="Modules"></td>
      <td class="mact"><a class="btn sm ghost" href="#doc/${d.id}">View</a> <a class="btn sm ghost" href="#search?q=${encodeURIComponent('source:mine ')}">Search</a> <button class="btn sm ghost mdel">Remove</button></td></tr>`; };
  setView(`<h2>Your files</h2>
  <p>Add your own notes, slides or readings and they become searchable next to the course material. Files are read and stored <b>only in this browser on this computer</b>. Nothing is uploaded, and your files are not part of the zip if you share it.</p>
  <label class="drop" id="drop"><input type="file" id="mfile" multiple accept="${window.MINE ? MINE.ACCEPT : ''}"><b>Choose files</b> or drop them here<span class="small muted">PDF, Word (.docx), PowerPoint (.pptx), text (.txt, .md, .csv) or HTML. Scanned PDFs without a text layer cannot be searched.</span></label>
  <div id="mprog"></div>
  ${mine.length ? `<table class="mtable"><thead><tr><th>File</th><th>Size</th><th>Modules <span class="small muted">(for filters and topic pages)</span></th><th></th></tr></thead><tbody>${mine.map(row).join('')}</tbody></table>` : `<p class="muted">No files added yet.</p>`}
  <h3>Move or share your files</h3>
  <p class="small">Export saves the extracted text of all your files as one .json file (originals are not included). Import it in another browser, or give it to a classmate to load into their copy of the app.</p>
  <p><button class="btn ghost" id="mexp" ${mine.length ? '' : 'disabled'}>Export my files (.json)</button> <label class="btn ghost">Import .json<input type="file" id="mimp" accept=".json,application/json" hidden></label></p>
  <p class="small muted">Removing browser data (cookies and site data) for local files also removes these files.</p>`, 'Your files');
  if (!window.MINE){ $('#mprog').innerHTML = '<p class="warn">File storage is not available.</p>'; return; }
  MINE.available().then(ok => { if (!ok) $('#mprog').innerHTML = `<p class="warn">This browser blocks storage for pages opened from a file, so added files cannot be saved. Use Chrome or Edge.</p>`; });
  const prog = $('#mprog');
  const handle = async files => {
    files = [...files]; if (!files.length) return;
    let ok = 0;
    for (const f of files){
      const line = document.createElement('div'); line.className = 'mline'; line.textContent = `Reading ${f.name}…`; prog.appendChild(line);
      try {
        const r = await MINE.add(f, (i, n) => { line.textContent = `Reading ${f.name}: page ${i} of ${n}`; });
        const chars = r.pages.reduce((a, p) => a + p.length, 0);
        line.innerHTML = `<span class="okt">Added</span> ${esc(f.name)}: ${r.pages.length} ${esc(r.unit.toLowerCase())}${r.pages.length === 1 ? '' : 's'}, ${chars.toLocaleString()} characters${chars ? '' : ' <b class="bad">(no text found)</b>'}`;
        ok++;
      } catch (e){ line.innerHTML = `<span class="bad">Could not add</span> ${esc(f.name)}: ${esc(e.message || String(e))}`; }
    }
    if (ok){ await loadMine(); const keep = prog.innerHTML; viewMine(); $('#mprog').innerHTML = keep; }
  };
  $('#mfile').onchange = e => handle(e.target.files);
  const dz = $('#drop');
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('over'));
  dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('over'); handle(e.dataTransfer.files); });
  document.querySelectorAll('.mtable tr[data-id]').forEach(tr => {
    const id = tr.dataset.id;
    tr.querySelector('.mtitle').onchange = async e => { const t = e.target.value.trim(); if (t){ await MINE.update(id, {title: t}); await loadMine(); } };
    tr.querySelector('.mmods').onchange = async e => { const mods = [...new Set(e.target.value.split(/[\s,;]+/).map(x => /^(labs?|db|0)$/i.test(x) ? 0 : parseInt(x.replace(/^m/i, ''), 10)).filter(x => x >= 0 && x <= 13))]; await MINE.update(id, {mods}); await loadMine(); e.target.value = mods.map(m => m === 0 ? 'labs' : m).join(', '); };
    tr.querySelector('.mdel').onclick = async () => { const d = DOCS[id]; if (!confirm(`Remove "${d ? d.title : 'this file'}" from this browser?`)) return; await MINE.remove(id); await loadMine(); viewMine(); };
  });
  $('#mexp').onclick = async () => { const j = await MINE.exportJSON(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([j], {type: 'application/json'})); a.download = 'mgen5340-my-files.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); };
  $('#mimp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const n = await MINE.importJSON(await f.text()); await loadMine(); viewMine(); $('#mprog').innerHTML = `<div class="mline"><span class="okt">Imported</span> ${n} file${n === 1 ? '' : 's'}${n ? '' : ' (all were already here)'}.</div>`; } catch (err){ prog.innerHTML = `<div class="mline"><span class="bad">Import failed:</span> ${esc(err.message)}</div>`; } };
}
const hlShow = t => esc(t.length > 600 ? t.slice(0, 600) + '…' : t).replace(/⟨([^⟩]*)⟩/g, (m, x) => '\\(' + x + '\\)');
function viewSaved(){
  navActive('saved');
  const bm = MARKS.bm(), hl = MARKS.hl();
  const groups = {}; Object.entries(bm).sort((a, b) => b[1].at - a[1].at).forEach(([k, v]) => (groups[v.k] = groups[v.k] || []).push([k, v]));
  const byHost = {}; hl.slice().sort((a, b) => b.at - a.at).forEach(h => (byHost[h.hk] = byHost[h.hk] || []).push(h));
  setView(`<h2>Saved</h2><p class="muted">Bookmarks (☆ on any question, formula, calculator, page or summary) and highlights (select text on those, then pick a colour). Stored in this browser only.</p>
  <h3>Bookmarks <span class="cnt">${Object.keys(bm).length}</span></h3>
  ${Object.keys(bm).length ? `<div class="bcols">${Object.entries(BM_KIND).filter(([k]) => groups[k]).map(([k, lab]) => `<div class="bgroup"><h3>${lab}</h3><ul class="savedl">${groups[k].map(([key, v]) => `<li><a href="${esc(v.h)}">${esc(v.t)}</a> <button class="xbtn" data-unbm="${esc(key)}" title="Remove bookmark">×</button></li>`).join('')}</ul></div>`).join('')}</div>` : '<p class="muted">No bookmarks yet. Click ☆ next to a question, formula, calculator, page or topic summary.</p>'}
  <h3>Highlights <span class="cnt">${hl.length}</span></h3>
  ${hl.length ? Object.entries(byHost).map(([hk, list]) => { const m = hkMeta(hk); return `<div class="hlgroup"><a class="hlsrc" href="${esc(m.h)}">${esc(m.t)}</a>${list.map(h => `<div class="hlitem"><mark class="hl hl-${h.c}">${hlShow(h.text)}</mark>${h.note ? `<div class="hlnote">${esc(h.note)}</div>` : ''}<div class="hlact"><button class="linkbtn" data-hlnote="${h.id}">${h.note ? 'Edit note' : 'Add note'}</button> <button class="linkbtn" data-hldel="${h.id}">Remove</button></div></div>`).join('')}</div>`; }).join('') : '<p class="muted">No highlights yet. Select text in a question, formula, page or summary and choose a colour.</p>'}
  <h3>Move to another browser</h3><p><button class="btn ghost" id="mkexp" ${Object.keys(bm).length + hl.length ? '' : 'disabled'}>Export saved (.json)</button> <label class="btn ghost">Import .json<input type="file" id="mkimp" accept=".json,application/json" hidden></label> <span id="mkmsg" class="small"></span></p>
  <p class="small muted">Search tips: <a href="#search?q=is%3Abookmarked">is:bookmarked</a> lists bookmarked items; <a href="#search?q=has%3Ahighlight">has:highlight</a> lists items you highlighted.</p>`, 'Saved');
  view.querySelectorAll('[data-unbm]').forEach(b => b.onclick = () => { const x = MARKS.bm(); delete x[b.dataset.unbm]; MARKS.setBm(x); viewSaved(); });
  view.querySelectorAll('[data-hldel]').forEach(b => b.onclick = () => { MARKS.setHl(MARKS.hl().filter(h => h.id !== b.dataset.hldel)); viewSaved(); });
  view.querySelectorAll('[data-hlnote]').forEach(b => b.onclick = () => { const all = MARKS.hl(), h = all.find(x => x.id === b.dataset.hlnote); const n = prompt('Note for this highlight:', h.note || ''); if (n === null) return; h.note = n.trim(); MARKS.setHl(all); viewSaved(); });
  $('#mkexp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({app: 'mgen5340', kind: 'saved', version: 1, bookmarks: MARKS.bm(), highlights: MARKS.hl()})], {type: 'application/json'})); a.download = 'mgen5340-saved.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); };
  $('#mkimp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()); if (!j || j.app !== 'mgen5340' || j.kind !== 'saved') throw new Error('Not a saved-items export'); const bmx = Object.assign(MARKS.bm(), j.bookmarks || {}); const have = new Set(MARKS.hl().map(h => h.id)); const hlx = MARKS.hl().concat((j.highlights || []).filter(h => h && h.id && h.hk && h.text && !have.has(h.id))); MARKS.setBm(bmx); MARKS.setHl(hlx); viewSaved(); $('#mkmsg').textContent = 'Imported.'; } catch (err){ $('#mkmsg').textContent = 'Import failed: ' + err.message; } };
}
function viewAbout(){
  navActive('about');
  const nq = DB.items.reduce((s, i) => s + (i.questions || []).length, 0);
  const np = DB.docs.reduce((s, d) => s + d.pages.length, 0);
  setView(`<h2>About this database</h2><p class="meta">Version ${APP_VERSION}${/^0\.|-/.test(APP_VERSION) ? ' (pre-release)' : ''} · <a href="CHANGELOG.txt" target="_blank">changelog</a></p>
  <p>Contents: ${DB.items.filter(i => i.kind === 'exam').length} exams, ${DB.items.filter(i => i.kind === 'quiz').length} module quizzes, ${DB.items.filter(i => i.kind === 'lab').length} lab submissions, ${DB.items.filter(i => i.kind === 'discussion').length} discussions (${nq} graded questions with answers and feedback), ${DB.docs.length} PDFs (${np} pages of notes, lab instructions, readings and activities), ${FORMULAS.length} formula sections, ${CALCS.length} calculators, ${BANK.length} practice-bank questions and ${GENS.length} randomized calculation problem types.</p>
  <p>Everything runs offline from this folder. Nothing is sent anywhere. Practice history is stored in your browser only (<a href="#" id="resetHist">reset practice history</a>).</p>
  <h3>AI-written and AI-reworded content</h3><ul><li>${AITAG} <b>AI answers</b> (${AIX.length}): answers to the example and reflection questions in the module notes, lab instructions and activities, which the course material leaves unanswered. Written by AI (Claude), not by the instructor, and not graded. They appear under each question (click "Suggested answer") and in search; hide them from results with <a href="#search?q=-is%3Aai">-is:ai</a>. Check them against the notes.</li><li>${GENTAG} <b>Student work</b>: the graded answers, submitted document, discussion posts and grader feedback in this copy are lightly reworded and generalized by AI so the copy can be shared. Meaning, structure and mistakes are kept, so the feedback still makes sense. Scores are unchanged. Names are anonymized (Student, Classmate 1, 2, ...). Classmates' posts are not reworded.</li></ul>
  <h3>Issues found in the source files</h3><ul class="issues">${ISSUES.map(([h, b]) => `<li><b>${esc(h)}.</b> ${b}</li>`).join('')}</ul>
  <h3>Search</h3><p>Ranking uses BM25 (the standard relevance formula in Lucene and Elasticsearch) with stemming, title boosting, prefix completion and course abbreviations. The query language and the results-with-preview layout follow <a href="https://github.com/asciimoo/nogon" target="_blank" rel="noopener">nogon</a>; this app is a separate offline reimplementation and contains none of its code.</p><p><b>Match: meaning</b> uses latent semantic analysis (LSA): a truncated SVD of the term-by-document matrix, built in your browser the first time you use it (under a second; it includes your added files). Words used in similar contexts in the course material end up close together, so a query can find a page that words things differently. A small table built from general-English word embeddings (model2vec potion-base-8M, MIT; word list from wordfreq, CC BY-SA 4.0) adds course words close in meaning to everyday ones (worth → value, mistake → error). It is not an AI model and cannot read questions the way a chatbot can: it works best with a few content words. <b>Words + meaning</b> blends it with the keyword ranking, and plain keyword search falls back to it when no result has every word.</p>${syntaxHelp()}<p class="small">Fonts: Outfit, Inter and Fira Code (SIL Open Font License, see the fonts folder). Equations: KaTeX (MIT). PDF reading for your files: pdf.js (Apache 2.0). Licences are in the lib folder.</p>
  <h3>Notes</h3><ul><li>Practice-bank questions and randomized problems were written for this app from the course notes, quizzes and labs. They are not instructor questions.</li><li>Answer keys come from Canvas. Where the key shows "Incorrect answer" but full points, Canvas accepted a rounding variant.</li></ul>
  <h3>Look and fonts</h3><p>The look is Voronezh, Boris's own design scheme: night and paper themes (the button at the top right switches Auto, Night and Paper; Auto follows your system). Fonts: PxPlus IBM VGA 8x14 by VileR, from <a href="https://int10h.org/oldschool-pc-fonts/" target="_blank" rel="noopener">The Ultimate Oldschool PC Font Pack</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>; the app ships a subset, which stays under that licence); Iosevka, Iosevka Etoile and Iosevka Slab by Belleve Invis (<a href="https://github.com/be5invis/Iosevka" target="_blank" rel="noopener">SIL OFL 1.1</a>). Licence texts are in the <code>fonts</code> folder.</p>`, 'About');
  $('#resetHist').onclick = e => { e.preventDefault(); if (confirm('Clear practice history?')){ LS.set('hist', {}); alert('Cleared.'); } };
}

// ---------- quiz ----------
let QZ = null;
function pastPool(){ const out = []; DB.items.forEach(it => { if (it.id === 'quiz13') return; (it.questions || []).forEach(q => out.push(q)); }); return out; }
function viewQuizSetup(preTopic){
  navActive('quiz');
  const st = LS.get('quizSettings', {src:{exam:true, quiz:true, lab:false, bank:true, gen:true}, topics:[], n:10, auto:false, missed:false});
  if (preTopic !== undefined){ st.topics = [+preTopic]; }
  const hist = LS.get('hist', {});
  const tried = Object.keys(hist).length, right = Object.values(hist).filter(h => h.last === 1).length;
  setView(`<h2>Quiz mode</h2><p class="meta">Practice history: ${tried} questions attempted, ${right} correct on the last try.</p>
  <div class="qsetup">
   <fieldset><legend>Question sources</legend>
    <label><input type="checkbox" data-src="exam" ${st.src.exam ? 'checked' : ''}> Past exams (Exam 1, Exam 2)</label>
    <label><input type="checkbox" data-src="quiz" ${st.src.quiz ? 'checked' : ''}> Past module quizzes</label>
    <label><input type="checkbox" data-src="lab" ${st.src.lab ? 'checked' : ''}> Past lab questions (mostly written, Vulcan-specific)</label>
    <label><input type="checkbox" data-src="bank" ${st.src.bank ? 'checked' : ''}> Practice bank (new concept questions)</label>
    <label><input type="checkbox" data-src="gen" ${st.src.gen ? 'checked' : ''}> Randomized calculation problems (new numbers every time)</label>
   </fieldset>
   <fieldset><legend>Topics <a href="#" id="tall">all</a> / <a href="#" id="tnone">none</a></legend><div class="tgrid">${Object.entries(TOPICS).map(([k, v]) => `<label><input type="checkbox" data-topic="${k}" ${!st.topics.length || st.topics.includes(+k) ? 'checked' : ''}> ${k === '0' ? 'Labs/DB' : 'M' + k}: ${esc(v)}</label>`).join('')}</div></fieldset>
   <fieldset><legend>Options</legend>
    <label>Number of questions <input type="number" id="qn" min="1" max="200" value="${st.n}"></label>
    <label><input type="checkbox" id="qauto" ${st.auto ? 'checked' : ''}> Auto-graded only (skip written answers)</label>
    <label><input type="checkbox" id="qmissed" ${st.missed ? 'checked' : ''}> Only questions I missed (in class or in practice)</label>
    <label>Order <select id="qorder"><option value="sr" ${st.order !== 'random' ? 'selected' : ''} title="Due questions first, then new ones, then the rest">Spaced review (due first)</option><option value="random" ${st.order === 'random' ? 'selected' : ''}>Random</option></select></label>
   </fieldset>
   <p><button class="btn" id="qstart">Start quiz</button> <button class="btn ghost" id="qdue">Review due only</button> <span id="qpoolinfo" class="muted"></span></p>
   <div id="srbox" class="srbox"></div>
  </div>`, 'Quiz');
  const read = () => {
    const s = {src:{}, topics:[], n: Math.max(1, +$('#qn').value || 10), auto: $('#qauto').checked, missed: $('#qmissed').checked, order: $('#qorder').value};
    document.querySelectorAll('[data-src]').forEach(c => s.src[c.dataset.src] = c.checked);
    const tops = [...document.querySelectorAll('[data-topic]')]; const on = tops.filter(c => c.checked).map(c => +c.dataset.topic);
    s.topics = on.length === tops.length ? [] : on; return s;
  };
  const upd = () => {
    const s = read(); const p = buildPool(s); const o = srOrder(p);
    $('#qpoolinfo').textContent = `${p.length} questions available with these settings · ${o.due} due for review`;
    $('#qdue').disabled = !o.due; $('#qdue').textContent = `Review due only (${o.due})`;
    const h = LS.get('hist', {}); const boxes = [0, 0, 0, 0, 0, 0]; let next = Infinity;
    p.forEach(x => { const st = srState(x.id, h); if (st.s !== 'new') boxes[st.box]++; if (st.s === 'later') next = Math.min(next, st.due); });
    const tot = p.length || 1;
    $('#srbox').innerHTML = `<h4>Spaced review for this selection</h4><div class="srbar">${[['new', o.fresh, 'New'], ...[1, 2, 3, 4, 5].map(b => ['b' + b, boxes[b], 'Box ' + b])].map(([c, n, l]) => n ? `<span class="sr-${c}" style="flex:${n}" title="${l}: ${n}"></span>` : '').join('')}</div>
      <div class="srleg"><span><i class="sr-new"></i>New ${o.fresh}</span>${[1, 2, 3, 4, 5].map(b => `<span><i class="sr-b${b}"></i>Box ${b}: ${boxes[b]}</span>`).join('')}</div>
      <p class="small muted">Right answers move a question up a box and push its next review further out (10 min, 1 day, 2, 4, 8 days). A wrong answer sends it back to box 1. ${next < Infinity ? 'Next question comes due ' + fmtWhen(next) + '.' : ''}</p>`;
  };
  view.querySelectorAll('input').forEach(i => i.onchange = upd);
  $('#tall').onclick = e => { e.preventDefault(); document.querySelectorAll('[data-topic]').forEach(c => c.checked = true); upd(); };
  $('#tnone').onclick = e => { e.preventDefault(); document.querySelectorAll('[data-topic]').forEach(c => c.checked = false); upd(); };
  $('#qstart').onclick = () => { const s = read(); LS.set('quizSettings', s); const pool = buildPool(s); if (!pool.length) return alert('No questions match these settings.'); startQuiz(pool, s.n, s.order); };
  $('#qdue').onclick = () => { const s = read(); LS.set('quizSettings', s); const o = srOrder(buildPool(s)); if (!o.due) return; startQuiz(o.list.slice(0, o.due), Math.min(s.n, o.due), 'sr'); };
  upd();
}
function topicOk(ts, s){ return !s.topics.length || (ts || []).some(t => s.topics.includes(t)); }
function buildPool(s){
  const hist = LS.get('hist', {}); const pool = [];
  const missedHist = id => hist[id] && hist[id].last !== 1;
  if (s.src.exam || s.src.quiz || s.src.lab) pastPool().forEach(q => {
    const k = q._it.kind; if (!s.src[k]) return;
    if (!topicOk(q.t, s)) return;
    const kind = qKind(q); if (s.auto && kind === 'written') return;
    if (s.missed && !(q.missed || missedHist(q.id))) return;
    pool.push({src:'past', id:q.id, q, kind});
  });
  if (s.src.bank) BANK.forEach(b => { if (!topicOk(b.t, s)) return; if (s.auto && b.type === 'short') return; if (s.missed && !missedHist(b.id)) return; pool.push({src:'bank', id:b.id, b, kind:b.type}); });
  if (s.src.gen && !s.missed) GENS.forEach(g => { if (!topicOk(g.t, s)) return; pool.push({src:'gen', id:g.id, g, kind:'gen'}); });
  return pool;
}
function shuffle(a){ for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function startQuiz(pool, n, order){
  let list = order === 'sr' ? srOrder(pool).list : shuffle(pool.slice());
  const gens = list.filter(x => x.src === 'gen');
  // allow generated problems to repeat with new numbers if pool is small
  while (list.length < n && gens.length) list.push(gens[Math.floor(Math.random() * gens.length)]);
  list = list.slice(0, n).map(x => x.src === 'gen' ? Object.assign({}, x, {inst: x.g.make()}) : x);
  QZ = {list, i:0, results:[]};
  location.hash = '#quiz/run';
}
// Spaced repetition (Leitner boxes). Right answer: up one box; partly right: down one; wrong: back to box 1.
// Intervals are short because the exam is close: box 1 = 10 min, 2 = 1 day, 3 = 2 days, 4 = 4 days, 5 = 8 days.
const SR_INT = [0, 10 * 60e3, 864e5, 2 * 864e5, 4 * 864e5, 8 * 864e5];
function record(id, val){
  const h = LS.get('hist', {}); const e = h[id] || {n:0, c:0};
  if (val === null || val === undefined){ return; }
  e.n++; if (val === 1) e.c++; e.last = val; e.t = Date.now();
  const box = e.box || 1;
  e.box = val === 1 ? Math.min(5, (e.n === 1 ? 2 : box + 1)) : val > 0 ? Math.max(1, box - 1) : 1;
  e.due = e.t + SR_INT[e.box];
  h[id] = e; LS.set('hist', h);
}
function srState(id, hist){ const e = hist[id]; if (!e || !e.n) return {s: 'new'}; const box = e.box || (e.last === 1 ? 2 : 1); const due = e.due || (e.t + SR_INT[box]); return {s: due <= Date.now() ? 'due' : 'later', box, due}; }
function srOrder(pool){
  const hist = LS.get('hist', {}), now = Date.now();
  const due = [], fresh = [], later = [];
  pool.forEach(x => { const st = srState(x.id, hist); (st.s === 'due' ? due : st.s === 'new' ? fresh : later).push(Object.assign({_sr: st}, x)); });
  due.sort((a, b) => a._sr.box - b._sr.box || a._sr.due - b._sr.due);
  later.sort((a, b) => a._sr.due - b._sr.due);
  return {list: due.concat(shuffle(fresh), later), due: due.length, fresh: fresh.length, later: later.length};
}
function fmtWhen(t){ const d = t - Date.now(); if (d <= 0) return 'now'; const m = Math.round(d / 6e4); if (m < 60) return `in ${m} min`; const hr = Math.round(m / 60); if (hr < 36) return `in ${hr} h`; return `in ${Math.round(hr / 24)} days`; }
function viewQuizRun(){
  navActive('quiz');
  if (!QZ) return viewQuizSetup();
  if (QZ.i >= QZ.list.length) return viewQuizDone();
  const x = QZ.list[QZ.i];
  let body = '', head = '';
  if (x.src === 'past'){
    const q = x.q; head = `${esc(shortTitle(q._it))} · Q${q.n} · ${esc(q.type)} ${q.pts ? '· ' + M.fmt(q.pts[1],2) + ' pts' : ''}`;
    body = stimBlock(q, true);
    if (x.kind === 'fib'){ let p = q.prompt.replace(/<b class="blank" data-k="([^"]*)" data-y="([^"]*)">[^<]*<\/b>/g, (m, k) => `<input class="fib" data-k="${k}" size="9">`); body += `<div class="prompt">${p}</div>`; }
    else body += `<div class="prompt">${q.prompt}</div>`;
    if (x.kind === 'single' || x.kind === 'multi'){ const opts = q.options.map((o, i) => ({o, i})); body += `<ul class="qopts">${opts.map(({o, i}) => `<li><label><input type="${x.kind === 'single' ? 'radio' : 'checkbox'}" name="qo" value="${i}"> ${esc(o.t)}</label></li>`).join('')}</ul>`; }
    if (x.kind === 'numeric') body += `<p><input id="qnum" class="numin" placeholder="your answer" autocomplete="off"></p>`;
    if (x.kind === 'written') body += `<textarea id="qtext" rows="5" placeholder="Write your answer (optional), then reveal"></textarea>`;
  } else if (x.src === 'bank'){
    const b = x.b; head = `Practice bank · ${({mc:'Multiple choice',ma:'Select all that apply',tf:'True or false',short:'Short answer'})[b.type]}`;
    body = `<div class="prompt"><p>${esc(b.q)}</p></div>`;
    if (b.type === 'mc' || b.type === 'ma'){ const order = shuffle(b.o.map((o, i) => i)); x.order = order; body += `<ul class="qopts">${order.map(i => `<li><label><input type="${b.type === 'mc' ? 'radio' : 'checkbox'}" name="qo" value="${i}"> ${esc(b.o[i])}</label></li>`).join('')}</ul>`; }
    if (b.type === 'tf') body += `<ul class="qopts"><li><label><input type="radio" name="qo" value="1"> True</label></li><li><label><input type="radio" name="qo" value="0"> False</label></li></ul>`;
    if (b.type === 'short') body += `<textarea id="qtext" rows="5" placeholder="Write your answer (optional), then reveal"></textarea>`;
  } else {
    head = `Calculation · ${esc(x.g.title)} (randomized)`;
    body = `<div class="prompt">${x.inst.prompt}</div>` + x.inst.answers.map((a, i) => `<p><label class="genl">${esc(a.label)} <input class="numin gen" data-i="${i}" autocomplete="off"></label></p>`).join('');
  }
  const prog = Math.round(100 * QZ.i / QZ.list.length);
  const written = (x.src === 'past' && x.kind === 'written') || (x.src === 'bank' && x.b.type === 'short');
  setView(`<div class="qprog"><div style="width:${prog}%"></div></div><div class="qrun"><div class="qhead"><span class="src">Question ${QZ.i + 1} of ${QZ.list.length}</span> <span class="qtype">${head}</span> <span class="chips">${topicChips(x.src === 'past' ? x.q.t : x.src === 'bank' ? x.b.t : x.g.t)}</span></div>${body}
    <div class="qactions"><button class="btn" id="qcheck">${written ? 'Reveal answer' : 'Check'}</button> <button class="btn ghost" id="qskip">Skip</button> <a class="btn ghost" href="#quiz">End</a></div><div id="qfb"></div></div>`, 'Quiz');
  const first = view.querySelector('.qrun input, .qrun textarea'); if (first) first.focus();
  $('#qskip').onclick = () => { QZ.results.push({x, val:null}); QZ.i++; viewQuizRun(); };
  $('#qcheck').onclick = () => checkAnswer(x, written);
  view.querySelectorAll('.numin, .fib').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#qcheck').click(); } });
}
function checkAnswer(x, written){
  const fb = $('#qfb'); $('#qcheck').disabled = true; $('#qskip').disabled = true;
  let val = null, html = '';
  const picked = [...view.querySelectorAll('input[name=qo]:checked')].map(i => +i.value);
  if (x.src === 'past'){
    const q = x.q;
    if (x.kind === 'single' || x.kind === 'multi'){
      const corr = q.options.map((o, i) => o.c ? i : -1).filter(i => i >= 0);
      val = (picked.length === corr.length && picked.every(i => corr.includes(i))) ? 1 : 0;
      view.querySelectorAll('input[name=qo]').forEach(i => { const li = i.closest('li'); if (corr.includes(+i.value)) li.classList.add('correct'); else if (i.checked) li.classList.add('wrongpick'); });
    } else if (x.kind === 'numeric'){
      const {key} = keyOf(q); val = numMatch($('#qnum').value, key) ? 1 : 0; html += `<p>Answer key: <b>${esc(key)}</b></p>`;
    } else if (x.kind === 'fib'){
      const ins = [...view.querySelectorAll('input.fib')]; let ok = 0;
      ins.forEach(i => { const g = numMatch(i.value, i.dataset.k) || norm(i.value).trim() === norm(i.dataset.k).trim(); if (g) ok++; i.classList.add(g ? 'good' : 'badin'); i.insertAdjacentHTML('afterend', g ? '' : ` <span class="keyfix">${esc(i.dataset.k)}</span>`); });
      val = ok === ins.length ? 1 : (ok > 0 ? 0.5 : 0); html += `<p>${ok} of ${ins.length} blanks correct.</p>`;
    }
    if (written) html += renderAnswer(q);
    html += renderFeedback(q);
    if (!written && q.answer) html += renderAnswer(q);
    html += `<p class="small">Your score on this in class: ${q.pts ? M.fmt(q.pts[0],2) + ' / ' + M.fmt(q.pts[1],2) : 'n/a'} · <a href="#item/${q._it.id}/${q.id}">open in source</a></p>`;
  } else if (x.src === 'bank'){
    const b = x.b;
    if (b.type === 'mc'){ val = picked[0] === b.a ? 1 : 0; }
    if (b.type === 'ma'){ val = (picked.length === b.a.length && picked.every(i => b.a.includes(i))) ? 1 : 0; }
    if (b.type === 'tf'){ val = picked.length && (picked[0] === 1) === b.a ? 1 : 0; html += `<p>Answer: <b>${b.a ? 'True' : 'False'}</b></p>`; }
    if (b.type === 'mc' || b.type === 'ma') view.querySelectorAll('input[name=qo]').forEach(i => { const li = i.closest('li'); const c = b.type === 'mc' ? +i.value === b.a : b.a.includes(+i.value); if (c) li.classList.add('correct'); else if (i.checked) li.classList.add('wrongpick'); });
    if (b.type === 'short') html += `<div class="ans"><div class="lbl">Model answer</div>${esc(b.a)}</div>`;
    if (b.ex) html += `<div class="explain">${esc(b.ex)}</div>`;
    html += `<p class="small">Source: ${esc(b.ref || '')}</p>`;
  } else {
    const ins = [...view.querySelectorAll('input.gen')]; let ok = 0;
    ins.forEach(i => { const a = x.inst.answers[+i.dataset.i]; const g = numMatch(i.value, a.val, a.dec !== undefined ? {dec:a.dec} : {}); if (g) ok++; i.classList.add(g ? 'good' : 'badin'); i.insertAdjacentHTML('afterend', ` <span class="${g ? 'okt' : 'keyfix'}">${M.fmt(a.val, 4)}</span>`); });
    val = ok === ins.length ? 1 : (ok > 0 ? 0.5 : 0);
    html += `<div class="explain"><b>Solution.</b> ${x.inst.sol}</div><p class="small">Tolerance ±1%. Open the <a href="#" data-popcalc="">calculator</a> (Alt+C) to work it out.</p>`;
  }
  if (written){
    html += `<div class="selfgrade">How did you do? <button class="btn sm" data-v="1">Got it</button> <button class="btn sm ghost" data-v="0.5">Partly</button> <button class="btn sm ghost" data-v="0">Missed it</button></div>`;
    fb.innerHTML = html;
    fb.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { finish(x, +b.dataset.v); });
  } else {
    fb.innerHTML = `<div class="verdict ${val === 1 ? 'ok' : val ? 'part' : 'bad'}">${val === 1 ? 'Correct' : val ? 'Partly correct' : 'Not correct'}</div>` + html + `<p><button class="btn" id="qnext">Next</button></p>`;
    $('#qnext').onclick = () => finish(x, val); $('#qnext').focus();
  }
}
function finish(x, val){ record(x.id, val); QZ.results.push({x, val}); QZ.i++; viewQuizRun(); }
function viewQuizDone(){
  const r = QZ.results; const done = r.filter(z => z.val !== null); const score = done.reduce((s, z) => s + z.val, 0);
  const byTopic = {};
  r.forEach(z => { const ts = z.x.src === 'past' ? z.x.q.t : z.x.src === 'bank' ? z.x.b.t : z.x.g.t; (ts || []).forEach(t => { byTopic[t] = byTopic[t] || [0, 0]; if (z.val !== null){ byTopic[t][0] += z.val; byTopic[t][1]++; } }); });
  const label = z => z.x.src === 'past' ? `${shortTitle(z.x.q._it)} Q${z.x.q.n}: ${z.x.q.promptText.slice(0, 80)}` : z.x.src === 'bank' ? z.x.b.q.slice(0, 100) : 'Calculation: ' + z.x.g.title;
  setView(`<h2>Quiz complete</h2><p class="bigscore">${M.fmt(score, 1)} / ${done.length}${r.length > done.length ? ` <span class="muted">(${r.length - done.length} skipped)</span>` : ''}</p>
   <h3>By topic</h3><table>${Object.entries(byTopic).sort((a,b) => a[0]-b[0]).map(([t, [s, n]]) => `<tr><td><a href="#topic/${t}">${t === '0' ? 'Labs/DB' : 'M' + t}: ${esc(TOPICS[t])}</a></td><td>${n ? M.fmt(100 * s / n, 0) + '%' : '—'} (${M.fmt(s,1)}/${n})</td></tr>`).join('')}</table>
   <h3>Review</h3><ul class="review">${r.map(z => `<li class="${z.val === 1 ? 'ok' : z.val === null ? 'skip' : 'bad'}">${z.val === 1 ? '✓' : z.val === null ? '–' : z.val ? '½' : '✗'} ${esc(label(z))} ${z.x.src === 'past' ? `<a href="#item/${z.x.q._it.id}/${z.x.q.id}">view</a>` : ''}</li>`).join('')}</ul>
   ${(() => { const h = LS.get('hist', {}); const ids = [...new Set(r.filter(z => z.val !== null).map(z => z.x.id))]; const back = ids.filter(id => (h[id] || {}).box === 1).length; return ids.length ? `<p class="small muted">Spaced review: ${back} question${back === 1 ? '' : 's'} will come back in about 10 minutes; the rest are scheduled 1 to 8 days out.</p>` : ''; })()}
   <p><a class="btn" href="#quiz">New quiz</a></p>`, 'Quiz results');
}

// ---------- router ----------
function route(){
  const h = decodeURIComponent(location.hash.slice(1));
  const [path, qs] = h.split('?');
  const parts = path.split('/');
  if (path === 'search' || path === ''){
    if (qs){ const p = new URLSearchParams(qs); searchState.q = p.get('q') || ''; $('#q').value = searchState.q; qclr.hidden = !searchState.q; }
    return viewSearch();
  }
  switch (parts[0]){
    case 'browse': return viewBrowse();
    case 'item': return viewItem(parts[1], parts[2]);
    case 'doc': return viewDoc(parts[1], parts[2], parts[3]);
    case 'topic': return viewTopic(parts[1]);
    case 'missed': return viewMissed();
    case 'formulas': return viewFormulas(parts[1]);
    case 'calc': return viewCalc(parts[1]);
    case 'index': return viewIndex();
    case 'about': return viewAbout();
    case 'mine': return viewMine();
    case 'saved': return viewSaved();
    case 'quiz': if (parts[1] === 'run') return viewQuizRun(); if (parts[1] === 'topic') return viewQuizSetup(parts[2]); return viewQuizSetup();
  }
  viewSearch();
}
window.addEventListener('hashchange', route);
let deb;
$('#q').addEventListener('input', e => { clearTimeout(deb); deb = setTimeout(() => { searchState.q = e.target.value; if (!location.hash.startsWith('#search') && location.hash !== ''){ history.replaceState(null, '', '#search'); viewSearch(); } else runSearch(); }, 120); });
const qclr = $('#qclear'); const syncClr = () => { qclr.hidden = !$('#q').value; };
$('#q').addEventListener('input', syncClr);
qclr.onclick = () => { $('#q').value = ''; searchState.q = ''; syncClr(); if (!location.hash.startsWith('#search') && location.hash !== '') location.hash = '#search'; else runSearch(); $('#q').focus(); };
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter'){ searchState.q = e.target.value; if (!location.hash.startsWith('#search')) location.hash = '#search'; else runSearch(); } if (e.key === 'Escape'){ e.target.value = ''; searchState.q = ''; qclr.hidden = true; runSearch(); } });
document.addEventListener('keydown', e => { if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)){ e.preventDefault(); $('#q').focus(); $('#q').select(); } });
$('#theme').onclick = () => { const t = LS.get('theme', 'auto'); LS.set('theme', THEMES[(THEMES.indexOf(t) + 1) % THEMES.length]); applyTheme(); };
if (window.calcPanel){
  calcPanel.init(false);
  $('#calcbtn').onclick = () => calcPanel.toggle();
  document.addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && (e.key === 'c' || e.key === 'C' || e.code === 'KeyC')){ e.preventDefault(); calcPanel.toggle(); } });
  document.addEventListener('click', e => { const a = e.target.closest('[data-popcalc]'); if (!a) return; e.preventDefault(); const id = a.dataset.popcalc; calcPanel.open(id ? 'tools' : null, id || null); });
} else { $('#calcbtn').onclick = () => { location.hash = '#calc'; }; }
// ---- math typesetting (KaTeX, bundled in lib/katex) ----
function typeset(el){ if (!window.renderMathInElement || !el) return; try { renderMathInElement(el, {delimiters: [{left: '\\[', right: '\\]', display: true}, {left: '\\(', right: '\\)', display: false}], ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'input'], ignoredClasses: ['katex', 'katex-display', 'katex-error', 'nb', 'ocrtext'], throwOnError: false, strict: 'ignore'}); } catch (e) {} }
let texPending = new Set();
const texObs = new MutationObserver(muts => {
  const marksPending = new Set();
  for (const m of muts) for (const n of m.addedNodes){ if (n.nodeType === 1 && !n.matches('mark.hl, .katex, .katex *') && (n.matches('[data-hk], .bm') || n.querySelector('[data-hk], .bm'))) marksPending.add(n); }
  for (const m of muts) for (const n of m.addedNodes){ const host = n.nodeType === 1 ? n : n.parentNode; if (!host || !host.closest || host.closest('.katex, .katex-display')) continue; const t = n.nodeType === 1 || n.nodeType === 3 ? n.textContent : ''; if (t && (t.includes('\\(') || t.includes('\\['))) texPending.add(n.nodeType === 1 ? n : n.parentNode); }
  if (texPending.size){ const els = [...texPending]; texPending = new Set(); els.forEach(e => { if (e && e.isConnected) typeset(e); }); }
  marksPending.forEach(e => { if (e.isConnected){ applyHl(e); syncBm(e); } });
});
texObs.observe(document.body, {childList: true, subtree: true});
typeset(document.body); applyHl(document.body); syncBm(document);
const setToph = () => document.documentElement.style.setProperty('--toph', $('#top').offsetHeight + 'px');
setToph(); window.addEventListener('resize', setToph); if (window.ResizeObserver) new ResizeObserver(setToph).observe($('#top')); if (document.fonts) document.fonts.ready.then(setToph);
window.__sr = {srOrder, srState, record}; // exposed for testing
route();
loadMine().then(n => { if (n) route(); });
})();
