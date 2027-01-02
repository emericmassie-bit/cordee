// Parcours complet : installation, journées, carnet, trophées, réglages, sauvegarde, hors ligne.
const SHOTS = process.env.SHOTS || require('os').tmpdir();
const { chromium, devices } = require('playwright'); const assert = require('assert'), fs = require('fs');
const O = SHOTS + '/a-', U = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', timezoneId: 'Europe/Paris', acceptDownloads: true });
  const p = await c.newPage(); p.setDefaultTimeout(4000); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.clock.install({ time: new Date('2027-01-01T21:30:00+01:00') });
  const shot = async n => { await p.clock.runFor(4000); await p.waitForTimeout(120); await p.screenshot({ path: O + n + '.png' }); };
  const click = s => p.locator(s).first().click();
  const hold = async () => { const r = await p.locator('#hold').boundingBox(); await p.mouse.move(r.x + 90, r.y + 30); await p.mouse.down(); await p.clock.runFor(900); await p.mouse.up(); await p.clock.runFor(6500); };
  await p.goto(U); await shot('01-install'); await click('[data-act=intro]'); await shot('02-habits');
  await p.fill('[name=price]', '3,5'); await p.click('form .btn'); await shot('02b-objectifs'); await p.click('form .btn'); await p.click('text=Mieux dormir'); await p.fill('[name=other]', '<b>Test</b>'); await shot('03-reasons'); await p.click('form .btn');
  await shot('04-home');
  // appui trop court
  { const r = await p.locator('#hold').boundingBox(); await p.mouse.move(r.x + 9, r.y + 30); await p.mouse.down(); await p.clock.runFor(300); await p.mouse.up(); await p.clock.runFor(1500); assert(await p.locator('#hold').count()); }
  await hold(); await p.waitForSelector('.party'); await p.clock.runFor(350); await p.screenshot({ path: O + '05-party.png' }); await click('[data-act=closefull]'); await click('[data-act=quest]'); await click('[data-act=gdone]'); await shot('06-done');
  const day = async d => { await p.clock.setSystemTime(new Date(d)); await p.reload(); };
  // trois jours oubliés
  await day('2027-01-05T21:30:00+01:00'); await p.waitForSelector('#sheet[open]'); await shot('07-pending');
  await click('[data-act=allok]'); await p.clock.runFor(6500); await p.waitForSelector('.party'); assert.equal(await p.textContent('.big'), '1', 'lundi seulement : les autres jours sont de la semaine d’avant'); await click('[data-act=closefull]');
  await hold(); await click('[data-act=closefull]');
  await day('2027-01-07T22:30:00+01:00'); await p.click('#sheet .seg label'); await p.click('#sheet .btn'); await p.clock.runFor(6500); await shot('08-week'); await click('.party [data-act=chest]'); await shot('09-chest'); await click('.party [data-act=chest]'); await click('[data-act=closefull]'); await hold(); await click('[data-act=closefull]'); await shot('10-night');
  await day('2027-01-08T08:30:00+01:00'); await click('[data-act=wave]'); await shot('11-wave'); await click('[data-act=waved]'); await shot('12-waved'); await click('[data-act=closefull]');
  await click('[data-act=slip]'); await click('.step [data-v="1"]'); await shot('13-slip'); await p.click('#sheet .btn'); assert.equal(await p.textContent('.count strong'), '4', 'un verre ne retire aucun jour'); await shot('14-afterslip');
  await click('[data-v=log]'); await shot('15-log'); await click('.cal [data-v="2027-01-08"]'); await shot('16-day'); await p.keyboard.press('Escape');
  await click('nav [data-v=win]'); await p.clock.runFor(500); await p.evaluate(() => 0); await shot('17-win'); await p.evaluate(() => { document.querySelector('#view').scrollTop = 1250; }); await shot('18-win2');
  await click('nav [data-v=me]'); await shot('19-me'); assert(!(await p.locator('.chip b').count()), 'html injecté');
  // export, effacement, import
  await p.evaluate(() => { navigator.canShare = undefined; });
  const [dl] = await Promise.all([p.waitForEvent('download'), click('[data-act=export]')]); await dl.saveAs(O + 'x.json');
  const before = await p.evaluate(() => localStorage['cordee.v1']);
  await click('[data-act=wipe]'); await click('[data-act=dowipe]'); assert(await p.locator('.intro').count());
  await click('[data-act=intro]'); await p.click('form .btn'); await p.click('form .btn'); await p.click('form .btn'); await p.keyboard.press('Escape'); await click('nav [data-v=me]');
  fs.writeFileSync(O + 'bad.json', '{oops'); await p.setInputFiles('#file', O + 'bad.json'); await p.waitForSelector('text=Fichier non reconnu'); await click('#sheet [data-act=close]');
  await p.setInputFiles('#file', O + 'x.json'); await click('[data-act=doimport]'); assert.equal(await p.evaluate(() => localStorage['cordee.v1']), before);
  // hors ligne
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500); await c.setOffline(true); await p.reload(); await p.waitForSelector('.hero'); await c.setOffline(false);
  // minuit, app ouverte
  await p.clock.setSystemTime(new Date('2027-01-08T23:59:50+01:00')); await p.reload(); await p.clock.setSystemTime(new Date('2027-01-09T00:00:10+01:00')); await p.clock.runFor(31000); assert(await p.locator('#locked').count(), 'minuit');
  // les cinq décors, le sommet, puis plusieurs mois
  for (const [n, d, h] of [[1, '2027-01-02', 12], [4, '2027-01-05', 12], [7, '2027-01-08', 9], [9, '2027-01-10', 15], [12, '2027-01-13', 18], [13, '2027-01-14', 12], [365, '2027-12-31', 12]]) {
    await p.clock.setSystemTime(new Date(`${d}T${String(h).padStart(2, 0)}:30:00`)); 
    await p.evaluate(n => { const o = {}; for (let i = 0; i < n; i++) { const t = new Date(2027, 0, 1 + i, 12); o[`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, 0)}-${String(t.getDate()).padStart(2, 0)}`] = { s: 'ok' }; } localStorage['cordee.v1'] = JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 3, goals: [{ from: '2027-01-01', days: 3, cap: 10 }], kept: [], review: '2099-12', days: o, items: [] }); }, n);
    await p.reload(); await p.keyboard.press('Escape'); await shot('z' + n);
  }
  await p.setViewportSize({ width: 320, height: 568 }); await p.emulateMedia({ colorScheme: 'dark' }); await shot('small-dark');
  for (const t of ['home', 'log', 'win', 'me']) { await click(`nav [data-v=${t}]`); const w = await p.evaluate(() => [...document.querySelectorAll('#view *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('svg')).map(e => e.tagName + '.' + e.className + e.textContent.slice(0, 30))); if (w.length) console.log('DÉBORD', t, w.slice(0, 6)); }
  await shot('small-me'); await p.emulateMedia({ colorScheme: 'light' }); await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { const s = JSON.parse(localStorage['cordee.v1']); s.days = Object.fromEntries(Object.entries(s.days).slice(0, 5)); s.items = []; localStorage['cordee.v1'] = JSON.stringify(s); }); await p.clock.setSystemTime(new Date('2027-01-06T14:00:00+01:00')); await p.reload(); await shot('tall');
  console.log('OK', errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
