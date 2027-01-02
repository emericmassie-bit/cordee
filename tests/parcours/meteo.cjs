// Soleil, météo et choix de la ville (Open-Meteo simulé).
const SHOTS = process.env.SHOTS || require('os').tmpdir();
const { chromium, devices } = require('playwright'); const assert = require('assert'); const O = SHOTS + '/c-';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (time, n, code, o = {}) => {
    const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', ...o.ctx }); const p = await c.newPage(); p.setDefaultTimeout(4000); p.calls = []; p.fail = o.fail;
    p.on('pageerror', e => errs.push(e.message));
    await c.route(/open-meteo\.com/, r => { const u = r.request().url(); p.calls.push(u); if (p.fail) return r.abort(); const h = { 'access-control-allow-origin': '*' };
      if (u.includes('/v1/search')) return r.fulfill({ headers: h, json: u.includes('zzz') ? {} : { results: [{ name: 'Ville<b>Test', latitude: 48.8566, longitude: 2.3522, admin2: 'Dépt', country: 'France' }, { name: 'Autre', latitude: 45, longitude: 3, country: 'France' }] } });
      return r.fulfill({ headers: h, json: { current: { temperature_2m: o.temp ?? 7.4, weather_code: p.code ?? code, wind_speed_10m: o.wind ?? 12 } } }); });
    await p.clock.install({ time: new Date(time) });
    await p.addInitScript(([n, pl]) => { if (localStorage['cordee.v1']) return; const o = {}; for (let i = 0; i < n; i++) { const t = new Date(Date.UTC(2027, 0, 1 + i)); o[t.toISOString().slice(0, 10)] = { s: 'ok' }; } localStorage['cordee.v1'] = JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 3, goals: [{ from: '2027-01-01', days: 3, cap: 10 }], kept: [], review: '2099-12', days: o, items: [], urges: [], ...(pl ? { place: pl } : {}) }); }, [n, o.noplace ? null : { name: 'Testville', lat: 48.9, lon: 2.4 }]);
    await p.goto('http://localhost:8123/'); await p.waitForTimeout(250); await p.keyboard.press('Escape'); return p;
  };
  const shot = (p, n) => p.screenshot({ path: O + n + '.png' });
  const list = [['a-aube-clair', '2027-01-06T08:35:00+01:00', 5, 0], ['b-jour-epars', '2027-01-06T13:00:00+01:00', 5, 2], ['c-couvert', '2027-03-15T13:00:00+01:00', 73, 3], ['d-pluie', '2027-01-06T15:00:00+01:00', 5, 65, { wind: 40 }], ['e-neige', '2027-01-03T11:00:00+01:00', 2, 73, { temp: -3.4 }], ['f-brouillard', '2027-01-06T10:00:00+01:00', 5, 45], ['g-orage-soir', '2027-06-20T21:20:00+02:00', 170, 95], ['h-soir-clair', '2027-06-20T21:10:00+02:00', 170, 1], ['i-nuit-claire', '2027-01-06T22:00:00+01:00', 5, 0], ['j-nuit-pluie', '2027-01-06T23:00:00+01:00', 5, 63]];
  const shots = list.map(async ([n, t, d, c, o]) => { const p = await mk(t, d, c, o); await p.waitForFunction(() => document.querySelector('#wx').textContent.includes('°')); if (n[0] === 'e') assert.match(await p.textContent('#wx'), /^−3°, neige/); await shot(p, n); await p.context().close(); });
  const flow = (async () => {
    const p = await mk('2027-01-06T12:00:00+01:00', 5, 61, { noplace: true }); assert.equal(p.calls.length, 0, 'aucun appel sans ville'); assert.equal(await p.textContent('#wx'), 'Choisir ma ville');
    await p.click('.meteo'); await p.fill('[name=q]', 'zzz'); await p.click('#sheet .btn'); await p.waitForSelector('text=Aucune ville');
    p.fail = true; await p.click('#sheet .btn'); await p.waitForSelector('text=Recherche impossible'); p.fail = false;
    await p.fill('[name=q]', 'Ville'); await p.click('#sheet .btn'); await p.waitForSelector('[data-act=town]'); await p.clock.runFor(500); await shot(p, 'k-ville'); assert.equal(await p.locator('.towns button b b').count(), 0);
    await p.click('[data-act=town]'); await p.waitForFunction(() => document.querySelector('#wx').textContent === '7°, pluie faible'); assert(p.calls.at(-1).includes('latitude=48.9&longitude=2.4')); assert(await p.locator('.rain').count());
    const n = p.calls.length; await p.clock.runFor(10 * 6e4); assert.equal(p.calls.length, n, 'pas de rappel avant 20 min');
    p.code = 0; await p.clock.runFor(11 * 6e4); await p.waitForFunction(() => document.querySelector('#wx').textContent === '7°, ciel clair'); assert.equal(p.calls.length, n + 1);
    p.fail = true; await p.clock.setSystemTime(new Date('2027-01-06T14:00:00+01:00')); await p.reload(); assert.match(await p.textContent('#wx'), /ciel clair/);
    await p.clock.setSystemTime(new Date('2027-01-06T17:00:00+01:00')); await p.reload(); await p.waitForTimeout(200); assert.match(await p.textContent('#wx'), /^Ville/); const m = p.calls.length; await p.clock.runFor(3e4); assert(p.calls.length - m <= 1, 'pas de boucle en panne');
    await p.click('nav [data-v=me]'); await p.evaluate(() => [...document.querySelectorAll('h2')].find(h => h.textContent.includes('Ciel')).scrollIntoView()); await shot(p, 'l-moi'); await p.click('[data-act=place]'); await p.click('[data-act=noplace]'); assert.equal(await p.evaluate(() => JSON.parse(localStorage['cordee.v1']).place), null);
    assert.equal(await p.evaluate(() => Object.keys(JSON.parse(localStorage['cordee.v1']).days).length), 5);
  })();
  const geo = (async () => { const p = await mk('2027-01-06T12:00:00+01:00', 5, 2, { noplace: true, ctx: { geolocation: { latitude: 43.61234, longitude: 1.44321 }, permissions: ['geolocation'] } }); await p.click('.meteo'); await p.click('[data-act=locate]'); await p.waitForFunction(() => document.querySelector('#wx').textContent.includes('°')); assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage['cordee.v1']).place), { name: 'Ma position', lat: 43.6, lon: 1.4 }); })();
  await Promise.all([...shots, flow, geo]); console.log('V3 OK', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
