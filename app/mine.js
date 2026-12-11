/* "My files": user-added documents, extracted and stored in this browser (IndexedDB).
   Supports PDF (text layer, via bundled pdf.js), DOCX, PPTX, TXT, MD, CSV, HTML.
   Nothing is uploaded; files stay on this computer in this browser. */
(function(){
'use strict';
const DBN = 'mgen5340-mine', ST = 'files';
let dbp = null;
function idb(){
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('This browser has no IndexedDB storage.'));
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(ST, {keyPath: 'id'}); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || new Error('Could not open browser storage.'));
  });
  return dbp;
}
function tx(mode, fn){ return idb().then(db => new Promise((res, rej) => { const t = db.transaction(ST, mode); const s = t.objectStore(ST); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Storage write failed (disk full?)')); })); }
const all = () => tx('readonly', s => s.getAll());
const put = rec => tx('readwrite', s => s.put(rec));
const del = id => tx('readwrite', s => s.delete(id));

// ---------- loaders ----------
function loadScript(src){ return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); }); }
let pdfReady = null;
function pdfjs(){
  if (!pdfReady) pdfReady = loadScript('lib/pdfjs/pdf.worker.min.js').then(() => loadScript('lib/pdfjs/pdf.min.js')).then(() => {
    const L = window.pdfjsLib; if (!L) throw new Error('PDF reader failed to load');
    // file:// pages cannot start a Web Worker, so pdf.js runs on the main thread using the preloaded worker code.
    L.GlobalWorkerOptions.workerSrc = 'lib/pdfjs/pdf.worker.min.js';
    return L;
  });
  return pdfReady;
}
async function pdfPages(buf, progress){
  const L = await pdfjs();
  const doc = await L.getDocument({data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, stopAtErrors: false}).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++){
    const pg = await doc.getPage(i); const tc = await pg.getTextContent();
    let out = '', lastY = null;
    tc.items.forEach(it => { if (!('str' in it)) return; const y = it.transform ? Math.round(it.transform[5]) : null; if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) out += '\n'; else if (out && !/\s$/.test(out) && it.str && !/^\s/.test(it.str)) out += ' '; out += it.str; if (it.hasEOL) out += '\n'; lastY = y; });
    pages.push(out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim());
    if (progress) progress(i, doc.numPages);
    pg.cleanup();
  }
  await doc.destroy();
  return pages;
}
// minimal zip reader (DOCX/PPTX) using the browser's built-in deflate
async function unzip(buf, want){
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1; for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--){ if (dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; } }
  if (eocd < 0) throw new Error('Not a valid DOCX/PPTX file');
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
  const out = {}, dec = new TextDecoder();
  for (let k = 0; k < n; k++){
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + xl + cl;
    if (!want(name)) continue;
    const ds = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
    const data = u8.subarray(ds, ds + csize);
    if (method === 0) out[name] = dec.decode(data);
    else if (method === 8){
      if (!window.DecompressionStream) throw new Error('This browser cannot read DOCX/PPTX (needs Chrome 80+, Edge 80+ or Firefox 113+)');
      const s = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      out[name] = await new Response(s).text();
    }
  }
  return out;
}
function xmlParas(xml, paraTag, textTag){
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const ps = doc.getElementsByTagName(paraTag); const lines = [];
  for (const p of ps){ let t = ''; for (const n of p.getElementsByTagName('*')){ if (n.localName === textTag.split(':')[1]) t += n.textContent; else if (n.localName === 'tab') t += '\t'; else if (n.localName === 'br') t += '\n'; } if (t.trim()) lines.push(t.trim()); }
  return lines;
}
function chunk(lines, size = 3000){
  const out = []; let cur = '';
  lines.forEach(l => { if (cur && cur.length + l.length > size){ out.push(cur.trim()); cur = ''; } cur += l + '\n'; });
  if (cur.trim()) out.push(cur.trim());
  return out.length ? out : [''];
}
async function extract(file, progress){
  const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
  const buf = await file.arrayBuffer();
  if (ext === 'pdf') return {fmt: 'pdf', unit: 'Page', pages: await pdfPages(buf, progress)};
  if (ext === 'docx'){
    const z = await unzip(buf, n => n === 'word/document.xml');
    if (!z['word/document.xml']) throw new Error('No document text found');
    return {fmt: 'docx', unit: 'Section', pages: chunk(xmlParas(z['word/document.xml'], 'w:p', 'w:t'))};
  }
  if (ext === 'pptx'){
    const z = await unzip(buf, n => /^ppt\/(slides\/slide\d+|notesSlides\/notesSlide\d+)\.xml$/.test(n));
    const nums = Object.keys(z).map(n => (n.match(/^ppt\/slides\/slide(\d+)\.xml$/) || [])[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
    return {fmt: 'pptx', unit: 'Slide', pages: nums.map(k => { const s = xmlParas(z[`ppt/slides/slide${k}.xml`], 'a:p', 'a:t').join('\n'); const nn = z[`ppt/notesSlides/notesSlide${k}.xml`]; const notes = nn ? xmlParas(nn, 'a:p', 'a:t').filter(x => !/^\d+$/.test(x)).join('\n') : ''; return s + (notes ? '\n[Speaker notes]\n' + notes : ''); })};
  }
  const text = new TextDecoder().decode(buf);
  if (ext === 'htm' || ext === 'html'){
    const d = new DOMParser().parseFromString(text, 'text/html'); d.querySelectorAll('script,style,noscript').forEach(e => e.remove());
    return {fmt: 'html', unit: 'Section', pages: chunk((d.body ? d.body.innerText || d.body.textContent : '').split(/\n+/).map(s => s.trim()).filter(Boolean))};
  }
  if (['txt', 'md', 'csv', 'tsv', 'text', 'markdown'].includes(ext) || file.type.startsWith('text/')) return {fmt: ext || 'txt', unit: 'Section', pages: chunk(text.split(/\r?\n/))};
  throw new Error('Unsupported file type .' + ext + ' (use PDF, DOCX, PPTX, TXT, MD, CSV or HTML)');
}
function guessMods(name){
  const m = name.match(/(?:module|mod|m)[\s_\-]*0?(\d{1,2})\b/i); if (m && +m[1] >= 1 && +m[1] <= 13) return [+m[1]];
  if (/\blab/i.test(name)) return [0];
  return [];
}
const ACCEPT = '.pdf,.docx,.pptx,.txt,.md,.csv,.tsv,.htm,.html';
const PUA = {0xF0B7: '•', 0xF0A7: '▪', 0xF076: '❖', 0xF0D8: '➢', 0xF0E0: '→', 0xF0FC: '✓', 0xF06E: '■', 0xF071: '□', 0xF0A8: '○'};
const fixPua = t => /[-]/.test(t) ? t.replace(/[-]/g, c => { const o = c.charCodeAt(0); return PUA[o] || (o >= 0xF020 && o <= 0xF07E ? String.fromCharCode(o - 0xF000) : '•'); }) : t;
async function add(file, progress){
  const ex = await extract(file, progress); ex.pages = ex.pages.map(fixPua);
  const rec = {id: 'mine_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: file.name, title: file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim(), fmt: ex.fmt, unit: ex.unit, size: file.size, added: Date.now(), mods: guessMods(file.name), pages: ex.pages, blob: file.size <= 60e6 ? file : null};
  await put(rec);
  return rec;
}
async function update(id, changes){ const r = (await all()).find(x => x.id === id); if (!r) return; Object.assign(r, changes); await put(r); return r; }
// export/import (text only, so it can be passed to a classmate)
async function exportJSON(){ const recs = (await all()).map(r => { const {blob, ...rest} = r; return rest; }); return JSON.stringify({app: 'mgen5340', kind: 'myfiles', version: 1, files: recs}); }
async function importJSON(text){
  const j = JSON.parse(text); if (!j || j.app !== 'mgen5340' || !Array.isArray(j.files)) throw new Error('Not a study-app export file');
  const have = new Set((await all()).map(r => r.name + '|' + r.size)); let n = 0;
  for (const r of j.files){ if (!r || !Array.isArray(r.pages) || have.has(r.name + '|' + r.size)) continue; await put({id: 'mine_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: String(r.name || 'file'), title: String(r.title || r.name || 'file'), fmt: String(r.fmt || 'txt'), unit: String(r.unit || 'Section'), size: +r.size || 0, added: Date.now(), mods: (r.mods || []).map(Number).filter(x => x >= 0 && x <= 13), pages: r.pages.map(String), blob: null}); n++; }
  return n;
}
window.MINE = {all, add, remove: del, update, exportJSON, importJSON, ACCEPT, available: () => idb().then(() => true, () => false)};
})();
