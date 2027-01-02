// Guide du défi du jour : les 21 défis, recettes, minuteur, outils, reprise, annulation, place à l'écran.
const SHOTS = process.env.SHOTS || require('os').tmpdir(), O = SHOTS + '/defi-';
const { chromium, devices } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [];
  const iso = n => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
  const mk = async (n, opt = {}, state = {}) => {
    const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', ...opt }), p = await c.newPage(); p.setDefaultTimeout(4000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.clock.install({ time: new Date(`${iso(n)}T12:00:00+01:00`) });
    await p.addInitScript(s => { if (!localStorage['cordee.v1']) localStorage['cordee.v1'] = s; }, JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 3.5, goals: [{ from: '2027-01-01', days: 3, cap: 10 }], kept: [], review: '2099-12', days: Object.fromEntries(Array.from({ length: n }, (_, i) => [iso(i), { s: 'ok' }])), items: [], urges: [], reasons: ['Mieux dormir', '<b>x</b>'], ...state }));
    await p.goto('http://localhost:8123/'); return p;
  };
  const open = p => p.click('[data-act=quest]'), next = p => p.click('.nav2 .sun'), h = p => p.textContent('.defi h2');
  const saved = (p, n) => p.evaluate(k => JSON.parse(localStorage['cordee.v1']).days[k], iso(n));
  const L = await import('../../logic.js'), dayOf = id => Array.from({ length: 21 }, (_, i) => i).find(i => L.questId(iso(i)) === id);
  // Tous les défis, toutes les étapes : rien ne déborde, le bouton principal reste atteignable.
  // ATTENTE=600 (ms) laisse avancer les animations avant chaque capture.
  const all = async (w, hgt, scheme) => {
    const p = await mk(0, { viewport: { width: w, height: hgt }, colorScheme: scheme });
    for (let id = 0; id < 21; id++) {
      await p.evaluate(([s, t]) => { localStorage['cordee.v1'] = s; localStorage['cordee.message'] = t; }, [JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 3.5, goals: [{ from: '2027-01-01', days: 3, cap: 10 }], kept: [], review: '2099-12', days: {}, items: [], urges: [], reasons: ['Mieux dormir'] }), iso(dayOf(id))]);
      await p.clock.setSystemTime(new Date(`${iso(dayOf(id))}T12:00:00+01:00`)); await p.reload(); await p.keyboard.press('Escape'); await open(p);
      const kinds = [1, 11].includes(id) ? (id === 1 ? 6 : 1) : id === 6 ? 3 : 1;
      for (let r = 0; r < kinds; r++) {
        for (let i = 0; ; i++) {
          const o = await p.evaluate(() => { const d = document.querySelector('#full'), v = [...d.querySelectorAll('.defi *')].filter(e => !e.closest('svg') && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).length; return [v, d.scrollHeight - d.clientHeight, document.querySelector('.nav2 .sun').dataset.act]; });
          if (o[0]) errs.push(`${w} défi ${id} étape ${i} : débord`); if (hgt > 800 && o[1] > 1) errs.push(`${w} défi ${id} étape ${i} : défile de ${o[1]}`);
          if (w === 390 && process.env.ATTENTE) await p.waitForTimeout(+process.env.ATTENTE); await p.screenshot({ path: `${O}${w}-${String(id).padStart(2, 0)}-${r}-${i}.png` });
          if (o[2] === 'gdone') { while (await p.locator('[data-v="-1"].alt2').count()) await p.click('.nav2 .alt2'); break; }
          await next(p);
        }
        if (r < kinds - 1) await p.click('[data-act=gother]');
      }
    }
    await p.context().close();
  };
  const flow = async () => {
    // Recette : ouvrir ne valide pas, minuteur juste, reprise après fermeture de l'app, puis validation et annulation.
    const n = dayOf(1), p = await mk(n); await open(p); assert(!(await saved(p, n))?.quest, 'ouvrir ne valide pas'); assert(await p.locator('.defi li').count() >= 4);
    const names = new Set(); for (let i = 0; i < 6; i++) { names.add(await h(p)); await p.click('[data-act=gother]'); } assert.equal(names.size, 6);
    while (!/Pomme/.test(await h(p))) await p.click('[data-act=gother]');
    for (let i = 0; i < 3; i++) await next(p);
    assert.match(await p.textContent('.minute'), /Lancer 5 minutes/); await p.click('.minute'); await p.clock.runFor(61000); assert.match(await p.textContent('.minute'), /^(3:5\d|4:00)$/);
    await p.reload(); await open(p); assert.match(await h(p), /Chauffe/, 'reprise'); assert.match(await p.textContent('.minute'), /^(3:5\d|4:00)$/, 'minuteur repris'); await p.clock.runFor(241000); assert.match(await p.textContent('.minute'), /fini/);
    await next(p); await next(p); await p.click('[data-act=gdone]'); assert((await saved(p, n)).quest); assert(!(await p.locator('#full').evaluate(e => e.open))); assert.match(await p.textContent('.tile.done'), /Défi relevé/);
    await open(p); await p.click('[data-act=gundo]'); assert(!(await saved(p, n))?.quest, 'annulé'); await open(p); await p.click('text=C’est déjà fait'); assert((await saved(p, n)).quest, 'raccourci');
    await p.context().close();
  };
  const tools = async () => {
    let n = dayOf(3), p = await mk(n, {}, { days: { [iso(n)]: { note: 'Avant' } } }); await p.keyboard.press('Escape'); await open(p); await next(p); await p.fill('textarea', 'Le <i>soleil</i>'); await p.click('.nav2 .alt2'); await next(p); assert.equal(await p.inputValue('textarea'), 'Le <i>soleil</i>'); await p.click('[data-act=gdone]'); assert.equal((await saved(p, n)).note, 'Avant\nLe <i>soleil</i>');
    await p.click('[data-act=slip]'); await p.click('#sheet .btn'); { const d = await saved(p, n); assert.equal(d.note, 'Avant\nLe <i>soleil</i>', 'la note survit à un jour avec alcool'); assert(d.quest && d.n === 1); } await p.context().close();
    n = dayOf(17); p = await mk(n); await open(p); await p.click('text=Soirée'); await next(p); await p.click('text=Partir plus tôt'); await next(p); assert.equal(await p.textContent('.fort'), 'Soirée : partir plus tôt'); await p.click('[data-act=gdone]'); assert.match((await saved(p, n)).note, /Soirée : partir plus tôt/); await p.context().close();
    n = dayOf(4); p = await mk(n); await open(p); await p.fill('[name=bed]', '00:10'); assert.match(await p.textContent('#bed'), /23 h 40/); await p.context().close();
    n = dayOf(14); p = await mk(n); await open(p); assert.match(await p.textContent('.fort'), /7,00/); await p.context().close();
    n = dayOf(15); p = await mk(n); await p.evaluate(() => { navigator.share = async d => { window.sent = d.text; }; }); await open(p); await next(p); await p.click('.envois button'); assert.match(await p.evaluate(() => window.sent), n > 1 ? new RegExp(`${n} jours`) : /boire moins/); await p.context().close();
    n = dayOf(12); p = await mk(n); await open(p); await next(p); await p.clock.runFor(21000); assert.match(await p.textContent('#gn'), /3 sur 10/); await p.clock.runFor(80000); assert.match(await p.textContent('#gn'), /fait/); await p.context().close();
    n = dayOf(20); p = await mk(n); await open(p); assert.equal(await p.locator('.defi .chip b').count(), 0, 'html injecté'); await p.click('[data-act=reasons]'); await p.click('#sheet >> text=Mes proches'); await p.click('#sheet .btn'); assert.match(await p.textContent('.defi .chips'), /Mes proches/); await p.context().close();
    // Passage de minuit pendant le guide : le défi compte pour son jour.
    n = dayOf(0); p = await mk(n); await open(p); await p.clock.setSystemTime(new Date(`${iso(n + 1)}T00:05:00+01:00`)); await p.clock.runFor(1500); await p.click('[data-act=gdone]'); assert((await saved(p, n)).quest); assert(!(await saved(p, n + 1))?.quest); await p.context().close();
    p = await mk(dayOf(1), { reducedMotion: 'reduce' }); await open(p); await next(p); await p.screenshot({ path: O + 'calme.png' }); await p.context().close();
  };
  await Promise.all([all(390, 844, 'light'), all(320, 568, 'dark'), flow(), tools()]);
  assert.deepEqual(errs, []); console.log('Défis OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
