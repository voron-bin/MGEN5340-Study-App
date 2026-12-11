/* Variogram and kriging playground: drag samples, watch OK / SK / IDW weights, estimate and kriging variance update live. */
window.Playground = (function(){
  'use strict';
  const KEY = 'mgen5340.pg', W = 100; // field is 100 m x 100 m
  const DEF = {pts: [[22, 70, 3.6], [35, 28, 5.8], [70, 22, 5.3], [82, 74, 5.9], [55, 85, 4.7]], tgt: [52, 52], model: 'spherical', c0: 0.1, c: 0.9, a: 45, ratio: 1, az: 0, mu: '', p: 2, map: 'none'};
  const PRESETS = {
    start: {label: 'Start', note: 'Five samples around the target. Drag anything and watch the weights.', s: {}},
    screen: {label: 'Screen effect', note: 'Sample 2 sits behind sample 1 on the same line. The closer sample screens it, so its OK weight drops toward zero or below, while IDW still gives it a fair share.', s: {pts: [[62, 50, 4.0], [86, 50, 8.0], [32, 72, 5.0], [32, 28, 5.0]], tgt: [50, 50], c0: 0, c: 1, a: 70, model: 'spherical'}},
    cluster: {label: 'Clustered samples', note: 'Four samples are clustered on the left with one on the right. OK treats the cluster as partly redundant and shares weight among it (declustering). IDW does not, so the cluster dominates the IDW estimate.', s: {pts: [[30, 52, 8.0], [33, 48, 8.4], [28, 46, 7.6], [31, 56, 8.2], [72, 50, 3.0]], tgt: [50, 50], c0: 0.1, c: 0.9, a: 60}},
    nugget: {label: 'Pure nugget', note: 'With the nugget equal to the sill there is no spatial correlation. Every OK weight becomes 1/n, the estimate is just the sample mean, and the kriging variance is high everywhere.', s: {c0: 1, c: 0.001, a: 45}},
    aniso: {label: 'Anisotropy', note: 'The range is three times longer along azimuth 45 deg (the ellipse). Samples along that direction count as "closer" and get more weight than samples at the same distance across it.', s: {pts: [[67, 67, 6.0], [33, 33, 6.4], [33, 67, 2.0], [67, 33, 2.4]], tgt: [50, 50], ratio: 3, az: 45, a: 60, c0: 0.05, c: 0.95}},
    far: {label: 'Beyond the range', note: 'The target is farther than the range from every sample. The samples tell OK nothing about the target, so the weights flatten toward equal, the estimate moves to the mean and the kriging variance rises above the sill.', s: {pts: [[10, 15, 3.0], [20, 8, 4.0], [8, 25, 5.5], [18, 22, 7.0]], tgt: [85, 85], a: 30}}
  };
  let S, root, mapCache = null;
  const clone = o => JSON.parse(JSON.stringify(o));
  function load(){ try { S = Object.assign(clone(DEF), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e){ S = clone(DEF); } if (!Array.isArray(S.pts) || !S.pts.length) S.pts = clone(DEF.pts); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e){} };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const f = (x, d) => (x === null || !isFinite(x)) ? '—' : (Math.abs(x) < 0.5 * Math.pow(10, -d) ? (0).toFixed(d) : x.toFixed(d));

  // ---------- geostatistics ----------
  function hdist(p, q){ // anisotropic (reduced) distance: major axis at azimuth az (clockwise from north)
    const dx = q[0] - p[0], dy = q[1] - p[1]; if (S.ratio <= 1) return Math.hypot(dx, dy);
    const t = S.az * Math.PI / 180, u = dx * Math.sin(t) + dy * Math.cos(t), v = dx * Math.cos(t) - dy * Math.sin(t);
    return Math.hypot(u, v * S.ratio);
  }
  const gam = h => M.vario(S.model, h, S.c0, S.c, S.a);
  const sill = () => S.c0 + S.c;
  function invert(A){ const n = A.length, cols = []; for (let j = 0; j < n; j++){ const e = Array(n).fill(0); e[j] = 1; const x = M.solve(A, e); if (!x) return null; cols.push(x); } return A.map((_, i) => cols.map(c => c[i])); }
  function system(){ // precompute inverses for OK and SK; they depend only on sample geometry and the variogram
    const P = S.pts, n = P.length, A = [], C = [];
    for (let i = 0; i < n; i++){ A.push([]); C.push([]); for (let j = 0; j < n; j++){ const g = i === j ? 0 : gam(hdist(P[i], P[j])); A[i].push(g); C[i].push(sill() - g); } A[i].push(1); }
    A.push(Array(n).fill(1).concat([0]));
    const vals = P.map(p => p[2]), mean = vals.reduce((s, v) => s + v, 0) / n;
    const mu = S.mu === '' || isNaN(+S.mu) ? mean : +S.mu;
    return {n, Ai: invert(A), Ci: invert(C), mean, mu, vals};
  }
  function estimate(sys, t, full){
    const P = S.pts, n = sys.n, d = P.map(p => hdist(p, t)), dE = P.map(p => Math.hypot(p[0] - t[0], p[1] - t[1]));
    const b = d.map(h => gam(h)).concat([1]);
    const r = {d, dE, g: b.slice(0, n)};
    if (sys.Ai){ const x = sys.Ai.map(row => row.reduce((s, a, j) => s + a * b[j], 0)); r.w = x.slice(0, n); r.lam = x[n]; r.ok = r.w.reduce((s, w, i) => s + w * sys.vals[i], 0); r.kv = r.w.reduce((s, w, i) => s + w * b[i], 0) + r.lam; }
    if (!full) return r;
    if (sys.Ci){ const c0 = b.slice(0, n).map(g => sill() - g); r.ws = sys.Ci.map(row => row.reduce((s, a, j) => s + a * c0[j], 0)); r.sk = sys.mu + r.ws.reduce((s, w, i) => s + w * (sys.vals[i] - sys.mu), 0); r.skv = sill() - r.ws.reduce((s, w, i) => s + w * c0[i], 0); }
    const hit = dE.findIndex(x => x < 1e-9);
    const inv = dE.map((x, i) => hit >= 0 ? (i === hit ? 1 : 0) : 1 / Math.pow(x, S.p)), si = inv.reduce((s, v) => s + v, 0);
    r.wi = inv.map(v => v / si); r.idw = r.wi.reduce((s, w, i) => s + w * sys.vals[i], 0);
    const nn = dE.indexOf(Math.min(...dE)); r.nn = sys.vals[nn]; r.nni = nn;
    return r;
  }

  // ---------- colours ----------
  const RAMP = [[59, 111, 182], [92, 170, 160], [227, 199, 95], [214, 120, 72], [178, 58, 78]];
  function ramp(t){ t = Math.max(0, Math.min(1, t)) * (RAMP.length - 1); const i = Math.min(RAMP.length - 2, Math.floor(t)), u = t - i; return RAMP[i].map((c, k) => Math.round(c + (RAMP[i + 1][k] - c) * u)); }
  const rgb = a => `rgb(${a.join(',')})`;
  function vrange(){ const v = S.pts.map(p => p[2]); let lo = Math.min(...v), hi = Math.max(...v); if (hi - lo < 1e-9){ lo -= 1; hi += 1; } return [lo, hi]; }

  // ---------- rendering ----------
  function html(){
    const sl = (k, label, min, max, step, tip) => `<label class="pgs" title="${esc(tip || '')}"><span>${label}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${S[k]}"><output data-o="${k}">${S[k]}</output></label>`;
    return `<h2>Variogram and kriging playground</h2>
<p class="meta">Drag the samples or the target <b>T</b>. Click an empty spot to add a sample, double-click a sample to remove it, and edit grades in the table. Everything recalculates as you move. The maths is the same ordinary kriging system as the <a href="#calc/c-ok">OK solver</a> and the <a href="#formulas/f-ok">formula sheet</a>.</p>
<div class="pgpresets">${Object.entries(PRESETS).map(([k, p]) => `<button class="fchip" data-preset="${k}">${p.label}</button>`).join('')}</div>
<p class="pgnote small" id="pgnote"></p>
<div class="pggrid">
 <div class="pgfield"><canvas id="pgmap" width="60" height="60"></canvas><svg id="pgsvg" viewBox="-6 -6 112 112" aria-label="Sample map"></svg></div>
 <div class="pgside">
  <fieldset><legend>Variogram</legend>
   <label class="pgs"><span>Model</span><select data-k="model"><option value="spherical">Spherical</option><option value="exponential">Exponential</option><option value="gaussian">Gaussian</option></select></label>
   ${sl('c0', 'Nugget C<sub>0</sub>', 0, 1, 0.01, 'Short-scale variability and sampling error')}
   ${sl('c', 'Partial sill C', 0.001, 2, 0.01, 'Sill = C0 + C')}
   ${sl('a', 'Range a (m)', 5, 150, 1, 'Exponential and Gaussian reach about 95% of the sill near 3a and 1.7a')}
   ${sl('ratio', 'Anisotropy ratio', 1, 5, 0.1, 'Major range / minor range')}
   ${sl('az', 'Major axis azimuth (deg)', 0, 179, 1, 'Clockwise from north (up)')}
  </fieldset>
  <fieldset><legend>Comparison</legend>
   ${sl('p', 'IDW power', 1, 4, 0.5)}
   <label class="pgs"><span>SK mean μ</span><input type="number" data-k="mu" step="0.1" placeholder="sample mean" value="${esc(S.mu)}"></label>
   <label class="pgs"><span>Map</span><select data-k="map"><option value="none">None</option><option value="ok">OK estimate</option><option value="kv">Kriging variance</option><option value="idw">IDW estimate</option></select></label>
  </fieldset>
  <div id="pgres"></div>
 </div>
</div>
<div class="pggrid2">
 <div><h4>Variogram with sample-to-target distances</h4><svg id="pgvario" viewBox="0 0 420 230" class="pgvario"></svg></div>
 <div><h4>Weights</h4><div id="pgtable"></div></div>
</div>
<div class="pglearn"><h4>Things to try</h4><ul>
<li><b>Kriging variance ignores grades.</b> Change a sample's grade in the table: the estimate moves but \\(\\sigma^2_K\\) does not. It depends only on the sample layout and the variogram.</li>
<li><b>OK weights always sum to 1</b> (that is the unbiasedness condition, enforced by the Lagrange multiplier \\(\\lambda\\)). SK weights do not have to; whatever is left over goes to the mean \\(\\mu\\).</li>
<li><b>Raise the nugget</b> and the weights flatten toward equal: more smoothing and a higher kriging variance.</li>
<li><b>Negative weights</b> (red lines) come from screening. They can push an estimate outside the range of the data.</li>
<li><b>Show the kriging variance map</b>: it is lowest at the samples and grows with distance, which is why drill spacing versus range drives classification.</li>
</ul></div>`;
  }
  function svgEl(tag, attrs, text){ const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; }
  const Y = y => W - y; // north up
  function drawField(sys, r){
    const svg = root.querySelector('#pgsvg'); svg.innerHTML = '';
    const g0 = svgEl('g', {class: 'pggridl'});
    for (let i = 0; i <= W; i += 10){ g0.appendChild(svgEl('line', {x1: i, y1: 0, x2: i, y2: W})); g0.appendChild(svgEl('line', {x1: 0, y1: i, x2: W, y2: i})); }
    g0.appendChild(svgEl('rect', {x: 0, y: 0, width: W, height: W, class: 'pgframe'}));
    svg.appendChild(g0);
    svg.appendChild(svgEl('text', {x: 102, y: 3, class: 'pgn'}, 'N'));
    svg.appendChild(svgEl('path', {d: 'M103.2 9 L103.2 4.5 M102 6 L103.2 4.5 L104.4 6', class: 'pgnarrow'}));
    svg.appendChild(svgEl('text', {x: 0, y: 105, class: 'pgax'}, '0'));
    svg.appendChild(svgEl('text', {x: 100, y: 105, class: 'pgax', 'text-anchor': 'end'}, '100 m'));
    // range ellipse around target
    const t = S.tgt, rx = S.a / S.ratio, ry = S.a;
    const cp = svgEl('clipPath', {id: 'pgclip'}); cp.appendChild(svgEl('rect', {x: 0, y: 0, width: W, height: W})); svg.appendChild(cp);
    svg.appendChild(svgEl('ellipse', {'clip-path': 'url(#pgclip)', cx: t[0], cy: Y(t[1]), rx, ry, transform: `rotate(${S.az} ${t[0]} ${Y(t[1])})`, class: 'pgell'}));
    // weight lines
    const gl = svgEl('g', {});
    if (r.w) S.pts.forEach((p, i) => { const w = r.w[i]; gl.appendChild(svgEl('line', {x1: t[0], y1: Y(t[1]), x2: p[0], y2: Y(p[1]), class: 'pgw' + (w < -1e-6 ? ' neg' : ''), 'stroke-width': (0.25 + 2.6 * Math.min(1, Math.abs(w))).toFixed(2)})); });
    svg.appendChild(gl);
    // samples
    const [lo, hi] = vrange(), placed = [[t[0] + 3.4, Y(t[1]) + 1.5, t[0] + 18, Y(t[1]) + 5.5]];
    S.pts.forEach((p, i) => {
      const g = svgEl('g', {class: 'pgpt', 'data-i': i});
      g.appendChild(svgEl('circle', {cx: p[0], cy: Y(p[1]), r: 2.6, fill: rgb(ramp((p[2] - lo) / (hi - lo)))}));
      g.appendChild(svgEl('text', {x: p[0], y: Y(p[1]) + 0.9, class: 'pgnum'}, String(i + 1)));
      const lab = r.w ? `${f(p[2], 1)} · w ${f(r.w[i], 2)}` : f(p[2], 1);
      const lw = lab.length * 1.72, px = p[0], py = Y(p[1]);
      const cands = [[px + 3.2, py - 2.6, 'start'], [px + 3.2, py + 5, 'start'], [px - 3.2, py - 2.6, 'end'], [px - 3.2, py + 5, 'end'], [px, py - 4.2, 'middle'], [px, py + 7, 'middle']];
      const boxOf = ([x, y, an]) => { const x0 = an === 'start' ? x : an === 'end' ? x - lw : x - lw / 2; return [x0, y - 2.5, x0 + lw, y + 0.6]; };
      const clash = b => b[0] < -5 || b[2] > 105 || b[1] < -5 || b[3] > 103 || placed.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) || S.pts.some((o, j) => j !== i && o[0] + 2.6 > b[0] && o[0] - 2.6 < b[2] && Y(o[1]) + 2.6 > b[1] && Y(o[1]) - 2.6 < b[3]) || (t[0] + 3.2 > b[0] && t[0] - 3.2 < b[2] && Y(t[1]) + 3.2 > b[1] && Y(t[1]) - 3.2 < b[3]);
      const pick = cands.find(c => !clash(boxOf(c))) || cands[0]; placed.push(boxOf(pick));
      g.appendChild(svgEl('text', {x: pick[0], y: pick[1], 'text-anchor': pick[2], class: 'pglab' + (r.w && r.w[i] < -1e-6 ? ' neg' : '')}, lab));
      svg.appendChild(g);
    });
    const gt = svgEl('g', {class: 'pgtgt', 'data-t': 1});
    gt.appendChild(svgEl('circle', {cx: t[0], cy: Y(t[1]), r: 3.2, class: 'pgthalo'}));
    gt.appendChild(svgEl('path', {d: `M${t[0] - 2.4} ${Y(t[1])} H${t[0] + 2.4} M${t[0]} ${Y(t[1]) - 2.4} V${Y(t[1]) + 2.4}`}));
    gt.appendChild(svgEl('text', {x: t[0] + 3.6, y: Y(t[1]) + 4.6, class: 'pgtl'}, 'T ' + (r.ok !== undefined ? f(r.ok, 2) : '')));
    svg.appendChild(gt);
  }
  function drawMap(sys){
    const cv = root.querySelector('#pgmap');
    if (S.map === 'none' || !sys.Ai){ cv.style.display = 'none'; return; }
    cv.style.display = '';
    const N = cv.width, ctx = cv.getContext('2d'), img = ctx.createImageData(N, N), vals = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){
      const t = [(i + 0.5) / N * W, W - (j + 0.5) / N * W];
      let v; if (S.map === 'idw'){ const e = estimate(sys, t, true); v = e.idw; } else { const e = estimate(sys, t, false); v = S.map === 'kv' ? e.kv : e.ok; }
      vals.push(v);
    }
    let lo, hi; if (S.map === 'kv'){ lo = 0; hi = Math.max(...vals); } else { [lo, hi] = vrange(); }
    vals.forEach((v, k) => { const c = S.map === 'kv' ? kvc((v - lo) / (hi - lo || 1)) : ramp((v - lo) / (hi - lo)); img.data.set([c[0], c[1], c[2], 150], k * 4); });
    ctx.putImageData(img, 0, 0); mapCache = {lo, hi};
  }
  const kvc = t => { const a = [246, 240, 214], b = [72, 52, 120]; t = Math.max(0, Math.min(1, t)); return a.map((c, k) => Math.round(c + (b[k] - c) * t)); };
  function drawVario(r){
    const svg = root.querySelector('#pgvario'); svg.innerHTML = '';
    const L = 42, R = 410, T = 12, B = 200, hmax = Math.max(S.a * (S.model === 'spherical' ? 1.4 : S.model === 'gaussian' ? 2.2 : 3.4), ...r.d) * 1.05, gmax = Math.max(sill(), r.kv || 0) * 1.15 || 1;
    const X = h => L + (R - L) * h / hmax, Yv = g => B - (B - T) * g / gmax;
    svg.appendChild(svgEl('path', {d: `M${L} ${T} V${B} H${R}`, class: 'pgaxis'}));
    [0, 0.25, 0.5, 0.75, 1].forEach(q => { svg.appendChild(svgEl('text', {x: X(hmax * q), y: B + 15, class: 'pgtick', 'text-anchor': 'middle'}, Math.round(hmax * q))); });
    svg.appendChild(svgEl('text', {x: R, y: B + 28, class: 'pgtick', 'text-anchor': 'end'}, S.ratio > 1 ? 'reduced distance h (m, along major axis)' : 'distance h (m)'));
    [[S.c0, 'C₀'], [sill(), 'sill']].forEach(([g, l]) => { svg.appendChild(svgEl('line', {x1: L, x2: R, y1: Yv(g), y2: Yv(g), class: 'pgref'})); svg.appendChild(svgEl('text', {x: L - 4, y: Yv(g) + 4, class: 'pgtick', 'text-anchor': 'end'}, l)); });
    svg.appendChild(svgEl('line', {x1: X(S.a), x2: X(S.a), y1: T, y2: B, class: 'pgref'}));
    svg.appendChild(svgEl('text', {x: X(S.a) + 3, y: T + 10, class: 'pgtick'}, 'a'));
    let d = `M${L} ${B}`; for (let k = 1; k <= 200; k++){ const h = hmax * k / 200; d += ` L${X(h).toFixed(1)} ${Yv(gam(h)).toFixed(1)}`; }
    svg.appendChild(svgEl('path', {d, class: 'pgcurve'}));
    const [lo, hi] = vrange();
    r.d.forEach((h, i) => { svg.appendChild(svgEl('circle', {cx: X(h), cy: Yv(r.g[i]), r: 5, fill: rgb(ramp((S.pts[i][2] - lo) / (hi - lo))), class: 'pgvd'})); svg.appendChild(svgEl('text', {x: X(h), y: Yv(r.g[i]) + 3.3, class: 'pgvn'}, String(i + 1))); });
  }
  function drawRes(sys, r){
    const neg = r.w ? r.w.map((w, i) => w < -1e-4 ? i + 1 : 0).filter(Boolean) : [];
    const beyond = r.d.every(h => h >= (S.model === 'spherical' ? S.a : S.model === 'gaussian' ? 1.73 * S.a : 3 * S.a));
    root.querySelector('#pgres').innerHTML = r.w ? `<div class="pgbig"><div><span class="pgk">OK estimate</span><b>${f(r.ok, 3)}</b></div><div><span class="pgk">Kriging variance \\(\\sigma^2_K\\)</span><b>${f(r.kv, 3)}</b></div></div>
<p class="small">\\(\\sigma_K\\) = ${f(Math.sqrt(Math.max(0, r.kv)), 3)} · \\(\\lambda\\) = ${f(r.lam, 4)} · \\(\\sum w\\) = ${f(r.w.reduce((s, w) => s + w, 0), 3)} · sill = ${f(sill(), 2)}</p>
<table class="pgcmp"><tr><td>Simple kriging (μ = ${f(sys.mu, 2)})</td><td><b>${f(r.sk, 3)}</b></td><td class="small">σ² ${f(r.skv, 3)}</td></tr><tr><td>IDW (power ${S.p})</td><td><b>${f(r.idw, 3)}</b></td><td></td></tr><tr><td>Nearest sample (#${r.nni + 1})</td><td><b>${f(r.nn, 3)}</b></td><td></td></tr><tr><td>Sample mean</td><td><b>${f(sys.mean, 3)}</b></td><td></td></tr></table>
${neg.length ? `<p class="pgwarn small">Negative OK weight on sample${neg.length > 1 ? 's' : ''} ${neg.join(', ')}: screened by a closer sample.</p>` : ''}${beyond ? '<p class="pgwarn small">The target is beyond the range of every sample, so OK falls back toward the sample mean.</p>' : ''}` : '<p class="pgwarn">The kriging system is singular (two samples in the same place?). Move a sample.</p>';
  }
  function drawTable(sys, r){
    const neg = w => w < -1e-4 ? ' class="neg"' : '';
    root.querySelector('#pgtable').innerHTML = `<table class="pgt"><tr><th>#</th><th>Grade</th><th>x</th><th>y</th><th>h to T</th><th>γ(h)</th><th>OK w</th><th>SK w</th><th>IDW w</th></tr>${S.pts.map((p, i) => `<tr><td>${i + 1}</td><td><input type="number" step="0.1" data-v="${i}" value="${p[2]}"></td><td>${f(p[0], 0)}</td><td>${f(p[1], 0)}</td><td>${f(r.d[i], 1)}</td><td>${f(r.g[i], 3)}</td><td${neg(r.w ? r.w[i] : 0)}><b>${r.w ? f(r.w[i], 3) : '—'}</b></td><td${neg(r.ws ? r.ws[i] : 0)}>${r.ws ? f(r.ws[i], 3) : '—'}</td><td>${f(r.wi[i], 3)}</td></tr>`).join('')}</table>
<p class="small"><button class="btn sm ghost" id="pgadd">Add sample</button> <button class="btn sm ghost" id="pgdel" ${S.pts.length < 3 ? 'disabled' : ''}>Remove last</button> <span class="muted">${S.pts.length} samples (2 to 15)</span></p>`;
  }
  function update(opts){
    opts = opts || {};
    const sys = system(), r = estimate(sys, S.tgt, true);
    drawField(sys, r); drawVario(r); drawRes(sys, r);
    if (!opts.keepTable) drawTable(sys, r); else updTable(r);
    if (!opts.noMap) drawMap(sys);
    root.querySelectorAll('output[data-o]').forEach(o => { o.textContent = S[o.dataset.o]; });
    save();
  }
  function updTable(r){ // update numbers without replacing inputs (keeps focus while typing)
    const rows = root.querySelectorAll('#pgtable tr'); S.pts.forEach((p, i) => { const c = rows[i + 1] && rows[i + 1].children; if (!c) return; c[2].textContent = f(p[0], 0); c[3].textContent = f(p[1], 0); c[4].textContent = f(r.d[i], 1); c[5].textContent = f(r.g[i], 3); c[6].innerHTML = `<b>${r.w ? f(r.w[i], 3) : '—'}</b>`; c[7].textContent = r.ws ? f(r.ws[i], 3) : '—'; c[8].textContent = f(r.wi[i], 3); });
  }
  function setNote(k){ const n = root.querySelector('#pgnote'); n.textContent = k && PRESETS[k] ? PRESETS[k].note : ''; n.hidden = !n.textContent; }

  // ---------- interaction ----------
  function bind(){
    const svg = root.querySelector('#pgsvg');
    const toField = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(0, Math.min(W, q.x)), Math.max(0, Math.min(W, W - q.y))]; };
    let drag = null, moved = false, raf = 0;
    svg.addEventListener('pointerdown', e => {
      const pg = e.target.closest('.pgpt'), tg = e.target.closest('.pgtgt');
      moved = false;
      if (pg) drag = {i: +pg.dataset.i}; else if (tg) drag = {t: true}; else return;
      svg.setPointerCapture(e.pointerId); e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (!drag) return; const q = toField(e).map(v => Math.round(v * 2) / 2); moved = true;
      if (drag.t) S.tgt = q; else { S.pts[drag.i][0] = q[0]; S.pts[drag.i][1] = q[1]; }
      const isT = !!drag.t; if (!raf) raf = requestAnimationFrame(() => { raf = 0; update({keepTable: true, noMap: isT}); });
    });
    const end = () => { if (drag){ const wasT = drag.t; drag = null; if (moved) update({noMap: !!wasT}); } };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('click', e => { if (moved || e.target.closest('.pgpt, .pgtgt') || S.pts.length >= 15) return; const q = toField(e).map(v => Math.round(v)); const [lo, hi] = vrange(); S.pts.push([q[0], q[1], +((lo + hi) / 2).toFixed(1)]); setNote(); update(); });
    svg.addEventListener('dblclick', e => { const pg = e.target.closest('.pgpt'); if (!pg || S.pts.length <= 2) return; S.pts.splice(+pg.dataset.i, 1); update(); });
    root.addEventListener('input', e => {
      const k = e.target.dataset.k;
      if (k){ S[k] = e.target.type === 'range' ? +e.target.value : e.target.value; if (k === 'c' && S.c < 0.001) S.c = 0.001; update({keepTable: true}); return; }
      if (e.target.dataset.v !== undefined){ const v = parseFloat(e.target.value); if (isFinite(v)){ S.pts[+e.target.dataset.v][2] = v; update({keepTable: true}); } }
    });
    root.addEventListener('change', e => { if (e.target.tagName === 'SELECT' && e.target.dataset.k){ S[e.target.dataset.k] = e.target.value; update(); } });
    root.addEventListener('click', e => {
      const pr = e.target.closest('[data-preset]');
      if (pr){ const k = pr.dataset.preset; const keepMap = S.map; S = Object.assign(clone(DEF), clone(PRESETS[k].s), {map: keepMap}); syncControls(); setNote(k); update(); return; }
      if (e.target.id === 'pgadd' && S.pts.length < 15){ const [lo, hi] = vrange(); S.pts.push([Math.round(10 + Math.random() * 80), Math.round(10 + Math.random() * 80), +(lo + Math.random() * (hi - lo)).toFixed(1)]); update(); }
      if (e.target.id === 'pgdel' && S.pts.length > 2){ S.pts.pop(); update(); }
    });
  }
  function syncControls(){ root.querySelectorAll('[data-k]').forEach(el => { el.value = S[el.dataset.k]; }); }
  function render(el){ root = el; load(); root.innerHTML = html(); syncControls(); setNote(); bind(); update(); }
  return {render, _state: () => S};
})();
