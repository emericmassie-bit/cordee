// Validation à 21 h, marche, feu d’artifice. Sensible au minutage : toujours seul.
const SHOTS = process.env.SHOTS || require('os').tmpdir();
const { chromium, devices } = require('playwright'); const assert = require('assert'); const O = SHOTS + '/b-';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (time, n, opt = {}) => {
    const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', ...opt }); const p = await c.newPage(); p.setDefaultTimeout(4000);
    p.on('pageerror', e => errs.push(e.message)); await p.clock.install({ time: new Date(time) });
    await p.addInitScript(n => { if (localStorage['cordee.v1']) return; const o = {}; for (let i = 0; i < n; i++) { const t = new Date(Date.UTC(2027, 0, 1 + i)); o[t.toISOString().slice(0, 10)] = { s: 'ok' }; } localStorage['cordee.v1'] = JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 3, goals: [{ from: '2027-01-01', days: 3, cap: 10 }], kept: [], review: '2099-12', days: o, items: [], urges: [] }); }, n);
    await p.goto('http://localhost:8123/'); await p.clock.pauseAt(new Date(+new Date(time) + 2000)); return p; // figée : les captures ne consomment pas de temps
  };
  const hold = async p => { const r = await p.locator('#hold').boundingBox(); await p.mouse.move(r.x + 90, r.y + 30); await p.mouse.down(); await p.clock.runFor(870); await p.mouse.up(); };
  const x = p => p.evaluate(() => +[...document.querySelectorAll('.hero>svg .me')].at(-1).getAttribute('transform').match(/\(([-\d.]+)/)[1]);
  const shot = (p, n) => p.screenshot({ path: O + n + '.png' });
  const A = (async () => { // verrou puis marche simple
    const p = await mk('2027-01-05T14:20:00+01:00', 4); assert.match(await p.textContent('#locked'), /21 h.*Encore 6 h 40/s); await shot(p, '1-verrou');
    await p.click('nav [data-v=log]'); await p.click('.cal .today'); assert(await p.locator('#sheet input[value=ok]').isDisabled()); await shot(p, '2-carnet');
    await p.click('#sheet label.s'); assert(!(await p.locator('#sheet input[value=slip]').isDisabled())); await p.keyboard.press('Escape'); await p.click('nav [data-v=home]');
    await p.clock.setSystemTime(new Date('2027-01-05T20:59:58+01:00')); await p.clock.runFor(1100); assert(await p.locator('#locked').count());
    await p.clock.runFor(2500); assert(await p.locator('#hold').count(), 'déblocage direct');
    const x0 = await x(p); await hold(p); await p.clock.runFor(500); await shot(p, '3-t500'); const x1 = await x(p); await p.clock.runFor(700); await shot(p, '4-t1200'); const x2 = await x(p); await p.clock.runFor(1500); const x3 = await x(p); await shot(p, '5-cheer');
    assert(x0 <= x1 && x1 < x2 && x2 < x3, [x0, x1, x2, x3].join()); assert(await p.locator('.cheer').count());
    await p.clock.runFor(2500); assert(await p.locator('.party').count()); assert(!(await p.locator('#skip').count())); await p.click('[data-act=closefull]'); assert(Math.abs(await x(p) - x3) < .5); assert.equal(await p.textContent('.count strong'), '2');
  })();
  const B = (async () => { // passage d’un camp (jour 8)
    const p = await mk('2027-01-08T22:00:00+01:00', 7); await hold(p); await p.clock.runFor(1500); await shot(p, '6-avant'); await p.clock.runFor(700); await p.waitForTimeout(650); await shot(p, '7-apres'); await p.clock.runFor(1700); await shot(p, '8-cheer');
    assert.equal(await p.locator('.hero>svg').count(), 1); await p.clock.runFor(2500); await p.waitForSelector('.party'); await p.waitForTimeout(600); await shot(p, '9-gains');
  })();
  const C = (async () => { // passer
    const p = await mk('2027-04-10T22:00:00+02:00', 99); await shot(p, 'camp'); await hold(p); await p.clock.runFor(400); await p.click('#skip'); await p.waitForSelector('.party'); assert(!(await p.locator('#skip').count())); await p.clock.runFor(8000); assert.equal(await p.locator('.party').count(), 1);
    const S = await p.evaluate(() => JSON.parse(localStorage['cordee.v1'])); assert.equal(Object.keys(S.days).length, 100);
  })();
  const D = (async () => { // mouvement réduit + sommet + au-delà
    const p = await mk('2027-01-02T22:00:00+01:00', 1, { reducedMotion: 'reduce' }); await hold(p); assert(await p.locator('.party').count()); assert(!(await p.locator('#skip').count()));
    const q = await mk('2027-01-13T22:00:00+01:00', 12); await hold(q); await q.clock.runFor(2700); await shot(q, 'sommet'); await q.clock.runFor(4000); assert.match(await q.textContent('.gains'), /Ballon d’AlsaceSommet/); await shot(q, 'sommet-gains'); await q.click('.party [data-act=closefull]');
    await q.clock.setSystemTime(new Date('2027-01-14T22:00:00+01:00')); await q.reload(); await hold(q); await q.clock.runFor(6500); assert(await q.locator('.party').count());
    const r = await mk('2027-01-06T12:00:00+01:00', 3); await r.click('[data-act=allok]').catch(() => {}); // 2 jours oubliés
    if (await r.locator('#sheet[open]').count()) { for (const l of await r.locator('#sheet .seg').all()) await l.locator('label').first().click(); await r.click('#sheet .btn'); }
    await r.clock.runFor(6500); assert.equal(await r.textContent('.big'), '2');
  })();
  await Promise.all([A, B, C, D]); console.log('V2 OK', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
