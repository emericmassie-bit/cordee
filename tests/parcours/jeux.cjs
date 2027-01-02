// Mini-jeux : chaque jeu gagné, perdu deux fois, quitté ; bouchon, tenue, réglage, petit écran.
const SHOTS = process.env.SHOTS || require('os').tmpdir(), O = SHOTS + '/jeu-';
const { chromium, devices } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [], L = await import('../../logic.js'), J = await import('../../jeux.js');
  // Ouvre l'app le soir d'un jour dont le jeu est celui demandé ; won : victoires déjà acquises.
  const mk = async (game, { calm = false, won = 0, w = 390, h = 844, valid = true, dark } = {}) => {
    let n = won + 1; while (L.gameOf(L.addDays('2027-01-01', n - 1), calm) !== game) n++;
    const days = {}; for (let i = 0; i < n; i++) days[L.addDays('2027-01-01', i)] = { s: 'ok', game: i < won ? 'won' : 2 };
    const k = L.addDays('2027-01-01', n - 1); if (valid) delete days[k].game; else delete days[k];
    const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: h }, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', reducedMotion: calm ? 'reduce' : 'no-preference', colorScheme: dark ? 'dark' : 'light' }), p = await c.newPage();
    p.setDefaultTimeout(4000); p.on('pageerror', e => errs.push(`${game} : ${e.stack}`));
    await p.clock.install({ time: new Date(k + 'T21:30:00+01:00') });
    await p.addInitScript(s => { localStorage['cordee.v1'] ||= s; }, JSON.stringify({ v: 1, ready: true, start: '2027-01-01', perDay: 2, price: 3, goals: [{ from: '2027-01-01', days: 3, cap: 10 }], kept: [], review: '2099-12', days, items: [], urges: [] }));
    await p.goto('http://localhost:8123/'); await p.clock.pauseAt(new Date(k + 'T21:30:02+01:00'));
    p.calm = calm; p.k = k; p.state = () => p.evaluate(() => JSON.parse(localStorage['cordee.v1'])); p.game = async () => (await p.state()).days[k].game;
    p.shot = async s => { await p.waitForTimeout(250); await p.screenshot({ path: `${O}${s}.png` }); };
    p.run = ms => p.clock.runFor(ms);
    return p;
  };
  const over = p => p.locator('.play').count().then(n => !n);
  const fits = async (p, t) => assert(await p.evaluate(() => { const d = document.querySelector('#full'); return d.scrollHeight <= d.clientHeight + 1 && ![...d.querySelectorAll('button')].some(x => { const r = x.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.right > innerWidth + 1; }); }), `déborde : ${t}`);
  const BOT = {
    async tri(p, win) {
      const a = await p.locator('.arena').boundingBox(), bx = () => p.evaluate(() => +document.querySelector('.bac').style.transform.match(/\(([-\d.]+)/)[1]);
      await p.run(50);
      for (let i = 0; i < 12 && !await over(p); i++) {
        const x0 = await bx(); await p.run(60); const x1 = await bx(), v = p.calm ? 0 : (x1 - x0) / 60;
        const aim = win ? x1 + v * 590 : (x1 > 0 ? -1 : 1) * (a.width / 2 - 8), max = a.width / 2 - 6;
        await p.mouse.click(a.x + a.width / 2 + Math.max(-max, Math.min(max, aim)), a.y + a.height * .6); await p.run(300);
        if (i === 1) await p.shot(`tri-${a.width > 300 ? 'grand' : 'petit'}-vol`);
        await p.run(1000);
      }
    },
    async verres(p, win) {
      for (let i = 0; i < 12 && !await over(p); i++) {
        const t = await p.textContent('.verre b'), alc = J.DRINKS.find(d => d[0] === t)[1], keep = win ? !alc : !!alc;
        if (i % 2) await p.click(`[data-k="${keep ? 1 : 0}"]`);
        else { const r = await p.locator('.verre').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + (keep ? 80 : -80), y); await p.mouse.up(); }
        await p.run(win ? 1000 : 1800);
      }
    },
    async repartie(p, win) {
      for (let i = 0; i < 3 && !await over(p); i++) { await p.click(win ? '[data-best]' : '.repliques button:not([data-best])'); if (!i) await p.shot(win ? 'repartie-ok' : 'repartie-non'); await p.click('.suite button'); await p.run(500); }
    },
    async tape(p, win) {
      for (let i = 0; i < 300 && !await over(p); i++) {
        const q = p.locator(`.sort[aria-label$="${win ? 'bouteille' : 'marmotte'}"]`);
        if (await q.count()) await q.first().dispatchEvent('pointerdown');
        await p.run(120);
      }
    },
  };
  const win = async (g, o = {}) => {
    const p = await mk(g, o), tag = `${g}-${o.w || 390}`; if (!o.w && !o.calm) await p.shot(`${tag}-accueil`);
    await p.click('.note[data-act=game]'); await p.shot(`${tag}-regle`); await fits(p, tag + ' règle'); await p.click('[data-act=gamego]'); assert.equal(await p.game(), 1);
    await p.run(900); await p.shot(tag); await fits(p, tag); assert.equal(await p.evaluate(() => { const c = e => getComputedStyle(e).backgroundColor; return c(document.documentElement) + ' ' + c(document.querySelector('.party')); }), 'rgb(52, 41, 111) rgb(52, 41, 111)', 'bande du bas iPhone : même couleur que le jeu');
    await BOT[g](p, true); await p.run(500); assert.equal(await p.game(), 'won', `${tag} gagné`); await p.shot(`${tag}-gagne`); return p;
  };
  const lose = async g => {
    const p = await mk(g); await p.click('.note[data-act=game]');
    for (const n of [1, 2]) { await p.click('[data-act=gamego]'); await BOT[g](p, false); await p.run(500); assert.equal(await p.game(), n, `${g} perdu ${n}`); assert(await over(p), g); await p.shot(`${g}-perdu${n}`); }
    await p.click('[data-act=closefull]'); assert.equal(await p.locator('[data-act=game]').count(), 0); assert.equal((await p.state()).days[p.k].s, 'ok', 'la journée reste gagnée'); await p.context().close();
  };
  const wear = async () => { // première tenue, portée, puis retirée
    const p = await win('tri'); assert.match(await p.textContent('.party h2'), /Pompon géant/); await p.click('[data-act=wearnew]'); assert.equal((await p.state()).outfit, 'pompon'); await p.shot('pompon-accueil');
    await p.click('nav [data-v=win]'); assert.equal(await p.locator('.robes :disabled').count(), 7); await p.locator('.robes').scrollIntoViewIfNeeded(); await p.shot('tenues'); await p.click('.robes button >> nth=0'); assert.equal((await p.state()).outfit, null);
    const q = await mk('tri', { won: 36 }); await q.click('nav [data-v=win]'); await q.locator('.robes').scrollIntoViewIfNeeded(); await q.shot('tenues-toutes');
    for (const [i, id] of L.OUTFITS.map(o => o.id).entries()) { await q.click(`[data-act=wear][data-v=${id}]`); if (i % 2) { await q.click('nav [data-v=home]'); await q.shot(`porte-${id}`); await q.click('nav [data-v=win]'); } }
  };
  const misc = async () => {
    const p = await mk('tape'); await p.click('.note[data-act=game]'); await p.click('[data-act=gamego]'); await p.run(1000); await p.click('.play [data-act=closefull]'); await p.run(40000); assert.equal(await p.game(), 1, 'quitter coûte un essai'); assert(!await p.locator('#full[open]').count());
    await p.click('.note[data-act=game]'); assert.match(await p.textContent('.party .tag'), /Dernier/); await p.click('[data-act=gamego]'); await p.run(28000); assert.equal(await p.game(), 2, 'temps écoulé'); await p.click('[data-act=closefull]');
    const q = await mk('verres'); await q.click('nav [data-v=me]'); await q.click('[data-act=fun]'); await q.click('nav [data-v=home]'); assert.equal(await q.locator('[data-act=game]').count(), 0, 'masqué');
    // depuis l'écran de victoire
    const r = await mk('repartie', { valid: false }); const h = await r.locator('#hold').boundingBox(); await r.mouse.move(h.x + 90, h.y + 30); await r.mouse.down(); await r.run(870); await r.mouse.up(); await r.run(7000); await r.shot('victoire'); await r.click('.party [data-act=game]'); await r.click('[data-act=gamego]'); assert.equal(await r.locator('.repliques button').count(), 3);
    // clavier
    const s = await mk('verres'); await s.click('.note[data-act=game]'); await s.click('[data-act=gamego]'); const t = await s.textContent('.verre b'); await s.keyboard.press(J.DRINKS.find(d => d[0] === t)[1] ? 'ArrowLeft' : 'ArrowRight'); assert.match(await s.textContent('.score'), /^1 /);
  };
  const S = { w: 320, h: 568, dark: true };
  const tasks = [wear, misc, () => win('verres'), () => win('repartie'), () => win('tape'), ...['tri', 'verres', 'repartie', 'tape'].flatMap(g => [() => lose(g), () => win(g, S)]), ...['tri', 'verres', 'repartie'].map(g => () => win(g, { calm: true, w: 375, h: 667 }))];
  await Promise.all([0, 1, 2, 3].map(async () => { for (let t; (t = tasks.shift());) await t(); }));
  assert.deepEqual(errs, []); console.log('Jeux OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
