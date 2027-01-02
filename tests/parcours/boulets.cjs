// Les Boulets : appuis, bouderie, chute pendant la marche, jour avec alcool, réglage, place à l'écran.
const SHOTS = process.env.SHOTS || require('os').tmpdir(), O = SHOTS + '/boulet-';
const { chromium, devices } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [];
  const mk = async (time, n, opt = {}) => {
    const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', ...opt }), p = await c.newPage(); p.setDefaultTimeout(4000); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(time) });
    await p.addInitScript(n => { if (localStorage['cordee.v1']) return; const o = {}; for (let i = 0; i < n; i++) o[new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)] = { s: 'ok' }; localStorage['cordee.v1'] = JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 3, goals: [{ from: '2027-01-01', days: 3, cap: 10 }], kept: [], review: '2099-12', days: o, items: [], urges: [] }); }, n);
    await p.goto('http://localhost:8123/'); await p.clock.pauseAt(new Date(+new Date(time) + 2000)); return p;
  };
  const on = (i, n) => new Date(Date.UTC(2027, 0, 1 + n, i)).toISOString();
  const main = async () => {
    const p = await mk(on(21, 3), 3), t = () => p.textContent('.boulet span');
    const seen = [await t()]; for (let i = 0; i < 3; i++) { await p.click('.boulet'); seen.push(await t()); }
    assert.equal(new Set(seen).size, 4); assert.match(seen[3], /boude/); await p.screenshot({ path: O + 'boude.png' });
    const o = s => p.evaluate(s => getComputedStyle(document.querySelector(s)).opacity, s); assert.equal(await o('.boulet span'), '1'); await p.clock.runFor(7100); await p.waitForTimeout(400); assert.equal(await o('.boulet span'), '0'); assert.equal(await o('.alt'), '1', 'l’altitude revient');
    await p.click('.boulet'); assert.equal(await t(), seen[0]);
    const r = await p.locator('#hold').boundingBox(); await p.mouse.move(r.x + 90, r.y + 30); await p.mouse.down(); await p.clock.runFor(870); await p.mouse.up();
    assert.match(await t(), /Attends-moi/); await p.waitForTimeout(1250); await p.screenshot({ path: O + 'chute.png' });
    await p.clock.runFor(6500); await p.click('[data-act=closefull]'); assert.equal(await p.locator('.boulet').count(), 0, 'parti après validation');
    const q = await mk(on(12, 3), 3); await q.click('[data-act=wave]'); assert.equal(await q.locator('#full .bt').count(), 0); await q.click('[data-act=closefull]');
    await q.click('[data-act=slip]'); await q.click('#sheet .btn'); assert.equal(await q.locator('.boulet').count(), 0, 'absent un jour avec alcool');
    const s = await mk(on(12, 3), 3); await s.click('nav [data-v=me]'); await s.click('[data-act=fun]'); await s.reload(); assert.equal(await s.locator('.boulet').count(), 0, 'masqué');
    await s.click('nav [data-v=me]'); await s.click('[data-act=fun]'); await s.click('nav [data-v=home]'); assert.equal(await s.locator('.boulet').count(), 1);
  };
  // Le Boulet ne doit cacher ni le grimpeur, ni l'altitude, à aucun point du chemin.
  const fit = async (w, h, dark, ns = [0, 2, 3, 5, 6, 7, 8, 10, 11, 13]) => {
    for (const n of ns) {
      const p = await mk(on(12, n), n, { viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light' });
      const hit = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), x = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)), m = r('.climber'); return [x(m, r('.boulet span')), x(m, r('.boulet svg')), x(r('.alt'), r('.boulet')), x(r('.over'), r('.boulet'))].map(Math.round); });
      await p.waitForTimeout(350); await p.screenshot({ path: `${O}${w}-${n}.png` }); if (hit.some(v => v > 150)) errs.push(`${w}×${h} jour ${n} : recouvrement ${hit}`);
      await p.context().close();
    }
  };
  await Promise.all([main(), fit(390, 844), fit(320, 568, true), fit(430, 932, false, [0, 2, 7, 13])]);
  assert.deepEqual(errs, []); console.log('Boulets OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
