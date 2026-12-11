/* Search by meaning: latent semantic analysis (LSA) over the same index the keyword search uses.
   Builds a term-document matrix (log tf x idf, unit-length documents), takes a truncated SVD with a
   seeded randomized algorithm, and compares queries to documents by cosine similarity in the reduced
   space. Words that appear in similar contexts in the course material (nugget, sill, range) end up
   close together, so a query can match a page that uses different words. Runs in the browser, so it
   also covers files added on the My files page. */
window.SEM = (function(){
  'use strict';
  let model = null, X = null;
  const STOPW = new Set('a about above after again against all almost also although always am among an and another any anyone anything are around as at away back be became because become becomes been before being below between both but by came can cannot could did do does doing done down during each either else enough etc even ever every few for from further get gets getting give given gives go goes going gone got had has have having he her here hers herself him himself his how however i if in into is it its itself just keep know known last least less let like likely made make makes making many may maybe me might more most mostly much must my myself near need needs neither never next no nor not nothing now of off often on once one only onto or other others otherwise our ours ourselves out over own per perhaps put quite rather really said same say says see seem seemed seems several shall she should since so some something sometimes still such sure take taken takes than that the their theirs them themselves then there therefore these they thing things this those though through thus to together too took toward towards try under until up upon us use used uses using usually very via was way ways we well went were what whatever when whenever where whereas whether which while who whole whom whose why will with within without would yes yet you your yours yourself yourselves'.split(' '));
  const isStop = t => STOPW.has(t) || (SE.STOP.has(t) && t.length < 4);
  function semx(){ if (X) return X; X = new Map(); String(window.SEMX || '').split('|').forEach(l => { const c = l.indexOf(':'); if (c > 0) X.set(l.slice(0, c), l.slice(c + 1).split(';').map(e => { const [st, v] = e.split(','); return [st, +v / 100]; })); }); return X; }
  function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // CholQR: orthonormalize the columns of a row-major r x l matrix in place
  function orth(Y, r, l){
    const G = new Float64Array(l * l);
    for (let i = 0; i < r; i++){ const o = i * l; for (let a = 0; a < l; a++){ const ya = Y[o + a]; if (!ya) continue; for (let b = a; b < l; b++) G[a * l + b] += ya * Y[o + b]; } }
    // Cholesky G = R^T R (upper R); tiny ridge for rank-deficient columns
    const R = new Float64Array(l * l); let tr = 0; for (let a = 0; a < l; a++) tr += G[a * l + a]; const eps = 1e-10 * (tr / l || 1);
    for (let a = 0; a < l; a++){
      let s = G[a * l + a] + eps; for (let k = 0; k < a; k++) s -= R[k * l + a] * R[k * l + a];
      const d = Math.sqrt(Math.max(s, eps)); R[a * l + a] = d;
      for (let b = a + 1; b < l; b++){ let t = G[a * l + b]; for (let k = 0; k < a; k++) t -= R[k * l + a] * R[k * l + b]; R[a * l + b] = t / d; }
    }
    // Y = Y R^-1 (row by row forward substitution)
    const row = new Float64Array(l);
    for (let i = 0; i < r; i++){ const o = i * l; for (let b = 0; b < l; b++){ let t = Y[o + b]; for (let k = 0; k < b; k++) t -= row[k] * R[k * l + b]; row[b] = t / R[b * l + b]; } Y.set(row, o); }
  }
  function jacobi(A, n){ // symmetric eigen-decomposition; returns {vals, vecs (row-major, column j = vector j)}
    const V = new Float64Array(n * n); for (let i = 0; i < n; i++) V[i * n + i] = 1;
    for (let sweep = 0; sweep < 60; sweep++){
      let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p * n + q] * A[p * n + q];
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++){
        const apq = A[p * n + q]; if (Math.abs(apq) < 1e-300) continue;
        const th = (A[q * n + q] - A[p * n + p]) / (2 * apq), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++){ const akp = A[k * n + p], akq = A[k * n + q]; A[k * n + p] = c * akp - s * akq; A[k * n + q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++){ const apk = A[p * n + k], aqk = A[q * n + k]; A[p * n + k] = c * apk - s * aqk; A[q * n + k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++){ const vkp = V[k * n + p], vkq = V[k * n + q]; V[k * n + p] = c * vkp - s * vkq; V[k * n + q] = s * vkp + c * vkq; }
      }
    }
    return {vals: Array.from({length: n}, (_, i) => A[i * n + i]), vecs: V};
  }
  function build(K){
    const t0 = performance.now(), E = SE.index(), N = E.N;
    // vocabulary: stems in at least 2 documents and at most 40% of them, no bare numbers
    const terms = [], tid = new Map(), stopStems = new Set([...STOPW].map(SE.stem));
    E.post.forEach((p, s) => { const df = p.length / 3; if (df < 2 || df > 0.4 * N || /^\d+$/.test(s) || s.length < 2 || stopStems.has(s)) return; tid.set(s, terms.length); terms.push(s); });
    const m = terms.length; if (m < 10 || N < 10) return null;
    // CSR by term row
    const idf = new Float64Array(m), ptr = new Int32Array(m + 1); let nnz = 0;
    terms.forEach((s, i) => { const df = E.post.get(s).length / 3; idf[i] = Math.log(N / df); nnz += df; ptr[i + 1] = nnz; });
    const col = new Int32Array(nnz), val = new Float64Array(nnz), cn = new Float64Array(N);
    terms.forEach((s, i) => { const p = E.post.get(s); let o = ptr[i]; for (let j = 0; j < p.length; j += 3, o++){ col[o] = p[j]; const w = (1 + Math.log(2 * p[j + 1] + p[j + 2])) * idf[i]; val[o] = w; cn[p[j]] += w * w; } });
    for (let o = 0; o < nnz; o++) val[o] /= Math.sqrt(cn[col[o]]) || 1;
    const k = Math.min(K, m - 1, N - 1), l = Math.min(k + 16, m, N);
    const mulX = (A, out) => { out.fill(0); for (let i = 0; i < m; i++){ const oi = i * l; for (let o = ptr[i]; o < ptr[i + 1]; o++){ const v = val[o], oj = col[o] * l; for (let c = 0; c < l; c++) out[oi + c] += v * A[oj + c]; } } return out; };
    const mulXt = (B, out) => { out.fill(0); for (let i = 0; i < m; i++){ const oi = i * l; for (let o = ptr[i]; o < ptr[i + 1]; o++){ const v = val[o], oj = col[o] * l; for (let c = 0; c < l; c++) out[oj + c] += v * B[oi + c]; } } return out; };
    const r = rng(5340); const Om = new Float64Array(N * l); for (let i = 0; i < Om.length; i++){ Om[i] = Math.sqrt(-2 * Math.log(r() || 1e-12)) * Math.cos(2 * Math.PI * r()); }
    const Y = new Float64Array(m * l), Z = new Float64Array(N * l);
    mulX(Om, Y); orth(Y, m, l);
    for (let q = 0; q < 2; q++){ mulXt(Y, Z); orth(Z, N, l); mulX(Z, Y); orth(Y, m, l); }
    orth(Y, m, l); // second CholQR pass for accuracy
    mulXt(Y, Z); // Z = X^T Q = B^T (N x l)
    const C = new Float64Array(l * l); for (let j = 0; j < N; j++){ const o = j * l; for (let a = 0; a < l; a++){ const za = Z[o + a]; if (!za) continue; for (let b = a; b < l; b++) C[a * l + b] += za * Z[o + b]; } }
    for (let a = 0; a < l; a++) for (let b = 0; b < a; b++) C[a * l + b] = C[b * l + a];
    const eg = jacobi(C, l), order = eg.vals.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, k).map(x => x[1]);
    const sig = order.map(i => Math.sqrt(Math.max(0, eg.vals[i])));
    // U = Q W (m x k), D = B^T W (N x k), stored as Float32
    const U = new Float32Array(m * k), D = new Float32Array(N * k);
    for (let i = 0; i < m; i++) for (let c = 0; c < k; c++){ let s = 0; const w = order[c]; for (let a = 0; a < l; a++) s += Y[i * l + a] * eg.vecs[a * l + w]; U[i * k + c] = s; }
    for (let j = 0; j < N; j++) for (let c = 0; c < k; c++){ let s = 0; const w = order[c]; for (let a = 0; a < l; a++) s += Z[j * l + a] * eg.vecs[a * l + w]; D[j * k + c] = s; }
    const dn = new Float32Array(N); for (let j = 0; j < N; j++){ let s = 0; for (let c = 0; c < k; c++) s += D[j * k + c] ** 2; dn[j] = Math.sqrt(s); }
    const tn = new Float32Array(m); for (let i = 0; i < m; i++){ let s = 0; for (let c = 0; c < k; c++) s += (U[i * k + c] * sig[c]) ** 2; tn[i] = Math.sqrt(s); }
    return {ver: E.ver, k, m, N, terms, tid, idf, U, D, dn, tn, sig, ms: performance.now() - t0};
  }
  function ensure(){ const E = SE.index(); if (!model || model.ver !== E.ver) model = build(120); return model; }
  // query vector in the reduced space
  function qvec(text){
    const M_ = ensure(); if (!M_) return null;
    const tf = new Map(), used = [], exp = [], xw = new Map(), map = semx();
    SE.tokens(text).forEach(t => {
      if (isStop(t)) return; const s = SE.stem(t), i = M_.tid.get(s);
      if (i !== undefined){ tf.set(i, (tf.get(i) || 0) + 1); if (!used.includes(s)) used.push(s); }
      // general-English expansion: words with a similar meaning that the course material uses
      const ex = map.get(t) || map.get(t.replace(/s$/, '')) || [];
      ex.forEach(([st, sim]) => { const j = M_.tid.get(st); if (j === undefined || st === s) return; const w = (i === undefined ? 0.8 : 0.4) * sim; if (w > (xw.get(j) || 0)) xw.set(j, w); if (!exp.includes(st)) exp.push(st); });
    });
    if (!tf.size && !xw.size) return null;
    const v = new Float64Array(M_.k);
    const addv = (i, w) => { for (let c = 0; c < M_.k; c++) v[c] += w * M_.U[i * M_.k + c]; };
    tf.forEach((f, i) => addv(i, (1 + Math.log(f)) * M_.idf[i]));
    xw.forEach((w, j) => { if (!tf.has(j)) addv(j, w * M_.idf[j]); });
    return {v, used, exp: exp.filter(st => !used.includes(st))};
  }
  // returns [{i: docIndex, s: cosine}] sorted, above a floor
  function search(text, limit){
    const M_ = ensure(), q = qvec(text); if (!q) return {res: [], used: [], exp: [], ms: M_ ? M_.ms : 0};
    const k = M_.k, v = q.v; let qn = 0; for (let c = 0; c < k; c++) qn += v[c] * v[c]; qn = Math.sqrt(qn) || 1;
    const out = [];
    for (let j = 0; j < M_.N; j++){ if (!M_.dn[j]) continue; let s = 0; const o = j * k; for (let c = 0; c < k; c++) s += v[c] * M_.D[o + c]; s /= qn * M_.dn[j]; if (s > 0.12) out.push({i: j, s}); }
    out.sort((a, b) => b.s - a.s);
    return {res: out.slice(0, limit || 300), used: q.used, exp: q.exp, ms: M_.ms};
  }
  // terms closest in meaning to the query (term vectors scaled by the singular values)
  function related(text, n){
    const M_ = ensure(), q = qvec(text); if (!q) return [];
    const k = M_.k, v = Array.from(q.v, (x, c) => x * M_.sig[c]); let qn = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
    const out = [];
    for (let i = 0; i < M_.m; i++){ if (q.used.includes(M_.terms[i]) || q.exp.includes(M_.terms[i]) || !M_.tn[i]) continue; let s = 0; const o = i * k; for (let c = 0; c < k; c++) s += v[c] * M_.U[o + c] * M_.sig[c]; s /= qn * M_.tn[i]; out.push([s, i]); }
    out.sort((a, b) => b[0] - a[0]);
    return out.slice(0, n || 8).filter(x => x[0] > 0.3).map(x => ({stem: M_.terms[x[1]], s: x[0]}));
  }
  return {search, related, ready: () => !!model && model.ver === SE.index().ver, info: () => model && {k: model.k, terms: model.m, docs: model.N, ms: Math.round(model.ms)}};
})();
