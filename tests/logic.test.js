import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';
import * as M from '../ciel.js';
import { BOULETS, bouletOf, lineOf, shapeOf } from '../boulets.js';
import { INFO, DRINKS, CLICHES } from '../jeux.js';
import { zoneOf } from '../scene.js';
import { GUIDES, DRINKS as RECETTES, DISHES, guideOf, drawStep } from '../defis.js';
import { MESSAGES, SOURCES, messageOf } from '../messages.js';

const make = (start, marks, extra = {}) => {
  const st = { ...L.newState(start), start, ...extra };
  [...marks].forEach((c, i) => { if (c !== '.') st.days[L.addDays(start, i)] = { s: c === 'o' ? 'ok' : 'slip' }; });
  return st;
};
const end = (start, marks) => L.addDays(start, marks.length - 1);
const run = (start, marks, extra) => L.compute(make(start, marks, extra), end(start, marks));

test('premier jour', () => {
  const a = L.compute(make('2027-01-01', ''), '2027-01-01');
  assert.deepEqual([a.streak, a.total, a.pending.length, a.level], [0, 0, 0, 1]);
  const b = run('2027-01-01', 'o');
  assert.deepEqual([b.streak, b.xp, b.level, b.badges], [1, 150, 2, ['t1']]);
});
test('un oubli ne casse pas la série, un écart oui', () => {
  const a = run('2027-01-01', 'oo.oo');
  assert.equal(a.streak, 4); assert.deepEqual(a.pending, ['2027-01-03']);
  const b = run('2027-01-01', 'oooxo');
  assert.deepEqual([b.streak, b.best, b.total, b.slips, b.comebacks], [1, 3, 4, 1, 1]);
});
test('un écart garde niveau, badges et altitude', () => {
  const a = run('2027-01-01', 'ooooooo'), b = run('2027-01-01', 'ooooooox');
  for (const k of ['xp', 'level', 'badges', 'altitude', 'total', 'best', 'chests']) assert.deepEqual(a[k], b[k], k);
  assert.equal(b.streak, 0);
});
test('corriger le passé recalcule tout', () => {
  const st = make('2027-01-01', 'ooxoo');
  st.days['2027-01-03'].s = 'ok';
  assert.equal(L.compute(st, '2027-01-05').streak, 5);
});
test('dates : bissextile, changement d’heure, minuit', () => {
  assert.equal(L.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(L.addDays('2027-03-27', 1), '2027-03-28');
  assert.equal(L.addDays('2027-03-28', 1), '2027-03-29');
  assert.equal(L.addDays('2027-10-31', 1), '2027-11-01');
  assert.equal(L.key(new Date(2027, 0, 1, 23, 59, 59)), '2027-01-01');
  assert.equal(L.key(new Date(2027, 0, 2, 0, 0, 1)), '2027-01-02');
  assert.equal(L.isKey('2027-02-30'), false);
  assert.equal(run('2027-01-01', 'o'.repeat(365)).total, 365);
});
test('paliers et coffres', () => {
  assert.equal(run('2027-01-01', 'oo').xp, 200 + 100 - 50);
  assert.equal(run('2027-01-04', 'ooo').xp, 300 + 50 + 2 * 50);
  assert.equal(run('2027-01-01', 'o'.repeat(6)).chests, 0);
  assert.equal(run('2027-01-01', 'o'.repeat(14)).chests, 2);
  assert.equal(run('2027-01-01', 'o'.repeat(14), { items: ['sapin:or'] }).chests, 1);
});
test('le palier d’une série n’est payé qu’une fois', () => {
  const a = run('2027-01-04', 'ooo'), b = run('2027-01-04', 'oooxooo');
  assert.equal(b.xp - a.xp, 3 * 100 + 2 * 50); // 3 jours + badges « Repartir » et « Week-end clair »
});
test('ascension : départ, sommet, toujours croissante', () => {
  assert.equal(L.altitude(0), L.BASE); assert.equal(L.altitude(365), L.SUMMIT); assert.equal(L.altitude(900), L.SUMMIT);
  for (let n = 1; n <= 365; n++) assert.ok(L.altitude(n) > L.altitude(n - 1));
  const s = run('2027-01-01', 'o'.repeat(365));
  assert.equal(s.next, null); assert.equal(s.waypoint.name, 'Mont Blanc');
});
test('week-ends et envies plafonnées', () => {
  assert.equal(run('2027-01-01', 'ooo').weekends, 1);
  assert.equal(run('2027-01-03', 'o').weekends, 0);
  const u = Array(10).fill('2027-01-01');
  const a = run('2027-01-01', 'o', { urges: u });
  assert.equal(a.urges, 10); assert.equal(a.xp, 100 + 3 * 40 + 3 * 50);
});
test('52 objets uniques puis plus rien', () => {
  const o = [];
  for (let i = 0; i < 52; i++) o.push(L.drawItem(o));
  assert.equal(new Set(o).size, 52); assert.equal(L.drawItem(o), null);
});
test('les défis ne se répètent pas sur 21 jours', () => {
  const q = Array.from({ length: 21 }, (_, i) => L.questOf(L.addDays('2027-01-01', i)));
  assert.equal(new Set(q).size, 21);
});
test('chaque défi a son guide, au bon rang, avec un dessin par étape', () => {
  assert.equal(GUIDES.length, L.QUESTS.length);
  L.QUESTS.forEach((q, id) => {
    const g = guideOf(id);
    assert.equal(g.kind, /boisson/.test(q) ? 'drink' : /^Cuisine/.test(q) ? 'dish' : undefined, q);
    for (let r = 0; r < (g.recipes || 1); r++) { const { steps } = guideOf(id, r); assert(steps.length >= 2, q); for (const s of steps) assert(s.t && (s.tool === 'breath' || /^<svg/.test(drawStep(s, null))) && !/undefined|NaN/.test(drawStep(s, null)), `${q} : ${s.t}`); }
  });
  for (const [id, tool] of [[3, 'note'], [12, 'breath'], [14, 'money'], [15, 'send'], [17, 'plan'], [20, 'why']]) assert(GUIDES[id].some(s => s.tool === tool), L.QUESTS[id]);
});
test('recettes : sans alcool', () => {
  for (const r of [...RECETTES, ...DISHES]) assert.doesNotMatch(JSON.stringify(r), /\b(vin|bière|cidre|rhum|vodka|gin|liqueur|whisky|champagne|bitter|kombucha|vanille liquide)\b/i, r.name);
});
test('import : aller-retour et contenus invalides', () => {
  const st = make('2027-01-01', 'oxo', { ready: true, reasons: ['Dormir'] });
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(st)), '2027-01-03'), st);
  for (const bad of [null, 3, [], {}, { v: 2, start: '2027-01-01', days: {} }, { v: 1, start: 'x', days: {} }]) assert.equal(L.sanitize(bad, '2027-01-03'), null);
  const c = L.sanitize({ v: 1, start: '2999-01-01', perDay: -4, items: ['<b>'], days: { zz: { s: 'ok' }, '2027-01-02': { s: '<i>', mood: 9 } } }, '2027-01-03');
  assert.deepEqual([c.start, c.perDay, c.items, c.days], ['2027-01-03', 2, [], {}]);
});
test('validation : le soir même dès 21 h, les jours passés à toute heure', () => {
  const at = (...a) => new Date(2027, 0, ...a);
  assert.equal(L.canValidate('2027-01-02', at(2, 20, 59, 59)), false);
  assert.equal(L.canValidate('2027-01-02', at(2, 21, 0, 0)), true);
  assert.equal(L.canValidate('2027-01-02', at(2, 23, 59)), true);
  assert.equal(L.canValidate('2027-01-03', at(3, 0, 1)), false);
  assert.equal(L.canValidate('2027-01-02', at(3, 0, 1)), true);
  assert.equal(L.canValidate('2027-01-03', at(2, 22)), false);
});
test('tronçons : continus, 7 jours au plus, bornés par les étapes', () => {
  let prev = L.section(0);
  assert.equal(prev.from, 0);
  for (let n = 0; n <= 400; n++) {
    const s = L.section(n);
    assert.ok(s.to - s.from >= 1 && s.to - s.from <= 7, `jour ${n}`);
    if (n < 365) assert.ok(s.from <= n && n < s.to);
    if (s.from !== prev.from) assert.equal(s.from, prev.to);
    assert.equal(s.camp, !L.WAYPOINTS.some(w => L.daysTo(w.alt) === s.to), `jour ${n}`);
    prev = s;
  }
  assert.equal(prev.to, 365);
});

test('soleil : hauteurs et heures connues à Paris', () => {
  const paris = { lat: 48.85, lon: 2.35 }, el = iso => M.sun(new Date(iso), paris).el;
  assert.ok(Math.abs(el('2027-06-21T11:53:00Z') - 64.6) < .5); // solstice : 90 - 48,85 + 23,44
  assert.ok(Math.abs(el('2027-12-21T11:49:00Z') - 17.7) < .5);
  assert.ok(Math.abs(el('2027-01-01T07:44:00Z') + .8) < .7); // lever 8 h 44
  assert.ok(Math.abs(el('2027-01-01T16:04:00Z') + .8) < .7); // coucher 17 h 04
  assert.ok(el('2027-06-21T19:00:00Z') > 5 && el('2027-01-01T20:00:00Z') < -20); // 21 h : été, hiver
  assert.equal(M.sun(new Date('2027-01-01T08:00:00Z'), paris).rising, true);
  assert.equal(M.sun(new Date('2027-01-01T16:00:00Z'), paris).rising, false);
});
test('météo : codes connus, inconnus, ville nettoyée', () => {
  for (const c of [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99]) assert.ok(M.weather(c), c);
  assert.equal(M.weather(42), null); assert.equal(M.weather(undefined), null);
  assert.deepEqual(M.cleanPlace({ name: 'X', lat: 48.8566, lon: 2.3522, z: 1 }), { name: 'X', lat: 48.9, lon: 2.4 });
  for (const b of [null, {}, { name: 'X', lat: 'a', lon: 1 }, { name: 'X', lat: 95, lon: 1 }]) assert.equal(M.cleanPlace(b), null);
});
test('message du jour : pas de répétition, sources présentes, calculs justes', () => {
  const n = MESSAGES.length, from = L.dayNumber('2027-01-01');
  assert.ok(n >= 180);
  assert.equal(new Set(Array.from({ length: n }, (_, i) => messageOf(from + i, 2, 3).text)).size, n);
  for (const m of MESSAGES) {
    assert.ok(!m.src || SOURCES[m.src], m.text);
    assert.ok(!m.by || m.src, `citation sans source : ${m.text}`);
    assert.ok(!m.text.includes("'"), m.text);
  }
  for (let i = 0; i < n; i++) {
    assert.doesNotMatch(messageOf(i, 2, 3).text, /[{}]/);
    assert.notEqual(messageOf(i, 0, 3).kind, 'toi');
  }
  const i = MESSAGES.findIndex(m => m.text.includes('{verres365}'));
  assert.match(messageOf(i, 2, 3).text, /730 verres/);
});
test('consignes selon le navigateur', () => {
  const A = 'Mozilla/5.0 (Linux; Android 14; ', I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ', mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
  for (const [want, ua, touch] of [
    ['android', A + 'K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', 5],
    ['android', A + 'K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36', 5],
    ['android', 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0', 5],
    ['ios', I + 'Version/18.5 Mobile/15E148 Safari/604.1', 5],
    ['ios', I + 'CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1', 5],
    ['ios', mac, 5], ['desktop', mac, 0],
    ['desktop', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 10],
    ['inapp', A + 'SM-S911B Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/485.0;]', 5],
    ['inapp', I + 'Mobile/15E148 Instagram 360.0.0.30 (iPhone15,2; iOS 18_5; fr_FR)', 5],
    ['inapp', I + 'Mobile/22F76 [FBAN/MessengerLiteForiOS;FBAV/490.0]', 5],
  ]) assert.equal(L.platform(ua, touch), want, ua);
});
test('Boulets : pas deux jours de suite, tous présents, fatigue selon le décor', () => {
  const ks = Array.from({ length: 49 }, (_, i) => L.addDays('2027-01-01', i)), ids = ks.map(k => bouletOf(k).id);
  ids.forEach((id, i) => assert.notEqual(id, ids[i + 1]));
  assert.equal(new Set(ids).size, BOULETS.length);
  assert.equal(new Set(ks.filter((_, i) => i % 7 === 0).map(k => bouletOf(k).id)).size, BOULETS.length, 'varie pour un même jour de la semaine');
  assert.deepEqual([0, 20, 70, 300, 365].map(n => shapeOf(zoneOf(n))), [0, 0, 1, 2, 2]);
  for (const b of BOULETS) b.lines.forEach((l, s) => {
    assert.equal(new Set(l.map((_, i) => lineOf(b, s, i, '2027-01-01'))).size, l.length); assert.equal(lineOf(b, s, l.length, '2027-01-01'), null);
    for (const t of l) { assert.ok(t.length <= 60, t); assert.ok(!t.includes("'"), t); }
  });
});
test('réglage Boulets : actif par défaut, y compris pour une ancienne sauvegarde', () => {
  const old = { v: 1, start: '2027-01-01', days: {} };
  assert.equal(L.sanitize(old, '2027-01-02').fun, true);
  assert.equal(L.sanitize({ ...old, fun: false }, '2027-01-02').fun, false);
  assert.equal(L.sanitize({ ...old, fun: 'x' }, '2027-01-02').fun, true);
});
test('mini-jeux : tirage stable, les quatre présents, jamais deux fois de suite', () => {
  const ks = Array.from({ length: 800 }, (_, i) => L.addDays('2027-01-01', i));
  for (const calm of [false, true]) {
    const g = ks.map(k => L.gameOf(k, calm));
    assert.deepEqual(g, ks.map(k => L.gameOf(k, calm)));
    g.forEach((x, i) => assert.notEqual(x, g[i + 1], ks[i]));
    assert.deepEqual([...new Set(g)].sort(), calm ? ['repartie', 'tri', 'verres'] : ['repartie', 'tape', 'tri', 'verres']);
  }
});
test('mini-jeux : seulement après un jour sobre, deux essais, aujourd’hui ou hier', () => {
  const st = make('2027-01-01', 'ooo'), d = st.days;
  assert.equal(L.gameDay(st, '2027-01-03'), '2027-01-03');
  d['2027-01-03'].game = 1; assert.equal(L.gameDay(st, '2027-01-03'), '2027-01-03');
  d['2027-01-03'].game = 2; assert.equal(L.gameDay(st, '2027-01-03'), '2027-01-02');
  d['2027-01-02'].game = 'won'; assert.equal(L.gameDay(st, '2027-01-03'), null, 'le 1er janvier est trop vieux');
  assert.equal(L.gameDay(make('2027-01-01', 'x'), '2027-01-01'), null);
  assert.equal(L.gameDay(make('2027-01-01', ''), '2027-01-01'), null);
});
test('bouchons et tenues : un par victoire, sans XP, gardés après un écart', () => {
  const st = make('2027-01-01', 'ooo'), base = L.compute(st, '2027-01-03').xp;
  for (const k in st.days) st.days[k].game = 'won';
  const a = L.compute(st, '2027-01-03');
  assert.deepEqual([a.corks, a.xp, a.outfits], [3, base, ['pompon', 'etoiles']]);
  st.days['2027-01-04'] = { s: 'slip' }; assert.equal(L.compute(st, '2027-01-04').corks, 3);
});
test('mini-jeux : import contrôlé', () => {
  const g = (game, outfit) => { const s = L.sanitize({ v: 1, start: '2027-01-01', days: { '2027-01-01': { s: 'ok', game } }, outfit }, '2027-01-02'); return [s.days['2027-01-01'].game, s.outfit]; };
  assert.deepEqual(g('won', 'cape'), ['won', 'cape']); assert.deepEqual(g(2, 'zzz'), [2, null]);
  for (const x of [0, 3, -1, 1.5, 'x', null, undefined]) assert.equal(g(x)[0], undefined);
});
test('mini-jeux : contenus complets', () => {
  assert.deepEqual(Object.keys(INFO).sort(), [...L.GAMES].sort());
  assert.ok(DRINKS.filter(d => d[1]).length >= 6 && DRINKS.filter(d => !d[1]).length >= 6);
  for (const c of CLICHES) { assert.equal(new Set(c).size, 4); for (const t of c) assert.ok(!t.includes("'"), t); }
});
