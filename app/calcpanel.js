// Floating calculator panel: scientific calculator, course calculators, unit converter, scratch notes.
// Works inside index.html (floating, draggable, dockable) and calc.html (full window).
(function(){
const LSK = 'mgen5340.cp.';
const ls = {
  get(k, d){ try { const v = localStorage.getItem(LSK + k); return v === null ? d : JSON.parse(v); } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(LSK + k, JSON.stringify(v)); } catch(e){} }
};
const H = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------- expression evaluator (no eval) ----------------
function invnorm(p){ // Acklam's algorithm
  if (p <= 0 || p >= 1) return NaN;
  const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.3577518672690,-30.66479806614716,2.506628277459239],
        b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],
        c=[-0.007784894002430293,-0.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],
        d=[0.007784695709041462,0.3224671290700398,2.445134137142996,3.754408661907416];
  const pl = 0.02425; let q, r;
  if (p < pl){ q = Math.sqrt(-2*Math.log(p)); return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  if (p > 1-pl){ q = Math.sqrt(-2*Math.log(1-p)); return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  q = p - 0.5; r = q*q;
  return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
}
function fact(n){ if (n < 0 || n !== Math.floor(n)) return gamma(n + 1); let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
function gamma(z){ if (z < 0.5) return Math.PI / (Math.sin(Math.PI*z) * gamma(1-z)); z -= 1; const g = 7, cf=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7]; let x = cf[0]; for (let i = 1; i < g+2; i++) x += cf[i]/(z+i); const t = z + g + 0.5; return Math.sqrt(2*Math.PI) * Math.pow(t, z+0.5) * Math.exp(-t) * x; }
const flat = args => args.flat(Infinity).map(Number);
const st = {
  mean: a => a.reduce((s,x)=>s+x,0)/a.length,
  sd: a => { const m = st.mean(a); return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1)); },
  sdp: a => { const m = st.mean(a); return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/a.length); },
  q: (a, p) => { const b = [...a].sort((x,y)=>x-y); const pos = (b.length-1)*p, lo = Math.floor(pos), hi = Math.ceil(pos); return b[lo] + (b[hi]-b[lo])*(pos-lo); }
};
let angleDeg = ls.get('deg', false);
const toRad = x => angleDeg ? x*Math.PI/180 : x, fromRad = x => angleDeg ? x*180/Math.PI : x;
const FN = {
  sqrt: x => Math.sqrt(x), cbrt: x => Math.cbrt(x), abs: x => Math.abs(x), exp: x => Math.exp(x),
  ln: x => Math.log(x), log: (x, b) => b === undefined ? Math.log10(x) : Math.log(x)/Math.log(b), log10: x => Math.log10(x), log2: x => Math.log2(x),
  sin: x => Math.sin(toRad(x)), cos: x => Math.cos(toRad(x)), tan: x => Math.tan(toRad(x)),
  asin: x => fromRad(Math.asin(x)), acos: x => fromRad(Math.acos(x)), atan: x => fromRad(Math.atan(x)), atan2: (y, x) => fromRad(Math.atan2(y, x)),
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  floor: Math.floor, ceil: Math.ceil, round: (x, d = 0) => Math.round(x * 10**d) / 10**d, fact: fact, gamma: gamma,
  ncr: (n, k) => fact(n)/(fact(k)*fact(n-k)), npr: (n, k) => fact(n)/fact(n-k), hypot: (...a) => Math.hypot(...flat(a)),
  min: (...a) => Math.min(...flat(a)), max: (...a) => Math.max(...flat(a)), sum: (...a) => flat(a).reduce((s,x)=>s+x,0),
  count: (...a) => flat(a).length, n: (...a) => flat(a).length,
  mean: (...a) => st.mean(flat(a)), avg: (...a) => st.mean(flat(a)), average: (...a) => st.mean(flat(a)),
  median: (...a) => st.q(flat(a), .5), q1: (...a) => st.q(flat(a), .25), q3: (...a) => st.q(flat(a), .75), iqr: (...a) => st.q(flat(a), .75) - st.q(flat(a), .25),
  range: (...a) => Math.max(...flat(a)) - Math.min(...flat(a)),
  sd: (...a) => st.sd(flat(a)), stdev: (...a) => st.sd(flat(a)), s: (...a) => st.sd(flat(a)), sdp: (...a) => st.sdp(flat(a)), stdevp: (...a) => st.sdp(flat(a)),
  var: (...a) => st.sd(flat(a))**2, varp: (...a) => st.sdp(flat(a))**2,
  se: (...a) => { const v = flat(a); return st.sd(v)/Math.sqrt(v.length); },
  cv: (...a) => { const v = flat(a); return st.sd(v)/st.mean(v); },
  Phi: z => M.Phi(z), normcdf: z => M.Phi(z), phi: z => M.phi(z), normpdf: z => M.phi(z), invnorm: p => invnorm(p), erf: x => M.erf(x),
  tcrit: (conf, df) => M.tcrit(conf, df),
  dist: (...a) => { const v = flat(a); const h = v.length/2; return M.dist(v.slice(0, h), v.slice(h)); },
  sph: (h, c0, c, a) => M.vario('spherical', h, c0, c, a), expo: (h, c0, c, a) => M.vario('exponential', h, c0, c, a),
  gau: (h, c0, c, a) => M.vario('gaussian', h, c0, c, a), lin: (h, c0, p) => M.vario('linear', h, c0, p),
  rad: x => x*Math.PI/180, deg: x => x*180/Math.PI
};
const FN_LC = {}; Object.keys(FN).forEach(k => FN_LC[k.toLowerCase()] = FN[k]);
function getFn(name){ return FN[name] || FN_LC[name.toLowerCase()]; }
const CONST = {pi: Math.PI, 'π': Math.PI, e: Math.E};
function tokenize(src){
  const s = src.replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/\*\*/g, '^').replace(/√/g, 'sqrt').replace(/²/g, '^2').replace(/³/g, '^3');
  const out = []; let i = 0;
  while (i < s.length){
    const ch = s[i];
    if (/\s/.test(ch)){ i++; continue; }
    const num = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);
    if (num){ out.push({t:'num', v:parseFloat(num[0])}); i += num[0].length; continue; }
    const id = s.slice(i).match(/^[A-Za-z_π][A-Za-z_0-9]*/);
    if (id){ out.push({t:'id', v:id[0]}); i += id[0].length; continue; }
    if ('+-*/^()!,=[]%'.includes(ch)){ out.push({t:ch}); i++; continue; }
    throw new Error('Unexpected "' + ch + '"');
  }
  return out;
}
function evaluate(src, env){
  const tk = tokenize(src); let p = 0;
  const peek = () => tk[p] || {t:'end'}, next = () => tk[p++] || {t:'end'};
  const expect = t => { const x = next(); if (x.t !== t) throw new Error('Expected "' + t + '"'); return x; };
  function expr(){
    let v = term();
    while (peek().t === '+' || peek().t === '-'){ const op = next().t; const r = term(); v = op === '+' ? num(v) + num(r) : num(v) - num(r); }
    return v;
  }
  function startsPrimary(x){ return x.t === 'num' || x.t === 'id' || x.t === '(' || x.t === '['; }
  function term(){
    let v = unary();
    for (;;){
      const x = peek();
      if (x.t === '*' || x.t === '/'){ next(); const r = unary(); v = x.t === '*' ? num(v) * num(r) : num(v) / num(r); }
      else if (startsPrimary(x)){ const r = unary(); v = num(v) * num(r); } // implicit multiplication: 2pi, 3(4), (a)(b)
      else break;
    }
    return v;
  }
  function unary(){
    if (peek().t === '-'){ next(); return -num(unary()); }
    if (peek().t === '+'){ next(); return num(unary()); }
    return power();
  }
  function power(){
    const b = postfix();
    if (peek().t === '^'){ next(); const e = unary(); return Math.pow(num(b), num(e)); }
    return b;
  }
  function postfix(){
    let v = primary();
    for (;;){
      if (peek().t === '!'){ next(); v = fact(num(v)); }
      else if (peek().t === '%'){ next(); v = num(v) / 100; }
      else break;
    }
    return v;
  }
  function list(close){
    const a = [];
    if (peek().t !== close){ a.push(expr()); while (peek().t === ','){ next(); a.push(expr()); } }
    expect(close); return a;
  }
  function primary(){
    const x = next();
    if (x.t === 'num') return x.v;
    if (x.t === '('){ const a = list(')'); return a.length === 1 ? a[0] : a; }
    if (x.t === '[') return list(']');
    if (x.t === 'id'){
      if (peek().t === '('){ next(); const f = getFn(x.v); if (!f) throw new Error('Unknown function ' + x.v); return f(...list(')')); }
      if (x.v in env) return env[x.v];
      if (x.v.toLowerCase() in CONST) return CONST[x.v.toLowerCase()];
      if (x.v in CONST) return CONST[x.v];
      throw new Error('Unknown name ' + x.v);
    }
    throw new Error('Unexpected ' + (x.t === 'end' ? 'end' : '"' + x.t + '"'));
  }
  function num(v){ if (Array.isArray(v)) { if (v.length === 1) return num(v[0]); throw new Error('Use a list inside a function, e.g. mean(...)'); } return v; }
  let assign = null;
  if (tk.length > 2 && tk[0].t === 'id' && tk[1].t === '='){ assign = tk[0].v; p = 2; if (getFn(assign) || /^(pi|e|ans)$/i.test(assign)) throw new Error('Cannot assign to ' + assign); }
  const v = expr();
  if (p < tk.length) throw new Error('Unexpected "' + (tk[p].v ?? tk[p].t) + '"');
  return {value: v, assign};
}
function fmtNum(v){
  if (Array.isArray(v)) return '[' + v.map(fmtNum).join(', ') + ']';
  if (typeof v !== 'number' || isNaN(v)) return 'Not a number';
  if (!isFinite(v)) return v > 0 ? '∞' : '−∞';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e12 || a < 1e-6) return v.toExponential(6).replace(/\.?0+e/, 'e');
  return String(+v.toPrecision(10));
}
function withCommas(v){ if (typeof v !== 'number' || !isFinite(v) || Math.abs(v) < 10000 || Math.abs(v) >= 1e12) return ''; return v.toLocaleString('en-US', {maximumFractionDigits: 6}); }

// ---------------- unit converter ----------------
const UNITS = {
  'Grade': {base:'g/t', u:[['g/t',1],['ppm',1],['ppb',0.001],['%',10000],['oz/st (troy oz per short ton)',34.285714],['oz/t (troy oz per metric tonne)',31.1034768],['kg/t',1000],['lb/st (pounds per short ton)',500],['lb/t (pounds per metric tonne)',453.59237]]},
  'Mass': {base:'kg', u:[['kg',1],['g',0.001],['metric tonne (t)',1000],['short ton (st, 2000 lb)',907.18474],['long ton (2240 lb)',1016.0469],['lb',0.45359237],['troy oz',0.0311034768],['oz (avoirdupois)',0.028349523]]},
  'Length': {base:'m', u:[['m',1],['mm',0.001],['cm',0.01],['km',1000],['in',0.0254],['ft',0.3048],['yd',0.9144],['mile',1609.344]]},
  'Area': {base:'m²', u:[['m²',1],['ha',10000],['km²',1e6],['ft²',0.09290304],['acre',4046.8564],['mi²',2589988.1]]},
  'Volume': {base:'m³', u:[['m³',1],['L',0.001],['ft³',0.028316847],['yd³',0.76455486],['US gal',0.0037854118],['acre-ft',1233.4818]]},
  'Density / tonnage factor': {base:'t/m³', u:[['t/m³ (= SG = g/cm³)',1],['kg/m³',0.001],['lb/ft³',1/62.42796],['short ton/yd³',1/0.842777],['ft³/short ton (tonnage factor)','tf'],['m³/t','inv']]},
  'Price': {base:'$/troy oz', u:[['$/troy oz',1],['$/g',31.1034768],['$/kg',0.0311034768],['$/lb (avoirdupois)',0.0685714286]]}
};
function toBase(v, f){ if (f === 'tf') return 2000/(62.42796*v); if (f === 'inv') return 1/v; return v*f; }
function fromBase(b, f){ if (f === 'tf') return 2000/(62.42796*b); if (f === 'inv') return 1/b; return b/f; }

// ---------------- panel ----------------
const S = {tab: ls.get('tab', 'calc'), hist: ls.get('hist', []), vars: ls.get('vars', {}), calc: ls.get('calcid', null), cin: ls.get('cin', {}), ucat: ls.get('ucat', 'Grade'), uval: ls.get('uval', '1'), ufrom: ls.get('ufrom', 0), notes: ls.get('notes', '')};
let root, body, full = false;
function save(){ ls.set('tab', S.tab); ls.set('hist', S.hist.slice(-60)); ls.set('vars', S.vars); ls.set('calcid', S.calc); ls.set('cin', S.cin); ls.set('ucat', S.ucat); ls.set('uval', S.uval); ls.set('ufrom', S.ufrom); }
function build(isFull){
  full = !!isFull;
  root = document.createElement('div'); root.id = 'cpanel'; root.className = 'cp' + (full ? ' full' : '');
  root.innerHTML = `<div class="cp-head"><span class="cp-title">Calculator</span><span class="cp-tabs">${[['calc','Calc'],['tools','Course tools'],['units','Units'],['notes','Notes']].map(([k,l]) => `<button data-tab="${k}">${l}</button>`).join('')}</span><span class="cp-btns">${full ? '' : '<button data-a="dock" title="Dock to the right side (page reflows beside it)">⇥</button><button data-a="pop" title="Open in its own window (e.g., second monitor)">⧉</button><button data-a="min" title="Minimize">–</button><button data-a="close" title="Close (Alt+C)">×</button>'}</span></div><div class="cp-body"></div>`;
  body = root.querySelector('.cp-body');
  document.body.appendChild(root);
  root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; save(); render(); });
  if (!full){
    root.querySelector('[data-a=close]').onclick = () => api.close();
    root.querySelector('[data-a=min]').onclick = () => { root.classList.toggle('min'); ls.set('min', root.classList.contains('min')); };
    root.querySelector('[data-a=dock]').onclick = () => setDock(!root.classList.contains('docked'));
    root.querySelector('[data-a=pop]').onclick = () => { const w = window.open('calc.html', 'mgen5340calc', 'width=460,height=720'); if (w){ api.close(); } else alert('The browser blocked the pop-up window. Allow pop-ups for this page, or keep using the docked panel.'); };
    drag();
    const g = ls.get('geom', null);
    if (g){ Object.assign(root.style, {left: g.l + 'px', top: g.t + 'px', width: g.w + 'px', height: g.h + 'px'}); clampToView(); }
    if (ls.get('min', false)) root.classList.add('min');
    if (ls.get('dock', false)) setDock(true);
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (!root.classList.contains('hidden')) { storeGeom(); if (root.classList.contains('docked')) document.body.style.marginRight = root.offsetWidth + 'px'; } }).observe(root);
    window.addEventListener('resize', clampToView);
  }
  render();
}
function storeGeom(){ if (root.classList.contains('docked') || root.classList.contains('min')) { if (root.classList.contains('docked')) ls.set('dockw', root.offsetWidth); return; } const r = root.getBoundingClientRect(); ls.set('geom', {l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height)}); }
function clampToView(){ if (root.classList.contains('docked')) return; const r = root.getBoundingClientRect(); const l = Math.min(Math.max(0, r.left), Math.max(0, window.innerWidth - 120)); const t = Math.min(Math.max(0, r.top), Math.max(0, window.innerHeight - 40)); root.style.left = l + 'px'; root.style.top = t + 'px'; }
function setDock(on){
  root.classList.toggle('docked', on); ls.set('dock', on);
  if (on){ root.classList.remove('min'); root.style.left = ''; root.style.top = ''; root.style.height = ''; root.style.width = (ls.get('dockw', 420)) + 'px'; document.body.style.marginRight = root.offsetWidth + 'px'; document.body.classList.add('cp-docked'); }
  else { document.body.style.marginRight = ''; document.body.classList.remove('cp-docked'); const g = ls.get('geom', null); if (g) Object.assign(root.style, {left: g.l + 'px', top: g.t + 'px', width: g.w + 'px', height: g.h + 'px'}); else Object.assign(root.style, {left: '', top: '', width: '', height: ''}); clampToView(); }
}
function drag(){
  const head = root.querySelector('.cp-head');
  head.addEventListener('mousedown', e => {
    if (e.target.closest('button') || root.classList.contains('docked')) return;
    const r = root.getBoundingClientRect(); const dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = ev => { root.style.left = Math.min(Math.max(0, ev.clientX - dx), window.innerWidth - 80) + 'px'; root.style.top = Math.min(Math.max(0, ev.clientY - dy), window.innerHeight - 30) + 'px'; root.style.right = 'auto'; root.style.bottom = 'auto'; };
    const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); storeGeom(); };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); e.preventDefault();
  });
}
function render(){
  root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
  ({calc: renderCalc, tools: renderTools, units: renderUnits, notes: renderNotes})[S.tab]();
}
// ----- scientific tab
const KEYS = [['7','8','9','/','(',')'],['4','5','6','*','^','√('],['1','2','3','-','ln(','log('],['0','.','ans','+','π','e'],['mean(','sd(','se(','Phi(','tcrit(',',']];
function renderCalc(){
  body.innerHTML = `<div class="cp-calc"><div class="cp-tape">${S.hist.map((h, i) => `<div class="cp-h" data-i="${i}"><span class="cp-he" title="Click to reuse">${H(h.e)}</span><span class="cp-hr" title="Click to insert this result">= ${H(h.r)}</span></div>`).join('') || '<div class="cp-empty">Type an expression and press Enter. Examples:<br><code>0.0032/sqrt(16)</code> · <code>2.13*ans</code> · <code>x = [0.42,0.38,0.47,0.41,0.44]</code> then <code>se(x)</code> · <code>1-Phi((80-72)/12)</code> · <code>tcrit(95,15)</code> · <code>sph(150,0.1,0.4,300)</code></div>'}</div>
  <div class="cp-live"></div>
  <div class="cp-inrow"><input class="cp-in" spellcheck="false" autocomplete="off" placeholder="Expression, then Enter"><button class="cp-eq">=</button></div>
  <div class="cp-opts"><label><input type="checkbox" class="cp-deg" ${angleDeg ? 'checked' : ''}> Degrees</label><button class="cp-clr">Clear tape</button><button class="cp-help-b">Functions</button></div>
  <div class="cp-help" hidden><b>Operators</b> + − × ÷ ^ ! % ( ) and implicit multiply (2pi). <b>Memory</b> <code>ans</code>, any name: <code>rho = 2.7</code>. Lists: <code>[1,2,3]</code>.<br><b>Functions</b> sqrt cbrt abs exp ln log(x[,base]) log2 sin cos tan asin acos atan round(x,d) floor ceil fact ncr npr hypot<br><b>Statistics</b> mean median sd (n−1) sdp (n) var varp se cv min max sum count range q1 q3 iqr<br><b>Distributions</b> Phi(z) (normal CDF) phi(z) (PDF) invnorm(p) tcrit(conf,df) erf<br><b>Geometry/variograms</b> dist(x1,y1,x2,y2) (any dimension) sph(h,c0,c,a) expo(h,c0,c,a) gau(h,c0,c,a) lin(h,c0,p)${Object.keys(S.vars).length ? `<br><b>Your variables</b> ${Object.entries(S.vars).map(([k, v]) => `<code>${H(k)} = ${H(fmtNum(v))}</code>`).join(' ')} <button class="cp-clv">clear</button>` : ''}</div>
  <div class="cp-keys">${KEYS.map(r => r.map(k => `<button data-k="${H(k)}">${H(k.length > 1 && k.endsWith('(') ? k.slice(0, -1) : k)}</button>`).join('')).join('')}<button data-k="C" class="cp-kc">C</button><button data-k="BS">⌫</button><button data-k="=" class="cp-ke">Enter</button></div></div>`;
  const inp = body.querySelector('.cp-in'), live = body.querySelector('.cp-live'), tape = body.querySelector('.cp-tape');
  tape.scrollTop = tape.scrollHeight;
  const env = () => Object.assign({}, S.vars, {ans: S.hist.length ? S.hist[S.hist.length - 1].v : 0});
  const preview = () => { const s = inp.value.trim(); if (!s){ live.textContent = ''; live.className = 'cp-live'; return; } try { const r = evaluate(s, env()); live.textContent = '= ' + fmtNum(r.value) + (withCommas(r.value) ? '   (' + withCommas(r.value) + ')' : ''); live.className = 'cp-live'; } catch(e){ live.textContent = e.message; live.className = 'cp-live err'; } };
  const commit = () => {
    const s = inp.value.trim(); if (!s) return;
    try { const r = evaluate(s, env()); if (r.assign) S.vars[r.assign] = r.value; S.hist.push({e: s, r: fmtNum(r.value), v: Array.isArray(r.value) ? 0 : r.value}); save(); renderCalc(); body.querySelector('.cp-in').focus(); }
    catch(e){ live.textContent = e.message; live.className = 'cp-live err'; }
  };
  let hidx = null;
  inp.addEventListener('input', () => { hidx = null; preview(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter'){ e.preventDefault(); commit(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){ if (!S.hist.length) return; e.preventDefault(); hidx = hidx === null ? S.hist.length : hidx; hidx = Math.min(S.hist.length, Math.max(0, hidx + (e.key === 'ArrowUp' ? -1 : 1))); inp.value = hidx < S.hist.length ? S.hist[hidx].e : ''; preview(); }
    else if (e.key === 'Escape'){ inp.value = ''; preview(); }
    e.stopPropagation();
  });
  const ins = t => { const a = inp.selectionStart ?? inp.value.length, b = inp.selectionEnd ?? inp.value.length; inp.value = inp.value.slice(0, a) + t + inp.value.slice(b); inp.focus(); inp.selectionStart = inp.selectionEnd = a + t.length; preview(); };
  body.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === '=') commit(); else if (k === 'C'){ inp.value = ''; preview(); inp.focus(); } else if (k === 'BS'){ inp.value = inp.value.slice(0, -1); preview(); inp.focus(); } else ins(k === '√(' ? 'sqrt(' : k); });
  body.querySelector('.cp-eq').onclick = commit;
  body.querySelector('.cp-deg').onchange = e => { angleDeg = e.target.checked; ls.set('deg', angleDeg); preview(); };
  body.querySelector('.cp-clr').onclick = () => { S.hist = []; save(); renderCalc(); };
  body.querySelector('.cp-help-b').onclick = () => { const h = body.querySelector('.cp-help'); h.hidden = !h.hidden; };
  const clv = body.querySelector('.cp-clv'); if (clv) clv.onclick = () => { S.vars = {}; save(); renderCalc(); };
  tape.querySelectorAll('.cp-he').forEach(el => el.onclick = () => { inp.value = S.hist[+el.parentNode.dataset.i].e; preview(); inp.focus(); });
  tape.querySelectorAll('.cp-hr').forEach(el => el.onclick = () => ins(String(S.hist[+el.parentNode.dataset.i].r).replace(/[^0-9.e+-]/gi, '')));
  if (!full || document.activeElement === document.body) setTimeout(() => inp.focus(), 0);
}
// ----- course tools tab (the CALCS from content.js)
function renderTools(){
  const C = window.CALCS || [];
  if (!S.calc || !C.find(c => c.id === S.calc)) S.calc = C.length ? C[0].id : null;
  const c = C.find(x => x.id === S.calc);
  const vals = Object.assign({}, ...(c ? c.inputs.map(i => ({[i.k]: i.def})) : []), (S.cin[S.calc] || {}));
  body.innerHTML = `<div class="cp-tools"><select class="cp-sel">${C.map(x => `<option value="${x.id}" ${x.id === S.calc ? 'selected' : ''}>${H(x.title)}</option>`).join('')}</select>
  ${c ? `<div class="cp-cin">${c.inputs.map(i => `<label>${H(i.label)}${i.type === 'area' ? `<textarea data-k="${i.k}" rows="${Math.min(8, Math.max(3, String(vals[i.k]).split('\n').length + 1))}">${H(vals[i.k])}</textarea>` : `<input data-k="${i.k}" value="${H(vals[i.k])}">`}</label>`).join('')}</div><div class="cp-tbtn"><button class="cp-reset">Reset to example values</button></div><div class="cout cp-cout"></div>` : '<p>No calculators loaded.</p>'}</div>`;
  body.querySelector('.cp-sel').onchange = e => { S.calc = e.target.value; save(); renderTools(); };
  if (!c) return;
  const out = body.querySelector('.cp-cout');
  const run = () => { const v = {}; body.querySelectorAll('.cp-cin [data-k]').forEach(i => v[i.dataset.k] = i.value); S.cin[S.calc] = v; save(); try { out.innerHTML = c.run(v); } catch(e){ out.textContent = 'Check inputs (' + e.message + ')'; } };
  body.querySelectorAll('.cp-cin [data-k]').forEach(i => { i.oninput = run; i.addEventListener('keydown', e => e.stopPropagation()); });
  body.querySelector('.cp-reset').onclick = () => { delete S.cin[S.calc]; save(); renderTools(); };
  run();
}
// ----- units tab
function renderUnits(){
  const cat = UNITS[S.ucat] ? S.ucat : 'Grade'; const U = UNITS[cat].u; const fi = Math.min(+S.ufrom || 0, U.length - 1);
  body.innerHTML = `<div class="cp-units"><div class="cp-urow"><select class="cp-ucat">${Object.keys(UNITS).map(k => `<option ${k === cat ? 'selected' : ''}>${H(k)}</option>`).join('')}</select></div>
  <div class="cp-urow"><input class="cp-uval" value="${H(S.uval)}" spellcheck="false"><select class="cp-ufrom">${U.map((u, i) => `<option value="${i}" ${i === fi ? 'selected' : ''}>${H(u[0])}</option>`).join('')}</select></div>
  <table class="cp-ut"></table><p class="cp-small">The value box accepts expressions (e.g. <code>3.2*1.1</code>). Click a result to copy it. 1 troy oz = 31.1035 g; 1 short ton = 2000 lb = 0.90718 t; 1 oz/st = 34.2857 g/t; 1% = 10,000 ppm = 10,000 g/t; tonnage factor (ft³/st) = 2000 / (62.428 × SG).</p></div>`;
  const tbl = body.querySelector('.cp-ut');
  const calc = () => {
    let v; try { v = evaluate(body.querySelector('.cp-uval').value || '0', {}).value; } catch(e){ tbl.innerHTML = `<tr><td class="err">${H(e.message)}</td></tr>`; return; }
    const b = toBase(+v, U[fi][1]);
    tbl.innerHTML = U.map((u, i) => { const r = fromBase(b, u[1]); return `<tr class="${i === fi ? 'cp-ufromrow' : ''}"><td>${H(u[0])}</td><td class="cp-ur" title="Click to copy">${H(fmtNum(r))}</td></tr>`; }).join('');
    tbl.querySelectorAll('.cp-ur').forEach(td => td.onclick = () => { try { navigator.clipboard.writeText(td.textContent); td.classList.add('copied'); setTimeout(() => td.classList.remove('copied'), 700); } catch(e){} });
  };
  body.querySelector('.cp-ucat').onchange = e => { S.ucat = e.target.value; S.ufrom = 0; save(); renderUnits(); };
  body.querySelector('.cp-ufrom').onchange = e => { S.ufrom = +e.target.value; save(); renderUnits(); };
  const uv = body.querySelector('.cp-uval'); uv.oninput = () => { S.uval = uv.value; save(); calc(); }; uv.addEventListener('keydown', e => e.stopPropagation());
  calc();
}
// ----- notes tab
function renderNotes(){
  body.innerHTML = `<div class="cp-notes"><textarea class="cp-nt" spellcheck="true" placeholder="Scratch work. Saved automatically in this browser.">${H(ls.get('notes', ''))}</textarea><div class="cp-tbtn"><button class="cp-nclr">Clear notes</button></div></div>`;
  const t = body.querySelector('.cp-nt'); t.oninput = () => ls.set('notes', t.value); t.addEventListener('keydown', e => e.stopPropagation());
  body.querySelector('.cp-nclr').onclick = () => { if (confirm('Clear all notes?')){ ls.set('notes', ''); renderNotes(); } };
}
const api = {
  init(isFull){ if (!root) build(isFull); if (!isFull && !ls.get('open', false)) root.classList.add('hidden'); return api; },
  open(tab, calcId){
    if (!root) build(false);
    if (tab) S.tab = tab; if (calcId) S.calc = calcId; save();
    root.classList.remove('hidden', 'min'); ls.set('open', true); ls.set('min', false);
    if (root.classList.contains('docked')) document.body.style.marginRight = root.offsetWidth + 'px';
    render();
  },
  close(){ root.classList.add('hidden'); ls.set('open', false); document.body.style.marginRight = ''; document.body.classList.remove('cp-docked'); },
  toggle(){ if (!root || root.classList.contains('hidden')) api.open(); else api.close(); },
  evaluate, fmtNum
};
window.calcPanel = api;
})();
