// ---------- math helpers ----------
window.M = (function(){
  function erf(x){ // Abramowitz-Stegun 7.1.26 with higher precision series fallback
    const s = Math.sign(x); x = Math.abs(x);
    if (x < 3) { // series
      let sum = x, term = x, n = 0;
      while (Math.abs(term) > 1e-15 && n < 200) { n++; term *= -x*x/n; sum += term/(2*n+1); }
      return s * 2/Math.sqrt(Math.PI) * sum;
    }
    const t = 1/(1+0.3275911*x);
    const y = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - 0.284496736)*t + 0.254829592)*t*Math.exp(-x*x);
    return s*y;
  }
  const Phi = z => 0.5*(1+erf(z/Math.SQRT2));
  const phi = z => Math.exp(-z*z/2)/Math.sqrt(2*Math.PI);
  // two-tailed t critical values (df 1..30, then 40,60,120,inf)
  const T = {
    90:[6.314,2.920,2.353,2.132,2.015,1.943,1.895,1.860,1.833,1.812,1.796,1.782,1.771,1.761,1.753,1.746,1.740,1.734,1.729,1.725,1.721,1.717,1.714,1.711,1.708,1.706,1.703,1.701,1.699,1.697],
    95:[12.706,4.303,3.182,2.776,2.571,2.447,2.365,2.306,2.262,2.228,2.201,2.179,2.160,2.145,2.131,2.120,2.110,2.101,2.093,2.086,2.080,2.074,2.069,2.064,2.060,2.056,2.052,2.048,2.045,2.042],
    99:[63.657,9.925,5.841,4.604,4.032,3.707,3.499,3.355,3.250,3.169,3.106,3.055,3.012,2.977,2.947,2.921,2.898,2.878,2.861,2.845,2.831,2.819,2.807,2.797,2.787,2.779,2.771,2.763,2.756,2.750]
  };
  const Tbig = {90:[1.684,1.671,1.658,1.645],95:[2.021,2.000,1.980,1.960],99:[2.704,2.660,2.617,2.576]};
  function tcrit(conf, df){
    conf = Math.round(conf);
    if (!T[conf]) return NaN;
    if (df < 1) return NaN;
    if (df <= 30) return T[conf][df-1];
    if (df <= 40) return Tbig[conf][0];
    if (df <= 60) return Tbig[conf][1];
    if (df <= 120) return Tbig[conf][2];
    return Tbig[conf][3];
  }
  function solve(A, b){ // Gaussian elimination with partial pivoting
    const n = A.length; const M_ = A.map((r,i)=>r.concat([b[i]]));
    for (let c=0;c<n;c++){
      let p=c; for (let r=c+1;r<n;r++) if (Math.abs(M_[r][c])>Math.abs(M_[p][c])) p=r;
      if (Math.abs(M_[p][c])<1e-14) return null;
      [M_[c],M_[p]]=[M_[p],M_[c]];
      for (let r=0;r<n;r++){ if(r===c) continue; const f=M_[r][c]/M_[c][c]; for(let k=c;k<=n;k++) M_[r][k]-=f*M_[c][k]; }
    }
    return M_.map((r,i)=>r[n]/r[i]);
  }
  const mean = a => a.reduce((s,x)=>s+x,0)/a.length;
  function sd(a, pop){ const m=mean(a); const v=a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-(pop?0:1)); return Math.sqrt(v); }
  function median(a){ const b=[...a].sort((x,y)=>x-y); const n=b.length; return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2; }
  function quantile(a,q){ const b=[...a].sort((x,y)=>x-y); const pos=(b.length-1)*q; const lo=Math.floor(pos), hi=Math.ceil(pos); return b[lo]+(b[hi]-b[lo])*(pos-lo); }
  const dist = (p,q) => Math.sqrt(p.reduce((s,x,i)=>s+(x-(q[i]||0))**2,0));
  function vario(model, h, c0, c, a){
    if (h === 0) return 0;
    if (model === 'spherical') return h >= a ? c0 + c : c0 + c*(1.5*h/a - 0.5*Math.pow(h/a,3));
    if (model === 'exponential') return c0 + c*(1 - Math.exp(-h/a));
    if (model === 'gaussian') return c0 + c*(1 - Math.exp(-(h*h)/(a*a)));
    if (model === 'linear') return c0 + c*h; // c = slope p
    if (model === 'power') return c0 + c*Math.pow(h, a);
    return NaN;
  }
  function fmt(x, d){ if (x === null || x === undefined || isNaN(x)) return '—'; if (d === undefined) d = Math.abs(x) >= 1000 ? 2 : (Math.abs(x) >= 1 ? 4 : 5); return Number(x.toFixed(d)).toLocaleString('en-US', {maximumFractionDigits: d}); }
  function nums(s){ return (String(s).match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number); }
  function rows(s){ return String(s).split(/\n|;/).map(l=>nums(l.replace(/,(?=\d{3}\b)/g,''))).filter(r=>r.length); }
  return {erf, Phi, phi, tcrit, solve, mean, sd, median, quantile, dist, vario, fmt, nums, rows};
})();
