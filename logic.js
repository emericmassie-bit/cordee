// Règles du jeu : boire moins, un objectif par semaine et un sommet par mois. Un verre ne fait jamais rien perdre.
// Fonctions pures : tout est recalculé depuis le journal des jours, donc une correction dans le passé remet tout juste.

import { cleanPlace } from './ciel.js';

export const DEFAULT_START = '2027-01-01';
export const XP = { day: 100, quest: 30, urge: 40, badge: 50, cap: 100, less: 200 };
export const UNLOCK_HOUR = 21; // une journée ne se valide que le soir, ou plus tard
export const URGES_PER_DAY = 3; // envies récompensées par jour

// Repères français : 10 verres par semaine au plus, 2 par jour au plus (https://www.sante.fr/node/797821).
export const GOAL = { days: 3, cap: 10 };
export const LIMITS = { days: [1, 7], cap: [0, 70], n: [1, 99] };

// Paliers payés une fois, en jours sans alcool cumulés.
export const MILESTONES = { 3: 50, 7: 150, 14: 250, 30: 500, 60: 750, 90: 1000, 180: 2000, 365: 5000 };

// Un sommet par mois, de janvier à décembre. Altitudes vérifiées en janvier 2027 ; mont Blanc : mesure de 2026.
export const MOUNTAINS = [
  [1247, 'Ballon d’Alsace'], [1424, 'Grand Ballon'], [1465, 'Puy de Dôme'], [1886, 'Puy de Sancy'],
  [1910, 'Mont Ventoux'], [2706, 'Monte Cinto'], [2784, 'Canigou'], [3298, 'Vignemale'],
  [3842, 'Aiguille du Midi'], [3983, 'La Meije'], [4102, 'Barre des Écrins'], [4807, 'Mont Blanc'],
].map(([alt, name]) => ({ alt, name }));
export const CAMPS = 4; // entre le départ et le sommet : cinq tronçons, un par décor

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

// Les badges old (jours de suite, reprise) ne se gagnent plus : seuls ceux obtenus avant ce changement restent, dans state.kept.
const B = (id, mark, name, desc, get, goal, old = false) => ({ id, mark, name, desc, get, goal, old });
export const BADGES = [
  B('t1', '1', 'Premier pas', 'Valider un premier jour', s => s.total, 1),
  B('s3', '3', 'Trois d’affilée', '3 jours de suite', s => s.best, 3, true),
  B('s7', '7', 'Semaine pleine', '7 jours de suite', s => s.best, 7, true),
  B('s14', '14', 'Quinzaine', '14 jours de suite', s => s.best, 14, true),
  B('s30', '30', 'Mois entier', '30 jours de suite', s => s.best, 30, true),
  B('s60', '60', 'Deux mois', '60 jours de suite', s => s.best, 60, true),
  B('s90', '90', 'Trois mois', '90 jours de suite', s => s.best, 90, true),
  B('s180', '180', 'Mi-parcours', '180 jours de suite', s => s.best, 180, true),
  B('s365', '365', 'Une année', '365 jours de suite', s => s.best, 365, true),
  B('h1', '1 S', 'Semaine tenue', 'Atteindre son objectif de la semaine', s => s.held, 1),
  B('h4', '4 S', 'Bon rythme', '4 semaines tenues', s => s.held, 4),
  B('h12', '12 S', 'Saison', '12 semaines tenues', s => s.held, 12),
  B('h26', '26 S', 'Pas régulier', '26 semaines tenues', s => s.held, 26),
  B('h52', '52 S', 'Cinquante-deux', '52 semaines tenues', s => s.held, 52),
  B('a1', '▲ 1', 'Premier sommet', 'Atteindre le sommet du mois', s => s.summits, 1),
  B('a3', '▲ 3', 'Trois sommets', '3 sommets atteints', s => s.summits, 3),
  B('a6', '▲ 6', 'Six sommets', '6 sommets atteints', s => s.summits, 6),
  B('a12', '▲ 12', 'Douze sommets', '12 sommets atteints', s => s.summits, 12),
  B('l1', '↓ 1', 'Moins qu’avant', 'Un mois avec moins de verres', s => s.less, 1),
  B('l3', '↓ 3', 'Main légère', '3 mois réussis', s => s.less, 3),
  B('l6', '↓ 6', 'Nouveau cap', '6 mois réussis', s => s.less, 6),
  B('l12', '↓ 12', 'Douze mois légers', '12 mois réussis', s => s.less, 12),
  B('t10', '10', 'Dix en poche', '10 jours au total', s => s.total, 10),
  B('t50', '50', 'Cinquante', '50 jours au total', s => s.total, 50),
  B('t100', '100', 'Cent jours', '100 jours au total', s => s.total, 100),
  B('t200', '200', 'Deux cents', '200 jours au total', s => s.total, 200),
  B('w1', 'S+D', 'Week-end clair', 'Un samedi et un dimanche sans alcool', s => s.weekends, 1),
  B('w4', '×4', 'Quatre week-ends', '4 week-ends sans alcool', s => s.weekends, 4),
  B('w12', '×12', 'Douze week-ends', '12 week-ends sans alcool', s => s.weekends, 12),
  B('u1', '10′', 'La vague passe', 'Surmonter une envie', s => s.urges, 1),
  B('u5', '×5', 'Pied sûr', 'Surmonter 5 envies', s => s.urges, 5),
  B('u20', '×20', 'Roc', 'Surmonter 20 envies', s => s.urges, 20),
  B('q7', '7 D', 'Curiosité', 'Relever 7 défis', s => s.quests, 7),
  B('q30', '30 D', 'Touche-à-tout', 'Relever 30 défis', s => s.quests, 30),
  B('r1', '↗', 'Repartir', 'Un jour sans alcool juste après un jour avec', s => s.comebacks, 1, true),
  B('m100', '100 €', 'Cagnotte', '100 € économisés les jours sans alcool', s => Math.floor(s.okSaved), 100),
  B('d100', '100 v', 'Cent verres', '100 verres évités les jours sans alcool', s => Math.floor(s.okDrinks), 100),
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
  goals: [{ from: today, ...GOAL }], kept: [], review: null,
});

// --- Objectifs : historique daté. Le premier vaut aussi pour tout ce qui précède. ---
// Une période prend l'objectif le moins exigeant en vigueur pendant sa durée : une baisse vaut donc tout de suite,
// une hausse attend la semaine et le mois suivants, et le passé garde ses anciens objectifs.
export function goalFor(state, from, to = from) {
  const l = state.goals, i = Math.max(0, l.findLastIndex(g => g.from <= from)), on = l.filter((g, k) => k === i || (k > i && g.from <= to));
  return { days: Math.min(...on.map(g => g.days)), cap: Math.max(...on.map(g => g.cap)) };
}
export const goalNow = state => state.goals.at(-1);
// Un choix fait le même jour remplace le précédent.
export function setGoal(state, from, { days, cap }) {
  const l = state.goals.filter(g => g.from < from), last = l.at(-1);
  return last && last.days === days && last.cap === cap ? l : [...l, { from, days, cap }];
}
// Objectif ramené aux jours disponibles : période commencée en route, ou mois entier.
const share = (days, avail) => Math.max(1, Math.round(days * avail / 7));
export const weekStart = k => addDays(k, -((toDate(k).getDay() + 6) % 7));
export const monthEnd = m => { const [y, n] = m.split('-').map(Number); return key(new Date(y, n, 0, 12)); };
export const monthAdd = (m, n) => { const [y, i] = m.split('-').map(Number); return key(new Date(y, i - 1 + n, 1, 12)).slice(0, 7); };

function tally(state, from, to, today) {
  const o = { from, to, avail: 0, days: 0, drinks: 0, unknown: 0, drank: 0, blank: 0 };
  for (let k = from < state.start ? state.start : from; k <= to; k = addDays(k, 1)) {
    o.avail++;
    const d = k <= today ? state.days[k] : null;
    if (d?.s === 'ok') o.days++;
    else if (d?.s === 'slip') { o.drank++; if (d.n) o.drinks += d.n; else o.unknown++; } // ancien jour : nombre non noté
    else o.blank++;
  }
  return o;
}
export function weekOf(state, k, today) {
  const from = weekStart(k), to = addDays(from, 6), t = tally(state, from, to, today), g = goalFor(state, from, to);
  const goal = share(g.days, t.avail);
  return { ...t, goal, cap: g.cap, held: t.days >= goal, over: to < today,
    capped: to < today && t.avail > 0 && !t.blank && !t.unknown && t.drinks <= g.cap };
}
// m : AAAA-MM. camp : 0 au départ, CAMPS au dernier camp.
export function monthOf(state, m, today) {
  const from = `${m}-01`, to = monthEnd(m), t = tally(state, from, to, today), goal = share(goalFor(state, from, to).days, t.avail);
  const mountain = MOUNTAINS[+m.slice(5) - 1], top = t.days >= goal;
  return { ...t, month: m, goal, mountain, top, over: to < today, camp: Math.min(CAMPS, Math.floor(t.days * (CAMPS + 1) / goal)),
    alt: Math.round(mountain.alt * Math.min(1, t.days / goal)) };
}
// Boire moins que le mois d'avant, en moyenne par jour. target : verres à ne pas dépasser, null si le mois d'avant ne permet
// pas de comparer. Déjà à la moitié du plafond ou moins, on tient : la cible ne descend jamais plus bas.
// less : mois fini, entièrement noté et chiffré, cible respectée.
export const REF_DAYS = 14; // mois de référence commencé en route : jours au minimum
export function lessOf(m, prev, cap) {
  if (!prev || prev.avail < REF_DAYS || prev.blank || prev.unknown) return { target: null, less: false };
  const target = Math.max(Math.ceil(prev.drinks * m.avail / prev.avail) - 1, Math.floor(cap / 2 * m.avail / 7));
  return { target, less: m.over && !m.blank && !m.unknown && m.drinks <= target };
}
// Tronçon affiché : de camp en camp. zone : numéro du décor. to === goal : le drapeau est celui du sommet.
export function section({ days, goal }) {
  const n = Math.min(days, goal - 1), edge = i => Math.ceil(goal * i / (CAMPS + 1));
  let i = CAMPS;
  while (edge(i) > n) i--;
  let j = i + 1;
  while (edge(j) <= n) j++;
  return { from: edge(i), to: edge(j), zone: i, next: j, camp: j <= CAMPS && edge(j) < goal };
}
// Mois terminé dont le bilan reste à lire : le dernier, s'il contient au moins un jour noté.
export function reviewDue(state, today) {
  const m = monthAdd(today.slice(0, 7), -1);
  if (m <= (state.review || '') || m < state.start.slice(0, 7)) return null;
  const t = monthOf(state, m, today);
  return t.days + t.drank ? m : null;
}
// Choix fait au bilan : il vaut dès le 1er si le nouveau mois est encore vierge, sinon comme tout changement.
export function reviewFrom(state, today) {
  const t = monthOf(state, today.slice(0, 7), today);
  return t.days + t.drank ? today : t.from;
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

// Ancienne règle, pour reprendre les badges déjà gagnés : un oubli ne cassait pas la suite, un jour avec alcool oui.
function oldStreaks(state, today) {
  let run = 0, best = 0, comebacks = 0, after = false;
  for (let k = state.start; k <= today; k = addDays(k, 1)) {
    const s = state.days[k]?.s;
    if (s === 'ok') { best = Math.max(best, ++run); if (after) comebacks++; after = false; } else if (s === 'slip') { run = 0; after = true; }
  }
  return { best, comebacks };
}

export function compute(state, today) {
  let total = 0, slips = 0, quests = 0, weekends = 0, corks = 0, before = 0, drunk = 0;
  const pending = [], days = state.days, weeks = [], months = [];
  for (let k = state.start; k <= today; k = addDays(k, 1)) {
    const d = days[k] || {};
    if (d.quest) quests++;
    if (d.game === 'won') corks++;
    if (d.s === 'ok') {
      total++; before += state.perDay;
      const prev = addDays(k, -1);
      if (toDate(k).getDay() === 0 && prev >= state.start && days[prev]?.s === 'ok') weekends++;
    } else if (d.s === 'slip') {
      slips++;
      if (d.n) { before += state.perDay; drunk += d.n; }
    } else if (k < today) pending.push(k);
  }
  for (let k = weekStart(state.start); k <= today; k = addDays(k, 7)) weeks.push(weekOf(state, k, today));
  for (let m = state.start.slice(0, 7); m <= today.slice(0, 7); m = monthAdd(m, 1)) {
    const o = monthOf(state, m, today);
    months.push({ ...o, ...lessOf(o, months.at(-1), goalFor(state, o.from, o.to).cap) });
  }
  const perDate = {};
  for (const u of state.urges) perDate[u] = (perDate[u] || 0) + 1;
  const paidUrges = Object.values(perDate).reduce((a, n) => a + Math.min(n, URGES_PER_DAY), 0);

  // drinks et saved : habitude d'avant moins verres notés, jamais sous zéro. Les jours sans nombre ne comptent pas.
  // Les badges prennent une base qui ne peut que monter : les seuls jours sans alcool.
  const drinks = Math.max(0, before - drunk), okDrinks = total * state.perDay;
  const s = { total, slips, quests, weekends, corks, pending, weeks, months, week: weeks.at(-1), month: months.at(-1),
    held: weeks.filter(w => w.held).length, capped: weeks.filter(w => w.capped).length, summits: months.filter(m => m.top).length, less: months.filter(m => m.less).length,
    urges: state.urges.length, drinks, saved: drinks * state.price, okDrinks, okSaved: okDrinks * state.price };
  s.badges = BADGES.filter(b => (b.old ? state.kept.includes(b.id) : b.get(s) >= b.goal)).map(b => b.id);
  s.xp = total * XP.day + quests * XP.quest + paidUrges * XP.urge + s.badges.length * XP.badge + s.capped * XP.cap + s.less * XP.less
    + Object.entries(MILESTONES).reduce((a, [n, x]) => a + (total >= n ? x : 0), 0);
  s.outfits = OUTFITS.filter(o => o.corks <= corks).map(o => o.id);
  s.level = 1;
  while (s.xp >= levelXp(s.level + 1)) s.level++;
  s.rank = rankOf(s.level);
  s.levelPct = (s.xp - levelXp(s.level)) / (levelXp(s.level + 1) - levelXp(s.level));
  const won = Math.max(Math.floor(total / 7), s.held) + s.summits + s.less;
  s.chests = Math.max(0, Math.min(won, ITEMS.length * FINISHES.length) - state.items.length);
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

// Sauvegarde d'avant les objectifs à la semaine et au mois.
export const isOld = raw => !Array.isArray(raw?.goals);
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
    if (e.s === 'slip' && Number.isInteger(d.n) && d.n >= LIMITS.n[0] && d.n <= LIMITS.n[1]) e.n = d.n;
    if (Object.keys(e).length) out.days[k] = e;
  }
  const within = (x, [a, b]) => Number.isInteger(x) && x >= a && x <= b;
  const goals = list(raw.goals).filter(g => g && isKey(g.from) && within(g.days, LIMITS.days) && within(g.cap, LIMITS.cap))
    .map(({ from, days, cap }) => ({ from, days, cap })).sort((a, b) => (a.from < b.from ? -1 : 1)).filter((g, i, l) => g.from !== l[i + 1]?.from);
  out.goals = goals.length ? goals : [{ from: out.start, ...GOAL }];
  out.review = typeof raw.review === 'string' && isKey(`${raw.review}-01`) ? raw.review : null;
  const old = BADGES.filter(b => b.old), was = isOld(raw) ? oldStreaks(out, today) : null; // reprise : badges « de suite » déjà gagnés
  out.kept = old.filter(b => (was ? b.get(was) >= b.goal : list(raw.kept).includes(b.id))).map(b => b.id);
  return out;
}
