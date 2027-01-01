// Passage de la toute première version à l’actuelle, données conservées.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process'), assert = require('assert');
const HERE = path.join(__dirname, '../..');
const v1 = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cordee-v1-')); execSync(`git -C ${HERE} archive 6ce9e63 | tar x -C ${v1}`);
let root = v1; const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
const s = http.createServer((q, r) => { let f = path.join(root, q.url === '/' ? 'index.html' : q.url); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/json' }); r.end(d); }); }).listen(8125);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('http://localhost:8125/'); await p.evaluate(() => navigator.serviceWorker.ready);
  await p.evaluate(() => localStorage['cordee.v1'] = JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 4, days: { '2027-01-01': { s: 'ok' } }, reasons: ['Test'], urges: [], items: [] }));
  const before = await p.evaluate(() => localStorage['cordee.v1']); root = HERE; let n = 0, v;
  do { await p.reload(); await p.waitForTimeout(2500); n++; v = await p.evaluate(async () => (await (await fetch('app.js')).text()).includes('fireworks')); } while (!v && n < 5);
  await p.reload(); assert(v); assert.equal(await p.evaluate(() => localStorage['cordee.v1']), before); console.log('MAJ OK, ouvertures :', n, await p.evaluate(() => caches.keys())); await b.close(); s.close(); fs.rmSync(v1, { recursive: true });
})().catch(e => { console.error(e); process.exit(1); });
