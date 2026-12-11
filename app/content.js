window.APP_VERSION = '1.2.0';
// ---------- Formula sheet ----------
window.FORMULAS = [
{id:'f-ore',t:[1],title:'Ore economics: recovered metal, revenue per tonne, is it ore?',html:String.raw`
<p>\(\text{Profit} = \text{units sold}\times(\text{price/unit} - \text{cost/unit})\). Ore is an economic condition, so a price change can turn ore into waste with no geological change.</p>
<p>\[\text{Recovered lb Cu/t} = \frac{\text{grade \%}}{100}\times 2{,}204.6\ \tfrac{\text{lb}}{\text{t}}\times \text{recovery}\]
\[\text{Revenue/t} = \text{recovered lb/t}\times \text{price}\ (\$/\text{lb})\qquad \textbf{Ore if: } \text{revenue/t} > \text{operating cost/t}\]</p>
<p class="ex">Module 01 deposit A: 0.0032 × 2,204.6 × 0.90 = <b>6.3 lb/t</b>; × $4.00 = <b>$25.40/t</b> &gt; $12.00 cost, so ore. At $2.10: $13.33/t, still ore; deposit C ($9.37 vs $9.50 cost) is not.</p>`},
{id:'f-eq',t:[5],title:'Metal equivalent grade (e.g., silver equivalent)',html:String.raw`
<p>\[\mathrm{Eq}_{\mathrm{Ag}}\ (\text{oz/st}) = \mathrm{Ag}\ (\text{oz/st}) + \frac{\displaystyle\sum_i \frac{\text{grade}_i\ \%}{100}\times 2{,}000\ \tfrac{\text{lb}}{\text{st}}\times \text{price}_i\ (\$/\text{lb})}{\text{price}_{\mathrm{Ag}}\ (\$/\text{oz})}\]</p>
<p>(Multiply each metal's term by \(\text{recovery}_i/\text{recovery}_{\mathrm{Ag}}\) if recoveries are given.)</p>
<p class="ex">Exam 1 Q18: 0.56 + (8.7×20×1.18 + 1.9×20×1.08) ÷ 27 = 0.56 + 9.12 = <b>9.7 oz/st</b>.</p>
<p class="warn">If the reference metal's price <b>falls</b>, the equivalent grade <b>rises</b> (more equivalent ounces are needed for the same total value). You lost 3 points on this (Exam 1 Q19). Equivalents hide price/recovery assumptions and can be misleading, especially when most value comes from another metal.</p>`},
{id:'f-comp',t:[6],title:'Compositing (length-weighted grade) and composite center',html:String.raw`
<p><b>Weighted composite</b> and <b>unweighted</b> average:
\[g_c = \frac{\sum_i l_i\,g_i}{\sum_i l_i}\qquad\qquad \bar g = \frac{\sum_i g_i}{n}\]</p>
<p><b>Total mineralized thickness</b> \(= \sum l_i = \text{To}_{\text{last}} - \text{From}_{\text{first}}\) (if contiguous).</p>
<p><b>Center</b> (vertical hole, dip −90): \(\text{elevation} = \text{collar elev} - \dfrac{\text{from}_{\text{first}} + \text{to}_{\text{last}}}{2}\); easting/northing = collar.</p>
<p class="ex">Exam 2: intervals 90–91.5 (0.8), 91.5–95 (2.7), 95–98 (1.9), 98–100 (4.5): unweighted 2.475, weighted <b>2.535</b>, thickness <b>10 m</b> (you entered 8.5; 100 − 90 = 10).<br>Module 06: center elevation 1479 − (534.75+568.80)/2 = <b>927.225</b>.</p>
<p>Longer composites → smoothing, lower variability, lower selectivity (bulk mining). Shorter → more variability, higher apparent grades (selective mining). Composite length implies a mining assumption (bench height, minimum mining width).</p>`},
{id:'f-ton',t:[6],title:'Tonnage, contained and recovered metal, tonnage factor',html:String.raw`
<p>\[T = V\ (\text{m}^3)\times \rho\ (\text{t/m}^3)\qquad M_{\text{contained}} = T\times g\ (\text{fraction})\qquad M_{\text{recovered}} = M_{\text{contained}}\times R\]</p>
<p><b>Tonnage factor</b> (English units): \(\displaystyle \text{TF}\ (\text{ft}^3/\text{st}) = \frac{2{,}000}{SG\times 62.4\ \text{lb/ft}^3}\)</p>
<p class="ex">Exam 2: 240,000 × 2.85 = <b>684,000 t</b>; × 0.0165 = <b>11,286 t Cu</b>; × 0.88 = <b>9,932 t</b> recoverable.</p>
<p>Density errors pass directly into tonnage, metal and economics. Recovery is usually the hardest of the three to pin down.</p>`},
{id:'f-block',t:[6],title:'Block model volume and tonnage',html:String.raw`
<p>\[V_{\text{block}} = dx\cdot dy\cdot dz\qquad T_{\text{block}} = V_{\text{block}}\,\rho\qquad T_{\text{total}} = N_{\text{blocks}}\,(1 - f_{\text{air}})\,T_{\text{block}}\]</p>
<p class="ex">Exam 2: 6.25 × 6.25 × 1.5 = <b>58.59 m³</b>; × 2.70 = <b>158.2 t</b>; 85,000 × 0.88 × 158.2 = <b>11,833,360 t</b> (you multiplied incorrectly and lost 2 pts).</p>
<p>Block size: not smaller than ~¼ of drill spacing. Resolution ≠ certainty: smaller blocks add no data.</p>`},
{id:'f-idw',t:[6,10],title:'Inverse distance weighting (IDW / IDS)',html:String.raw`
<p>\[d_i = \sqrt{\Delta x^2 + \Delta y^2 + \Delta z^2}\qquad w_i = \frac{1/d_i^{\,p}}{\sum_j 1/d_j^{\,p}}\qquad g^* = \sum_i w_i\,g_i\]</p>
<p>\(p = 2\) is "inverse distance squared". Higher p → nearest samples dominate (less smoothing). Weights always sum to 1 and are always positive; IDW ignores redundancy (clusters are over-counted) and gives no uncertainty measure.</p>
<p class="ex">Module 06 Q9 (7 composites, IDS) → <b>5.83 g/t</b>. Module 12 IDS weights: 0.28, 0.12, 0.25, 0.14, 0.21 → <b>4.8 m</b>.</p>`},
{id:'f-desc',t:[7],title:'Descriptive statistics',html:String.raw`
<p>\[\bar g = \frac{\sum g}{n}\qquad s^2 = \frac{\sum (g - \bar g)^2}{n-1}\qquad \sigma^2 = \frac{\sum (g - \mu)^2}{n}\qquad \text{CV} = \frac{s}{\bar g}\qquad \text{IQR} = Q_3 - Q_1\]</p>
<p>Median = middle value; range = max − min; IQR is robust. Sample \(s^2\) and \(s\): Excel VAR.S, STDEV.S. Population \(\sigma^2\) (divide by \(n\)): VAR.P, STDEV.P.</p>
<p>CV &gt; 0.3 → probably too skewed for a normal model.</p>
<p>Mean &gt; median → positive (right) skew, typical for grades. High kurtosis = peaked.</p>`},
{id:'f-reg',t:[7],title:'Correlation and linear regression',html:String.raw`
<p>\[g^* = a + b\,w\qquad e_i = g_i - g_i^*\ \ (\text{observed} - \text{predicted})\qquad \text{least squares: } \min \sum e_i^2\]</p>
<p>\(r \in [-1, 1]\) measures <i>linear</i> strength and direction; \(r^2\) = fraction of variance explained (\(r = 0.8 \Rightarrow r^2 = 0.64\)).</p>
<p class="ex">Exam 2 Q24: g = 1.2 + 2.4(5.0) = <b>13.2 g/t</b> (you entered 2.4, the slope). Module 07: 1.5 + 2.2(5) = 12.5.</p>
<p>Assumptions: linearity, normally distributed residuals with constant variance, independent errors; do not extrapolate outside the fitted range. Correlation ≠ causation.</p>`},
{id:'f-ci',t:[8],title:'Standard error and confidence interval for the mean',html:String.raw`
<p>\[SE = \frac{s}{\sqrt{n}}\qquad ME = t\cdot SE\qquad CI = \bar x \pm t\,\frac{s}{\sqrt{n}}\qquad df = n - 1\]</p>
<p>t in Excel: <code>=T.INV.2T(0.05, n−1)</code> for 95%. t is used because σ is unknown (estimated by s); wider tails than normal; approaches z = 1.96 as n grows.</p>
<p class="ex">Exam 2: n = 16, x̄ = 1.25%, s = 0.32%, t = 2.13 → SE = <b>0.08</b>, ME = <b>0.17</b>, CI = <b>1.08 to 1.42 %</b>.</p>
<p class="warn">Keep the percent units as given. On Exam 2 you converted 0.32% to 0.0032 and every answer came out 100× too small (0.0008, 0.0017, 0.0108...). Module 08 Q4 had the same slip (0.0067 vs 0.015).</p>
<p><b>Interpretation</b>: NOT "95% probability μ is in this interval." Correct: if sampling were repeated, ~95% of such intervals would contain μ. If the CI contains the cutoff, the project is <b>uncertain</b>.</p>`},
{id:'f-gtn',t:[9],title:'Grade–tonnage: normal model',html:String.raw`
<p>\[x = \frac{g_c - \bar g}{s}\qquad P = 1 - \Phi(x)\qquad \bar g_{>c} = \bar g + \frac{s\,\varphi(x)}{P}\]</p>
<p>\(\varphi(x) = \dfrac{e^{-x^2/2}}{\sqrt{2\pi}}\) (Excel <code>NORM.S.DIST(x,FALSE)</code>); \(\Phi(x)\) = <code>NORM.S.DIST(x,TRUE)</code>.</p>
<p>\(T_{>c} = P\times T_{\text{total}}\). Higher cutoff → less tonnage, higher grade.</p>
<p class="ex">Module 09 (Gasa reef width, cutoff 80 cm): P = <b>0.39</b>, mean above = <b>115.6 cm</b> (you entered 0.259 and 137.24).</p>`},
{id:'f-gtl',t:[9],title:'Grade–tonnage: lognormal model',html:String.raw`
<p>\(\alpha\) = mean of \(\ln g\), \(\beta\) = SD of \(\ln g\) (transformed data).</p>
<p>\[x = \frac{\ln g_c - \alpha}{\beta}\qquad P = 1 - \Phi(x)\]</p>
<p>Overall mean and variance (original scale): \[m = e^{\alpha + \beta^2/2}\qquad \sigma^2 = m^2\left(e^{\beta^2} - 1\right)\]</p>
<p>Shifted: \[P' = 1 - \Phi(x - \beta)\qquad \bar g_{>c} = \frac{m\,P'}{P}\]</p>
<p class="ex">Module 09: transformed cutoff x = <b>0.615</b>, P = <b>0.269</b>, mean above ≈ <b>129.1 cm</b>.</p>
<p>Normal model on lognormal data: <b>overestimates tonnage</b>, <b>underestimates grade</b> above cutoff.</p>`},
{id:'f-vario',t:[11],title:'Semivariance and variogram models',html:String.raw`
<p>Experimental semivariance over the \(N(h)\) pairs separated by \(h\):
\[\gamma(h) = \frac{1}{2N(h)}\sum_{i=1}^{N(h)}\left[g(x_i) - g(x_i + h)\right]^2\]</p>
<p><b>Spherical</b>: \[\gamma(h) = \begin{cases} 0 & h = 0\\[2pt] C_0 + C\left[1.5\,\dfrac{h}{a} - 0.5\left(\dfrac{h}{a}\right)^3\right] & 0 < h \le a\\[8pt] C_0 + C & h > a\end{cases}\]</p>
<p><b>Exponential</b> (approaches the sill gradually): \[\gamma(h) = C_0 + C\left(1 - e^{-h/a}\right),\quad h > 0;\qquad \gamma(0) = 0\]</p>
<p><b>Linear</b>: \(\gamma(h) = C_0 + p\,h\)</p>
<p>Nugget \(C_0\) = short-scale variability/measurement error; sill \(C_0 + C\) ≈ total variance; range \(a\) = distance of correlation (beyond it samples are independent).</p>
<p class="ex">Module 12: \(\gamma(843.95) = 0.1 + 0.4\left(1 - e^{-843.95/1750}\right) = \mathbf{0.253}\).</p>`},
{id:'f-ok',t:[12],title:'Ordinary kriging system (and simple kriging)',html:String.raw`
<p>\[\sum_{j=1}^{m} w_j\,\gamma(g_i, g_j) + \lambda = \gamma(g_i, T)\quad (i = 1,\dots,m)\qquad \sum_{j=1}^{m} w_j = 1\]
(\(m + 1\) equations, \(m + 1\) unknowns)</p>
<p>\[T^* = \sum_i w_i\,g_i\qquad \sigma^2_{OK} = \sum_i w_i\,\gamma(g_i, T) + \lambda\]</p>
<p><b>Simple kriging</b>: same system without \(\lambda\) and without \(\sum w = 1\); \(T^* = \sum w_i g_i + \left(1 - \sum w_i\right)\mu\), needs a known stationary mean μ, so estimates are pulled toward μ (more smoothing).</p>
<p class="ex">Module 12 coal seam: weights 0.28, 0.09, 0.20, 0.21, 0.22 → T* = <b>4.9 m</b>; IDS gave 4.8 m. (Use the OK calculator to reproduce.)</p>
<p>Kriging: uses variogram, handles redundancy (clustered samples share weight, negative weights possible), minimizes estimation variance, gives an uncertainty measure.</p>`},
{id:'f-stages',t:[3],title:'Engineering study levels',html:String.raw`
<table><tr><th></th><th>PEA / scoping</th><th>PFS</th><th>FS</th></tr>
<tr><td>Capital accuracy</td><td>±50% or worse</td><td>±25%</td><td>±15%</td></tr>
<tr><td>Study cost (% of capex)</td><td>&lt;0.5%</td><td>0.5–1.5%</td><td>2–4%</td></tr>
<tr><td>Purpose</td><td>Is further study warranted? Screening</td><td>Choose preferred configuration; <b>minimum level for Reserves</b></td><td>Basis for investment and financing decision</td></tr></table>
<p>As-built capex averages ~25% over FS estimates; ~half exceed stated range; ~7% overrun ≥100%. Bias is directional (optimism); uncertainty is not.</p>`},
{id:'f-class',t:[1,5,13],title:'Resource / Reserve classes, disclosure frameworks, QP',html:String.raw`
<p>Resources (increasing confidence): <b>Inferred → Indicated → Measured</b>. Reserves: <b>Probable → Proven</b>. Indicated → Probable; Measured → Proven (or Probable); Inferred → never a Reserve.</p>
<p>Guidelines (professional standards): SME Guide, CIM, JORC, CRIRSCO. Laws: NI 43-101 (Canada, created after Bre-X), SEC S-K 1300 (US, replaced Guide 7, allows Resources).</p>
<p>QP "3 Es": Education, Experience (≥5 yr relevant), Ethics. NI 43-101 = accountability (QP), consistency (definitions), transparency (technical reports). It makes work reviewable, not correct.</p>
<p>Classification evidence: drill spacing vs variogram range, geological continuity, QA/QC, density data, kriging variance. Codes set principles, not thresholds, so two QPs may differ.</p>`},
{id:'f-units',t:[0,1],title:'Unit conversions',html:String.raw`
<p>1 metric tonne = 2,204.6 lb = 1.1023 short tons; 1 short ton = 2,000 lb; 1 long ton = 2,240 lb</p>
<p>1 troy oz = 31.1035 g; 1 g/t = 0.029166 oz/st (Raven Ridge lab used ×0.029); 1 oz/st = 34.286 g/t</p>
<p>Water = 62.4 lb/ft³ = 1 t/m³; 1 m = 3.2808 ft; 1 m³ = 35.315 ft³</p>`}
];

// ---------- Calculators ----------
window.CALCS = [
{id:'c-comp',t:[6],title:'Composite grade',inputs:[
  {k:'rows',label:'Intervals: one per line "from to grade"',type:'area',def:'90 91.5 0.8\n91.5 95 2.7\n95 98 1.9\n98 100 4.5'},
  {k:'elev',label:'Collar elevation (optional, vertical hole)',def:''}],
 run(v){ const r=M.rows(v.rows).filter(x=>x.length>=3); if(!r.length) return 'Enter intervals.';
   let L=0,LG=0,G=0; r.forEach(([f,t,g])=>{L+=t-f;LG+=(t-f)*g;G+=g;});
   const mid=(r[0][0]+r[r.length-1][1])/2; const e=parseFloat(v.elev);
   return `<table><tr><td>Weighted composite grade</td><td><b>${M.fmt(LG/L,4)}</b></td></tr><tr><td>Unweighted average</td><td>${M.fmt(G/r.length,4)}</td></tr><tr><td>Total length (Σl)</td><td>${M.fmt(L,3)}</td></tr><tr><td>Span (last To − first From)</td><td>${M.fmt(r[r.length-1][1]-r[0][0],3)}</td></tr><tr><td>Mid-depth of composite</td><td>${M.fmt(mid,3)}</td></tr>${isNaN(e)?'':`<tr><td>Center elevation</td><td>${M.fmt(e-mid,3)}</td></tr>`}<tr><td>Σ l·g (metal-length)</td><td>${M.fmt(LG,4)}</td></tr></table>`; }},
{id:'c-ton',t:[6],title:'Tonnage, contained and recovered metal',inputs:[
  {k:'vol',label:'Volume (m³)',def:'240000'},{k:'rho',label:'Density (t/m³)',def:'2.85'},{k:'g',label:'Grade (%) (or g/t: enter and read the g/t row)',def:'1.65'},{k:'rec',label:'Recovery (%)',def:'88'}],
 run(v){ const T=+v.vol*+v.rho, g=+v.g, R=+v.rec/100; return `<table><tr><td>Tonnage</td><td><b>${M.fmt(T,2)}</b> t</td></tr><tr><td>Contained metal (grade as %)</td><td><b>${M.fmt(T*g/100,2)}</b> t</td></tr><tr><td>Recovered metal (grade as %)</td><td><b>${M.fmt(T*g/100*R,2)}</b> t</td></tr><tr><td>If grade is g/t: contained</td><td>${M.fmt(T*g,0)} g = ${M.fmt(T*g/31.1035,1)} troy oz</td></tr><tr><td>If grade is g/t: recovered</td><td>${M.fmt(T*g*R/31.1035,1)} troy oz</td></tr></table>`; }},
{id:'c-block',t:[6],title:'Block model volume / tonnage',inputs:[
  {k:'dx',label:'dx (m)',def:'6.25'},{k:'dy',label:'dy (m)',def:'6.25'},{k:'dz',label:'dz (m)',def:'1.5'},{k:'rho',label:'Density (t/m³)',def:'2.70'},{k:'n',label:'Number of blocks',def:'85000'},{k:'air',label:'% air (or excluded)',def:'12'}],
 run(v){ const V=v.dx*v.dy*v.dz, T=V*v.rho, N=v.n*(1-v.air/100); return `<table><tr><td>Block volume</td><td><b>${M.fmt(V,4)}</b> m³</td></tr><tr><td>Block tonnage</td><td><b>${M.fmt(T,4)}</b> t</td></tr><tr><td>Non-air blocks</td><td>${M.fmt(N,1)}</td></tr><tr><td>Tonnage of non-air blocks</td><td><b>${M.fmt(N*T,0)}</b> t (with rounded block tonnage ${M.fmt(T,1)}: ${M.fmt(N*Math.round(T*10)/10,0)} t)</td></tr></table>`; }},
{id:'c-ore',t:[1],title:'Recovered lb/t, revenue/t, is it ore?',inputs:[
  {k:'g',label:'Grade (%)',def:'0.32'},{k:'rec',label:'Recovery (%)',def:'90'},{k:'p',label:'Price ($/lb)',def:'4.00'},{k:'c',label:'Operating cost ($/t)',def:'12.00'},{k:'lb',label:'lb per ton (2204.6 metric, 2000 short)',def:'2204.6'}],
 run(v){ const lb=v.g/100*v.lb*v.rec/100, rev=lb*v.p; return `<table><tr><td>Recovered lb per ton</td><td><b>${M.fmt(lb,3)}</b></td></tr><tr><td>Revenue per ton</td><td><b>$${M.fmt(rev,2)}</b></td></tr><tr><td>Margin</td><td>$${M.fmt(rev-v.c,2)}</td></tr><tr><td>Ore?</td><td><b>${rev>v.c?'Yes (revenue > cost)':'No (revenue ≤ cost)'}</b></td></tr><tr><td>Breakeven grade</td><td>${M.fmt(v.c/(v.lb*v.rec/100*v.p)*100,4)} %</td></tr></table>`; }},
{id:'c-eq',t:[5],title:'Metal equivalent grade',inputs:[
  {k:'ref',label:'Reference metal grade (e.g., Ag oz/st)',def:'0.56'},{k:'pref',label:'Reference metal price ($/oz)',def:'27'},
  {k:'rows',label:'Other metals: one per line "grade% price$/lb [recovery ratio]"',type:'area',def:'8.7 1.18\n1.9 1.08'},{k:'lb',label:'lb per ton',def:'2000'}],
 run(v){ const r=M.rows(v.rows); let add=0, parts=[]; r.forEach(x=>{const val=x[0]/100*v.lb*x[1]*(x[2]||1); add+=val; parts.push(`${x[0]}% × ${v.lb} × $${x[1]}${x[2]?' × '+x[2]:''} = $${M.fmt(val,2)}/t`);});
   return `<p>${parts.join('<br>')}</p><table><tr><td>Value of other metals per ton</td><td>$${M.fmt(add,2)}</td></tr><tr><td>Reference-metal equivalent added</td><td>${M.fmt(add/v.pref,4)}</td></tr><tr><td><b>Equivalent grade</b></td><td><b>${M.fmt(+v.ref+add/v.pref,3)}</b></td></tr><tr><td>Share of value from reference metal</td><td>${M.fmt(100*v.ref*v.pref/(v.ref*v.pref+add),1)} %</td></tr></table>`; }},
{id:'c-desc',t:[7,8],title:'Descriptive stats + CI from raw data',inputs:[
  {k:'x',label:'Values (any separators)',type:'area',def:'0.42, 0.38, 0.47, 0.41, 0.44'},{k:'conf',label:'Confidence level (90, 95, 99)',def:'95'},{k:'t',label:'t value (optional override)',def:''}],
 run(v){ const a=M.nums(v.x); const n=a.length; if(n<2) return 'Enter at least 2 values.'; const m=M.mean(a), s=M.sd(a), sp=M.sd(a,true), se=s/Math.sqrt(n); const t=v.t?+v.t:M.tcrit(+v.conf,n-1);
   return `<table><tr><td>n</td><td>${n}</td></tr><tr><td>Mean</td><td><b>${M.fmt(m,5)}</b></td></tr><tr><td>Median</td><td>${M.fmt(M.median(a),5)}</td></tr><tr><td>Sample SD s (n−1, STDEV.S)</td><td><b>${M.fmt(s,5)}</b></td></tr><tr><td>Population SD σ (n, STDEV.P)</td><td>${M.fmt(sp,5)}</td></tr><tr><td>Sample variance s²</td><td>${M.fmt(s*s,6)}</td></tr><tr><td>Min / Max / Range</td><td>${M.fmt(Math.min(...a))} / ${M.fmt(Math.max(...a))} / ${M.fmt(Math.max(...a)-Math.min(...a))}</td></tr><tr><td>Q1 / Q3 / IQR</td><td>${M.fmt(M.quantile(a,.25))} / ${M.fmt(M.quantile(a,.75))} / ${M.fmt(M.quantile(a,.75)-M.quantile(a,.25))}</td></tr><tr><td>CV = s/mean</td><td>${M.fmt(s/m,4)} ${s/m>0.3?'(> 0.3: likely skewed)':''}</td></tr><tr><td>SE = s/√n</td><td><b>${M.fmt(se,5)}</b></td></tr><tr><td>t (${v.conf}%, df ${n-1})</td><td>${M.fmt(t,3)}</td></tr><tr><td>Margin of error</td><td>${M.fmt(t*se,5)}</td></tr><tr><td><b>CI</b></td><td><b>${M.fmt(m-t*se,5)} to ${M.fmt(m+t*se,5)}</b></td></tr></table>`; }},
{id:'c-ci',t:[8],title:'CI from summary statistics',inputs:[
  {k:'n',label:'n',def:'16'},{k:'m',label:'Mean',def:'1.25'},{k:'s',label:'s (sample SD, same units as mean)',def:'0.32'},{k:'conf',label:'Confidence (90/95/99)',def:'95'},{k:'t',label:'t override (optional)',def:'2.13'}],
 run(v){ const n=+v.n, se=v.s/Math.sqrt(n), t=v.t?+v.t:M.tcrit(+v.conf,n-1); return `<table><tr><td>SE</td><td><b>${M.fmt(se,5)}</b></td></tr><tr><td>t</td><td>${M.fmt(t,3)} ${v.t?'(given)':'(table, df '+(n-1)+')'}</td></tr><tr><td>Margin of error</td><td><b>${M.fmt(t*se,5)}</b></td></tr><tr><td>Lower</td><td><b>${M.fmt(+v.m-t*se,5)}</b></td></tr><tr><td>Upper</td><td><b>${M.fmt(+v.m+t*se,5)}</b></td></tr></table><p class="small">Keep units as given (0.32% stays 0.32).</p>`; }},
{id:'c-reg',t:[7],title:'Linear regression and correlation',inputs:[
  {k:'xy',label:'Pairs: one per line "x y"',type:'area',def:'1 3.8\n2 5.6\n3 8.4\n4 10.1\n5 12.6'},{k:'x0',label:'Predict at x =',def:'5'}],
 run(v){ const r=M.rows(v.xy).filter(p=>p.length>=2); const n=r.length; if(n<2) return 'Enter pairs.'; const xs=r.map(p=>p[0]), ys=r.map(p=>p[1]); const mx=M.mean(xs), my=M.mean(ys); let sxy=0,sxx=0,syy=0; r.forEach(([x,y])=>{sxy+=(x-mx)*(y-my);sxx+=(x-mx)**2;syy+=(y-my)**2;}); const b=sxy/sxx, a=my-b*mx, rr=sxy/Math.sqrt(sxx*syy);
   return `<table><tr><td>Equation</td><td><b>y = ${M.fmt(a,4)} + ${M.fmt(b,4)}x</b></td></tr><tr><td>r</td><td>${M.fmt(rr,4)}</td></tr><tr><td>r²</td><td>${M.fmt(rr*rr,4)}</td></tr><tr><td>Prediction at x = ${v.x0}</td><td><b>${M.fmt(a+b*v.x0,4)}</b></td></tr></table>`; }},
{id:'c-idw',t:[6,10],title:'Inverse distance estimate (IDW)',inputs:[
  {k:'pts',label:'Samples: one per line "x y [z] grade" (grade last)',type:'area',def:'1260 17618 2908.20 8.455\n1278.75 17618 2919.03 4.618\n1297.5 17618 2929.85 6.013\n1260 17643 2908.20 3.973\n1278.75 17643 2919.03 6.010\n1297.5 17643 2929.85 6.394\n1278.75 17668 2919.03 5.525'},
  {k:'tgt',label:'Target "x y [z]"',def:'1276.875 17636.875 2916.25'},{k:'p',label:'Power',def:'2'}],
 run(v){ const T=M.nums(v.tgt); const r=M.rows(v.pts).filter(x=>x.length>=3); const dim=T.length; let rows=[], sum=0;
   for(const x of r){ const c=x.slice(0,dim), g=x[x.length-1]; const d=M.dist(c,T); if(d===0) return `Target coincides with a sample: estimate = ${g}`; const inv=1/Math.pow(d,+v.p); rows.push({d,inv,g}); sum+=inv; }
   let est=0; const tr=rows.map((o,i)=>{const w=o.inv/sum; est+=w*o.g; return `<tr><td>${i+1}</td><td>${M.fmt(o.d,3)}</td><td>${M.fmt(w,4)}</td><td>${o.g}</td></tr>`;}).join('');
   return `<table><tr><th>#</th><th>distance</th><th>weight</th><th>grade</th></tr>${tr}</table><p><b>Estimate = ${M.fmt(est,4)}</b></p>`; }},
{id:'c-gtn',t:[9],title:'Grade–tonnage (normal)',inputs:[
  {k:'m',label:'Mean',def:'72.9'},{k:'s',label:'SD',def:'31.0'},{k:'gc',label:'Cutoff',def:'80'},{k:'T',label:'Total tonnes (optional)',def:''}],
 run(v){ const x=(v.gc-v.m)/v.s, P=1-M.Phi(x), ma=+v.m+v.s*M.phi(x)/P; return `<table><tr><td>x = (gc − mean)/s</td><td>${M.fmt(x,4)}</td></tr><tr><td>φ(x)</td><td>${M.fmt(M.phi(x),5)}</td></tr><tr><td><b>P (fraction above cutoff)</b></td><td><b>${M.fmt(P,4)}</b></td></tr><tr><td><b>Mean above cutoff</b></td><td><b>${M.fmt(ma,4)}</b></td></tr>${v.T?`<tr><td>Tonnes above cutoff</td><td>${M.fmt(P*v.T,0)}</td></tr>`:''}</table><p class="small">Defaults are illustrative, not the Gasa data (not in your folder).</p>`; }},
{id:'c-gtl',t:[9],title:'Grade–tonnage (lognormal)',inputs:[
  {k:'mode',label:'Input mode: "log" (α, β of ln data) or "data" (paste raw values below)',def:'log'},
  {k:'a',label:'α = mean of ln(g)',def:'4.2'},{k:'b',label:'β = SD of ln(g)',def:'0.45'},{k:'data',label:'Raw values (if mode = data)',type:'area',def:''},{k:'gc',label:'Cutoff (original units)',def:'80'}],
 run(v){ let a=+v.a,b=+v.b; if(v.mode.trim().toLowerCase()==='data'){ const d=M.nums(v.data).filter(x=>x>0).map(Math.log); if(d.length<2) return 'Paste positive values.'; a=M.mean(d); b=M.sd(d);} const x=(Math.log(v.gc)-a)/b, P=1-M.Phi(x), m=Math.exp(a+b*b/2), Pp=1-M.Phi(x-b);
   return `<table><tr><td>α, β</td><td>${M.fmt(a,4)}, ${M.fmt(b,4)}</td></tr><tr><td>x = (ln gc − α)/β</td><td><b>${M.fmt(x,4)}</b></td></tr><tr><td><b>P = 1 − Φ(x)</b></td><td><b>${M.fmt(P,4)}</b></td></tr><tr><td>Overall mean m = e^(α+β²/2)</td><td>${M.fmt(m,4)}</td></tr><tr><td>P′ = 1 − Φ(x − β)</td><td>${M.fmt(Pp,4)}</td></tr><tr><td><b>Mean above cutoff = m·P′/P</b></td><td><b>${M.fmt(m*Pp/P,4)}</b></td></tr><tr><td>Variance (original scale)</td><td>${M.fmt(m*m*(Math.exp(b*b)-1),4)}</td></tr></table>`; }},
{id:'c-vario',t:[11],title:'Variogram value γ(h)',inputs:[
  {k:'model',label:'Model: spherical / exponential / linear / gaussian',def:'exponential'},{k:'c0',label:'Nugget C0',def:'0.1'},{k:'c',label:'Partial sill C (or slope p for linear)',def:'0.4'},{k:'a',label:'Range a (range parameter)',def:'1750'},{k:'h',label:'Distances h (list)',type:'area',def:'843.95 769.25 894.36 1016.88 284.93'}],
 run(v){ const hs=M.nums(v.h); return `<table><tr><th>h</th><th>γ(h)</th></tr>${hs.map(h=>`<tr><td>${h}</td><td><b>${M.fmt(M.vario(v.model.trim().toLowerCase(),h,+v.c0,+v.c,+v.a),4)}</b></td></tr>`).join('')}</table>`; }},
{id:'c-ok',t:[12],title:'Ordinary / simple kriging solver (with IDS comparison)',inputs:[
  {k:'pts',label:'Samples: one per line "x y value" (2D) or "x y z value"',type:'area',def:'611 1057 3.6\n511 219 5.8\n782 307 5.3\n1492 1211 5.9\n1338 346 4.7'},
  {k:'tgt',label:'Target "x y [z]"',def:'989 765'},{k:'model',label:'Variogram model',def:'exponential'},{k:'c0',label:'Nugget C0',def:'0.1'},{k:'c',label:'Partial sill C',def:'0.4'},{k:'a',label:'Range a',def:'1750'},{k:'mu',label:'Known mean for simple kriging (optional)',def:''}],
 run(v){ const T=M.nums(v.tgt), dim=T.length; const S=M.rows(v.pts).filter(x=>x.length>dim).map(x=>({c:x.slice(0,dim),g:x[x.length-1]})); const n=S.length; if(n<2) return 'Need at least 2 samples.';
   const mdl=v.model.trim().toLowerCase(); const G=(h)=>M.vario(mdl,h,+v.c0,+v.c,+v.a);
   const A=[],b=[]; for(let i=0;i<n;i++){ A.push([]); for(let j=0;j<n;j++) A[i].push(G(M.dist(S[i].c,S[j].c))); A[i].push(1); b.push(G(M.dist(S[i].c,T))); } A.push(Array(n).fill(1).concat([0])); b.push(1);
   const x=M.solve(A,b); if(!x) return 'Singular system (duplicate samples?).'; const w=x.slice(0,n), lam=x[n]; const est=w.reduce((s,wi,i)=>s+wi*S[i].g,0); const kv=w.reduce((s,wi,i)=>s+wi*b[i],0)+lam;
   const d=S.map(s=>M.dist(s.c,T)); const inv=d.map(q=>1/(q*q)); const si=inv.reduce((s,q)=>s+q,0); const ids=inv.reduce((s,q,i)=>s+q/si*S[i].g,0);
   let dm='<table><tr><th></th>'+S.map((_,j)=>`<th>${j+1}</th>`).join('')+'<th>T</th></tr>'; for(let i=0;i<n;i++){ dm+=`<tr><th>${i+1}</th>`+S.map((_,j)=>`<td>${M.fmt(M.dist(S[i].c,S[j].c),2)}<br><span class="small">γ ${M.fmt(A[i][j],3)}</span></td>`).join('')+`<td>${M.fmt(d[i],2)}<br><span class="small">γ ${M.fmt(b[i],3)}</span></td></tr>`;} dm+='</table>';
   let sk=''; if(v.mu!==''){ const As=A.slice(0,n).map(r=>r.slice(0,n)), bs=b.slice(0,n); const ws=M.solve(As,bs); if(ws){ const sw=ws.reduce((s,q)=>s+q,0); const e=ws.reduce((s,q,i)=>s+q*S[i].g,0)+(1-sw)*v.mu; sk=`<h4>Simple kriging (μ = ${v.mu})</h4><p>weights: ${ws.map(q=>M.fmt(q,4)).join(', ')} (sum ${M.fmt(sw,4)})<br><b>SK estimate = ${M.fmt(e,4)}</b></p>`; } }
   return `<h4>Distances and semivariances</h4>${dm}<h4>Ordinary kriging</h4><table><tr><th>#</th><th>OK weight</th><th>IDS weight</th><th>value</th></tr>${S.map((s,i)=>`<tr><td>${i+1}</td><td><b>${M.fmt(w[i],4)}</b></td><td>${M.fmt(inv[i]/si,4)}</td><td>${s.g}</td></tr>`).join('')}</table><p>λ = ${M.fmt(lam,5)}; Σw = ${M.fmt(w.reduce((s,q)=>s+q,0),4)}<br><b>OK estimate = ${M.fmt(est,4)}</b>; kriging variance = ${M.fmt(kv,5)}<br>IDS estimate = ${M.fmt(ids,4)}</p>${sk}`; }},
{id:'c-dist',t:[12,6],title:'Distance between points',inputs:[{k:'a',label:'Point A "x y [z]"',def:'611 1057'},{k:'b',label:'Point B "x y [z]"',def:'989 765'}],
 run(v){ return `<p><b>d = ${M.fmt(M.dist(M.nums(v.a),M.nums(v.b)),4)}</b></p>`; }},
{id:'c-unit',t:[0,1],title:'Unit converter',inputs:[{k:'x',label:'Value',def:'1'},{k:'u',label:'From: gpt (g/t), ozst (oz/st), t (tonnes), st (short tons), lb, ozt (troy oz), g',def:'gpt'}],
 run(v){ const x=+v.x, u=v.u.trim().toLowerCase(); const out={gpt:()=>`${M.fmt(x*0.0291667,5)} oz/st; ${M.fmt(x/31.1035,5)} oz/t (troy oz per tonne)`,ozst:()=>`${M.fmt(x*34.2857,4)} g/t`,t:()=>`${M.fmt(x*2204.62,2)} lb; ${M.fmt(x*1.10231,4)} short tons`,st:()=>`${M.fmt(x*2000,2)} lb; ${M.fmt(x*0.907185,4)} tonnes`,lb:()=>`${M.fmt(x/2204.62,6)} tonnes; ${M.fmt(x/2000,6)} short tons`,ozt:()=>`${M.fmt(x*31.1035,4)} g`,g:()=>`${M.fmt(x/31.1035,5)} troy oz`}; return out[u]?`<p><b>${out[u]()}</b></p>`:'Unknown unit.'; }}
];

// ---------- Randomized calculation problems (quiz) ----------
(function(){
  const R=(a,b,d=2)=>Number((a+Math.random()*(b-a)).toFixed(d));
  const I=(a,b)=>Math.floor(a+Math.random()*(b-a+1));
  const f=(x,d)=>M.fmt(x,d);
  window.GENS = [
  {id:'gen-comp',t:[6],title:'Weighted composite',make(){ let from=R(50,200,1); const n=I(3,5); const rows=[]; for(let i=0;i<n;i++){const l=R(0.8,5,1); const g=R(0.2,6,2); rows.push([from,Number((from+l).toFixed(1)),g]); from=Number((from+l).toFixed(1));}
    let L=0,LG=0,G=0; rows.forEach(([a,b,g])=>{L+=b-a;LG+=(b-a)*g;G+=g;});
    return {prompt:`<p>A drillhole has these assay intervals:</p><table><tr><th>From (m)</th><th>To (m)</th><th>Grade (% Cu)</th></tr>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>`,
      answers:[{label:'Length-weighted composite grade (%)',val:LG/L},{label:'Unweighted average (%)',val:G/n},{label:'Total mineralized thickness (m)',val:L}],
      sol:`\\(\\sum l = ${f(L,2)}\\) m; \\(\\sum l\\,g = ${f(LG,4)}\\); weighted \\(= \\dfrac{${f(LG,4)}}{${f(L,2)}} = \\mathbf{${f(LG/L,4)}}\\); unweighted = ${f(G,3)} / ${n} = <b>${f(G/n,4)}</b>; thickness = ${rows[n-1][1]} − ${rows[0][0]} = <b>${f(L,2)}</b>.`}; }},
  {id:'gen-ton',t:[6],title:'Tonnage and metal',make(){ const V=I(50,900)*1000, rho=R(2.5,3.2,2), g=R(0.4,3,2), rec=I(75,95); const T=V*rho, C=T*g/100, Rr=C*rec/100;
    return {prompt:`<p>A domain has volume ${V.toLocaleString()} m³, density ${rho} t/m³, grade ${g}% Cu, recovery ${rec}%.</p>`,answers:[{label:'Tonnage (t)',val:T},{label:'Contained Cu (t)',val:C},{label:'Recoverable Cu (t)',val:Rr}],sol:`T = ${V.toLocaleString()} × ${rho} = <b>${f(T,0)}</b>; contained = T × ${+(g/100).toFixed(6)} = <b>${f(C,1)}</b>; recoverable = × ${+(rec/100).toFixed(6)} = <b>${f(Rr,1)}</b>.`}; }},
  {id:'gen-block',t:[6],title:'Block model tonnage',make(){ const dx=[5,6.25,10,12.5][I(0,3)], dz=[1.5,2.5,5,10][I(0,3)], rho=R(2.5,3.0,2), n=I(20,150)*1000, air=I(5,30); const V=dx*dx*dz, T=V*rho, Tot=n*(1-air/100)*T;
    return {prompt:`<p>Blocks are ${dx} m × ${dx} m × ${dz} m, density ${rho} t/m³. The model has ${n.toLocaleString()} blocks and ${air}% are air.</p>`,answers:[{label:'Block volume (m³)',val:V},{label:'Block tonnage (t)',val:T},{label:'Tonnage of non-air blocks (t)',val:Tot}],sol:`V = <b>${f(V,3)}</b>; T = V × ρ = <b>${f(T,3)}</b>; total = ${n.toLocaleString()} × ${+(1-air/100).toFixed(4)} × ${f(T,3)} = <b>${f(Tot,0)}</b>.`}; }},
  {id:'gen-ore',t:[1],title:'Revenue per tonne / ore test',make(){ const g=R(0.15,1.2,2), rec=I(80,95), p=R(2,5,2), c=R(6,35,2); const lb=g/100*2204.6*rec/100, rev=lb*p;
    return {prompt:`<p>Copper deposit: grade ${g}% Cu, recovery ${rec}%, price $${p}/lb, operating cost $${c}/t milled. 1 t = 2,204.6 lb.</p>`,answers:[{label:'Recovered lb Cu per tonne',val:lb},{label:'Revenue per tonne ($)',val:rev},{label:'Margin per tonne ($) (negative if not ore)',val:rev-c}],sol:`lb/t = ${+(g/100).toFixed(6)} × 2204.6 × ${+(rec/100).toFixed(6)} = <b>${f(lb,3)}</b>; revenue = × $${p} = <b>$${f(rev,2)}</b>; margin = ${f(rev,2)} − ${c} = <b>${f(rev-c,2)}</b> → ${rev>c?'ore':'not ore'}.`}; }},
  {id:'gen-eq',t:[5],title:'Silver equivalent grade',make(){ const zn=R(2,10,1), pb=R(0.5,4,1), ag=R(0.3,3,2), pz=R(0.9,1.6,2), pp=R(0.8,1.3,2), pa=I(18,40); const eq=ag+(zn/100*2000*pz+pb/100*2000*pp)/pa;
    return {prompt:`<p>Zn ${zn}%, Pb ${pb}%, Ag ${ag} oz/st. Prices: Zn $${pz}/lb, Pb $${pp}/lb, Ag $${pa}/oz. 1 st = 2,000 lb.</p>`,answers:[{label:'Silver-equivalent grade (oz/st)',val:eq,dec:1}],sol:`${ag} + (${+(zn/100).toFixed(6)}×2000×${pz} + ${+(pb/100).toFixed(6)}×2000×${pp}) / ${pa} = <b>${f(eq,2)}</b>. If Ag price fell, this would increase.`}; }},
  {id:'gen-ci',t:[8],title:'Confidence interval from summary stats',make(){ const n=[5,8,10,12,16,20,25][I(0,6)], m=R(0.5,5,2), s=R(0.05,1,2), t=M.tcrit(95,n-1), se=s/Math.sqrt(n);
    return {prompt:`<p>A sample has n = ${n}, x̄ = ${m}%, s = ${s}%. Use t = ${t} (95%, df ${n-1}).</p>`,answers:[{label:'Standard error',val:se},{label:'Margin of error',val:t*se},{label:'Lower bound (%)',val:m-t*se},{label:'Upper bound (%)',val:m+t*se}],sol:`\\(SE = \\dfrac{${s}}{\\sqrt{${n}}} = \\mathbf{${f(se,4)}}\\); \\(ME = ${t}\\times SE = \\mathbf{${f(t*se,4)}}\\); \\(CI = ${m} \\pm ${f(t*se,4)}\\) = <b>${f(m-t*se,4)} to ${f(m+t*se,4)}</b>. Keep % units.`}; }},
  {id:'gen-stats',t:[7,8],title:'Mean, s and SE from data',make(){ const n=I(5,7); const a=[]; for(let i=0;i<n;i++) a.push(R(0.2,1.5,2)); const m=M.mean(a), s=M.sd(a);
    return {prompt:`<p>Sample grades (%): ${a.join(', ')}</p>`,answers:[{label:'Sample mean',val:m},{label:'Sample SD s (n−1)',val:s},{label:'Standard error s/√n',val:s/Math.sqrt(n)}],sol:`mean = <b>${f(m,4)}</b>; s = <b>${f(s,4)}</b>; SE = <b>${f(s/Math.sqrt(n),4)}</b>.`}; }},
  {id:'gen-reg',t:[7],title:'Regression prediction',make(){ const a=R(0.5,3,1), b=R(0.8,3.5,1), w=R(1,8,1), r=R(-0.98,0.98,2);
    return {prompt:`<p>Regression: ĝ = ${a} + ${b}w (g/t, w in m). (a) Estimate grade at w = ${w} m. (b) If r = ${r}, what is r²?</p>`,answers:[{label:'Predicted grade (g/t)',val:a+b*w},{label:'r²',val:r*r}],sol:`\\(g^* = ${a} + ${b}\\times ${w} = \\mathbf{${f(a+b*w,3)}}\\); \\(r^2 = \\mathbf{${f(r*r,4)}}\\) (fraction of variance explained).`}; }},
  {id:'gen-idw',t:[6,10],title:'Inverse distance squared estimate',make(){ const T=[I(40,60)*10,I(40,60)*10]; const pts=[]; for(let i=0;i<4;i++) pts.push([T[0]+I(-30,30)*5,T[1]+I(-30,30)*5,R(1,9,2)]);
    const d=pts.map(p=>M.dist(p.slice(0,2),T)); const inv=d.map(q=>1/(q*q)); const s=inv.reduce((a,b)=>a+b,0); const est=inv.reduce((a,q,i)=>a+q/s*pts[i][2],0);
    return {prompt:`<p>Estimate the grade at T = (${T[0]}, ${T[1]}) by inverse distance squared:</p><table><tr><th>Sample</th><th>X</th><th>Y</th><th>Grade</th></tr>${pts.map((p,i)=>`<tr><td>${i+1}</td><td>${p[0]}</td><td>${p[1]}</td><td>${p[2]}</td></tr>`).join('')}</table>`,answers:[{label:'Weight of sample 1',val:inv[0]/s},{label:'IDS estimate',val:est}],sol:`distances: ${d.map(q=>f(q,2)).join(', ')}; weights: ${inv.map(q=>f(q/s,4)).join(', ')}; estimate = <b>${f(est,4)}</b>.`}; }},
  {id:'gen-gtn',t:[9],title:'Normal grade–tonnage',make(){ const m=R(1,5,2), s=R(0.3,1.5,2), gc=Number((m+R(-0.8,1.2,2)*s).toFixed(2)); const x=(gc-m)/s, P=1-M.Phi(x), ma=m+s*M.phi(x)/P;
    return {prompt:`<p>Grades are normal with mean ${m} g/t and SD ${s} g/t. Cutoff = ${gc} g/t.</p>`,answers:[{label:'Fraction above cutoff P',val:P},{label:'Mean grade above cutoff',val:ma}],sol:`\\(x = \\dfrac{${gc} - ${m}}{${s}} = ${f(x,4)}\\); \\(P = 1 - \\Phi(x) = \\mathbf{${f(P,4)}}\\); \\(\\varphi(x) = ${f(M.phi(x),4)}\\); \\(\\bar g_{>c} = ${m} + \\dfrac{${s}\\times ${f(M.phi(x),4)}}{${f(P,4)}} = \\mathbf{${f(ma,4)}}\\).`}; }},
  {id:'gen-gtl',t:[9],title:'Lognormal grade–tonnage',make(){ const a=R(0,1.5,2), b=R(0.4,1.2,2), gc=R(1,5,1); const x=(Math.log(gc)-a)/b, P=1-M.Phi(x), m=Math.exp(a+b*b/2), Pp=1-M.Phi(x-b);
    return {prompt:`<p>ln(grade) has mean α = ${a} and SD β = ${b}. Cutoff = ${gc} g/t.</p>`,answers:[{label:'Transformed cutoff x',val:x},{label:'Fraction above cutoff P',val:P},{label:'Mean grade above cutoff',val:m*Pp/P}],sol:`\\(x = \\dfrac{\\ln ${gc} - ${a}}{${b}} = \\mathbf{${f(x,4)}}\\); \\(P = \\mathbf{${f(P,4)}}\\); \\(m = e^{\\alpha+\\beta^2/2} = ${f(m,4)}\\); \\(P' = 1 - \\Phi(x - \\beta) = ${f(Pp,4)}\\); \\(\\bar g_{>c} = \\dfrac{m\\,P'}{P} = \\mathbf{${f(m*Pp/P,4)}}\\).`}; }},
  {id:'gen-vario',t:[11],title:'Variogram value',make(){ const sph=Math.random()<0.5, c0=R(0,0.3,2), c=R(0.3,1,2), a=I(5,40)*10, h=I(1,Math.round(a*1.3/10))*10; const g=M.vario(sph?'spherical':'exponential',h,c0,c,a);
    return {prompt:`<p>${sph?'Spherical':'Exponential'} variogram: nugget ${c0}, partial sill ${c}, range ${sph?'':'parameter '}a = ${a} m. Find γ(${h}).</p>`,answers:[{label:`γ(${h})`,val:g}],sol:sph?`${h>=a?`h ≥ a so γ = C0 + C = <b>${f(g,4)}</b>`:`γ = ${c0} + ${c}[1.5(${h}/${a}) − 0.5(${h}/${a})³] = <b>${f(g,4)}</b>`}`:`γ = ${c0} + ${c}(1 − e^(−${h}/${a})) = <b>${f(g,4)}</b>`}; }},
  {id:'gen-ok',t:[12],title:'Ordinary kriging with 3 samples',make(){ const T=[500,500]; const pts=[]; for(let i=0;i<3;i++) pts.push([T[0]+I(-40,40)*5,T[1]+I(-40,40)*5,R(2,8,1)]); const c0=0.1,c=R(0.5,1,1),a=I(30,80)*10;
    const G=h=>M.vario('exponential',h,c0,c,a); const A=[],b=[]; for(let i=0;i<3;i++){A.push([]);for(let j=0;j<3;j++)A[i].push(G(M.dist(pts[i].slice(0,2),pts[j].slice(0,2))));A[i].push(1);b.push(G(M.dist(pts[i].slice(0,2),T)));} A.push([1,1,1,0]); b.push(1); const x=M.solve(A,b); const est=x[0]*pts[0][2]+x[1]*pts[1][2]+x[2]*pts[2][2];
    return {prompt:`<p>Exponential variogram γ(h) = ${c0} + ${c}(1 − e^(−h/${a})), γ(0) = 0. Estimate the value at T = (500, 500) by ordinary kriging:</p><table><tr><th>Sample</th><th>X</th><th>Y</th><th>Value</th></tr>${pts.map((p,i)=>`<tr><td>${i+1}</td><td>${p[0]}</td><td>${p[1]}</td><td>${p[2]}</td></tr>`).join('')}</table><p class="small">Tip: the OK calculator solves this; practice setting up the 4×4 system by hand.</p>`,answers:[{label:'Weight w1',val:x[0]},{label:'OK estimate',val:est}],sol:`weights: ${x.slice(0,3).map(q=>f(q,4)).join(', ')}, λ = ${f(x[3],4)}; estimate = <b>${f(est,4)}</b>.`}; }}
  ];
})();

// ---------- Index of key terms ----------
window.TERMS = ['Anisotropy','Assay table','Bias (optimism)','Block model','Block size','Bre-X','Busang','Centroid evaluation','CIM Definition Standards','Classification','Coefficient of variation','Collar table','Composite length','Compositing','Conditional bias','Confidence interval','Context','Correlation','CRIRSCO','Cross-validation','Cutoff grade','Density','Development','Disclosure','Domain','Drill spacing','Equivalent grade','Estimation variance','Ethics','Experience','Exploration','Exponential variogram','Feasibility Study','Freeport','Geology composite','Grade-tonnage curve','Guide 7','Header table','Indicated','Inferred','Inverse distance','JORC','Kriging variance','Lagrange multiplier','Lognormal','Margin of error','Measured','Metal equivalent','Mineral Reserve','Mineral Resource','Modifying factors','NI 43-101','Nugget','Ordinary kriging','Ore','PEA','Placeholder -99','Pre-Feasibility Study','Priorities','Probable','Production','Proportional evaluation','Proven','QA/QC','Qualified Person','Range','Raven Ridge','Reasonable prospects','Redundancy','Regression','Residual','Resolution does not equal certainty','Run length composite','Salting','Semivariance','Sill','Simple kriging','S-K 1300','Skewness','Smoothing','SME Code','Spherical variogram','Standard deviation','Standard error','Sub-block','Support effect','Survey table','t-distribution','Tonnage factor','Validation','Variogram','Verification'];

// ---------- File issues found ----------
window.ISSUES = [
 ['Lab 06 page is broken','<code>Lab 06_ Defending a Composite Strategy.htm</code> is a 26-byte file that only says "endpoint does not support". The grade, rubric and any instructor comments are missing. The submitted document text did survive in its <code>_files/view_dVB1.htm</code>, and the app shows that.'],
 ['Quiz and lab pages only work through their _files folders','Every Exam/Module/Lab <code>.htm</code> is a Canvas shell that loads the real content from the Canvas server, so opening them offline shows almost nothing. The actual questions, the student’s answers, correct answers and grader feedback are in each <code>_files/results_*.htm</code>. Nothing is lost, but the main .htm files look broken. This app reads the results files.'],
 ['Discussion pages have only top-level posts','Lab 02–05 discussions say "28 Replies" etc., but only the 14–15 initial posts were saved (threads were collapsed when saved). The student’s reply posts, classmates\' replies, any instructor replies, and the discussion grades are not in the files.'],
 ['Module 03 discussion page is empty','<code>Topic_ Module 03_ Engineering Studies.htm</code> contains no prompt and no posts.'],
 ['Rickard_Salting.pdf is a scanned image','It has no text layer. The app now reads all 8 pages by OCR, so the article is searchable; OCR text can contain small errors, so check the original PDF for exact wording.'],
 ['Figures and screenshots are images','Text inside figures, Vulcan screenshots and discussion images was read by OCR and added to search (marked as OCR). Classmates\' screenshots are not included as images, only their OCR text.'],
 ['Student notebook has one formula error','In mgen5340.ipynb (Module 08 section), <code>se = s / len(sampleGrades)</code> divides by n instead of √n. Correct SE = 0.03362/√5 = 0.01503. The scipy CI cell and the Exam 2 section are correct. Untitled.ipynb is empty and was skipped.'],
 ['Some referenced files are not in the folder','The JORC Code 2012, CIM Definition Standards 2014 and SME Guide (2021 update) were added later from the official downloads. The Gasa Data set (Module 09) and the Raven Ridge CSVs were left out on purpose. The Drill Program Design Challenge, QP Review Board and Silver Peak activities have prompts only (no submissions).'],
 ['Lab 01 was saved twice','Two identical results files; harmless, only one is used.'],
 ['Equations in PDFs extract poorly','Module notes use equation objects that do not survive text extraction. The Formulas page restates them, and every search hit links to the original PDF page.']
];
