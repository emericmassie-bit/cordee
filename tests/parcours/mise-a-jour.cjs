// Passage de la toute première version, puis de la 11, à l’actuelle : données conservées, changement expliqué une fois.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process'), assert = require('assert');
const HERE = path.join(__dirname, '../..'), SHOTS = process.env.SHOTS || require('os').tmpdir();
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
(async () => {
  const b = await chromium.launch();
  for (const [name, commit, port] of [['1', '6ce9e63', 8125], ['11', '7b2066b', 8126]]) {
    const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cordee-v')); execSync(`git -C ${HERE} archive ${commit} | tar x -C ${dir}`); let root = dir;
    const s = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/json' }); r.end(d); }); }).listen(port);
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2027-01-06T12:00:00+01:00'));
    await p.goto(`http://localhost:${port}/`); await p.evaluate(() => navigator.serviceWorker.ready);
    await p.evaluate(() => { localStorage['cordee.v1'] = JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 4, days: { '2027-01-01': { s: 'ok', mood: 4 }, '2027-01-02': { s: 'ok', quest: true }, '2027-01-03': { s: 'ok', note: 'Mot' }, '2027-01-04': { s: 'slip', note: 'Stress' }, '2027-01-05': { s: 'ok' } }, reasons: ['Test'], urges: ['2027-01-01'], items: ['sapin:or'] }); });
    await p.reload(); await p.waitForTimeout(300); const level = +await p.textContent('.lvl b'), before = await p.evaluate(() => localStorage['cordee.v1']); root = HERE; let n = 0, v;
    do { await p.reload(); await p.waitForTimeout(2500); n++; v = await p.evaluate(async () => (await (await fetch('logic.js')).text()).includes('MOUNTAINS')); } while (!v && n < 5);
    await p.reload(); assert(v, 'mise à jour reçue'); await p.waitForSelector('.news'); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOTS}/maj-${name}.png` });
    assert.equal(await p.evaluate(() => localStorage['cordee.v1']), before, 'rien d’écrit avant la lecture');
    await p.click('.news [data-act=closefull]'); await p.waitForFunction(() => JSON.parse(localStorage['cordee.v1']).goals, null, { timeout: 4000 }); const old = JSON.parse(before), now = await p.evaluate(() => JSON.parse(localStorage['cordee.v1']));
    for (const k of Object.keys(old)) assert.deepEqual(now[k], old[k], k);
    assert.deepEqual([now.goals, now.kept], [[{ from: '2027-01-01', days: 3, cap: 10 }], ['s3', 'r1']]);
    await p.reload(); await p.waitForTimeout(300); assert.equal(await p.locator('.news').count(), 0, 'une seule fois'); await p.keyboard.press('Escape');
    assert(+await p.textContent('.lvl b') >= level); assert.equal(await p.textContent('.count strong'), '1'); assert.match(await p.textContent('.verres'), /^1 jour sans nombre de verres, plafond 10$/); await p.click('nav [data-v=log]'); assert.match(await p.getAttribute('.cal [data-v="2027-01-04"]', 'aria-label'), /verres non notés/); await p.screenshot({ path: `${SHOTS}/maj-${name}-carnet.png` });
    assert.deepEqual(errs, []); console.log(`MAJ depuis ${name} OK, ouvertures :`, n, await p.evaluate(() => caches.keys())); await c.close(); s.close(); fs.rmSync(dir, { recursive: true });
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
