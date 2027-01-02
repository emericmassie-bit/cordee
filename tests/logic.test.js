import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import * as L from '../logic.js';
import * as M from '../ciel.js';
import { BOULETS, bouletOf, lineOf, shapeOf } from '../boulets.js';
import { INFO, DRINKS, CLICHES } from '../jeux.js';
import { zoneOf } from '../scene.js';
import { GUIDES, DRINKS as RECETTES, DISHES, guideOf, drawStep } from '../defis.js';
import { MESSAGES, SOURCES, messageOf } from '../messages.js';

// o : sans alcool ; 1 à 9 : verres ; x : avec alcool, nombre non noté ; . : vide
const make = (start, marks, extra = {}) => {
  const st = { ...L.newState(start), start, ...extra };
  [...marks].forEach((c, i) => { if (c !== '.') st.days[L.addDays(start, i)] = c === 'o' ? { s: 'ok' } : c === 'x' ? { s: 'slip' } : { s: 'slip', n: +c }; });
  return st;
};
const end = (start, marks) => L.addDays(start, marks.length - 1);
const run = (start, marks, extra) => L.compute(make(start, marks, extra), end(start, marks));

test('premier jour', () => {
  const a = L.compute(make('2027-01-01', ''), '2027-01-01');
  assert.deepEqual([a.week.days, a.total, a.pending.length, a.level], [0, 0, 0, 1]);
  const b = run('2027-02-01', 'o');
  assert.deepEqual([b.week.days, b.week.goal, b.month.days, b.month.goal, b.xp, b.badges], [1, 3, 1, 12, 150, ['t1']]);
});
test('semaine : jours dans n’importe quel ordre, coffre, et lundi repart à neuf', () => {
  const a = run('2027-02-01', 'o2o.o'); // lundi 1er février
  assert.deepEqual([a.week.days, a.week.goal, a.week.held, a.week.drinks, a.held, a.chests], [3, 3, true, 2, 1, 1]);
  assert.deepEqual(a.pending, ['2027-02-04']);
  const b = run('2027-02-01', 'o3333332');
  assert.deepEqual([b.week.days, b.week.drinks, b.week.from, b.weeks[0].held, b.held, b.total], [0, 2, '2027-02-08', false, 0, 1]);
});
test('plafond : bonus seulement semaine finie, entièrement notée et chiffrée', () => {
  const xp = (m, t = '2027-02-08') => { const c = L.compute(make('2027-02-01', m), t); return [c.capped, c.xp]; };
  assert.equal(xp('o2o2o22', '2027-02-07')[0], 0, 'dimanche soir : encore modifiable');
  assert.deepEqual(xp('o2o2o22'), [1, 3 * 100 + 50 + 2 * 50 + L.XP.cap]);
  assert.equal(xp('o3o4o33')[0], 0, '13 verres'); assert.equal(xp('o3o4o33')[1], xp('o2o2o22')[1] - L.XP.cap, 'rien d’autre ne change');
  assert.equal(xp('o2o2o2.')[0], 0, 'un jour vide'); assert.equal(xp('o2o2o2x')[0], 0, 'un jour sans nombre');
  assert.equal(xp('o2o2o24')[0], 1, 'juste au plafond');
});
test('un jour avec alcool garde niveau, badges, montagne et coffres', () => {
  const a = run('2027-01-01', 'ooooooo'), b = run('2027-01-01', 'ooooooo9');
  for (const k of ['xp', 'level', 'badges', 'total', 'chests', 'held', 'summits']) assert.deepEqual(a[k], b[k], k);
  for (const k of ['days', 'alt', 'camp', 'goal']) assert.equal(a.month[k], b.month[k], k);
});
test('corriger le passé recalcule tout', () => {
  const st = make('2027-02-01', 'oo4..');
  assert.equal(L.compute(st, '2027-02-05').held, 0);
  st.days['2027-02-03'] = { s: 'ok' };
  const c = L.compute(st, '2027-02-20');
  assert.deepEqual([c.weeks[0].held, c.held, c.week.days, c.month.days], [true, 1, 0, 3]);
});
test('mois : objectif selon sa longueur, mois entamé, février bissextile', () => {
  const g = (start, m, days) => L.monthOf({ ...make(start, ''), goals: [{ from: start, days, cap: 10 }] }, m, '2029-01-01').goal;
  assert.deepEqual([g('2027-01-01', '2027-01', 3), g('2027-01-01', '2027-02', 3), g('2027-01-01', '2027-04', 3)], [13, 12, 13]);
  assert.deepEqual([g('2028-01-01', '2028-02', 7), g('2027-01-01', '2027-02', 7)], [29, 28]);
  assert.deepEqual([g('2027-01-18', '2027-01', 3), g('2027-01-31', '2027-01', 3), g('2027-01-31', '2027-01', 1)], [6, 1, 1], 'au moins 1');
  assert.equal(L.monthEnd('2028-02'), '2028-02-29'); assert.equal(L.monthAdd('2027-12', 1), '2028-01'); assert.equal(L.monthAdd('2027-01', -1), '2026-12');
});
test('semaine à cheval sur deux mois : un seul objectif, chaque jour dans son mois', () => {
  const c = run('2027-03-29', 'oo1ooo'); // lundi 29 mars au samedi 3 avril
  assert.deepEqual([c.weeks.length, c.week.days, c.months.map(m => [m.month, m.days])], [1, 5, [['2027-03', 2], ['2027-04', 3]]]);
});
test('sommet : atteint une fois, jours en plus payés, mois suivant à neuf', () => {
  const a = run('2027-02-01', 'o'.repeat(12)), b = run('2027-02-01', 'o'.repeat(13));
  assert.deepEqual([a.month.top, a.month.alt, a.summits], [true, 1424, 1]);
  assert.deepEqual([b.month.alt, b.summits, b.xp > a.xp], [1424, 1, true]);
  const c = L.compute(make('2027-02-01', 'o'.repeat(12)), '2027-03-01');
  assert.deepEqual([c.month.days, c.month.alt, c.summits, c.month.mountain.name], [0, 0, 1, 'Puy de Dôme']);
  assert.ok(run('2027-02-01', 'o'.repeat(11)).month.top === false);
});
test('objectif : baisse immédiate, hausse à la période suivante, passé inchangé', () => {
  const st = make('2027-01-04', 'oo2oo22' + 'oo'); // semaine 1 : 4 jours ; semaine 2 en cours : 2 jours
  const at = '2027-01-13', wk = () => L.compute(st, at).weeks.map(w => [w.goal, w.cap]), mo = k => L.goalFor(st, `${k}-01`, L.monthEnd(k)).days;
  st.goals = L.setGoal(st, at, { days: 5, cap: 6 });
  assert.deepEqual(wk(), [[3, 10], [3, 10]], 'hausse : pas cette semaine'); assert.deepEqual([mo('2027-01'), mo('2027-02')], [3, 5]);
  assert.deepEqual(L.goalFor(st, '2027-01-18', '2027-01-24'), { days: 5, cap: 6 });
  st.goals = L.setGoal(st, at, { days: 2, cap: 12 }); // change d'avis le même jour
  assert.equal(st.goals.length, 2); assert.deepEqual(wk(), [[3, 10], [2, 12]], 'baisse : tout de suite, le passé garde 3'); assert.equal(mo('2027-01'), 2);
  assert.equal(L.compute(st, at).held, 2);
  st.goals = L.setGoal(st, at, { days: 3, cap: 10 }); assert.equal(st.goals.length, 1, 'retour au point de départ');
});
test('une hausse ne retire jamais une semaine, un sommet, un coffre ou des XP', () => {
  const st = make('2027-02-01', 'oooo2ooo2oooo2o'), at = '2027-02-15', a = L.compute(st, at);
  assert.ok(a.summits === 1);
  st.goals = L.setGoal(st, at, { days: 7, cap: 0 }); const b = L.compute(st, at);
  for (const k of ['xp', 'held', 'summits', 'chests', 'badges']) assert.deepEqual(b[k], a[k], k);
});
test('bilan : une fois, au mois suivant, et choix dès le 1er si le mois est vierge', () => {
  const st = make('2027-01-04', 'o3o');
  assert.equal(L.reviewDue(st, '2027-01-31'), null); assert.equal(L.reviewDue(st, '2027-02-01'), '2027-01'); assert.equal(L.reviewDue(st, '2027-03-01'), null, 'février vide');
  assert.equal(L.reviewFrom(st, '2027-02-03'), '2027-02-01');
  const up = { ...st, goals: L.setGoal(st, '2027-02-01', { days: 4, cap: 10 }) }; assert.deepEqual([L.compute(up, '2027-02-03').month.goal, L.compute(up, '2027-02-03').months[0].goal], [16, 12]);
  st.days['2027-02-02'] = { s: 'ok' }; assert.equal(L.reviewFrom(st, '2027-02-03'), '2027-02-03');
  st.review = '2027-01'; assert.equal(L.reviewDue(st, '2027-02-01'), null);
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
test('paliers en jours cumulés, coffres', () => {
  assert.equal(run('2027-01-04', 'ooo').xp, 300 + 50 + 2 * 50);
  assert.equal(run('2027-01-04', 'o9o9o').xp, 300 + 50 + 2 * 50, 'sans besoin de se suivre');
  assert.equal(run('2027-02-01', 'oo').chests, 0);
  assert.equal(run('2027-02-01', 'o'.repeat(11)).chests, 2, 'deux semaines tenues');
  assert.equal(run('2027-02-01', 'o'.repeat(12)).chests, 3, 'plus un sommet');
  assert.equal(run('2027-02-01', 'o'.repeat(12), { items: ['sapin:or'] }).chests, 2);
  assert.equal(run('2027-02-01', 'o'.repeat(14), { goals: [{ from: '2027-02-01', days: 7, cap: 10 }] }).chests, 2);
});
test('moins que le mois d’avant : moyenne par jour, coffre, XP et badge', () => {
  const jan = n => '1'.repeat(n) + 'o'.repeat(31 - n), mk = (a, b, more) => make('2027-01-01', a + b, more), at = '2027-03-01';
  const big = '2'.repeat(31), less = (a, b, t = at, more) => { const c = L.compute(mk(a, b, more), t); return [c.months[1].target, c.less]; };
  assert.deepEqual(less(big, '2'.repeat(27) + '1'), [55, 1], '62 en janvier, soit 56 sur 28 jours');
  assert.deepEqual(less(big, '2'.repeat(28)), [55, 0], 'même moyenne'); assert.deepEqual(less(big, '3'.repeat(28)), [55, 0]);
  assert.deepEqual(less(big, '1'.repeat(28), '2027-02-28'), [55, 0], 'pas avant la fin du mois');
  assert.deepEqual(less('o'.repeat(31), 'o'.repeat(28)), [20, 1], 'zéro après zéro'); assert.deepEqual(less(jan(5), '1'.repeat(20) + 'o'.repeat(8)), [20, 1], 'déjà bas'); assert.deepEqual(less(jan(5), '1'.repeat(21) + 'o'.repeat(7)), [20, 0]);
  assert.deepEqual(less(big, '1'.repeat(27) + '.'), [55, 0], 'jour vide'); assert.deepEqual(less(big, '1'.repeat(27) + 'x'), [55, 0], 'sans nombre');
  assert.deepEqual(less('2'.repeat(30) + 'x', '1'.repeat(28)), [null, 0]); assert.deepEqual(less('.' + '2'.repeat(30), '1'.repeat(28)), [null, 0]);
  assert.deepEqual(less('o'.repeat(31), '1'.repeat(12) + 'o'.repeat(16), at, { goals: [{ from: '2027-01-01', days: 3, cap: 4 }] }), [8, 0], 'plafond réglé plus bas');
  const mid = s => L.compute(make(s, '3'.repeat(L.dayNumber('2027-01-31') - L.dayNumber(s) + 1) + '1'.repeat(28)), at).less; assert.deepEqual([mid('2027-01-18'), mid('2027-01-19')], [1, 0], 'référence d’au moins 14 jours');
  const a = L.compute(mk(big, '2'.repeat(28)), at), b = L.compute(mk(big, '2'.repeat(27) + '1'), at);
  assert.deepEqual([b.chests - a.chests, b.xp - a.xp, b.badges.includes('l1')], [1, L.XP.less + L.XP.badge, true]);
});
test('montagnes : douze, de plus en plus hautes, le mont Blanc en dernier', () => {
  assert.equal(L.MOUNTAINS.length, 12); assert.equal(L.MOUNTAINS.at(-1).name, 'Mont Blanc');
  L.MOUNTAINS.forEach((m, i) => assert.ok(!i || m.alt > L.MOUNTAINS[i - 1].alt, m.name));
});
test('verres évités : habitude moins verres notés, jamais sous zéro', () => {
  assert.deepEqual([run('2027-01-04', 'oo1').drinks, run('2027-01-04', 'oox').drinks, run('2027-01-04', 'o99').drinks, run('2027-01-04', 'oo1').saved], [5, 4, 0, 15]);
});
test('week-ends et envies plafonnées', () => {
  assert.equal(run('2027-01-01', 'ooo').weekends, 1);
  assert.equal(run('2027-01-03', 'o').weekends, 0);
  const u = Array(10).fill('2027-01-01');
  const a = run('2027-01-01', 'o', { urges: u });
  assert.equal(a.urges, 10); assert.equal(a.xp, 100 + 3 * 40 + 4 * 50); // badges : jour, envies × 2, semaine entamée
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
  const st = make('2027-01-01', 'ox4o', { ready: true, reasons: ['Dormir'], kept: ['s3'], review: '2026-12', goals: [{ from: '2027-01-01', days: 3, cap: 10 }, { from: '2027-01-02', days: 2, cap: 12 }] });
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(st)), '2027-01-03'), st);
  for (const bad of [null, 3, [], {}, { v: 2, start: '2027-01-01', days: {} }, { v: 1, start: 'x', days: {} }]) assert.equal(L.sanitize(bad, '2027-01-03'), null);
  const c = L.sanitize({ v: 1, start: '2999-01-01', perDay: -4, items: ['<b>'], days: { zz: { s: 'ok' }, '2027-01-02': { s: '<i>', mood: 9 } } }, '2027-01-03');
  assert.deepEqual([c.start, c.perDay, c.items, c.days], ['2027-01-03', 2, [], {}]);
  const g = L.sanitize({ v: 1, start: '2027-01-01', days: { '2027-01-01': { s: 'ok', n: 3 }, '2027-01-02': { s: 'slip', n: 0 }, '2027-01-03': { s: 'slip', n: 2.5 } }, kept: ['t1', 'zz', 's7'], review: 'x', goals: [null, { from: 'x', days: 3, cap: 1 }, { from: '2027-01-02', days: 9, cap: 1 }, { from: '2027-01-02', days: 4, cap: 5, z: 1 }] }, '2027-01-03');
  assert.deepEqual([g.days['2027-01-01'].n, g.days['2027-01-02'].n, g.days['2027-01-03'].n, g.kept, g.review, g.goals], [undefined, undefined, undefined, ['s7'], null, [{ from: '2027-01-02', days: 4, cap: 5 }]]);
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
test('tronçons : continus, 7 jours au plus, cinq décors, sommet au bout', () => {
  for (let goal = 1; goal <= 31; goal++) {
    let prev = L.section({ days: 0, goal }); const zones = new Set();
    assert.deepEqual([prev.from, prev.zone], [0, 0]);
    for (let days = 0; days <= goal + 3; days++) {
      const s = L.section({ days, goal }); zones.add(s.zone);
      assert.ok(s.to - s.from >= 1 && s.to - s.from <= 7, `${days}/${goal}`);
      if (days < goal) assert.ok(s.from <= days && days < s.to); else assert.equal(s.to, goal);
      if (s.from !== prev.from) assert.equal(s.from, prev.to);
      assert.equal(s.camp, s.to < goal); prev = s;
    }
    if (goal >= 5) assert.equal(zones.size, 5, goal);
  }
});
test('camps : annoncés par le décor, atteints au même jour', () => {
  for (let n = 1; n <= 7; n++) for (let d = 1; d <= 31; d++) {
    const c = L.compute(make('2027-01-01', 'o'.repeat(d), { goals: [{ from: '2027-01-01', days: n, cap: 10 }] }), L.addDays('2027-01-01', d - 1)), s = L.section(c.month);
    if (!c.month.top) assert.equal(c.month.camp, s.zone, `${d} jours, objectif ${n}`);
  }
});

// --- Reprise des anciennes sauvegardes, comparée à la vraie version 11 ---
const ROOT = new URL('..', import.meta.url).pathname, old = fs.mkdtempSync(path.join(os.tmpdir(), 'cordee-11-'));
for (const f of ['logic.js', 'ciel.js', 'package.json']) fs.writeFileSync(path.join(old, f), execSync(`git -C "${ROOT}" show 7b2066b:${f}`));
const V11 = await import(path.join(old, 'logic.js')); fs.rmSync(old, { recursive: true });
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, int = n => Math.floor(rnd() * n);
function book(chiffres) {
  const start = L.addDays('2027-01-01', int(700)), len = 1 + int(rnd() < .3 ? 400 : 60), ok = rnd(), days = {};
  for (let i = 0; i < len; i++) { const x = rnd(), k = L.addDays(start, i); if (x > .9) continue; days[k] = x < ok * .9 ? { s: 'ok' } : { s: 'slip', ...(chiffres && rnd() < .8 ? { n: 1 + int(9) } : {}) }; if (rnd() < .2) days[k].quest = true; }
  return { st: { v: 1, ready: true, start, perDay: int(5), price: 3, reasons: [], urges: Array.from({ length: int(5) }, () => start), items: [], days }, today: L.addDays(start, len - 1) };
}
test('reprise : sur 600 carnets, rien de gagné ne baisse', () => {
  for (let i = 0; i < 600; i++) {
    const { st, today } = book(false), a = V11.compute(V11.sanitize(st, today), today), s = L.sanitize(st, today), b = L.compute(s, today), tag = JSON.stringify(st);
    assert.ok(b.xp >= a.xp && b.level >= a.level && b.chests >= a.chests && b.total === a.total, tag);
    for (const id of a.badges) assert.ok(b.badges.includes(id), id + tag);
    assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s)), today), s); // la reprise n'a lieu qu'une fois
    for (const k in s.days) assert.equal(s.days[k].n, undefined, 'aucun chiffre inventé');
  }
});
test('noter un jour avec alcool au lieu de le laisser vide ne coûte rien, sur 600 carnets', () => {
  for (let i = 0; i < 600; i++) {
    const { st, today } = book(true); st.goals = [{ from: st.start, days: 1 + int(7), cap: int(20) }]; const s = L.sanitize(st, today), a = L.compute(s, today);
    if (i % 2) for (const k of a.pending.slice(1)) s.days[k] = { s: 'slip', n: 1 + int(9) }; // presque complet
    const a2 = L.compute(s, today); Object.assign(a, a2);
    const blank = a.pending.length ? a.pending[int(a.pending.length)] : null; if (!blank) continue;
    s.days[blank] = { ...s.days[blank], s: 'slip', ...(rnd() < .8 ? { n: 1 + int(30) } : {}) }; const b = L.compute(s, today);
    assert.ok(b.xp >= a.xp && b.level >= a.level && b.chests >= a.chests && b.summits === a.summits && b.held === a.held, JSON.stringify(s));
    a.months.forEach((m, j) => assert.ok(b.months[j].alt === m.alt && b.months[j].camp === m.camp));
  }
});
test('les badges « de suite » ne se gagnent plus, les anciens restent', () => {
  assert.ok(!run('2027-01-01', 'o'.repeat(30)).badges.some(b => b[0] === 's'));
  const s = L.sanitize({ v: 1, start: '2027-01-01', days: make('2027-01-01', 'oooxo').days }, '2027-01-05');
  assert.deepEqual(s.kept, ['s3', 'r1']); s.days['2027-01-06'] = { s: 'slip', n: 2 };
  assert.ok(L.compute(s, '2027-01-06').badges.includes('s3'));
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
  const i = MESSAGES.findIndex(m => m.text.includes('{verres156}'));
  assert.match(messageOf(i, 2, 3).text, /312 verres/);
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
  assert.deepEqual([0, 3, 6, 8, 11, 13].map(days => shapeOf(zoneOf({ days, goal: 13 }))), [0, 0, 1, 1, 2, 2]);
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
