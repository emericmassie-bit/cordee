// Règles du jeu. Fonctions pures : tout est recalculé depuis le journal des jours,
// donc une correction dans le passé remet tous les compteurs justes.

import { cleanPlace } from './ciel.js';

export const DEFAULT_START = '2027-01-01';
export const SUMMIT = 4806, BASE = 1008, YEAR = 365;
export const XP = { day: 100, quest: 30, urge: 40, badge: 50 };
export const UNLOCK_HOUR = 21; // une journée ne se valide que le soir, ou plus tard
export const URGES_PER_DAY = 3; // envies récompensées par jour

export const MILESTONES = { 3: 50, 7: 150, 14: 250, 30: 500, 60: 750, 90: 1000, 180: 2000, 365: 5000 };

export const WAYPOINTS = [
  [1008, 'Les Houches'], [1130, 'Lisière de la forêt'], [1250, 'Grande sapinière'],
  [1653, 'Col de Voza'], [1800, 'Bellevue'], [2372, 'Nid d’Aigle'], [3167, 'Tête Rousse'],
  [3835, 'Refuge du Goûter'], [4304, 'Dôme du Goûter'], [4362, 'Abri Vallot'], [4806, 'Mont Blanc'],
].map(([alt, name]) => ({ alt, name }));

export const RANKS = ['Sentier', 'Bâton', 'Boussole', 'Mousqueton', 'Corde', 'Crampons', 'Piolet', 'Lanterne', 'Sommet'];

// Chaque défi a son guide dans defis.js, au même rang.
export const QUESTS = [
  'Marche 20 minutes dehors', 'Essaie une boisson sans alcool que tu ne connais pas',
  'Appelle ou écris à un proche', 'Écris une chose qui t’a fait plaisir aujourd’hui',
  'Couche-toi 30 minutes plus tôt', 'Bois un grand verre d’eau maintenant',
  'Cuisine quelque chose que tu aimes', 'Range un petit coin de la maison',
  'Écoute un album en entier', 'Étire-toi 5 minutes', 'Lis 10 pages',
  'Prépare une belle boisson pour ce soir', 'Prends 10 respirations lentes',
  'Passe une heure sans téléphone', 'Mets de côté l’argent de tes verres du jour',
  'Dis à quelqu’un où tu en es', 'Regarde le ciel pendant 2 minutes',
  'Repère un moment à risque et prévois une parade', 'Fais 15 minutes de sport',
  'Offre-toi un petit plaisir qui n’est pas à boire', 'Relis tes raisons',
];

export const ITEMS = [
  ['gentiane', 'Gentiane'], ['edelweiss', 'Edelweiss'], ['sapin', 'Sapin'], ['marmotte', 'Marmotte'],
  ['bouquetin', 'Bouquetin'], ['chocard', 'Chocard'], ['gourde', 'Gourde'], ['lanterne', 'Lanterne'],
  ['boussole', 'Boussole'], ['piolet', 'Piolet'], ['mousqueton', 'Mousqueton'], ['cristal', 'Cristal'], ['refuge', 'Refuge'],
].map(([id, name]) => ({ id, name }));
export const FINISHES = [['bois', 'Bois', 50], ['argent', 'Argent', 28], ['or', 'Or', 15], ['aurore', 'Aurore', 7]]
  .map(([id, name, weight]) => ({ id, name, weight }));

// Mini-jeux du soir : deux essais par jour validé, un bouchon par victoire, des tenues selon les bouchons.
export const GAMES = ['tri', 'verres', 'repartie', 'tape'];
export const TRIES = 2;
export const OUTFITS = [['pompon', 'Pompon géant', 1], ['etoiles', 'Lunettes de star', 3], ['palmes', 'Palmes', 6], ['cape', 'Cape', 10],
  ['canard', 'Bouée canard', 15], ['toque', 'Toque de chef', 21], ['marmotte', 'Costume de marmotte', 28], ['couronne', 'Couronne', 36]]
  .map(([id, name, corks]) => ({ id, name, corks }));

const B = (id, mark, name, desc, get, goal) => ({ id, mark, name, desc, get, goal });
export const BADGES = [
  B('t1', '1', 'Premier pas', 'Valider un premier jour', s => s.total, 1),
  B('s3', '3', 'Trois d’affilée', '3 jours de suite', s => s.best, 3),
  B('s7', '7', 'Semaine pleine', '7 jours de suite', s => s.best, 7),
  B('s14', '14', 'Quinzaine', '14 jours de suite', s => s.best, 14),
  B('s30', '30', 'Mois entier', '30 jours de suite', s => s.best, 30),
  B('s60', '60', 'Bon rythme', '60 jours de suite', s => s.best, 60),
  B('s90', '90', 'Trois mois', '90 jours de suite', s => s.best, 90),
  B('s180', '180', 'Mi-parcours', '180 jours de suite', s => s.best, 180),
  B('s365', '365', 'Une année', '365 jours de suite', s => s.best, 365),
  B('t10', '10', 'Dix en poche', '10 jours au total', s => s.total, 10),
  B('t50', '50', 'Cinquante', '50 jours au total', s => s.total, 50),
  B('t100', '100', 'Cent jours', '100 jours au total', s => s.total, 100),
  B('t200', '200', 'Deux cents', '200 jours au total', s => s.total, 200),
  B('w1', 'S+D', 'Week-end clair', 'Un samedi et un dimanche sobres', s => s.weekends, 1),
  B('w4', '×4', 'Quatre week-ends', '4 week-ends sobres', s => s.weekends, 4),
  B('w12', '×12', 'Douze week-ends', '12 week-ends sobres', s => s.weekends, 12),
  B('u1', '10′', 'La vague passe', 'Surmonter une envie', s => s.urges, 1),
  B('u5', '×5', 'Pied sûr', 'Surmonter 5 envies', s => s.urges, 5),
  B('u20', '×20', 'Roc', 'Surmonter 20 envies', s => s.urges, 20),
  B('q7', '7 D', 'Curiosité', 'Relever 7 défis', s => s.quests, 7),
  B('q30', '30 D', 'Touche-à-tout', 'Relever 30 défis', s => s.quests, 30),
  B('r1', '↗', 'Repartir', 'Un jour sobre juste après un écart', s => s.comebacks, 1),
  B('m100', '100 €', 'Cagnotte', '100 € économisés', s => Math.floor(s.saved), 100),
  B('d100', '100 v', 'Cent verres', '100 verres évités', s => Math.floor(s.drinks), 100),
];

// --- Dates : toujours le jour local, sous forme AAAA-MM-JJ ---
const p2 = n => String(n).padStart(2, '0');
export const key = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
// Midi évite les surprises du changement d'heure.
export const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return key(d); };
export const isKey = k => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && k >= '2000-01-01' && key(toDate(k)) === k;
export const dayNumber = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };

// Navigateur de la personne, pour lui donner les bonnes consignes d'installation.
// inapp : page ouverte dans Messenger, Instagram… (ni installation, ni conservation sûre des jours).
export function platform(ua, touchPoints = 0) {
  if (/FBAN|FBAV|FB_IAB|Instagram|Snapchat|LinkedInApp|BytedanceWebview|musical_ly|TikTok|Twitter|\bLine\/|; wv\)/i.test(ua)) return 'inapp';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ios'; // un iPad se présente comme un Mac
  return /Android/.test(ua) ? 'android' : 'desktop';
}
export const newState = today => ({
  v: 1, ready: false, start: today < DEFAULT_START ? today : DEFAULT_START,
  perDay: 2, price: 3, reasons: [], days: {}, urges: [], items: [], lastExport: null, place: null, fun: true, outfit: null,
});

export const altitude = total => Math.round(BASE + (SUMMIT - BASE) * Math.min(1, total / YEAR) ** 0.7);
export const daysTo = alt => {
  for (let n = 0; n <= YEAR; n++) if (altitude(n) >= alt) return n;
  return YEAR;
};
// Tronçon affiché à l'écran : 7 jours au plus, pour qu'un jour soit toujours un pas visible.
// Les longues étapes sont coupées par des bivouacs (camp: true).
export function section(total) {
  const n = Math.min(total, YEAR - 1), i = WAYPOINTS.findLastIndex(w => daysTo(w.alt) <= n);
  const from = daysTo(WAYPOINTS[i].alt), len = daysTo(WAYPOINTS[i + 1].alt) - from, parts = Math.ceil(len / 7);
  const edge = k => from + Math.round(k * len / parts);
  let k = 0;
  while (edge(k + 1) <= n) k++;
  return { from: edge(k), to: edge(k + 1), camp: k + 1 < parts };
}
// Le jour même : à partir de 21 h. Un jour passé : à toute heure.
export const canValidate = (k, now) => k < key(now) || (k === key(now) && now.getHours() >= UNLOCK_HOUR);
// XP cumulée nécessaire pour atteindre un niveau : 0, 150, 450, 900, 1500…
export const levelXp = n => 75 * n * (n - 1);
export const rankOf = level => RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 3))];
export const questId = k => (dayNumber(k) * 8) % QUESTS.length;
export const questOf = k => QUESTS[questId(k)];

// Jeu du jour : chaque groupe de 4 jours contient les 4 jeux mélangés, jamais deux fois le même de suite.
function gameDraw(n) {
  const mix = b => { const l = [...GAMES]; let h = (b * 2654435761) >>> 0; for (let i = 3; i > 0; i--) { h = (Math.imul(h ^ (h >>> 15), 2246822519) + i) >>> 0; const j = h % (i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const b = Math.floor(n / 4), l = mix(b);
  if (l[0] === mix(b - 1)[3]) [l[0], l[1]] = [l[1], l[0]];
  return l[n % 4];
}
// calm : mouvement réduit, le jeu le plus agité est remplacé.
export function gameOf(k, calm = false) {
  const n = dayNumber(k), g = gameDraw(n);
  return calm && g === 'tape' ? GAMES.find(x => x !== 'tape' && x !== gameDraw(n - 1) && x !== gameDraw(n + 1)) : g;
}
// Jour dont le jeu reste à jouer : aujourd'hui, sinon hier (validé après minuit). game : essais faits, ou 'won'.
export const gameDay = (state, today) => [today, addDays(today, -1)].find(k => {
  const d = state.days[k];
  return k >= state.start && d?.s === 'ok' && d.game !== 'won' && (d.game || 0) < TRIES;
}) || null;

export function compute(state, today) {
  let streak = 0, best = 0, total = 0, slips = 0, quests = 0, weekends = 0, comebacks = 0, corks = 0, afterSlip = false;
  const pending = [], days = state.days;
  for (let k = state.start; k <= today; k = addDays(k, 1)) {
    const d = days[k] || {};
    if (d.quest) quests++;
    if (d.game === 'won') corks++;
    if (d.s === 'ok') {
      total++; streak++; best = Math.max(best, streak);
      if (afterSlip) comebacks++;
      afterSlip = false;
      const prev = addDays(k, -1);
      if (toDate(k).getDay() === 0 && prev >= state.start && days[prev]?.s === 'ok') weekends++;
    } else if (d.s === 'slip') {
      slips++; streak = 0; afterSlip = true;
    } else if (k < today) pending.push(k); // un oubli ne casse pas la série
  }
  const perDate = {};
  for (const u of state.urges) perDate[u] = (perDate[u] || 0) + 1;
  const paidUrges = Object.values(perDate).reduce((a, n) => a + Math.min(n, URGES_PER_DAY), 0);

  const s = { streak, best, total, slips, quests, weekends, comebacks, corks, pending, urges: state.urges.length,
    drinks: total * state.perDay, saved: total * state.perDay * state.price, altitude: altitude(total) };
  s.badges = BADGES.filter(b => b.get(s) >= b.goal).map(b => b.id);
  s.xp = total * XP.day + quests * XP.quest + paidUrges * XP.urge + s.badges.length * XP.badge
    + Object.entries(MILESTONES).reduce((a, [n, x]) => a + (best >= n ? x : 0), 0);
  s.outfits = OUTFITS.filter(o => o.corks <= corks).map(o => o.id);
  s.level = 1;
  while (s.xp >= levelXp(s.level + 1)) s.level++;
  s.rank = rankOf(s.level);
  s.levelPct = (s.xp - levelXp(s.level)) / (levelXp(s.level + 1) - levelXp(s.level));
  s.waypoint = WAYPOINTS.filter(w => w.alt <= s.altitude).pop();
  s.next = WAYPOINTS.find(w => w.alt > s.altitude) || null;
  s.daysToNext = s.next ? daysTo(s.next.alt) - total : 0;
  s.chests = Math.max(0, Math.min(Math.floor(total / 7), ITEMS.length * FINISHES.length) - state.items.length);
  s.nextMilestone = Object.keys(MILESTONES).map(Number).find(n => n > streak) || null;
  return s;
}

// Tire un objet jamais obtenu, les finitions rares sortant moins souvent.
export function drawItem(owned, rnd = Math.random) {
  const left = [];
  for (const i of ITEMS) for (const f of FINISHES) if (!owned.includes(`${i.id}:${f.id}`)) left.push([`${i.id}:${f.id}`, f.weight]);
  let r = rnd() * left.reduce((a, [, w]) => a + w, 0);
  for (const [id, w] of left) if ((r -= w) < 0) return id;
  return left.at(-1)?.[0] ?? null;
}

// Nettoie un contenu importé ou relu. Renvoie null s'il n'est pas exploitable.
export function sanitize(raw, today) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !isKey(raw.start) || !raw.days || typeof raw.days !== 'object') return null;
  const num = (x, def, max) => (Number.isFinite(x) && x >= 0 && x <= max ? x : def);
  const text = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
  const list = x => (Array.isArray(x) ? x : []);
  const out = newState(today);
  out.ready = raw.ready === true;
  out.start = raw.start > today ? today : raw.start;
  out.perDay = num(raw.perDay, 2, 50);
  out.price = num(raw.price, 3, 500);
  out.reasons = list(raw.reasons).map(r => text(r, 120).trim()).filter(Boolean).slice(0, 12);
  out.urges = list(raw.urges).filter(isKey);
  const ids = new Set(ITEMS.flatMap(i => FINISHES.map(f => `${i.id}:${f.id}`)));
  out.items = [...new Set(list(raw.items))].filter(i => ids.has(i));
  out.lastExport = isKey(raw.lastExport) ? raw.lastExport : null;
  out.place = cleanPlace(raw.place);
  out.fun = raw.fun !== false;
  out.outfit = OUTFITS.some(o => o.id === raw.outfit) ? raw.outfit : null;
  for (const [k, d] of Object.entries(raw.days)) {
    if (!isKey(k) || !d || typeof d !== 'object') continue;
    const e = {};
    if (d.s === 'ok' || d.s === 'slip') e.s = d.s;
    if (Number.isInteger(d.mood) && d.mood >= 1 && d.mood <= 5) e.mood = d.mood;
    if (d.quest === true) e.quest = true;
    if (d.game === 'won' || (Number.isInteger(d.game) && d.game >= 1 && d.game <= TRIES)) e.game = d.game;
    if (text(d.note, 500)) e.note = text(d.note, 500);
    if (Object.keys(e).length) out.days[k] = e;
  }
  return out;
}
