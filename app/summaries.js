// Topic summary cards: the fast-answer layer shown at the top of each topic page.
// Built from the module notes, lab work, and the questions missed on graded work.
window.SUMMARY = {
0: {
 big: 'The Raven Ridge labs walk the full resource workflow in Vulcan: build and validate the drillhole database, model geology domains, composite, build a block model, estimate grade (IDS, SK, OK), validate, classify and report.',
 fast: [
  'Database: 18 drillholes. Collar.csv = header table (one row per hole, keys everything else); Survey.csv = orientations; Assay.csv = grades; geology table = lithology. Missing assays are coded <b>-99</b>.',
  'Lithology codes (4): <b>alt_smk, qtz, rd, rdx</b>. rd/rdx carry the higher grades; alt_smk is lower grade and more erratic.',
  'Deepest hole: DH_16, 128 m. Assay intervals are variable (they follow geology), so compositing is needed.',
  'Why drill a barren hole? To find or confirm where mineralization ends (close off the deposit).',
  'Validation checks (Lab 4): unique collar location, collar on topography surface, total depth ≥ deepest interval, overlapping intervals, increasing From/To, min/max value ranges, matching lithology sequence.',
  'Block model: -99 is a placeholder meaning "not estimated", never a grade. Boundary priorities decide which solid wins where solids overlap (air was given top priority so blocks above topography stay air).',
  'Density by domain: rd 2.9 t/m³, alt_smk 2.7 t/m³, waste 2.65 t/m³, air 0.',
  'Variograms: rd nugget 0.10, range ≈ 41 m (more continuous); alt_smk nugget 0.60, range ≈ 22 m (more short-scale variability).',
  'IDS needed ≥ 3 samples per block, so it estimated only part of the domain; OK with min 1 sample estimated far more blocks. Unestimated blocks counted as 0 grade, which is why the IDS reported grade in Lab 11 was much lower (rd 2.73 vs OK 4.92 g/t on the same 182,156 t).',
  'Centroid vs proportional evaluation: centroid is all-or-nothing on the block center; proportional counts only the fraction inside the solid, so it reports less tonnage at boundaries.',
  'SK is the smoothest (pulled to the global mean); IDS and OK give similar spreads. Block grades have lower variance than composites (support effect) but similar means.'
 ],
 nums: ['g/t to oz/st: multiply by 0.029 (1 oz/st = 34.2857 g/t)', 'Block volume = dx·dy·dz; tonnes = volume × density'],
 traps: ['Lab 8: grade_oz on air/waste blocks shows -2.871 because -99 × 0.029 was calculated; it is still a placeholder, not a negative grade.'],
 f: ['f-units', 'f-block'], c: ['c-unit', 'c-block']
},
1: {
 big: 'Ore is an economic condition, not a rock type: material that can be mined, processed and sold at a profit under stated assumptions. Change price, cost or recovery and ore can stop being ore with no geological change.',
 fast: [
  'Course definition: a natural aggregation of one or more solid minerals that can be mined, processed and sold at a profit. Profit = units sold × (price − cost per unit).',
  'Project stages: <b>Exploration</b> (targets and results, not resources or reserves) → <b>Development</b> (makes ore available for mining) → <b>Production</b>.',
  '<b>Mineral Resource</b>: reasonable prospects for eventual economic extraction. Classes by increasing confidence: <b>Inferred → Indicated → Measured</b>. Not an inventory of everything drilled; it is constrained by geometry, continuity, cut-off and assumed methods.',
  '<b>Mineral Reserve</b>: the economically mineable part of Measured and/or Indicated Resources, demonstrated by at least a PFS, including modifying factors, dilution and losses. <b>Probable</b> (mainly from Indicated) and <b>Proven</b> (from Measured).',
  'Inferred Resources can never be converted directly to Reserves.',
  'Modifying factors: mining, processing, metallurgical, infrastructure, economic, marketing, legal, environmental, social and governmental.',
  'Resource asks "might this eventually be economic?" Reserve asks "is this economic to mine now, under defined conditions?" A project can have resources and no reserves.',
  'Commodity prices are quoted per troy ounce for precious metals (1 troy oz = 31.1035 g) and per pound for base metals.'
 ],
 nums: ['Recovered lb/t = grade% /100 × 2204.6 (metric t) or 2000 (short ton) × recovery', 'Revenue/t = recovered units × price; ore if revenue/t > cost/t', 'Breakeven grade = cost / (lb per t × recovery × price)'],
 traps: ['Quiz 1: "better drill spacing automatically turns Inferred into Probable Reserve" is wrong on two counts: it must first be upgraded to Indicated, and a Reserve also needs a PFS/FS applying modifying factors.'],
 f: ['f-ore', 'f-class'], c: ['c-ore', 'c-unit']
},
2: {
 big: 'Context decides whether geological uncertainty is manageable or fatal. Two identical deposits can have opposite outcomes because of country, remoteness, permitting, community and labor.',
 fast: [
  'Large projects typically take 6 to 12 years from identification to first production; many never create value. Projects fail more often from non-technical risk than from poor geology.',
  'Contextual factors: country and institutions (new jurisdiction = more risk), physical location (climate, remoteness; very remote is > 400 km from population centers), history and community response, environmental and regulatory climate, social/cultural/labor, competing projects.',
  'Some risks can be engineered, some only priced in, and some are binary (permits, social license).',
  'Map scales: general area (small scale, large area), general mine (medium), detailed mine (large scale, small area). Every map needs scale, projection/coordinate system and data sources.',
  'General mine map content: orebody location, drillhole traces, plant and infrastructure, roads and utilities, development and mining sequence.',
  'Samples are taken in three directions: <b>down the hole</b> (densest), <b>along drill lines</b>, and <b>between drill lines</b> (sparsest, most interpretation).',
  'Drill roughly perpendicular to mineralization to get true thickness; drilling parallel exaggerates continuity.',
  'Domaining is a statistical decision: it asserts grades behave alike inside a boundary and differently across it.',
  'Exploration results can be legally correct yet misleading (e.g., a short high-grade interval inside a long composite). The goal is to avoid misleading statements, not only false ones.'
 ],
 nums: [], traps: [], f: [], c: []
},
3: {
 big: 'Engineering studies are staged decision tools (PEA → PFS → FS). Each stage costs more, narrows uncertainty and raises commitment. None removes uncertainty, and optimism bias pushes estimates low.',
 fast: [
  '<b>PEA / scoping</b>: decides whether further study is warranted. Capital accuracy ±50% or worse; study cost < 0.5% of capital. Not valid for investment decisions or reserves.',
  '<b>PFS</b>: capital accuracy ±25%; cost about 0.5 to 1.5% of capital. Narrows options to a preferred configuration. <b>Minimum level at which Resources can become Reserves.</b>',
  '<b>FS</b>: capital accuracy about ±15%; cost about 2 to 4% of capital. Basis for the development and financing decision.',
  'Stage order in the reading: Conceptual → PEA → PFS → FS. Studies progress to reduce risk gradually before committing capital.',
  'Reporting codes (NI 43-101, JORC) govern how information is disclosed; they do not define or replace the studies. JORC and NI 43-101 categories are levels of disclosure, not levels of study.',
  'Uncertainty can go either way; <b>bias is directional</b> (systematically optimistic).',
  'Evidence: as-built capital averages about 25% over feasibility estimates; about half of projects exceed their stated accuracy range; about 7% overrun by 100% or more.',
  'Sources of optimism: "we need projects" (financing), "we need work" (consultants), "we need careers" (managers rewarded for starting projects). No dishonesty required.',
  'Common failure causes: poorly defined scope, schedule pressure, weak governance and communication, uncontrolled change.'
 ],
 nums: ['Accuracy: PEA ±50%, PFS ±25%, FS ±15%', 'Study cost: PEA < 0.5%, PFS 0.5 to 1.5%, FS 2 to 4% of capital'],
 traps: [], f: ['f-stages'], c: []
},
4: {
 big: 'Bre-X (Busang, Indonesia, about 1989 to 1997) was sample salting that succeeded because every detection safeguard failed at once. Fraud is rare; bias is common, and the same weak controls enable both.',
 fast: [
  'Mechanism: <b>salting</b> of samples (adding gold to samples, not to the orebody). Freeport-McMoRan due-diligence drilling found negligible gold. The collapse led to Canada\'s NI 43-101.',
  'Red flags: extraordinary claims (about 6 km × 3 km open-pit gold system); resource growth from about 1 Moz (1995) to over 70 Moz (1997), more than 3 Moz per month; only about 5% of core retained; selective sampling of "mineralized-looking" core; off-site sample prep without reason; contradictory assay databases; gravity-recoverable, placer-like gold; foreign gold morphology; no legal right to mine; no reserves, over half the resource Inferred.',
  'Geostatistical warning signs: no spatial coherence of grades, no geological control on continuity, no relationship with pathfinder or base metals.',
  'Geostatistics cannot prevent tampering or replace QA/QC and skepticism; it formalizes assumptions, it does not validate honesty.',
  'Salting methods (Rickard): adding metal to samples, injecting dissolved gold or silver into sample bags (e.g., by syringe), tampering at sample prep or assay, salting ore in place or mill feed.',
  'Lessons: procedures matter more than brilliance; extraordinary claims need extraordinary verification; independence is essential; skepticism is a professional obligation.',
  'Due diligence = "appropriate attentive care": check data against independent sources and follow up every red flag (Lawrence affidavit).'
 ],
 nums: [], traps: [], f: [], c: []
},
5: {
 big: 'Disclosure rules make assumptions visible so investors can judge them; they do not make the work correct. Most disclosure failures are misleading rather than false.',
 fast: [
  '<b>Guidelines (industry, not law)</b>: SME Guide (2017), CIM Definition Standards (Canada), JORC Code (Australia/NZ), CRIRSCO template. <b>Rules (law)</b>: NI 43-101 (Canada), SEC S-K 1300 (US).',
  'NI 43-101 core ideas: accountability → Qualified Person; consistency → standard definitions; transparency → technical reporting.',
  'NI 43-101 ensures work is reviewable, not correct. It is not a cookbook, not a vetting system, and filing a report does not make it compliant.',
  '<b>QP, the 3 Es</b>: Education (relevant degree), Experience (≥ 5 years relevant to the deposit type and task), Ethics (professional registration and accountability).',
  'Required when reporting resources/reserves: effective date, quantity and grade by category, key assumptions and methods, risks, and a statement that Resources are not Reserves.',
  'Common failures: promotional language ("world-class"), burying negatives, no true widths, no QA/QC, talking production without economic studies, no QP sign-off, misuse of metal equivalents.',
  'Industry Guide 7 (old US rule) barred resource disclosure; S-K 1300 aligns US reporting with CRIRSCO and allows resources.',
  'Metal equivalents fold several metals into one number and hide price and recovery assumptions.'
 ],
 nums: ['\\(\\mathrm{Eq} = g_{\\text{primary}} + \\dfrac{\\sum \\text{other metal value per t}}{\\text{primary metal price}}\\)'],
 traps: ['Exam 1 Q19: if the silver price falls, the silver-equivalent grade <b>rises</b>. Total value stays about the same, but each ounce of silver is worth less, so more equivalent ounces are needed.', 'Exam 1 Q20: a silver-equivalent grade is misleading when most of the value comes from another metal (zinc in that deposit).'],
 f: ['f-eq', 'f-class'], c: ['c-eq']
},
6: {
 big: 'Compositing, density, block size and estimation method are modeling decisions that change the reported deposit. Resolution does not equal certainty.',
 fast: [
  'Composite grade \\(g_c = \\dfrac{\\sum l_i g_i}{\\sum l_i}\\) (length-weighted). Composites give every sample equal support (length) and therefore equal weight.',
  'Longer composites smooth and reduce variability (bulk mining assumption); shorter composites keep variability and higher apparent grades (selective mining). Composite length often follows bench height or minimum mining width.',
  'Composites are located at their center point because they are used to estimate block grades at points in space; they do not represent the block values themselves.',
  'Tonnage factor converts volume to mass; density errors pass straight into tonnage and metal. Density varies with lithology, porosity, weathering and moisture.',
  'Block size: not smaller than about one-quarter of drill spacing. Smaller blocks do not add data; they add uncertainty per block.',
  'IDW: \\(w_i = \\dfrac{1/d_i^{\\,n}}{\\sum_j 1/d_j^{\\,n}}\\); higher n gives nearby samples more influence. Nearest neighbor preserves variability; distance weighting smooths.',
  'Boundary priorities matter most where solids overlap; the higher-priority solid wins the shared blocks.'
 ],
 nums: ['Total thickness = last To − first From (90 to 100 m = 10 m)', 'Tonnage = volume × density; contained metal = tonnage × grade; recovered = contained × recovery', 'English units: TF (ft³/ton) = 2000 / (62.4 × SG)'],
 traps: ['Exam 2 Q3: total mineralized thickness of 90.0 to 100.0 m is 10 m, not 8.5.', 'Exam 2 Q17: 12% air means keep 88%. 85,000 × 0.88 = 74,800 blocks × 158.2 t = 11,833,360 t. Multiplying by 0.12 gives the air tonnage instead.'],
 f: ['f-comp', 'f-ton', 'f-block', 'f-idw'], c: ['c-comp', 'c-ton', 'c-block', 'c-idw']
},
7: {
 big: 'Describe the data before modeling it: center, spread and shape. Mining data are usually positively skewed, so the mean alone misleads.',
 fast: [
  'Mean, median (50% above and below), mode (rarely useful). Two datasets can share a mean and behave very differently.',
  'Range = max − min (sensitive to extremes); IQR = Q3 − Q1 (middle 50%, more stable).',
  'Variance and standard deviation measure spread; low variability → more predictable, high variability → more uncertainty.',
  'Positive skew = long tail of high values (typical of grades). Kurtosis = peakedness.',
  'Correlation r: +1 perfect positive linear, −1 perfect negative linear, 0 no linear relationship. Correlation does not imply causation. R² = share of variance explained.',
  'Regression f* = a + b·g minimizes squared error; it is the best linear estimate, not an exact one. More variables can help but add assumptions.'
 ],
 nums: ['Sample SD uses n − 1 (Excel STDEV.S); population SD uses n (STDEV.P)', 'CV = s / mean'],
 traps: ['Exam 2 Q24: for ĝ = 1.2 + 2.4w at w = 5, the answer is 1.2 + 2.4 × 5 = 13.2 g/t. The submitted 2.4 was only the slope.'],
 f: ['f-desc', 'f-reg'], c: ['c-desc', 'c-reg']
},
8: {
 big: 'We never know the true deposit mean μ or SD σ; we estimate them from samples and state the uncertainty with a confidence interval.',
 fast: [
  'Five assumptions: measurements precise; accurate (representative); samples represent the population; samples independent and unbiased; an assumed distribution shape (often normal).',
  'Normal: about 68% within ±1σ, about 95% within ±2σ. Used because it is tractable, not because data are always normal.',
  'Divide by n − 1 for s because the mean was estimated from the same data.',
  '<b>s</b> measures variability in the data; \\(SE = \\dfrac{s}{\\sqrt{n}}\\) measures uncertainty in the estimate of the mean.',
  '\\(CI = \\bar x \\pm t\\,\\dfrac{s}{\\sqrt{n}}\\) with \\(df = n - 1\\). Use t (not z) because σ is unknown; t has wider tails and approaches normal as n grows.',
  'Correct interpretation: if sampling were repeated many times, about 95% of intervals would contain μ. Not "95% probability μ is in this interval."',
  'More samples → narrower interval. Confidence intervals for variance use χ² and are asymmetric.'
 ],
 nums: ['t (95%, two-tailed): df 4 = 2.776, df 9 = 2.262, df 15 = 2.131, df 19 = 2.093, df 29 = 2.045, ∞ = 1.960', 'Example (Exam 2): n 16, x̄ 0.0125, s 0.0032 → SE 0.0008, ME 0.0017, CI 0.0108 to 0.0142'],
 traps: ['Quiz 8 Q4 and the student notebook: \\(SE = s/\\sqrt{n}\\), not \\(s/n\\). For s = 0.0336, n = 5: SE = 0.0150 (s/n gives 0.0067, wrong).'],
 f: ['f-ci'], c: ['c-ci', 'c-desc']
},
9: {
 big: 'Grade–tonnage curves show how the fraction above cutoff and its mean grade change with cutoff. Use the normal model only when the data are roughly symmetric; otherwise use lognormal.',
 fast: [
  'Higher cutoff → less tonnage, higher average grade above cutoff.',
  'Normal: x = (g_c − x̄)/s; P = 1 − Φ(x); mean above cutoff = x̄ + s·φ(x)/P.',
  'Skew check: CV = s/x̄. If CV > 0.3, the data are likely too skewed for the normal model.',
  'Lognormal: work with ln(g). x = (ln g_c − ȳ)/s_y; P = 1 − Φ(x); τ = e^(ȳ + s²/2) is the mean on the original scale; P′ = 1 − Φ(x − s); mean above cutoff = τ·P′/P.',
  'Lognormal truncation needs two probabilities (P and P′) because the distribution is skewed.',
  'In lognormal data the variance depends on the mean.',
  'Real deposits: many low values, few high values → positively skewed → lognormal is common, normal is rare.'
 ],
 nums: ['\\(\\Phi\\) = standard normal CDF; \\(\\varphi(x) = \\dfrac{e^{-x^2/2}}{\\sqrt{2\\pi}}\\)'],
 traps: ['Quiz 9 Q3–Q4 (cutoff 80 cm): lost all 4 points on fraction and mean above cutoff. Standardize the cutoff first, then P = 1 − Φ(x); use the calculator to check each step.', 'Quiz 9 Q8: keep the normal vs lognormal comparison consistent with the numbers you computed.'],
 f: ['f-gtn', 'f-gtl'], c: ['c-gtn', 'c-gtl']
},
10: {
 big: 'Samples in a deposit are not independent: nearby values are similar. Estimation becomes a question of where the data are, not just what they are.',
 fast: [
  'Global mean is a poor local estimate because grades vary in space; it is the best estimate only when there is no spatial relationship.',
  'Nearby samples carry more information; distant ones add less and can add noise.',
  '<b>Anisotropy</b>: continuity differs by direction (along a vein high, across a vein low). Causes: layering, veins, faults, intrusions, hydrological controls.',
  'More data is not always more information: clustered samples are redundant and can bias estimates. Spread-out samples (Strategy B) usually inform more than tightly clustered ones.',
  'Weighted averages cannot exceed the sample range, so highs are underestimated and lows overestimated (smoothing).',
  'Uncertainty at an unknown point cannot be measured directly, so we study how known pairs differ with distance → semivariance → variogram.',
  'Highly skewed data should be transformed before spatial analysis because semivariance relies on variance being meaningful.'
 ],
 nums: ['\\(\\gamma(h) = \\dfrac{1}{2N(h)}\\sum \\left[g(x) - g(x+h)\\right]^2\\)'], traps: [], f: ['f-idw', 'f-vario'], c: ['c-idw']
},
11: {
 big: 'The variogram measures how fast similarity drops with distance. Its model feeds kriging, which turns it into optimal weights.',
 fast: [
  '<b>Nugget (C₀)</b>: variability at very short distance (measurement error plus micro-scale variability).',
  '<b>Range (a)</b>: distance over which samples are correlated; beyond it they are effectively independent.',
  '<b>Sill (C₀ + C)</b>: level where the variogram flattens; approximately the total variance.',
  'Small γ(h) → similar values, strong continuity; large γ(h) → weak continuity.',
  'Directional variograms reveal anisotropy.',
  'Spherical: γ = C₀ + C(1.5h/a − 0.5(h/a)³) for h < a, C₀ + C beyond. Exponential: C₀ + C(1 − e^(−h/a)), approaches the sill gradually. Linear/power: C₀ + p·h^α. γ(0) = 0 for all.',
  'A higher nugget relative to sill and a shorter range mean more short-scale variability and lower confidence (alt_smk versus rd in the labs).'
 ],
 nums: [], traps: [], f: ['f-vario'], c: ['c-vario']
},
12: {
 big: 'Kriging picks the weights that minimize estimation variance using the variogram. Ordinary kriging forces weights to sum to 1, so it is unbiased without knowing the mean.',
 fast: [
  'Estimation variance depends on sample geometry and weights, not on the grades. Two estimates can have the same grade and different confidence.',
  '<b>Simple kriging</b> assumes a known, stationary global mean; weights need not sum to 1 (example: 0.9451), the remainder goes to the mean. Effect: pulls estimates toward the mean, more smoothing.',
  '<b>Ordinary kriging</b> adds a Lagrange multiplier λ to force \\(\\sum w = 1\\): m + 1 equations, m + 1 unknowns. Preferred in practice.',
  'OK system: \\(\\sum_j w_j\\,\\gamma(g_i,g_j) + \\lambda = \\gamma(g_i,T)\\) for each sample \\(i\\), and \\(\\sum w = 1\\). Estimate \\(T^* = \\sum w_i g_i\\).',
  'OK variance: \\(\\sigma^2_{OK} = \\sum w_i\\,\\gamma(g_i,T) + \\lambda\\) (minus \\(\\gamma(T,T)\\), which is 0 for a point).',
  'Negative weights are valid; they appear when samples are redundant (screened by closer samples).',
  'Compared with IDW, kriging uses the variogram, accounts for redundancy, minimizes variance, and gives an uncertainty measure. IDW does none of these.',
  'Low kriging variance → strong spatial support and higher confidence; high variance → weak support. Supports drilling decisions and classification.'
 ],
 nums: ['Module 12 quiz: OK weights 0.285, 0.089, 0.201, 0.208, 0.217 → estimate 4.85 m; IDS also about 4.8 m'],
 traps: [], f: ['f-ok'], c: ['c-ok', 'c-dist']
},
13: {
 big: 'Block estimates are smoother than reality (conditional bias and support effect). Classification and reporting communicate how much confidence the estimate deserves.',
 fast: [
  'Averaging within blocks lowers high grades, raises low grades and reduces variance. Larger blocks → smoother.',
  'Effect on decisions: more material may appear above cutoff, average grade falls, selectivity is reduced, and estimates do not match production exactly.',
  'Classification: Measured (highest confidence, close spacing), Indicated (moderate), Inferred (lowest, wide spacing). Based on spacing, geological continuity, estimation confidence, data quality and interpretation confidence.',
  'Measured needs drill spacing well inside the variogram range, confirmed continuity, good QA/QC and density data, and low estimation variance.',
  'Good reports state assumptions, data sources, methods, limitations, uncertainty and classification approach; they are transparent, reproducible and defensible.',
  'Frameworks (CIM, NI 43-101, JORC, S-K 1300) all stress transparency, materiality, competency and documentation.',
  'Workflow: data collection → validation → geologic interpretation → EDA → domains → block model → variography → estimation → classification → validation → reporting → decisions.',
  'Centroid evaluation counts whole blocks whose centers fall inside a solid; proportional evaluation counts the fraction inside.'
 ],
 nums: [], traps: [], f: ['f-class'], c: []
}
};
