// Semaine réussie, jour avec deux verres, sommet, bilan du mois, changement d'objectif ; petit et grand iPhone, Android, clair et sombre.
const SHOTS = process.env.SHOTS || require('os').tmpdir(), O = SHOTS + '/obj-';
const { chromium, devices } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [], L = await import('../../logic.js');
  const SIZES = { petit: [{ ...devices['iPhone 13'], viewport: { width: 320, height: 568 }, colorScheme: 'dark' }], grand: [{ ...devices['iPhone 13'], viewport: { width: 430, height: 932 } }], android: [{ ...devices['Pixel 7'], colorScheme: 'dark' }], iphone: [{ ...devices['iPhone 13'], viewport: { width: 390, height: 844 } }] };
  // marks : un caractère par jour depuis start. o : sans alcool, 1 à 9 : verres, . : vide
  const mk = async (size, time, start, marks, more = {}) => {
    const c = await b.newContext({ ...SIZES[size][0], locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(4000); p.on('pageerror', e => errs.push(`${size} : ${e.stack}`));
    const days = {}; [...marks].forEach((m, i) => { if (m !== '.') days[L.addDays(start, i)] = m === 'o' ? { s: 'ok' } : { s: 'slip', n: +m }; });
    await p.clock.install({ time: new Date(time) });
    await p.addInitScript(s => { localStorage['cordee.v1'] ||= s; }, JSON.stringify({ v: 1, ready: true, start, perDay: 2, price: 3, days, items: [], urges: [], goals: [{ from: start, days: 3, cap: 10 }], kept: [], review: null, ...more }));
    await p.goto('http://localhost:8123/');
    p.state = () => p.evaluate(() => JSON.parse(localStorage['cordee.v1']));
    p.shot = async n => { await p.waitForTimeout(200); await p.screenshot({ path: `${O}${size}-${n}.png` });
      const w = await p.evaluate(() => [...document.querySelectorAll('#view *, dialog[open] *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('svg')).map(e => e.className + e.textContent.slice(0, 30))); if (w.length) errs.push(`${size} ${n} déborde : ${w[0]}`); };
    p.hold = async () => { const r = await p.locator('#hold').boundingBox(); await p.mouse.move(r.x + 60, r.y + 30); await p.mouse.down(); await p.clock.runFor(900); await p.mouse.up(); await p.clock.runFor(300); };
    return p;
  };
  const num = p => p.textContent('.count strong');
  const all = async size => {
    // Semaine réussie : troisième jour sans alcool, coffre. Lundi 1er février 2027.
    let p = await mk(size, '2027-02-05T21:30:00+01:00', '2027-02-01', 'o2o4'); assert.equal(await num(p), '2'); assert.match(await p.textContent('.verres'), /6 verres notés, plafond 10/); await p.shot('1-semaine');
    await p.hold(); assert.equal(await p.textContent('.big'), '3'); assert.match(await p.textContent('.gains'), /Semaine tenue3 sur 3.*Coffre gagné/); await p.shot('2-semaine-tenue'); await p.click('.party [data-act=closefull]');
    // Deux verres le lendemain, corrigés en cinq dans la soirée : au-delà du plafond, rien ne baisse.
    await p.clock.setSystemTime(new Date('2027-02-06T19:00:00+01:00')); await p.reload(); const lvl = () => p.textContent('.lvl'), alt = () => p.textContent('.alt'), a = [await lvl(), await alt(), await num(p)];
    await p.click('[data-act=slip]'); await p.click('.step [data-v="1"]'); await p.shot('3-verres'); await p.click('#sheet .btn'); assert.equal((await p.state()).days['2027-02-06'].n, 2);
    assert.match(await p.textContent('.card'), /C’est noté : 2 verres.*8 verres cette semaine. Il en reste 2/s); await p.shot('4-deux-verres');
    await p.click('.state [data-act=slip]'); for (let i = 0; i < 3; i++) await p.click('.step [data-v="1"]'); await p.click('#sheet .btn'); assert.match(await p.textContent('.card'), /11 verres cette semaine, pour un plafond de 10. Tu ne perds rien/); assert.deepEqual([await lvl(), await alt(), await num(p)], a, 'rien ne baisse');
    assert.doesNotMatch(await p.textContent('body'), /écart/i);
    await p.click('nav [data-v=log]'); assert.match(await p.textContent('.cal [data-v="2027-02-06"]'), /5 v/); await p.shot('5-carnet'); await p.click('.cal [data-v="2027-02-06"]'); assert(await p.locator('#sheet .step').isVisible()); await p.shot('6-jour'); await p.click('#sheet [data-act=clear]'); assert.equal((await p.state()).days['2027-02-06'], undefined);
    await p.context().close();
    // Lundi : tout repart à neuf, et le bonus de la semaine finie est annoncé.
    p = await mk(size, '2027-02-08T12:00:00+01:00', '2027-02-01', 'o2o2o22'); assert.equal(await num(p), '0'); assert.match(await p.textContent('.card'), /Semaine dernière : objectif tenu, plafond respecté, \+100 XP/); await p.shot('7-lundi'); await p.context().close();
    // Semaine manquée : aucun commentaire.
    p = await mk(size, '2027-02-08T12:00:00+01:00', '2027-02-01', 'o555555'); assert.doesNotMatch(await p.textContent('.card'), /Semaine dernière/); await p.context().close();
    // Sommet, dans le désordre : 12 jours en février.
    p = await mk(size, '2027-02-20T21:30:00+01:00', '2027-02-01', 'oo1ooo2oo3o1o4o21o2'); await p.shot('8-avant-sommet'); await p.hold(); assert.match(await p.textContent('.gains'), /Grand BallonSommet/); await p.shot('9-sommet'); await p.click('.party [data-act=closefull]'); assert.match(await p.textContent('.alt'), /1\D424 m, sommet atteint/); await p.shot('10-accueil-sommet');
    await p.click('nav [data-v=win]'); assert.match(await p.textContent('.peaks'), /Grand Ballon1\D424 mSommet atteint/); await p.shot('11-trophees'); await p.context().close();
    // Bilan : jour oublié d'abord, puis le mois. Hausse choisie sur un mois vierge : dès le 1er.
    const jan = 'o2oo3o24oo1o5oo31o2o4o23o2o1o3.', feb = 'o3oo2o24oo1o3oo31o2o42o3o2o';
    p = await mk(size, '2027-02-01T10:00:00+01:00', '2027-01-01', jan); await p.click('#sheet .s'); await p.shot('12-a-confirmer'); await p.click('#sheet .btn'); await p.waitForSelector('.bilan'); assert.match(await p.textContent('.bilan'), /Ton mois de janvier.*Ballon d’Alsace/s); await p.shot('13-bilan');
    await p.click('[data-act=choose][data-v="1"]'); assert.match(await p.textContent('#sheet'), /4 jours sans alcool par semaine. Il vaut dès maintenant/); await p.click('#sheet .btn'); let s = await p.state(); assert.deepEqual([s.review, s.goals.at(-1)], ['2027-01', { from: '2027-02-01', days: 4, cap: 10 }]);
    assert.match(await p.textContent('.count'), /sur 4 jours/); await p.reload(); assert.equal(await p.locator('.bilan').count(), 0, 'une seule fois'); await p.context().close();
    // Deuxième bilan, avec comparaison ; fermé sans choisir, il reste à portée de main.
    p = await mk(size, '2027-03-01T10:00:00+01:00', '2027-01-01', jan.replace('.', 'o') + feb + 'o', { review: '2027-01' }); await p.waitForSelector('.bilan'); assert.match(await p.textContent('.bilan'), /janvier : \d+/); await p.shot('14-bilan-comparaison'); await p.keyboard.press('Escape'); await p.click('[data-act=review]'); await p.click('[data-act=choose][data-v="0"]'); assert.equal((await p.state()).goals.length, 1); assert.equal(await p.locator('[data-act=review]').count(), 0); await p.context().close();
    // Changement d'objectif dans « Moi » : la hausse attend, la baisse non.
    p = await mk(size, '2027-02-10T12:00:00+01:00', '2027-02-01', 'o2o2o22oo'); await p.click('nav [data-v=me]'); const f = '[data-form=goals] ', plus = f + '.step:has([name=days]) [data-v="1"]', moins = f + '.step:has([name=days]) [data-v="-1"]';
    await p.click(plus); await p.click(plus); await p.locator(f + '.btn').click(); assert.match(await p.textContent('#sheet'), /5 jours.*plus exigeant commence lundi pour la semaine, et le 1er mars pour la montagne/); await p.click('#sheet .btn'); await p.evaluate(() => [...document.querySelectorAll('h2')].find(h => h.textContent === 'Mes objectifs').scrollIntoView()); await p.shot('15-objectifs');
    await p.click('nav [data-v=home]'); assert.match(await p.textContent('.count'), /sur 3 jours/); await p.click('nav [data-v=me]'); for (let i = 0; i < 3; i++) await p.click(moins); await p.locator(f + '.btn').click(); assert.match(await p.textContent('#sheet'), /2 jours.*valable dès maintenant/); await p.click('#sheet .btn'); await p.click('nav [data-v=home]'); assert.match(await p.textContent('.count'), /sur 2 jours/);
    for (let i = 0; i < 9; i++) { await p.click('nav [data-v=me]'); await p.click(moins); } assert.equal(await p.inputValue(f + '[name=days]'), '1', 'jamais sous 1'); await p.click('nav [data-v=home]'); await p.context().close();
  };
  await Promise.all(Object.keys(SIZES).map(all));
  assert.deepEqual(errs, []); console.log('Objectifs OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
