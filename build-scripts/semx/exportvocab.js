const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
(async () => {
  const b = await chromium.launch({executablePath: '/usr/bin/google-chrome', args:['--allow-file-access-from-files']});
  const p = await (await b.newContext()).newPage();
  await p.goto('file:///home/user/work/app/index.html'); await p.waitForTimeout(500);
  const v = await p.evaluate(() => { const E = SE.index(); const out = {}; E.vocab.forEach((s, raw) => { const p = E.post.get(s); if (!p) return; (out[s] = out[s] || {df: p.length / 3, raw: []}).raw.push(raw); }); return {N: E.N, stems: out}; });
  require('fs').writeFileSync('/home/user/work/semx/vocab.json', JSON.stringify(v)); console.log(Object.keys(v.stems).length, v.N); await b.close();
})();
