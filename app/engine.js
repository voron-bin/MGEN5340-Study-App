// Search engine: inverted index, Porter stemming, BM25 ranking, and a nogon-style query language.
// Query syntax: words (AND), "exact phrase", -exclude, a OR b, a | b, (groups), wild*card, te?t,
// field:value with fields title, text, type, source, topic, cat, has, is.
(function(){
// ---------- Porter stemmer (Martin Porter, 1980) ----------
const step2list = {ational:'ate',tional:'tion',enci:'ence',anci:'ance',izer:'ize',bli:'ble',alli:'al',entli:'ent',eli:'e',ousli:'ous',ization:'ize',ation:'ate',ator:'ate',alism:'al',iveness:'ive',fulness:'ful',ousness:'ous',aliti:'al',iviti:'ive',biliti:'ble',logi:'log'};
const step3list = {icate:'ic',ative:'',alize:'al',iciti:'ic',ical:'ic',ful:'',ness:''};
const c = '[^aeiou]', v = '[aeiouy]', C = c + '[^aeiouy]*', V = v + '[aeiou]*';
const mgr0 = new RegExp('^(' + C + ')?' + V + C), meq1 = new RegExp('^(' + C + ')?' + V + C + '(' + V + ')?$'), mgr1 = new RegExp('^(' + C + ')?' + V + C + V + C), s_v = new RegExp('^(' + C + ')?' + v);
function stem(w){
  if (w.length < 3 || /\d/.test(w)) return w;
  let stem, suffix, re, re2, re3, re4;
  const first = w[0]; if (first === 'y') w = 'Y' + w.slice(1);
  re = /^(.+?)(ss|i)es$/; re2 = /^(.+?)([^s])s$/;
  if (re.test(w)) w = w.replace(re, '$1$2'); else if (re2.test(w)) w = w.replace(re2, '$1$2');
  re = /^(.+?)eed$/; re2 = /^(.+?)(ed|ing)$/;
  if (re.test(w)){ const fp = re.exec(w); if (mgr0.test(fp[1])) w = w.slice(0, -1); }
  else if (re2.test(w)){
    const fp = re2.exec(w); stem = fp[1];
    if (s_v.test(stem)){
      w = stem; re2 = /(at|bl|iz)$/; re3 = new RegExp('([^aeiouylsz])\\1$'); re4 = new RegExp('^' + C + v + '[^aeiouwxy]$');
      if (re2.test(w)) w += 'e'; else if (re3.test(w)) w = w.slice(0, -1); else if (re4.test(w)) w += 'e';
    }
  }
  re = /^(.+?)y$/; if (re.test(w)){ const fp = re.exec(w); stem = fp[1]; if (s_v.test(stem)) w = stem + 'i'; }
  re = /^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/;
  if (re.test(w)){ const fp = re.exec(w); stem = fp[1]; suffix = fp[2]; if (mgr0.test(stem)) w = stem + step2list[suffix]; }
  re = /^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/;
  if (re.test(w)){ const fp = re.exec(w); stem = fp[1]; suffix = fp[2]; if (mgr0.test(stem)) w = stem + step3list[suffix]; }
  re = /^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/; re2 = /^(.+?)(s|t)(ion)$/;
  if (re.test(w)){ const fp = re.exec(w); stem = fp[1]; if (mgr1.test(stem)) w = stem; }
  else if (re2.test(w)){ const fp = re2.exec(w); stem = fp[1] + fp[2]; if (mgr1.test(stem)) w = stem; }
  re = /^(.+?)e$/;
  if (re.test(w)){ const fp = re.exec(w); stem = fp[1]; re = mgr1; re2 = meq1; re3 = new RegExp('^' + C + v + '[^aeiouwxy]$'); if (re.test(stem) || (re2.test(stem) && !re3.test(stem))) w = stem; }
  re = /ll$/; if (re.test(w) && mgr1.test(w)) w = w.slice(0, -1);
  if (first === 'y') w = 'y' + w.slice(1);
  return w;
}
const STOP = new Set('a an and are as at be by for from has have in is it its of on or that the this to was were will with what how why which does do did not no can'.split(' '));
const normalize = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[‐-―−]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').toLowerCase();
const TOK = /[a-z0-9]+(?:['.][a-z0-9]+)*/g;
function tokens(s){ return (normalize(s).match(TOK) || []).map(t => t.replace(/'s$/, '').replace(/\./g, '')); }

// ---------- index ----------
const E = {docs: [], post: new Map(), vocab: new Map(), N: 0, avgT: 1, avgB: 1};
function build(docs, opts = {}){
  E.ver = (E.ver || 0) + 1; E.docs = docs; E.N = docs.length; E.post = new Map(); E.vocab = new Map(); E.boost = opts.boost || {}; E.filters = opts.filters || {};
  let sumT = 0, sumB = 0;
  docs.forEach((d, i) => {
    const tt = tokens(d.head ? d.title + ' ' + d.head : d.title), bt = tokens(d.text);  // section headings on a page count like title words
    d._lt = tt.length || 1; d._lb = bt.length || 1; sumT += d._lt; sumB += d._lb;
    const tf = new Map();
    const add = (t, f) => { if (STOP.has(t) && t.length < 4) return; const s = stem(t); let e = tf.get(s); if (!e){ e = [0, 0]; tf.set(s, e); } e[f]++; let vs = E.vocab.get(t); if (!vs){ E.vocab.set(t, s); } };
    tt.forEach(t => add(t, 0)); bt.forEach(t => add(t, 1));
    tf.forEach((e, s) => { let p = E.post.get(s); if (!p){ p = []; E.post.set(s, p); } p.push(i, e[0], e[1]); });
  });
  E.avgT = sumT / Math.max(1, docs.length); E.avgB = sumB / Math.max(1, docs.length);
  E.rawByStem = new Map(); E.vocab.forEach((s, raw) => { let a = E.rawByStem.get(s); if (!a){ a = []; E.rawByStem.set(s, a); } a.push(raw); });
  E.vocabList = [...E.vocab.keys()].sort();
}
// BM25 for one stem, field 'all' | 'title' | 'text'; weight w
function scoreStem(s, field, w, acc){
  const p = E.post.get(s); if (!p) return;
  const df = p.length / 3, idf = Math.log(1 + (E.N - df + 0.5) / (df + 0.5)), k1 = 1.2, b = 0.75;
  for (let j = 0; j < p.length; j += 3){
    const i = p[j], d = E.docs[i]; let sc = 0;
    if (field !== 'text' && p[j+1]) sc += 2.5 * (p[j+1] * (k1 + 1)) / (p[j+1] + k1 * (1 - b + b * d._lt / E.avgT));
    if (field !== 'title' && p[j+2]) sc += (p[j+2] * (k1 + 1)) / (p[j+2] + k1 * (1 - b + b * d._lb / E.avgB));
    if (sc) acc.set(i, (acc.get(i) || 0) + w * idf * sc);
  }
}

// ---------- query parsing ----------
class QErr extends Error { constructor(msg, pos){ super(`${msg} at character ${pos + 1}`); this.pos = pos; } }
const FIELDS = new Set(['title','text','type','source','topic','module','m','cat','has','is','in']);
function lex(q){
  const out = []; let i = 0;
  while (i < q.length){
    const ch = q[i];
    if (/\s/.test(ch)){ i++; continue; }
    if (ch === '(' || ch === ')'){ out.push({t: ch, p: i}); i++; continue; }
    if (ch === '|'){ out.push({t: 'OR', p: i}); i++; continue; }
    let neg = false, start = i;
    if ((ch === '-' || ch === '!') && i + 1 < q.length && !/\s/.test(q[i+1])){ neg = true; i++; }
    if (q[i] === '"'){
      const e = q.indexOf('"', i + 1); if (e < 0) throw new QErr('Unclosed quote', i);
      const ph = q.slice(i + 1, e); if (!ph.trim()) throw new QErr('Empty quotes', i);
      out.push({t: 'PH', v: ph, neg, p: start}); i = e + 1; continue;
    }
    let j = i; while (j < q.length && !/[\s()|]/.test(q[j])){ if (q[j] === '"' ) break; j++; }
    let w = q.slice(i, j);
    const fm = w.match(/^([a-z_]+):(.*)$/i);
    if (fm && FIELDS.has(fm[1].toLowerCase())){
      const f = fm[1].toLowerCase();
      if (fm[2] === '' && q[j] === '"'){ const e = q.indexOf('"', j + 1); if (e < 0) throw new QErr('Unclosed quote', j); out.push({t: 'F', f, v: q.slice(j + 1, e), phrase: true, neg, p: start}); i = e + 1; continue; }
      if (fm[2] === '' && q[j] === '('){ const e = q.indexOf(')', j + 1); if (e < 0) throw new QErr('Unclosed group', j); out.push({t: 'F', f, v: q.slice(j + 1, e).split(/\s*\|\s*|\s+OR\s+/), neg, p: start}); i = e + 1; continue; }
      if (fm[2] === '') throw new QErr(`Expected a value after ${f}:`, j - 1);
      out.push({t: 'F', f, v: fm[2], neg, p: start}); i = j; continue;
    }
    if (!neg && (w === 'OR' || w === 'AND' || w === 'NOT')){ out.push({t: w, p: start}); i = j; continue; }
    out.push({t: 'W', v: w, neg, p: start}); i = j;
  }
  return out;
}
function parse(q){
  const tk = lex(q); let p = 0;
  const peek = () => tk[p], next = () => tk[p++];
  function orE(){
    const kids = [andE()];
    while (peek() && peek().t === 'OR'){ const o = next(); if (!peek() || peek().t === ')' || peek().t === 'OR') throw new QErr('Expected a term after OR', o.p); kids.push(andE()); }
    return kids.length === 1 ? kids[0] : {op: 'or', kids};
  }
  function andE(){
    const kids = [];
    while (peek() && peek().t !== ')' && peek().t !== 'OR'){
      if (peek().t === 'AND'){ const a = next(); if (!peek() || peek().t === ')' || peek().t === 'OR') throw new QErr('Expected a term after AND', a.p); continue; }
      kids.push(unary());
    }
    if (!kids.length) throw new QErr('Expected a term', peek() ? peek().p : q.length);
    return kids.length === 1 ? kids[0] : {op: 'and', kids};
  }
  function unary(){
    const x = peek();
    if (x.t === 'NOT'){ next(); if (!peek() || peek().t === ')' || peek().t === 'OR') throw new QErr('NOT must be followed by a term', x.p); return {op: 'not', kid: unary()}; }
    if (x.t === '('){ next(); if (peek() && peek().t === ')') throw new QErr('Empty group', x.p); const e = orE(); if (!peek() || peek().t !== ')') throw new QErr('Unclosed group', x.p); next(); return e; }
    if (x.t === ')') throw new QErr('Unexpected )', x.p);
    next();
    let node;
    if (x.t === 'PH') node = {op: 'phrase', v: x.v};
    else if (x.t === 'F') node = {op: 'field', f: x.f, v: x.v, phrase: x.phrase};
    else node = {op: 'word', v: x.v};
    return x.neg ? {op: 'not', kid: node} : node;
  }
  const ast = orE();
  if (p < tk.length) throw new QErr('Unexpected ' + (tk[p].t === ')' ? ')' : tk[p].t), tk[p].p);
  return ast;
}

// ---------- evaluation ----------
function expandWord(raw, opts){
  // returns [{s: stem, w: weight}] and raw words for highlighting
  const n = normalize(raw).replace(/^[^a-z0-9*?]+|[^a-z0-9*?]+$/g, '');
  const out = [], hl = new Set();
  if (!n) return {list: out, hl};
  if (/[*?]/.test(n)){
    const rx = new RegExp('^' + n.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    const seen = new Set();
    for (const v of E.vocabList){ if (rx.test(v)){ const s = E.vocab.get(v); hl.add(v); if (!seen.has(s)){ seen.add(s); out.push({s, w: 1}); } if (seen.size > 200) break; } }
    return {list: out, hl};
  }
  const toks = tokens(n);
  if (toks.length > 1) return {phrase: toks.join(' '), list: [], hl};
  const t = toks[0] || n, s = stem(t);
  if (E.post.has(s)){ out.push({s, w: 1}); (E.rawByStem.get(s) || []).slice(0, 25).forEach(r => hl.add(r)); }
  hl.add(t);
  if (opts.prefix && t.length >= 3){
    // prefix completion: words that start with what was typed
    let lo = 0, hi = E.vocabList.length; while (lo < hi){ const m = (lo + hi) >> 1; if (E.vocabList[m] < t) lo = m + 1; else hi = m; }
    const seen = new Set(out.map(x => x.s)); let k = 0;
    for (let i = lo; i < E.vocabList.length && E.vocabList[i].startsWith(t) && k < 40; i++){ const s2 = E.vocab.get(E.vocabList[i]); if (!seen.has(s2)){ seen.add(s2); out.push({s: s2, w: 0.55}); k++; } hl.add(E.vocabList[i]); }
  }
  return {list: out, hl};
}
function phraseRegex(ph){
  const words = normalize(ph).match(/[a-z0-9]+|[^a-z0-9\s]/g) || [];
  return new RegExp('(^|[^a-z0-9])' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\-/]*') + '(?![a-z0-9])');
}
function ctx(){ return {hl: new Set(), phrases: [], terms: 0}; }
function evalNode(node, cx, opts){
  // returns {m: Map(docIdx -> score), filter: bool}
  switch (node.op){
    case 'word': {
      const alias = (opts.aliases || {})[normalize(node.v)];
      if (!node.noAlias && alias && alias.length){ return evalNode({op: 'or', kids: [{op: 'word', v: node.v, noAlias: true}].concat(alias.map(a => /\s/.test(a) ? {op: 'phrase', v: a, soft: true} : {op: 'word', v: a, noAlias: true}))}, cx, opts); }
      const ex = expandWord(node.v, opts);
      if (ex.phrase) return evalNode({op: 'phrase', v: ex.phrase}, cx, opts);
      ex.hl.forEach(h => cx.hl.add(h)); cx.terms++;
      const acc = new Map(); ex.list.forEach(x => scoreStem(x.s, 'all', x.w, acc));
      return {m: acc};
    }
    case 'phrase': {
      cx.phrases.push(node.v); cx.terms++;
      const rx = phraseRegex(node.v), toks = tokens(node.v).filter(t => !STOP.has(t) || t.length > 3);
      const acc = new Map();
      if (!toks.length) return {m: acc};
      // candidates: docs containing all stems
      let cand = null;
      for (const t of toks){ const p = E.post.get(stem(t)); const set = new Set(); if (p) for (let j = 0; j < p.length; j += 3) set.add(p[j]); cand = cand ? new Set([...cand].filter(x => set.has(x))) : set; if (!cand.size) break; }
      const sc = new Map(); toks.forEach(t => scoreStem(stem(t), 'all', 1, sc));
      (cand || []).forEach(i => { const d = E.docs[i]; if (rx.test(d.ntitle) || rx.test(d.ntext)) acc.set(i, (sc.get(i) || 0) * 1.6 + 2); });
      return {m: acc};
    }
    case 'field': {
      const f = node.f, vals = Array.isArray(node.v) ? node.v : [node.v];
      if (f === 'title' || f === 'text'){
        const acc = new Map();
        vals.forEach(v => {
          if (node.phrase || /\s/.test(v)){ const rx = phraseRegex(v); cx.phrases.push(v); E.docs.forEach((d, i) => { if (rx.test(f === 'title' ? d.ntitle : d.ntext)) acc.set(i, (acc.get(i) || 0) + 3); }); }
          else { const ex = expandWord(v, opts); ex.hl.forEach(h => cx.hl.add(h)); ex.list.forEach(x => scoreStem(x.s, f, x.w, acc)); }
        });
        cx.terms++;
        return {m: acc};
      }
      const fn = E.filters[f === 'module' || f === 'm' ? 'topic' : f];
      if (!fn) return {m: new Map(), filter: true};
      const acc = new Map();
      E.docs.forEach((d, i) => { if (vals.some(v => fn(d, normalize(v).trim()))) acc.set(i, 0); });
      return {m: acc, filter: true};
    }
    case 'not': {
      const r = evalNode(node.kid, {hl: new Set(), phrases: [], terms: 0}, Object.assign({}, opts, {prefix: false}));
      return {not: r.m};
    }
    case 'and': {
      let pos = null, nots = [], anyScore = false;
      for (const k of node.kids){
        const r = evalNode(k, cx, opts);
        if (r.not){ nots.push(r.not); continue; }
        if (!r.filter) anyScore = true;
        if (pos === null) pos = new Map(r.m);
        else { const nm = new Map(); pos.forEach((s, i) => { if (r.m.has(i)) nm.set(i, s + r.m.get(i)); }); pos = nm; }
      }
      if (pos === null){ pos = new Map(); E.docs.forEach((d, i) => pos.set(i, 0)); }
      nots.forEach(n => n.forEach((s, i) => pos.delete(i)));
      return {m: pos, filter: !anyScore};
    }
    case 'or': {
      const acc = new Map(); let allFilter = true, nots = [];
      for (const k of node.kids){ const r = evalNode(k, cx, opts); if (r.not){ nots.push(r.not); continue; } if (!r.filter) allFilter = false; r.m.forEach((s, i) => acc.set(i, (acc.get(i) || 0) + s)); }
      if (nots.length){ // "a OR -b": everything not b, plus a
        E.docs.forEach((d, i) => { if (nots.every(n => !n.has(i)) && !acc.has(i)) acc.set(i, 0); });
      }
      return {m: acc, filter: allFilter};
    }
  }
  return {m: new Map()};
}
function isPlain(ast){ // only words, AND of words
  if (ast.op === 'word') return true;
  return ast.op === 'and' && ast.kids.every(k => k.op === 'word');
}
function search(q, opts = {}){
  q = String(q || '').trim();
  if (!q) return {res: [], hl: [], phrases: [], partial: false};
  let ast;
  try { ast = parse(q); } catch(e){ return {res: [], hl: [], phrases: [], error: e.message}; }
  // prefix completion only for the last plain word while typing
  const cx = ctx();
  const o = Object.assign({}, opts, {prefix: true});
  let r = evalNode(ast, cx, o);
  if (r.not){ const m = new Map(); E.docs.forEach((d, i) => { if (!r.not.has(i)) m.set(i, 0); }); r = {m, filter: true}; }
  let partial = false;
  if (!r.m.size && isPlain(ast) && ast.op === 'and'){
    // nothing matched every word: rank by how many words each document has
    partial = true;
    const acc = new Map(), cover = new Map();
    ast.kids.forEach(k => { const x = evalNode(k, cx, o); x.m.forEach((s, i) => { acc.set(i, (acc.get(i) || 0) + s); cover.set(i, (cover.get(i) || 0) + 1); }); });
    const n = ast.kids.length; acc.forEach((s, i) => acc.set(i, s * Math.pow(cover.get(i) / n, 2)));
    r = {m: acc};
  }
  const res = [];
  r.m.forEach((s, i) => { const d = E.docs[i]; res.push({d, s: (s + (r.filter ? 1 : 0)) * (E.boost[d.type] || 1)}); });
  res.sort((a, b) => b.s - a.s || a.d.title.localeCompare(b.d.title));
  const hl = [...cx.hl].filter(x => x.length > 1).sort((a, b) => b.length - a.length).slice(0, 120);
  return {res, hl, phrases: cx.phrases, partial};
}
window.SE = {build, search, stem, tokens, normalize, parse, STOP, index: () => E};
})();
