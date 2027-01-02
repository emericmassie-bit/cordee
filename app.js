import * as L from './logic.js';
import * as M from './ciel.js';
import { scene, item, pose, progress, zoneOf, figure, peak } from './scene.js';
import { bouletOf, lineOf, shapeOf, drawBoulet } from './boulets.js';
import { INFO, play } from './jeux.js';
import { messageOf, SOURCES } from './messages.js';
import { guideOf, drawStep } from './defis.js';

const STORE = 'cordee.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pl = (n, w) => `${n.toLocaleString('fr-FR')} ${w}${n >= 2 ? 's' : ''}`;
const num = n => Math.round(n).toLocaleString('fr-FR');
const euro = n => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const day = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => L.toDate(k).toLocaleDateString('fr-FR', o);
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const device = L.platform(navigator.userAgent, navigator.maxTouchPoints);

// --- Installation : Android et ordinateur la proposent par un événement, l'iPhone seulement par son menu ---
let installer = null, justInstalled = false;
const showInstall = () => document.querySelectorAll('[data-can]').forEach(x => { x.hidden = (x.dataset.can === 'yes') !== !!installer; });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; showInstall(); });
addEventListener('appinstalled', () => {
  installer = null; justInstalled = true; showInstall();
  if (!S.ready) { intro = 1; render(); } else message('Cordée est installée', 'Ouvre-la maintenant depuis son icône. Tes jours y sont déjà.');
});
async function install() {
  const e = installer;
  if (!e) return;
  installer = null; // une demande ne sert qu'une fois
  try { await e.prompt(); await e.userChoice; } catch { /* les consignes prennent le relais */ }
  showInstall();
}
const link = location.origin + location.pathname;
async function copyLink() {
  let ok = true;
  try { await navigator.clipboard.writeText(link); } catch { ok = false; }
  const p = $('#copied'); if (p) p.textContent = ok ? 'Lien copié. Colle-le dans ton navigateur.' : 'Copie impossible. Recopie l’adresse ci-dessus.';
}

// --- État ---
let today = L.key(new Date()), tab = 'home', month = today.slice(0, 7), intro = 0, saveFailed = false;
let news = false; // données d'avant les objectifs à la semaine et au mois : un écran explique le changement, une fois
let S = load(), C = L.compute(S, today);

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE)), s = L.sanitize(raw, today);
    if (s) news = s.ready && L.isOld(raw);
    return s || L.newState(today);
  } catch { return L.newState(today); }
}
function commit(change) {
  const before = C;
  change(S);
  try { localStorage.setItem(STORE, JSON.stringify(S)); saveFailed = false; } catch { saveFailed = true; }
  C = L.compute(S, today);
  render();
  return before;
}
function setDay(k, patch) {
  const d = { ...S.days[k], ...patch };
  for (const f in d) if (d[f] == null || d[f] === '' || d[f] === false) delete d[f];
  if (Object.keys(d).length) S.days[k] = d; else delete S.days[k];
}
// --- Ciel : soleil calculé, météo relue toutes les 20 min, oubliée au bout de 3 h sans réseau ---
const WSTORE = 'cordee.meteo';
let W = null, wBusy = false, wTry = 0;
try { W = JSON.parse(localStorage.getItem(WSTORE)); } catch { /* pas de cache */ }
const wxNow = () => (W && S.place && W.lat === S.place.lat && W.lon === S.place.lon && Date.now() - W.at < 108e5 && Date.now() >= W.at ? M.weather(W.code) : null);
const env = () => { const wx = wxNow(); return { sky: M.sun(new Date(), S.place || M.DEFAULT_PLACE), wx, wind: wx ? +W.wind || 0 : 0, wear: worn() }; };
const worn = () => (C.outfits.includes(S.outfit) ? S.outfit : null);
const wxText = () => { const wx = wxNow(); return wx ? `${String(Math.round(+W.temp || 0)).replace('-', '−')}°, ${wx.name.toLowerCase()}` : S.place ? esc(S.place.name) : 'Choisir ma ville'; };
async function loadWeather() {
  const p = S.place;
  if (!p || wBusy || document.hidden || (wxNow() && Date.now() - W.at < 12e5) || Date.now() - wTry < 6e4) return;
  wBusy = true; wTry = Date.now();
  try {
    const w = await M.fetchWeather(p);
    if (S.place === p) { W = w; try { localStorage.setItem(WSTORE, JSON.stringify(w)); } catch { /* cache facultatif */ } }
  } catch { /* hors ligne : le soleil suffit */ }
  wBusy = false;
  if (S.place !== p) { wTry = 0; return loadWeather(); }
  refreshSky();
}
// Ne remplace que le dessin, pour ne pas gêner un appui en cours.
let skyAt = 0;
function refreshSky() {
  skyAt = Date.now();
  const svg = $('#view .hero > svg');
  if (!svg || stopPlay) return;
  svg.outerHTML = scene(S.ready ? C.month : START, env());
  const t = $('#wx'); if (t) t.innerHTML = wxText();
}
const needsBackup = () => C.total >= 14 && (!S.lastExport || L.addDays(S.lastExport, 30) <= today);

// --- Petits morceaux ---
const START = { days: 0, goal: 13 }; // décor de l'accueil avant le premier jour
// Compteur − / +. Sans valeur (ancien jour non chiffré), il affiche « ? » jusqu'au premier appui.
const unit = (v, label) => (v !== '' && v != null && +v < 2 ? label.replace(/^(jour|verre)s/, '$1') : label);
const step = (name, v, [min, max], label, cls = '') => `<div class="step ${cls}" role="group" aria-label="${label}"><button type="button" data-act="count" data-v="-1" data-min="${min}" data-max="${max}" aria-label="Moins">−</button><span><b aria-live="polite">${v ?? '?'}</b><small data-many="${label}">${unit(v, label)}</small></span><button type="button" data-act="count" data-v="1" data-min="${min}" data-max="${max}" aria-label="Plus">+</button><input type="hidden" name="${name}" value="${v ?? ''}"></div>`;
function count(v, b) {
  const g = b.closest('.step'), i = g.querySelector('input'), { min, max } = b.dataset;
  i.value = i.value === '' ? min : Math.max(+min, Math.min(+max, +i.value + +v));
  g.querySelector('b').textContent = i.value;
  const t = g.querySelector('small'); t.textContent = unit(i.value, t.dataset.many);
}
const glasses = d => (d.n ? pl(d.n, 'verre') : 'verres non notés');
const monthName = m => day(`${m}-01`, { month: 'long' });
const ofMonth = m => monthName(m).replace(/^([ao])?/, (_, v) => (v ? `d’${v}` : 'de ')); // d’avril, de mai
const range = w => `${day(w.from, w.from.slice(0, 7) === w.to.slice(0, 7) ? { day: 'numeric' } : { day: 'numeric', month: 'short' })} au ${day(w.to, { day: 'numeric', month: 'short' })}`;
const campName = m => (m.top ? 'Sommet atteint' : m.camp ? `Camp ${m.camp} atteint` : 'Au départ');
const REPERES = '<p class="small mute">Les repères français : 10 verres par semaine au plus, 2 par jour au plus, et des jours sans alcool (<a href="https://www.sante.fr/node/797821" target="_blank" rel="noopener">sante.fr</a>). C’est un plafond, pas un but à atteindre.</p>';
const goalFields = () => { const g = L.goalNow(S); return `${step('days', g.days, L.LIMITS.days, 'jours sans alcool par semaine, au moins')}${step('cap', g.cap, L.LIMITS.cap, 'verres par semaine, au plus')}${REPERES}`; };
// Une hausse attend la semaine et le mois suivants : dire quand elle commence.
function goalWait() {
  const g = L.goalNow(S), l = [];
  if (C.week.cap !== g.cap || L.goalFor(S, C.week.from, C.week.to).days !== g.days) l.push('lundi pour la semaine');
  if (L.goalFor(S, C.month.from, C.month.to).days !== g.days) l.push(`le 1er ${monthName(L.monthAdd(C.month.month, 1))} pour la montagne`);
  return l.length ? `Ce qui est plus exigeant commence ${l.join(', et ')}.` : '';
}
const MOODS = ['Très dur', 'Difficile', 'Moyen', 'Bien', 'Très bien'];
const face = i => `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13"/><path d="M11.500 12.500v.5M20.500 12.500v.5"/><path d="M10 ${[23, 22, 20.5, 19, 18.5][i]}Q16 ${[15, 18, 20.5, 24, 27][i]} 22 ${[23, 22, 20.5, 19, 18.5][i]}"/></svg>`;
const ICON = {
  home: '<path d="M3 20 10 7l4 7 2-3 5 9Z"/>', log: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  win: '<path d="M7 4h10v6a5 5 0 0 1-10 0ZM7 6H4c0 4 1 5 3 5M17 6h3c0 4-1 5-3 5M12 15v5M8 20h8"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-5 4-6 8-6s7 1 8 6"/>',
};
const chestIcon = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 14a8 8 0 0 1 8-8h8a8 8 0 0 1 8 8Z" fill="#8a4a22"/><rect x="4" y="14" width="24" height="13" rx="2" fill="#6b3616"/><rect x="13" y="11" width="6" height="8" rx="2" fill="#fff"/></svg>';
const REASONS = ['Mieux dormir', 'Avoir plus d’énergie', 'Ma santé', 'Mes proches', 'Mon budget', 'Retrouver ma fierté', 'Avoir les idées claires', 'Perdre du poids'];
const TRIGGERS = ['Stress', 'Fatigue', 'Ennui', 'Soirée', 'Repas', 'Tristesse', 'Habitude'];

// --- Écrans ---
function render() {
  if (stopPlay) stopPlay(); // un nouvel affichage remplace le décor : l'animation se termine ici
  const v = $('#view'), y = v.scrollTop;
  $('#tabs').hidden = !S.ready;
  v.className = S.ready && tab === 'home' ? 'home' : '';
  v.innerHTML = S.ready ? { home, log, win, me }[tab]() : welcome();
  v.scrollTop = y;
  $('#tabs').innerHTML = [['home', 'Aujourd’hui'], ['log', 'Carnet'], ['win', 'Trophées'], ['me', 'Moi']].map(([id, n]) =>
    `<button data-act="tab" data-v="${id}" ${tab === id ? 'aria-current="page"' : ''} class="${id === 'win' && C.chests || id === 'me' && needsBackup() ? 'dot' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>${n}</button>`).join('');
}

const waitText = () => {
  const n = new Date(), min = L.UNLOCK_HOUR * 60 - n.getHours() * 60 - n.getMinutes(), h = Math.floor(min / 60);
  return `Encore ${h ? `${h} h ${String(min % 60).padStart(2, '0')}` : `${min} min`} pour valider ta journée`;
};
const altText = ({ month: m }) => {
  const s = L.section(m), n = s.to - m.days;
  return `<b>${m.mountain.name}</b><br>${num(m.alt)} m, ${m.top ? 'sommet atteint' : `${s.camp ? `camp ${s.next}` : 'sommet'} dans ${pl(n, 'jour')}`}`;
};
// Verres connus, plus les anciens jours dont le nombre n'a pas été noté.
const drunk = w => [(w.drinks || !w.unknown) && pl(w.drinks, 'verre'), w.unknown && `${pl(w.unknown, 'jour')} sans nombre de verres`].filter(Boolean).join(' et ');
const capText = w => `${drunk(w)} cette semaine${w.unknown && w.drinks <= w.cap ? `, pour un plafond de ${w.cap}.` : w.drinks <= w.cap ? `. Il en reste ${w.cap - w.drinks} dans ton plafond de ${w.cap}.` : `, pour un plafond de ${w.cap}. Tu ne perds rien.`}`;
const weekText = w => `${w.unknown ? drunk(w) : w.drinks ? `${pl(w.drinks, 'verre')} noté${w.drinks > 1 ? 's' : ''}` : 'Aucun verre noté'}, plafond ${w.cap}`;
// Le Boulet du jour : présent tant que la journée n'est pas notée, chassé par la validation.
// Sa bulle prend la place de l'altitude pendant 7 secondes, pour ne jamais cacher le grimpeur.
let taps = 0, talkEnd = 0, talkTimer = 0;
function talk() {
  talkEnd = Date.now() + 7000; clearTimeout(talkTimer);
  $('.low')?.classList.toggle('parle', bouletShown());
  talkTimer = setTimeout(() => $('.low')?.classList.remove('parle'), 7000);
}
const bouletShown = () => S.fun && !S.days[today]?.s;
function boulet(m, say) {
  const b = bouletOf(today), shape = shapeOf(zoneOf(m)), line = say || lineOf(b, shape, taps, today);
  return `<button class="boulet ${say ? 'fuit' : progress(m) < .36 ? 'etroit' : ''}" data-act="boulet" aria-label="${b.name}${line ? ` : ${line}` : ' boude'}"><span><b>${b.name}</b>${line || '(boude)'}</span>${drawBoulet(b, shape, !line)}</button>`;
}
function home() {
  const d = S.days[today] || {}, left = L.levelXp(C.level + 1) - C.xp;
  const main = d.s === 'ok'
    ? `<div class="state"><div>Journée sans alcool validée</div><button class="link" data-act="day" data-v="${today}">Modifier</button></div>
       <div class="moods" role="group" aria-label="Humeur du jour">${MOODS.map((m, i) => `<button class="face ${d.mood === i + 1 ? 'on' : ''}" aria-pressed="${d.mood === i + 1}" aria-label="${m}" data-act="mood" data-v="${i + 1}">${face(i)}</button>`).join('')}</div>`
    : d.s === 'slip'
      ? `<div class="state"><div>C’est noté : ${glasses(d)}</div><button class="link" data-act="slip">Modifier</button></div><p class="mute">${capText(C.week)}</p>`
      : L.canValidate(today, new Date())
        ? '<button class="hold" id="hold"><i></i><span>Journée sans alcool</span><small>Maintiens appuyé</small></button>'
        : `<button class="hold" id="locked" disabled><span>Rendez-vous à ${L.UNLOCK_HOUR} h</span><small>${waitText()}</small></button>`;
  return `<div class="hero">${scene(C.month, env())}<div class="over">
    <button class="lvl" data-act="tab" data-v="win" aria-label="Niveau ${C.level}, rang ${C.rank}. Voir les trophées"><b>${C.level}</b><div><small><span>Rang ${C.rank}</span><span>encore ${num(left)} XP</span></small><div class="bar"><i style="width:${C.levelPct * 100}%"></i></div></div></button>
    <div class="count"><strong>${C.week.days}</strong><span>sur ${pl(C.week.goal, 'jour')}<br>sans alcool<br>cette semaine</span></div><p class="verres">${weekText(C.week)}</p>
    <button class="meteo" data-act="place" aria-label="Météo : ${wxText()}. Changer de ville"><span id="wx">${wxText()}</span></button><button class="meteo" data-act="mot"><span>Message du jour</span></button></div><div class="low ${bouletShown() && Date.now() < talkEnd ? 'parle' : ''}">${bouletShown() ? boulet(C.month) : ''}<p class="alt">${altText(C)}</p></div></div>
  <div class="card">
    ${saveFailed ? '<p class="note" role="alert">Sauvegarde impossible sur ce téléphone. Exporte tes données depuis « Moi ».</p>' : ''}
    ${C.pending.length ? `<button class="note" data-act="pending"><span>${C.pending.length > 1 ? `${C.pending.length} jours à confirmer` : `${day(C.pending[0], { weekday: 'long' })} à confirmer`.replace(/^./, c => c.toUpperCase())}</span><span>Répondre</span></button>` : ''}
    ${L.reviewDue(S, today) ? `<button class="note" data-act="review"><span>Ton mois ${ofMonth(L.reviewDue(S, today))}</span><span>Voir</span></button>` : ''}
    ${C.chests ? `<button class="note" data-act="chest">${chestIcon}<span style="flex:1">${C.chests > 1 ? `${C.chests} coffres à ouvrir` : 'Un coffre à ouvrir'}</span><span>Ouvrir</span></button>` : ''}
    ${gameNote()}${main}
    <div class="two">
      <button class="tile ${d.quest ? 'done' : ''}" data-act="quest"><span>${L.questOf(today)}</span><small>${d.quest ? 'Défi relevé' : 'Défi du jour, 30 XP'}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></small></button>
      <button class="tile sea" data-act="wave"><span>J’ai envie de boire</span><small>10 minutes, 40 XP</small></button>
    </div>
    ${d.s ? '' : '<button class="link" data-act="slip">J’ai bu aujourd’hui</button>'}
  </div>`;
}

function log() {
  const [y, m] = month.split('-').map(Number), first = `${month}-01`, pad = (L.toDate(first).getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
  const cells = Array.from({ length: n }, (_, i) => {
    const k = `${month}-${String(i + 1).padStart(2, '0')}`, e = S.days[k] || {}, s = e.s, off = k > today || k < S.start, pend = !off && !s && k < today;
    return `<button data-act="day" data-v="${k}" ${off ? 'disabled' : ''} class="${off ? '' : s || (pend ? 'pend' : '')} ${k === today ? 'today' : ''}" aria-label="${day(k)}${s === 'ok' ? ', sans alcool' : s === 'slip' ? `, ${glasses(e)}` : pend ? ', à confirmer' : ''}">${i + 1}${s === 'slip' ? `<small>${e.n || '?'} v.</small>` : ''}</button>`;
  }).join('');
  return `<header class="head"><h1>Carnet</h1><p>Depuis le ${day(S.start, { day: 'numeric', month: 'long', year: 'numeric' })}</p></header><div class="body">
  <section><div class="month"><button data-act="month" data-v="-1" aria-label="Mois précédent" ${month <= S.start.slice(0, 7) ? 'disabled' : ''}>‹</button><h2>${day(first, { month: 'long', year: 'numeric' })}</h2><button data-act="month" data-v="1" aria-label="Mois suivant" ${month >= today.slice(0, 7) ? 'disabled' : ''}>›</button></div>
  <div class="cal">${['lu', 'ma', 'me', 'je', 've', 'sa', 'di'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(pad)}${cells}</div>
  <div class="key"><span><i style="background:var(--ok)"></i>Sans alcool</span><span><i class="bu"></i>Verres notés</span><span><i style="background:var(--sun)"></i>À confirmer</span></div>${lessLine()}${weekList()}</section>
  <section class="figs">${[[pl(C.total, 'jour'), 'sans alcool au total'], [pl(C.held, 'semaine'), C.held > 1 ? 'tenues' : 'tenue'], [euro(C.saved), 'économisés environ'], [pl(Math.round(C.drinks), 'verre'), `${Math.round(C.drinks) > 1 ? 'évités' : 'évité'} environ`]].map(([a, b]) => `<div><b>${a}</b><span class="mute">${b}</span></div>`).join('')}</section>
  ${notes()}</div>`;
}
// Semaines du mois affiché, la plus récente en haut. Ce qui n'est pas atteint reste un simple nombre.
function weekList() {
  const l = C.weeks.filter(w => w.to >= `${month}-01` && w.from <= L.monthEnd(month)).reverse();
  return `<ul class="weeks">${l.map(w => `<li class="${w.held ? 'got' : ''}"><b>${range(w)}</b><span>${w.days} sur ${pl(w.goal, 'jour')}, ${drunk(w)}${w.capped ? `<br>Plafond respecté, +${L.XP.cap} XP` : ''}</span></li>`).join('')}</ul>`;
}
// Moins que le mois d'avant : la cible tant qu'elle tient, la réussite ensuite, et rien d'autre.
function lessLine() {
  const i = C.months.findIndex(m => m.month === month), m = C.months[i], p = C.months[i - 1];
  if (!p) return '';
  const was = monthName(p.month), t = m.less ? `Moins de verres, objectif du mois réussi : un coffre et ${L.XP.less} XP.`
    : m.over ? '' : m.target == null ? (p.avail >= L.REF_DAYS ? `Pour comparer avec ${was}, complète ${pl(p.blank + p.unknown, 'jour')} de ce mois-là.` : '')
      : m.drinks <= m.target ? `${drunk(m)} ce mois-ci, ${num(p.drinks)} en ${was}. Moins de ${m.target + 1} à la fin du mois : un coffre et ${L.XP.less} XP.` : '';
  return t && `<p class="moins ${m.less ? 'got' : ''}">${t}</p>`;
}
function notes() {
  const l = Object.entries(S.days).filter(([k, d]) => d.note && k <= today).sort().reverse().slice(0, 10);
  return l.length ? `<section><h2>Dernières notes</h2>${l.map(([k, d]) => `<div><b>${day(k)}</b><p class="mute" style="overflow-wrap:anywhere;white-space:pre-line">${esc(d.note)}</p></div>`).join('')}</section>` : '';
}

const medal = code => { const [i, f] = code.split(':'); return { html: `<div class="medal ${f}">${item(i)}</div>`, name: L.ITEMS.find(x => x.id === i).name, finish: L.FINISHES.find(x => x.id === f).name }; };
function summits() {
  return `<section><h2>${C.summits > 1 ? `${C.summits} sommets atteints` : C.summits ? 'Un sommet atteint' : 'Mes sommets'}</h2><div class="peaks">${L.MOUNTAINS.map((m, i) => {
    const l = C.months.filter(x => x.mountain === m).sort((a, b) => b.top - a.top || b.camp - a.camp), best = l[0], now = C.month.mountain === m;
    return `<div class="${best ? 'on' : ''}">${peak(i, { ...best, on: !!best })}<b>${m.name}</b><small>${num(m.alt)} m<br>${best?.top ? 'Sommet atteint' : now ? `En route${best.camp ? `, camp ${best.camp}` : ''}` : best ? campName(best) : day(`2027-${String(i + 1).padStart(2, '0')}-01`, { month: 'long' }).replace(/^./, c => c.toUpperCase())}</small></div>`;
  }).join('')}</div><p class="mute">Une montagne par mois. Chaque jour sans alcool fait monter, dans n’importe quel ordre, et rien ne fait redescendre.</p></section>`;
}
function win() {
  const list = L.BADGES.filter(b => !b.old || C.badges.includes(b.id));
  return `<header class="head"><h1>Trophées</h1><p>Niveau ${C.level}, rang ${C.rank}, ${num(C.xp)} XP</p></header><div class="body">
  ${C.chests ? `<button class="note" data-act="chest">${chestIcon}<span style="flex:1">${C.chests > 1 ? `${C.chests} coffres à ouvrir` : 'Un coffre à ouvrir'}</span><span>Ouvrir</span></button>` : ''}
  ${summits()}
  <section><h2>${C.badges.length} badges sur ${list.length}</h2><div class="badges">${list.map(b => { const got = C.badges.includes(b.id); return `<div class="badge ${got ? 'got' : ''} k-${b.id[0]}"><div class="hex">${b.mark}</div><b>${b.name}</b><small>${b.desc}${got ? '' : `<br>${num(Math.min(b.get(C), b.goal))} / ${b.goal}`}</small></div>`; }).join('')}</div></section>
  ${wardrobe()}
  <section><h2>Collection, ${S.items.length} sur ${L.ITEMS.length * L.FINISHES.length}</h2>${S.items.length ? `<div class="items">${S.items.map(c => { const o = medal(c); return `<div>${o.html}<b>${o.name}</b><br><span class="mute">${o.finish}</span></div>`; }).join('')}</div>` : ''}
  <p class="mute">Un coffre par semaine tenue un par sommet, et un par mois avec moins de verres que le précédent.</p></section></div>`;
}

function me() {
  return `<header class="head"><h1>Moi</h1><p>Tes jours restent sur ce téléphone</p></header><div class="body">
  ${needsBackup() ? '<button class="note" data-act="export"><span>Pense à sauvegarder tes données</span><span>Exporter</span></button>' : ''}
  ${installed() ? '' : `<button class="btn" data-act="install" data-can="yes" ${installer ? '' : 'hidden'}>Installer Cordée</button>`}
  <section><h2>Mes raisons</h2>${S.reasons.length ? `<div class="chips">${S.reasons.map(r => `<span class="chip">${esc(r)}</span>`).join('')}</div>` : '<p class="mute">Elles s’affichent quand une envie arrive.</p>'}<button class="btn alt2" data-act="reasons">Modifier mes raisons</button></section>
  <section><h2>Mes objectifs</h2><form class="stack" data-form="goals">${goalFields()}${goalWait() ? `<p>${goalWait()}</p>` : ''}<button class="btn alt2">Enregistrer</button></form></section>
  <section class="help"><h2>Besoin d’aide</h2><p>Quand on buvait beaucoup chaque jour, arrêter ou réduire brusquement peut provoquer un sevrage, surtout les premiers jours. Parles-en d’abord à un médecin.</p>
    <ul class="list"><li><b>Sueurs, tremblements, forte anxiété :</b> parles-en vite à un médecin.</li><li><b>Confusion, hallucinations, convulsions :</b> appelle le 15 ou le 112 tout de suite.</li></ul>
    <a href="tel:0980980930"><span>Alcool Info Service<br><span class="small">7 j/7, 8 h à 2 h, anonyme, non surtaxé</span></span><span style="white-space:nowrap">0 980 980 930</span></a><a href="tel:15"><span>SAMU</span><span>15</span></a><a href="tel:112"><span>Urgences</span><span>112</span></a>
    <p class="small">Dans tous les cas, ton médecin peut t’accompagner. L’app ne remplace pas son avis.</p></section>
  <section><h2>Ce qui peut changer</h2><p>Après un mois sans alcool, beaucoup de participants au Dry January disent mieux dormir et avoir plus d’énergie. La tension peut aussi baisser. C’est variable selon les personnes.</p>
    <p class="small mute">Pour en savoir plus : <a href="https://www.alcool-info-service.fr" target="_blank" rel="noopener">alcool-info-service.fr</a></p></section>
  <section><h2>Ciel et météo</h2><p>${S.place ? `Le décor suit le soleil et la météo de <b>${esc(S.place.name)}</b>.` : 'Choisis ta ville : le décor suivra son soleil et sa météo.'}</p><button class="btn alt2" data-act="place">${S.place ? 'Changer de ville' : 'Choisir ma ville'}</button>
    <p class="small mute">Pour la météo, seule une position arrondie à 10 km environ est envoyée à <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, qui fournit les données.</p></section>
  <section><h2>Boulets et mini-jeux</h2><p>${S.fun ? 'Chaque jour, une bouteille ridicule essaie de te suivre. Après une journée sans alcool, un mini-jeu te permet de gagner des tenues. Si voir des bouteilles te gêne, masque tout.' : 'Les Boulets et les mini-jeux sont masqués. Tes tenues restent à toi.'}</p><button class="btn alt2" data-act="fun">${S.fun ? 'Masquer' : 'Afficher'}</button></section>
  <section><h2>Réglages</h2><form class="stack" data-form="settings">${habits()}<button class="btn alt2">Enregistrer</button></form></section>
  <section><h2>Rappel du soir</h2><p>Une app web ne peut pas t’envoyer de rappel toute seule. ${device === 'ios' ? 'Dans l’app Rappels de l’iPhone, crée' : 'Dans ton app de rappels ou ton agenda, crée'} « Valider ma journée » et répète-le chaque jour à l’heure qui te va.</p></section>
  <section><h2>Mes données</h2><p class="mute">${device === 'ios' ? 'Supprimer l’icône de l’écran d’accueil efface tout.' : 'Effacer les données de ton navigateur efface aussi tes jours.'} ${S.lastExport ? `Dernière sauvegarde le ${day(S.lastExport, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Aucune sauvegarde pour l’instant.'}</p>
    <div class="two"><button class="btn alt2" data-act="export">Exporter</button><button class="btn alt2" data-act="import">Importer</button></div><input class="vh" type="file" id="file" accept=".json,application/json" tabindex="-1" aria-hidden="true"><button class="link" data-act="wipe">Tout effacer</button></section></div>`;
}
const habits = () => `<label class="field">Début de ton suivi<input type="date" name="start" required max="${today}" min="2000-01-01" value="${S.start}"></label>
  <div class="two"><label class="field">Verres par semaine avant<input name="perWeek" inputmode="decimal" required value="${String(+(S.perDay * 7).toFixed(2)).replace('.', ',')}"></label><label class="field">Prix d’un verre, en €<input name="price" inputmode="decimal" required value="${String(S.price).replace('.', ',')}"></label></div>`;
const reasonChips = () => `<div class="chips">${[...new Set([...REASONS, ...S.reasons])].map(r => `<label class="chip"><input type="checkbox" name="r" value="${esc(r)}" ${S.reasons.includes(r) ? 'checked' : ''}>${esc(r)}</label>`).join('')}</div><label class="field">Une autre raison<input name="other" maxlength="120" autocomplete="off"></label>`;

function welcome() {
  if (!intro) intro = installed() || device === 'desktop' ? 2 : 1;
  const share = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  const skip = '<button class="btn alt2" data-act="intro" data-v="2">Continuer sans installer</button>';
  const first = justInstalled ? '<h1>Cordée est installée</h1><p>Ouvre-la maintenant depuis son icône, sur ton écran d’accueil.</p><button class="link" data-act="intro" data-v="2">Continuer ici</button>' : {
    android: `<h1>Installe Cordée</h1><p class="mute">Elle s’ouvrira comme une app, même sans connexion.</p><button class="btn bad" data-act="install" data-can="yes" ${installer ? '' : 'hidden'}>Installer Cordée</button>
      <ol class="steps" data-can="no" ${installer ? 'hidden' : ''}><li>Ouvre le menu de ton navigateur</li><li>Choisis « Installer » ou « Ajouter à l’écran d’accueil »</li><li>Ouvre Cordée depuis son icône</li></ol>${skip}`,
    inapp: `<h1>Ouvre Cordée dans ton navigateur</h1><p>Tu es dans le navigateur d’une autre app : tes jours risquent de ne pas y être conservés.</p><p class="url">${esc(link)}</p><button class="btn bad" data-act="copylink">Copier le lien</button><p id="copied" class="mute" role="status"></p><button class="link" data-act="intro" data-v="2">Continuer quand même</button>`,
    ios: `<h1>Installe Cordée d’abord</h1><p class="mute">Tes jours sont enregistrés dans l’app installée, pas dans Safari.</p><ol class="steps"><li>Touche Partager ${share} dans Safari</li><li>Choisis « Sur l’écran d’accueil »</li><li>Ouvre Cordée depuis son icône</li></ol><button class="link" data-act="intro" data-v="2">Continuer dans le navigateur</button>`,
  }[device];
  const page = {
    1: first,
    2: `<h1>Une semaine à la fois, un sommet par mois</h1><form class="stack" data-form="intro1">${habits()}<button class="btn">Continuer</button></form>`,
    3: `<h1>Tes objectifs</h1><p class="mute">Tu pourras les changer quand tu veux. Un verre ne fait jamais rien perdre.</p><form class="stack" data-form="intro2">${goalFields()}<button class="btn">Continuer</button></form>`,
    4: `<h1>Pourquoi veux-tu boire moins ?</h1><p class="mute">L’app te le rappellera quand une envie arrive.</p><form class="stack" data-form="intro3">${reasonChips()}<button class="btn bad">Commencer l’ascension</button></form>`,
  }[intro];
  return `<div class="intro"><div class="hero">${scene(START, env())}</div><div class="card">${page}</div></div>`;
}

// --- Feuilles ---
const sheet = html => { const d = $('#sheet'); d.innerHTML = html; d.scrollTop = 0; if (!d.open) d.showModal(); };
const closeSheet = () => $('#sheet').close();
const full = html => { const d = $('#full'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; };

// --- Message du jour : plein écran à la première ouverture de la journée, relisible depuis l'accueil ---
const MSTORE = 'cordee.message';
let greeted = null, afterMot = false;
try { greeted = localStorage.getItem(MSTORE); } catch { /* il s'affichera une fois par lancement */ }
function showMot() {
  const n = L.dayNumber(today), m = messageOf(n, S.perDay, S.price), why = S.reasons[n % (S.reasons.length || 1)], src = SOURCES[m.src];
  full(`<div class="party mot ${m.by ? 'dit' : m.src ? '' : 'idee'}" tabindex="-1" autofocus><svg viewBox="0 0 390 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="312" cy="52" r="34" fill="#ffc531"/><path d="M0 150 70 84l44 40 66-76 78 88 48-34 84 70v68H0Z" fill="#fff" opacity=".16"/><path d="M0 196 92 140l70 44 96-62 132 78v40H0Z" fill="#fff" opacity=".2"/></svg>
    <p class="tag">${m.label}</p><div class="say">${m.ctx ? `<p class="ctx">${m.ctx}</p>` : ''}<h2 class="${m.text.length > 120 ? 'len' : ''}">${m.by ? `«\u00a0${m.text}\u00a0»` : m.text}</h2>${m.by ? `<p><b>${m.by}</b></p>` : ''}
    ${src ? `<a href="${src[1]}" target="_blank" rel="noopener">Source : ${src[0]}${m.tr ? ' (traduit de l’anglais)' : ''}</a>` : ''}</div>
    ${why ? `<p class="why">Ta raison : <b>${esc(why)}</b></p>` : ''}<button class="btn sun" data-act="closefull">C’est parti</button></div>`);
}
// À l'ouverture : le changement de règles s'il est nouveau, le message, les jours à confirmer, puis le bilan du mois.
function hello(ask) {
  if (!S.ready || stopPlay || $('#sheet').open || $('#full').open) return;
  if (news) return showNews();
  if (greeted === today) { if (ask) follow(); return; }
  greeted = today; afterMot = true;
  try { localStorage.setItem(MSTORE, today); } catch { /* voir plus haut */ }
  showMot();
}
let thenReview = false, reviewed = null;
function follow() { if (C.pending.length) pendingSheet(); else openNext(); }
// Fête de la semaine finie, à la première ouverture de la suivante ; puis le bilan du mois s'il attend.
const WSEEN = 'cordee.semaine';
let feted = '';
try { feted = localStorage.getItem(WSEEN) || ''; } catch { /* elle s'affichera une fois par lancement */ }
function weekSeen() { feted = L.addDays(L.weekStart(today), -7); try { localStorage.setItem(WSEEN, feted); } catch { /* voir plus haut */ } }
function openNext() {
  const w = C.weeks.at(-2);
  if (!w || w.from <= feted || stopPlay || $('#sheet').open || $('#full').open) return openReview();
  weekSeen();
  if (!w.held && !w.capped) return openReview();
  thenReview = true; showWeek(w);
}
function showWeek(w) {
  const g = [w.held && ['Jours sans alcool', `${w.days} sur ${w.goal}`], w.capped && [`${pl(w.drinks, 'verre')}, plafond ${w.cap}`, `+${L.XP.cap} XP`]].filter(Boolean);
  full(`<div class="party fete"><p class="tag">Semaine du ${range(w)}</p><h2>${w.held ? 'Semaine tenue !' : 'Plafond respecté !'}</h2><div class="gains">${g.map(([a, x]) => `<div><span>${a}</span><b>${x}</b></div>`).join('')}</div><p>Une nouvelle semaine commence, à neuf.</p>
    ${C.chests ? '<button class="btn sun" data-act="chest">Ouvrir le coffre</button>' : ''}<button class="btn ${C.chests ? 'alt2' : 'sun'}" data-act="closefull">Continuer</button></div>`);
  confetti(w.held && w.capped ? 180 : 90);
}
function openReview() {
  const m = L.reviewDue(S, today);
  if (!m || m === reviewed || stopPlay || $('#sheet').open || $('#full').open) return;
  reviewed = m; showReview(); // une seule fois par lancement ; l'accueil garde un rappel tant qu'aucun choix n'est fait
}
$('#full').addEventListener('close', () => {
  if (news) { news = false; weekSeen(); commit(() => {}); return hello(true); }
  if (afterMot) { afterMot = false; talk(); follow(); } else if (thenReview) { thenReview = false; openNext(); }
});
function showNews() {
  const g = L.goalNow(S);
  full(`<div class="party news" tabindex="-1" autofocus><h2>Cordée change\u00a0: boire moins, à ton rythme</h2><ul>
    <li><b>Chaque semaine</b>${pl(g.days, 'jour')} sans alcool, et ${pl(g.cap, 'verre')} au plus. C’est un plafond, pas un but à atteindre.</li>
    <li><b>Chaque mois</b>Une montagne à gravir. En ce moment : ${C.month.mountain.name}. Tes jours déjà notés comptent.</li>
    <li><b>Un verre ne fait rien perdre</b>Tu notes combien, c’est tout. Lundi repart à neuf.</li>
    <li><b>Tout reste à toi</b>Niveau ${C.level}, badges, coffres et tenues sont conservés.</li></ul>
    <button class="btn sun" data-act="closefull">C’est parti</button><p class="small">Tes objectifs se règlent dans « Moi ».</p></div>`);
}
// Bilan du mois fini : des nombres, sans jugement, puis un choix.
function showReview() {
  const m = L.reviewDue(S, today), t = C.months.find(x => x.month === m), old = C.months.find(x => x.month === L.monthAdd(m, -1)), g = L.goalNow(S);
  const fig = (n, w, txt, was) => `<div><b>${num(n)}</b><span>${w}${n >= 2 ? 's' : ''} ${txt}</span>${old ? `<small>${monthName(old.month)} : ${num(was)}</small>` : ''}</div>`;
  const to = d => `${pl(d, 'jour')} par semaine`;
  full(`<div class="party bilan"><h2>Ton mois ${ofMonth(m)}</h2>${peak(L.MOUNTAINS.indexOf(t.mountain), t)}<p><b>${t.mountain.name}</b><br>${t.top ? 'Sommet atteint' : t.camp ? `Camp ${t.camp} atteint` : 'Dans ta collection'}</p>
    <div class="deux">${fig(t.days, 'jour', 'sans alcool', old?.days)}${fig(t.drinks, 'verre', t.drinks > 1 ? 'notés' : 'noté', old?.drinks)}</div>${t.unknown || t.blank ? `<p class="small">${[t.unknown && `${pl(t.unknown, 'jour')} sans nombre de verres`, t.blank && `${pl(t.blank, 'jour')} à confirmer`].filter(Boolean).join(', ')}</p>` : ''}
    ${t.less ? `<div class="reussi"><b>${t.drinks * old.avail < old.drinks * t.avail ? `Moins de verres qu’en ${monthName(old.month)}` : 'Tu restes bien sous ton plafond'}</b><span>Un coffre et ${L.XP.less} XP</span></div>${C.chests ? '<button class="btn sun" data-act="reviewchest">Ouvrir le coffre</button>' : ''}` : ''}<p>Et maintenant ?</p><button class="btn ${t.less && C.chests ? 'alt2' : 'sun'}" data-act="choose" data-v="0">Garder ${to(g.days)}</button>
    <div class="two">${g.days > L.LIMITS.days[0] ? `<button class="btn alt2" data-act="choose" data-v="-1">Baisser à ${g.days - 1}</button>` : ''}${g.days < L.LIMITS.days[1] ? `<button class="btn alt2" data-act="choose" data-v="1">Monter à ${g.days + 1}</button>` : ''}</div><p class="small">Le plafond de verres se règle dans « Moi ».</p></div>`);
  if (t.less) confetti(180);
}
// Le coffre prend la place du bilan, qui revient ensuite pour le choix.
function reviewChest() { reviewed = null; thenReview = true; openChest(); }
function choose(v) {
  const m = L.reviewDue(S, today), g = L.goalNow(S);
  commit(s => { s.review = m; if (+v) s.goals = L.setGoal(s, L.reviewFrom(s, today), { days: g.days + +v, cap: g.cap }); });
  $('#full').close();
  if (+v) message('C’est noté', `Ton objectif : ${pl(g.days + +v, 'jour')} sans alcool par semaine. ${goalWait() || 'Il vaut dès maintenant.'}`);
}

function daySheet(k) {
  const d = S.days[k] || {}, lock = d.s !== 'ok' && !L.canValidate(k, new Date());
  sheet(`<form class="stack" data-form="day" data-k="${k}"><h2>${day(k).replace(/^./, c => c.toUpperCase())}</h2>
    <div class="row"><div class="seg"><label><input type="radio" name="s" value="ok" ${d.s === 'ok' ? 'checked' : ''} ${lock ? 'disabled' : ''}>Sans alcool</label><label class="s"><input type="radio" name="s" value="slip" ${d.s === 'slip' ? 'checked' : ''}>J’ai bu</label></div>${step('n', d.s === 'slip' ? d.n : 1, L.LIMITS.n, 'verres ce jour-là', 'si')}</div>${lock ? `<p class="mute">« Sans alcool » se débloque à ${L.UNLOCK_HOUR} h.</p>` : ''}
    <div class="moods">${MOODS.map((m, i) => `<label class="face" title="${m}"><input type="radio" name="mood" value="${i + 1}" aria-label="${m}" ${d.mood === i + 1 ? 'checked' : ''}>${face(i)}</label>`).join('')}</div>
    <label class="field">Note<textarea name="note" maxlength="500">${esc(d.note || '')}</textarea></label>
    <button class="btn">Enregistrer</button>${d.s ? `<button type="button" class="link" data-act="clear" data-v="${k}">Remettre à confirmer</button>` : ''}</form>`);
}
function slipSheet() {
  const d = S.days[today] || {}, noted = d.s === 'slip';
  sheet(`<form class="stack" data-form="slip"><h2>Combien de verres aujourd’hui\u00a0?</h2>${step('n', noted ? d.n : 1, L.LIMITS.n, 'verres')}<p class="small mute">Un verre : 10 g d’alcool, soit 25 cl de bière à 5°. Tu pourras corriger ce soir.</p>
    <button class="btn">Noter</button>${noted ? `<button type="button" class="link" data-act="clear" data-v="${today}">Retirer cette note</button>` : '<button type="button" class="link" data-act="close">Annuler</button>'}</form>`);
}
const pendingSheet = () => sheet(`<form class="stack" data-form="pending"><h2>${C.pending.length > 1 ? 'Et ces jours-là ?' : 'Et ce jour-là ?'}</h2><p class="mute">Réponds pour ceux dont tu te souviens. Rien n’est perdu.</p>${C.pending.map(k => `<div class="row"><b>${day(k)}</b><div class="seg"><label><input type="radio" name="${k}" value="ok">Sans alcool</label><label class="s"><input type="radio" name="${k}" value="slip">J’ai bu</label></div>${step(`n:${k}`, 1, L.LIMITS.n, 'verres ce jour-là', 'si')}</div>`).join('')}
  <button class="btn">Enregistrer</button>${C.pending.length > 2 ? '<button type="button" class="link" data-act="allok">Tous sans alcool</button>' : ''}</form>`);
const confirmSheet = (title, text, label, act) => sheet(`<div class="stack"><h2>${title}</h2><p>${text}</p><button class="btn bad" data-act="${act}">${label}</button><button class="btn alt2" data-act="close">Annuler</button></div>`);
const message = (title, text) => sheet(`<div class="stack"><h2>${title}</h2><p>${text}</p><button class="btn" data-act="close">D’accord</button></div>`);

const placeSheet = () => sheet(`<form class="stack" data-form="town"><h2>Ta ville</h2><label class="field">Nom de la ville<input name="q" required minlength="2" maxlength="80" autocomplete="off" enterkeyhint="search"></label><button class="btn">Chercher</button><div class="towns" id="towns" aria-live="polite"></div><button type="button" class="btn alt2" data-act="locate">Utiliser ma position</button>${S.place ? '<button type="button" class="link" data-act="noplace">Ne plus afficher la météo</button>' : ''}</form>`);
const townNote = t => { const d = $('#towns'); if (d) d.innerHTML = `<p class="mute">${t}</p>`; };
let found = [];
function setPlace(p) { closeSheet(); wTry = 0; commit(s => { s.place = p; }); loadWeather(); }
async function findTown(q) {
  townNote('Recherche…');
  try { found = await M.searchTown(q); } catch { return townNote('Recherche impossible. Vérifie ta connexion et réessaie.'); }
  if (!found.length) return townNote('Aucune ville trouvée. Vérifie l’orthographe.');
  const d = $('#towns'); if (d) d.innerHTML = found.map((t, i) => `<button type="button" data-act="town" data-v="${i}"><b>${esc(t.name)}</b><span class="small mute">${esc(t.detail)}</span></button>`).join('');
}
function locate() {
  if (!navigator.geolocation) return townNote('Position indisponible. Cherche ta ville par son nom.');
  townNote('Recherche de ta position…');
  navigator.geolocation.getCurrentPosition(({ coords: c }) => setPlace(M.cleanPlace({ name: 'Ma position', lat: c.latitude, lon: c.longitude })), () => townNote('Position refusée ou indisponible. Cherche ta ville par son nom.'), { timeout: 15000, maximumAge: 36e5 });
}

// --- Mini-jeu du soir. L'essai est compté au lancement : quitter en cours ne le rend pas. ---
let stopGame = null;
const gameNext = () => (S.fun ? L.gameDay(S, today) : null);
const gameNote = () => { const k = gameNext(); return k ? `<button class="note" data-act="game">${drawBoulet(bouletOf(k))}<span style="flex:1">Mini-jeu : ${INFO[L.gameOf(k, calm())][0]}</span><span>Jouer</span></button>` : ''; };
function gameIntro() {
  const k = gameNext();
  if (!k) return;
  const [name, rule] = INFO[L.gameOf(k, calm())], n = (S.days[k].game || 0) + 1;
  full(`<div class="party jeu">${drawBoulet(bouletOf(k))}<h2>${name}</h2><p>${rule}</p><p class="tag">${n < L.TRIES ? `Essai ${n} sur ${L.TRIES}` : 'Dernier essai'}</p><button class="btn sun" data-act="gamego">Jouer</button><button class="link" data-act="closefull">Plus tard</button></div>`);
}
function gameGo() {
  const k = gameNext();
  if (!k) return;
  const id = L.gameOf(k, calm()), n = (S.days[k].game || 0) + 1;
  commit(() => setDay(k, { game: n }));
  full(`<div class="party jeu play"><div class="top"><b>${INFO[id][0]}</b><span class="score"></span></div><div class="zone"></div><button class="link" data-act="closefull">Quitter</button></div>`);
  let on = true;
  const stop = play(id, $('#full .zone'), won => { if (on) { stopGame = null; gameEnd(k, won, n); } }, calm());
  stopGame = () => { on = false; stopGame = null; stop(); };
}
function gameEnd(k, won, n) {
  if (!won) {
    const again = n < L.TRIES;
    return full(`<div class="party jeu">${drawBoulet(bouletOf(k))}<h2>${again ? 'Presque !' : 'Les Boulets gagnent cette manche'}</h2><p>${again ? 'Il te reste un essai. Ils fanfaronnent déjà.' : 'Toi, tu as gagné ta journée. C’est celle qui compte.'}</p>${again ? '<button class="btn sun" data-act="gamego">Rejouer</button><button class="link" data-act="closefull">Plus tard</button>' : '<button class="btn sun" data-act="closefull">Continuer</button>'}</div>`);
  }
  const b = commit(() => setDay(k, { game: 'won' })), o = L.OUTFITS.find(x => C.outfits.includes(x.id) && !b.outfits.includes(x.id)), next = L.OUTFITS.find(x => x.corks > C.corks);
  full(`<div class="party jeu">${o ? figure(o.id) : '<svg class="cork" viewBox="0 0 48 48" aria-hidden="true"><path d="M12 8c0-5 24-5 24 0l-3 32c0 4-18 4-18 0Z" fill="#d9ac78"/><path d="M12 8c0-5 24-5 24 0s-24 5-24 0Z" fill="#ecc998"/><path d="M18 18l3 2M28 22l3-1M20 30l2-1M27 33l3 2M24 15l2 1" stroke="#a87a48" stroke-width="2" stroke-linecap="round"/></svg>'}<h2>${o ? `Tenue débloquée : ${o.name}` : 'Bouchon gagné'}</h2>
    <p>${pl(C.corks, 'bouchon')}${next ? `. Encore ${next.corks - C.corks} pour : ${next.name}` : '. Toute la garde-robe est à toi'}</p>${o ? `<button class="btn sun" data-act="wearnew" data-v="${o.id}">La porter</button>` : ''}<button class="btn ${o ? 'alt2' : 'sun'}" data-act="closefull">Continuer</button></div>`);
  confetti(o ? 180 : 90);
}
$('#full').addEventListener('close', () => stopGame?.());
function wardrobe() {
  const w = worn(), one = (id, name, need) => `<button data-act="wear" data-v="${id || ''}" ${need > 0 ? 'disabled' : ''} aria-pressed="${w === id}" class="${w === id ? 'on' : ''}">${figure(id)}<b>${name}</b><small>${need > 0 ? `encore ${pl(need, 'bouchon')}` : w === id ? 'portée' : ''}</small></button>`;
  return `<section><h2>Tenues, ${pl(C.corks, 'bouchon')}</h2><div class="robes">${one(null, 'Classique', 0)}${L.OUTFITS.map(o => one(o.id, o.name, o.corks - C.corks)).join('')}</div><p class="mute">Un bouchon par mini-jeu gagné, après une journée sans alcool. Ils ne se dépensent pas.</p></section>`;
}

// --- Récompenses ---
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let stopPlay = null;
const paliers = b => Object.entries(L.MILESTONES).filter(([n]) => C.total >= n && b.total < n);
// Un jour de plus : feu d'artifice et marche jusqu'au point suivant, puis les gains.
function reward(b, title, always) {
  const hero = $('#view .hero');
  if (C.month.month !== b.month.month || C.month.days <= b.month.days || tab !== 'home' || calm()) return celebrate(b, title, always);
  const sky = env(), alt = hero.querySelector('.alt'), count = hero.querySelector('.count strong');
  const put = (m, cls = '') => {
    const t = document.createElement('template'); t.innerHTML = scene(m, sky);
    const old = hero.querySelectorAll(':scope > svg'), s = t.content.firstElementChild;
    if (cls) { s.classList.add(cls); [...old].at(-1).after(s); setTimeout(() => old.forEach(o => o.remove()), 600); } else old[0].replaceWith(s);
    return s;
  };
  if (S.fun) { hero.querySelector('.boulet')?.remove(); hero.querySelector('.low').insertAdjacentHTML('afterbegin', boulet(b.month, 'Attends-moi !')); }
  const from = progress(b.month), to = progress(C.month), crossing = L.section(C.month).from > L.section(b.month).from;
  // Chaque marche : début, fin, durée. Au passage d'un drapeau, on sort puis on entre dans le décor suivant.
  const legs = crossing ? [[from, 1.32, 1900], [-.38, to, 1300]] : [[from, to, 2200]];
  const walk = legs.reduce((a, l) => a + l[2], 0), big = C.level > b.level || C.summits > b.summits || paliers(b).length > 0;
  let svg = put(b.month), leg = 0, t0 = performance.now(), id = 0, over = 0;
  count.textContent = b.week.days;
  const skip = Object.assign(document.createElement('button'), { id: 'skip', innerHTML: '<span>Toucher pour passer</span>' });
  document.body.append(skip);
  const end = stopPlay = () => {
    stopPlay = null; cancelAnimationFrame(id); fireworks(0); skip.remove();
    render(); celebrate(b, title, always);
  };
  skip.onclick = end;
  fireworks(big ? 22 : 12, walk + 700);
  const frame = now => {
    const [a, z, ms] = legs[leg], p = Math.min(1, Math.max(0, now - t0) / ms), e = legs.length > 1 ? p : p * p * (3 - 2 * p);
    const moved = z !== a;
    pose(svg, a + (z - a) * e, moved && p < 1 ? (now - t0) / 95 : null);
    const all = Math.min(1, (legs.slice(0, leg).reduce((x, l) => x + l[2], 0) + p * ms) / walk);
    alt.innerHTML = all < 1 ? `<b>${C.month.mountain.name}</b><br>${num(b.month.alt + (C.month.alt - b.month.alt) * all)} m` : altText(C);
    if (p === 1 && leg < legs.length - 1) { leg++; t0 = now; svg = put(C.month, 'in'); pose(svg, legs[leg][0]); }
    else if (p === 1 && !over) { over = now; svg.classList.add('cheer'); count.textContent = C.week.days; count.classList.add('pop'); }
    if (over && now - over > 1300) return end();
    id = requestAnimationFrame(frame);
  };
  id = requestAnimationFrame(frame);
}
function celebrate(b, title, always) {
  const g = [], up = C.level > b.level;
  if (C.total > b.total) g.push([pl(C.total - b.total, 'jour') + ' sans alcool', `+${(C.total - b.total) * L.XP.day} XP`]);
  if (C.quests > b.quests) g.push(['Défi relevé', `+${L.XP.quest} XP`]);
  if (C.urges > b.urges) {
    const paid = S.urges.filter(u => u === today).length <= L.URGES_PER_DAY;
    g.push(['Envie surmontée', paid ? `+${L.XP.urge} XP` : 'Bravo']);
  }
  for (const [n, x] of paliers(b)) g.push([`Palier ${n} jours au total`, `+${num(x)} XP`]);
  if (C.held > b.held) g.push(['Semaine tenue', `${C.week.held && !b.week.held ? `${C.week.days} sur ${C.week.goal}` : 'Bravo'}`]);
  if (C.capped > b.capped) g.push(['Plafond respecté', `+${(C.capped - b.capped) * L.XP.cap} XP`]);
  for (const id of C.badges) if (!b.badges.includes(id)) g.push([`Badge ${L.BADGES.find(x => x.id === id).name}`, `+${L.XP.badge} XP`]);
  if (C.less > b.less) g.push(['Moins de verres que le mois d’avant', `+${(C.less - b.less) * L.XP.less} XP`]);
  for (const m of C.months) {
    const o = b.months.find(x => x.month === m.month);
    if (m.top && !o?.top) g.push([m.mountain.name, 'Sommet !']);
    else if (!m.top && o && m.camp > o.camp) g.push([`Camp ${m.camp}`, `${num(m.alt)} m`]);
    else if (o && m.alt > o.alt) g.push([m.mountain.name, `+${num(m.alt - o.alt)} m`]);
  }
  if (up) g.push([`Niveau ${C.level}`, C.rank]);
  if (C.chests > b.chests) g.push(['Coffre gagné', 'À ouvrir']);
  if (!g.length || (!always && g.length === 1 && C.total === b.total && C.capped === b.capped && C.less === b.less)) { if (C.xp > b.xp) confetti(40); return; }
  full(`<div class="party">${C.total > b.total ? C.week.days > b.week.days ? `<div class="big">${C.week.days}</div><h2>sur ${pl(C.week.goal, 'jour')} cette semaine</h2>` : `<h2>${title}</h2>` : `<h2>${title}</h2>`}
    <div class="gains">${g.map(([a, x]) => `<div><span>${a}</span><b>${x}</b></div>`).join('')}</div>
    ${C.chests > b.chests ? '<button class="btn sun" data-act="chest">Ouvrir le coffre</button>' : ''}${C.total > b.total && gameNext() ? `<button class="btn bad" data-act="game">Mini-jeu : ${INFO[L.gameOf(gameNext(), calm())][0]}</button>` : ''}<button class="btn ${C.chests > b.chests ? 'alt2' : 'sun'}" data-act="closefull">Continuer</button></div>`);
  confetti(up || C.summits > b.summits || paliers(b).length ? 180 : 90);
}
function openChest() {
  const code = L.drawItem(S.items);
  if (!C.chests || !code) return;
  commit(s => s.items.push(code));
  const o = medal(code);
  full(`<div class="party">${o.html}<h2>${o.name}</h2><p>Finition ${o.finish}, ${S.items.length} sur ${L.ITEMS.length * L.FINISHES.length}</p><button class="btn sun" data-act="${C.chests ? 'chest' : 'closefull'}">${C.chests ? 'Ouvrir le suivant' : 'Ranger dans ma collection'}</button></div>`);
  confetti(code.endsWith('or') || code.endsWith('aurore') ? 180 : 70);
}
const canvas = $('#confetti'); // gardé ici : il change de parent
let bits = [], raf = 0, rockets = [];
const COLORS = ['#ffc531', '#ff6a3d', '#fff', '#3fd6d0', '#8db4ff', '#ff8fb0'];
// n fusées réparties sur ms millisecondes ; 0 annule celles qui restent à lancer.
function fireworks(n, ms) {
  const w = innerWidth, h = innerHeight, now = performance.now();
  rockets = Array.from({ length: n }, (_, i) => ({ at: now + (i < 3 ? i * 90 : (i / n) * ms), x: w * (.12 + Math.random() * .76), y: h * (.09 + Math.random() * .27), c: COLORS[i % COLORS.length], big: i % 4 === 0 }));
  if (n) paint();
}
function burst(r) {
  const n = r.big ? 64 : 42, v = r.big ? 7.5 : 5.5;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = v * (i % 3 ? 1 : .55) * (.9 + Math.random() * .2); bits.push({ spark: 1, x: r.x, y: r.y, a: Math.cos(a) * q, b: Math.sin(a) * q, life: 1, c: i % 3 ? r.c : '#fff' }); }
}
function confetti(n) {
  if (calm()) return;
  const w = innerWidth, h = innerHeight;
  for (let i = 0; i < n; i++) bits.push({ x: w / 2, y: h * .42, a: (Math.random() - .5) * 15, b: -Math.random() * 15 - 3, r: Math.random() * 6, c: COLORS[i % COLORS.length], s: 5 + Math.random() * 7 });
  paint();
}
function paint() {
  const c = canvas, x = c.getContext('2d'), w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio);
  // Une boîte modale passe au-dessus de tout : le canevas doit être dedans pour rester visible.
  ($('#full').open ? $('#full') : document.body).append(c);
  c.width = w * r; c.height = h * r;
  cancelAnimationFrame(raf);
  let last = performance.now();
  (function step(now) {
    const d = Math.min(3, Math.max(0, (now - last) / 16.7)); last = now;
    x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
    x.lineCap = 'round';
    rockets = rockets.filter(k => {
      const p = (now - k.at) / 480;
      if (p >= 1) { burst(k); return false; }
      if (p > 0) { const y = h * .62 + (k.y - h * .62) * (1 - (1 - p) ** 2); x.strokeStyle = k.c; x.lineWidth = 3; x.beginPath(); x.moveTo(k.x, y); x.lineTo(k.x, y + 26 * (1 - p) + 6); x.stroke(); }
      return true;
    });
    for (const p of bits) {
      if (p.spark) {
        p.a *= .955 ** d; p.b = p.b * .955 ** d + .07 * d; p.x += p.a * d; p.y += p.b * d; p.life -= .017 * d;
        x.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6)); x.strokeStyle = p.c; x.lineWidth = 2.6; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.a * 2.6, p.y - p.b * 2.6); x.stroke(); x.globalAlpha = 1;
        continue;
      }
      p.b += .42 * d; p.x += p.a * d; p.y += p.b * d; p.r += .15 * d; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore();
    }
    bits = bits.filter(p => p.y < h + 20 && !(p.life <= 0));
    if (bits.length || rockets.length) raf = requestAnimationFrame(step);
  })(last);
}

// --- Envie de boire : calé sur l'horloge, donc juste même si l'écran s'est éteint ---
let wave = 0, waveEnd = 0;
function startWave() {
  waveEnd = Date.now() + 6e5;
  full(`<div class="party wave"><h2>L’envie monte, puis redescend</h2><div class="breath"><span id="br">Inspire</span></div><div class="time" id="time" role="timer">10:00</div><p id="why" style="min-height:3em;max-width:320px"></p><button class="btn sun" data-act="waved">C’est passé</button><button class="link" data-act="closefull">Quitter</button></div>`);
  const tips = [...S.reasons.map(r => `Ta raison : ${r}`), 'Bois un grand verre d’eau', 'Change de pièce ou sors un instant', 'Appelle quelqu’un', 'Mange un petit quelque chose'];
  const t0 = Date.now();
  const tick = () => {
    const left = Math.max(0, Math.ceil((waveEnd - Date.now()) / 1000)), e = (Date.now() - t0) / 1000;
    if (!$('#time')) return clearInterval(wave);
    $('#time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    $('#br').textContent = e % 10 < 4 ? 'Inspire' : 'Souffle';
    $('#why').textContent = left ? tips[Math.floor(e / 12) % tips.length] : 'Dix minutes tenues. Bravo.';
  };
  clearInterval(wave); wave = setInterval(tick, 250); tick();
}

// --- Guide du défi : étapes animées. L'étape et le minuteur survivent à une fermeture de l'app ---
const GSTORE = 'cordee.defi';
let G = null, gTimer = 0;
const gDone = () => !!S.days[G.day]?.quest;
const gPlan = () => (G.f.when && G.f.then ? `${G.f.when} : ${G.f.then.replace(/^./, c => c.toLowerCase())}` : '');
function gSave() { const { day, pick, i, end, on } = G; try { localStorage.setItem(GSTORE, JSON.stringify({ day, pick, i, end, on })); } catch { /* le guide repartira du début */ } }
function openGuide() {
  if (G?.day !== today) {
    let o = null;
    try { o = JSON.parse(localStorage.getItem(GSTORE)); } catch { /* pas de guide en cours */ }
    const int = x => (Number.isInteger(x) && x >= 0 ? x : 0), same = o?.day === today, id = L.questId(today);
    // Deux défis proposent des boissons : chacun part d'une recette différente, et change à chaque cycle.
    G = { day: today, id, pick: same ? int(o.pick) : Math.floor(L.dayNumber(today) / L.QUESTS.length) * 2 + (id === 11 ? 1 : 0), i: same ? int(o.i) : 0, end: same ? int(o.end) : 0, on: same ? int(o.on) : 0, f: {} };
  }
  if (gDone()) G.i = 0;
  showGuide();
}
const TOOLS = {
  note: () => `<textarea name="note" maxlength="${Math.max(0, 499 - (S.days[G.day]?.note || '').length)}" aria-label="Une chose qui t’a fait plaisir">${esc(G.f.note || '')}</textarea>`,
  bed: () => `<input type="time" name="bed" aria-label="Heure habituelle du coucher" value="${G.f.bed || '23:00'}"><p class="fort" id="bed" role="status">${bedText()}</p>`,
  money: () => `<p class="fort">${(S.perDay * S.price).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</p>`,
  why: () => (S.reasons.length ? `<div class="chips">${S.reasons.map(r => `<span class="chip">${esc(r)}</span>`).join('')}</div>` : '<p>Tu n’en as pas encore noté.</p>') + '<button class="link" data-act="reasons">Modifier mes raisons</button>',
  when: () => gChips('when', TRIGGERS),
  then: () => gChips('then', ['Boire un grand verre d’eau', 'Sortir marcher', 'Appeler quelqu’un', 'Apporter ma boisson', 'Partir plus tôt', 'Lancer « J’ai envie de boire »']),
  plan: () => `<p class="fort">${gPlan() || 'Reviens en arrière pour choisir un moment et une parade.'}</p>`,
  send: s => `<div class="envois">${s.say(C.total).map((t, n) => `<button data-act="gsend" data-v="${n}">${t}</button>`).join('')}</div><p id="sent" role="status"></p>`,
  breath: () => '<div class="breath"><span id="gb">Inspire</span></div><p class="fort" id="gn" role="status"></p>',
};
const gChips = (name, l) => `<div class="chips">${l.map(t => `<label class="chip"><input type="radio" name="${name}" value="${t}" ${G.f[name] === t ? 'checked' : ''}>${t}</label>`).join('')}</div>`;
function bedText() {
  const [h, m] = (G.f.bed || '23:00').split(':').map(Number), t = (h * 60 + m + 1410) % 1440;
  return `Ce soir, au lit à ${Math.floor(t / 60)} h ${String(t % 60).padStart(2, '0')}`;
}
function showGuide() {
  const g = guideOf(G.id, G.pick), n = g.steps.length;
  G.i = Math.min(G.i, n - 1);
  const s = g.steps[G.i], last = G.i === n - 1, first = G.i === 0, done = gDone(), cover = first && g.list;
  G.t0 = Date.now(); gSave();
  full(`<div class="party defi"><div class="top"><span>${done ? 'Défi relevé' : `Défi du jour, ${L.XP.quest} XP`}</span><button class="link" data-act="closefull">Fermer</button></div>
    <div class="pas" role="img" aria-label="Étape ${G.i + 1} sur ${n}">${g.steps.map((_, k) => `<i class="${k <= G.i ? 'on' : ''}"></i>`).join('')}</div>
    ${first && !cover ? `<p class="quoi">${L.QUESTS[G.id]}</p>` : ''}${drawStep(s, worn())}
    <div class="dit2"><h2 tabindex="-1">${s.t}</h2>${s.d ? `<p>${s.d}</p>` : ''}${cover ? `<ul>${g.list.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${s.tool ? TOOLS[s.tool](s) : ''}${s.min ? '<button class="minute" data-act="gtimer"></button>' : ''}</div>
    <div class="nav2">${first ? (cover ? '<button class="btn alt2" data-act="gother">Autre recette</button>' : '') : '<button class="btn alt2" data-act="gstep" data-v="-1">Retour</button>'}${last ? `<button class="btn sun" data-act="${done ? 'closefull' : 'gdone'}">${done ? 'Fermer' : 'Défi relevé'}</button>` : `<button class="btn sun" data-act="gstep" data-v="1">${cover ? 'Commencer' : 'Suivant'}</button>`}</div>
    ${done ? '<button class="link" data-act="gundo">Annuler ce défi</button>' : last ? '<span class="link"></span>' : '<button class="link" data-act="gdone">C’est déjà fait</button>'}</div>`);
  $('#full h2').focus({ preventScroll: true });
  clearInterval(gTimer); gTimer = setInterval(guideTick, 250); guideTick();
}
function guideTick() {
  if (!$('#full').open || !$('.defi')) return clearInterval(gTimer);
  const t = $('.minute'), b = $('#gb'), s = guideOf(G.id, G.pick).steps[G.i];
  if (t) {
    const mine = G.end && G.on === G.i, left = Math.max(0, Math.ceil((G.end - Date.now()) / 1000));
    const txt = !mine ? `Lancer ${pl(s.min, 'minute')}` : left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'C’est fini, bravo';
    if (t.textContent !== txt) t.textContent = txt;
    t.classList.toggle('on', !!mine); t.disabled = !!mine;
  }
  if (b) {
    const e = (Date.now() - G.t0) / 1000, k = Math.floor(e / 10), txt = k >= 10 ? 'Bravo' : e % 10 < 4 ? 'Inspire' : 'Souffle', c = k >= 10 ? '10 respirations, c’est fait' : `${k + 1} sur 10`;
    if (b.textContent !== txt) b.textContent = txt;
    if ($('#gn').textContent !== c) $('#gn').textContent = c;
    b.parentElement.classList.toggle('fini', k >= 10);
  }
}
function guideStep(v) { G.i = Math.max(0, G.i + +v); showGuide(); }
function guideOther() { const n = guideOf(G.id, G.pick).recipes; G.pick = (G.pick + 1) % n; G.i = 0; G.end = 0; showGuide(); }
function guideTimer() { G.end = Date.now() + guideOf(G.id, G.pick).steps[G.i].min * 6e4; G.on = G.i; gSave(); guideTick(); }
async function guideSend(v) {
  const text = guideOf(G.id, G.pick).steps[G.i].say(C.total)[v], say = t => { const p = $('#sent'); if (p) p.textContent = t; };
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); say('Message copié. Colle-le dans ta messagerie.'); }
  } catch (e) { if (e.name !== 'AbortError') say('Envoi impossible. Recopie le message à la main.'); }
}
function guideDone() {
  const old = S.days[G.day]?.note || '', plan = gPlan(), add = (G.id === 3 ? G.f.note || '' : G.id === 17 && plan ? `Mon plan. ${plan}` : '').trim();
  const note = add && !old.includes(add) ? [old, add].filter(Boolean).join('\n') : old;
  $('#full').close(); G.i = 0; G.end = 0; gSave();
  celebrate(commit(() => setDay(G.day, { quest: true, note: note.length <= 500 ? note : old })), 'Défi relevé');
}
function guideUndo() { $('#full').close(); commit(() => setDay(G.day, { quest: null })); }
document.addEventListener('input', e => {
  if (!G || !e.target.closest('.defi') || !e.target.name) return;
  G.f[e.target.name] = e.target.value;
  const b = $('#bed'); if (b) b.textContent = bedText();
});

// --- Sauvegarde ---
async function exportData() {
  const name = `cordee-${today}.json`, file = new File([JSON.stringify({ ...S, lastExport: today }, null, 1)], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    }
  } catch (e) {
    if (e.name !== 'AbortError') message('Export impossible', 'Le fichier n’a pas pu être créé. Réessaie dans un instant.');
    return;
  }
  commit(s => { s.lastExport = today; });
}
let incoming = null;
async function importFile(f) {
  let raw = null;
  try { if (f.size < 5e6) raw = JSON.parse(await f.text()); } catch { /* traité juste après */ }
  incoming = L.sanitize(raw, today);
  if (!incoming) return message('Fichier non reconnu', 'Choisis une sauvegarde exportée depuis Cordée. Rien n’a été modifié.');
  incoming.ready = true;
  confirmSheet('Remplacer tes données ?', `La sauvegarde contient ${pl(L.compute(incoming, today).total, 'jour')} sans alcool. Elle remplacera ce qui est dans l’app.`, 'Remplacer', 'doimport');
}

// --- Actions ---
// Réponses aux jours à confirmer : récompenses d'abord, bilan du mois ensuite s'il attend.
function answer(change) {
  closeSheet(); thenReview = true;
  const b = commit(change), was = b.weeks.at(-2), w = C.weeks.at(-2), won = w && (w.held && !was?.held || w.capped && !was?.capped);
  reward(b, 'C’est noté');
  if (stopPlay || $('#full').open) { if (won) weekSeen(); } // ses gains viennent d'être fêtés
  else { thenReview = false; openNext(); }
}
const ACT = {
  tab: v => { tab = v; render(); $('#view').scrollTop = 0; },
  intro: v => { intro = +v; render(); },
  month: v => { const [y, m] = month.split('-').map(Number); month = L.key(new Date(y, m - 1 + +v, 1, 12)).slice(0, 7); render(); },
  count, review: showReview, reviewchest: reviewChest, choose,
  day: daySheet, slip: slipSheet, pending: pendingSheet, close: closeSheet,
  closefull: () => $('#full').close(),
  mood: v => commit(() => setDay(today, { mood: S.days[today]?.mood === +v ? null : +v })),
  quest: openGuide, gstep: guideStep, gother: guideOther, gtimer: guideTimer, gdone: guideDone, gundo: guideUndo, gsend: guideSend,
  clear: k => { closeSheet(); commit(() => setDay(k, { s: null, n: null })); },
  allok: () => answer(() => C.pending.forEach(k => setDay(k, { s: 'ok', n: null }))),
  boulet: () => { taps++; const el = $('.boulet'); el.outerHTML = boulet(C.month); talk(); $('.boulet').focus({ preventScroll: true }); },
  fun: () => commit(s => { s.fun = !s.fun; }),
  game: gameIntro, gamego: gameGo, wear: v => commit(s => { s.outfit = v || null; }), wearnew: v => { $('#full').close(); commit(s => { s.outfit = v; }); },
  chest: openChest, wave: startWave, mot: showMot, install, copylink: copyLink,
  place: placeSheet, locate, noplace: () => setPlace(null), town: i => { const { name, lat, lon } = found[i]; setPlace({ name, lat, lon }); },
  waved: () => celebrate(commit(s => s.urges.push(today)), 'Tu as tenu', true),
  reasons: () => sheet(`<form class="stack" data-form="reasons"><h2>Mes raisons</h2>${reasonChips()}<button class="btn">Enregistrer</button></form>`),
  export: exportData, import: () => $('#file').click(),
  doimport: () => { closeSheet(); if (incoming) { S = incoming; incoming = null; commit(() => {}); } },
  wipe: () => confirmSheet('Tout effacer ?', 'Tes jours, badges et objets seront supprimés de ce téléphone. C’est définitif.', 'Tout effacer', 'dowipe'),
  dowipe: () => { closeSheet(); S = L.newState(today); tab = 'home'; intro = 0; month = today.slice(0, 7); commit(() => {}); },
};
const saveHabits = f => {
  const n = (x, def, max) => { const v = parseFloat(String(x).replace(',', '.')); return v >= 0 && v <= max ? v : def; };
  const k = f.get('start');
  S.start = L.isKey(k) && k <= today ? k : S.start; S.perDay = n(f.get('perWeek'), S.perDay * 7, 350) / 7; S.price = n(f.get('price'), S.price, 500);
  if (month < S.start.slice(0, 7)) month = S.start.slice(0, 7);
};
const saveGoals = (s, f) => { s.goals = L.setGoal(s, today, { days: +f.get('days'), cap: +f.get('cap') }); };
const saveReasons = f => { S.reasons = [...new Set([...f.getAll('r'), f.get('other').trim()])].filter(Boolean).slice(0, 12); };
const FORM = {
  town: f => { document.activeElement?.blur(); findTown(f.get('q').trim()); },
  intro1: f => { intro = 3; commit(() => saveHabits(f)); $('#view').scrollTop = 0; },
  intro2: f => { intro = 4; commit(s => saveGoals(s, f)); $('#view').scrollTop = 0; },
  intro3: f => { commit(s => { saveReasons(f); s.ready = true; s.review = L.monthAdd(today.slice(0, 7), -1); }); $('#view').scrollTop = 0; navigator.storage?.persist?.().catch(() => {}); hello(true); },
  settings: f => { commit(() => saveHabits(f)); message('C’est enregistré', 'Tes compteurs sont à jour.'); },
  goals: f => { commit(s => saveGoals(s, f)); const g = L.goalNow(S); message('C’est noté', `${pl(g.days, 'jour')} sans alcool et ${pl(g.cap, 'verre')} au plus par semaine. ${goalWait() || 'C’est valable dès maintenant.'}`); },
  reasons: f => { closeSheet(); commit(() => saveReasons(f)); if ($('#full').open && $('.defi')) showGuide(); },
  day: (f, el) => { closeSheet(); reward(commit(() => setDay(el.dataset.k, { s: f.get('s'), n: f.get('s') === 'slip' ? +f.get('n') || null : null, mood: +f.get('mood') || null, note: f.get('note').trim() })), 'C’est noté'); },
  slip: f => { closeSheet(); commit(() => setDay(today, { s: 'slip', n: +f.get('n') || null })); },
  pending: f => answer(() => { for (const [k, s] of f) if (L.isKey(k)) setDay(k, { s, n: s === 'slip' ? +f.get(`n:${k}`) : null }); }),
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) { refreshDay(); return ACT[b.dataset.act](b.dataset.v, b); }
  if (e.target.id === 'sheet') closeSheet();
  // Clavier et VoiceOver : un simple appui suffit.
  if (e.target.closest('#hold') && e.detail === 0) validate();
});
document.addEventListener('submit', e => { e.preventDefault(); const el = e.target; FORM[el.dataset.form]?.(new FormData(el), el); });
document.addEventListener('change', e => { if (e.target.id === 'file' && e.target.files[0]) { importFile(e.target.files[0]); e.target.value = ''; } });
document.addEventListener('contextmenu', e => { if (e.target.closest('#hold')) e.preventDefault(); });

let holding = 0;
const validate = () => { refreshDay(); if (!S.days[today]?.s && L.canValidate(today, new Date())) reward(commit(() => setDay(today, { s: 'ok' })), 'C’est noté', true); };
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('#hold');
  if (!h) return;
  h.classList.add('on'); clearTimeout(holding); holding = setTimeout(validate, 850);
});
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => { clearTimeout(holding); $('#hold')?.classList.remove('on'); });

// Passage de minuit, app restée ouverte ou en veille.
function refreshDay() {
  const k = L.key(new Date());
  if (k === today) return;
  if (month === today.slice(0, 7)) month = k.slice(0, 7);
  today = k; taps = 0; C = L.compute(S, today);
  if (S.ready && !$('#sheet').open) render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { fitScreen(); refreshDay(); loadWeather(); talk(); if (S.ready && tab === 'home' && !$('#sheet').open) render(); hello(); } });
setInterval(() => {
  fitScreen(); refreshDay(); loadWeather(); // iOS change parfois la hauteur sans prévenir
  if (Date.now() - skyAt > 12e4) refreshSky();
  const b = $('#locked');
  if (!b) return;
  if (L.canValidate(today, new Date())) render(); else b.querySelector('small').textContent = waitText();
}, 1000);
addEventListener('storage', e => { if (e.key === STORE) { S = load(); C = L.compute(S, today); render(); } });

// App installée sur iPhone : la page peut s'arrêter avant le bas de l'écran, d'exactement la hauteur
// de la barre d'état (bug WebKit 313800). On ne signale que ce cas précis au style.
function fitScreen() {
  const root = document.documentElement;
  let short = false, tall = false;
  if (installed() && innerWidth < innerHeight) {
    const probe = Object.assign(document.createElement('div'), { style: 'position:fixed;visibility:hidden;height:env(safe-area-inset-top)' });
    document.body.append(probe);
    const bar = probe.offsetHeight;
    probe.remove();
    const miss = screen.height - document.body.getBoundingClientRect().height;
    short = bar > 0 && Math.abs(miss - bar) <= 6;
    tall = bar > 0 && Math.abs(miss) <= 6;
    root.style.setProperty('--bar', `${bar}px`);
  }
  root.classList.toggle('short', short); root.classList.toggle('tall', tall);
}
fitScreen();
addEventListener('resize', fitScreen);

render(); loadWeather(); talk();
hello(true);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => {
  // Une app installée reste longtemps ouverte en arrière-plan : on cherche la mise à jour à chaque retour.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
}).catch(() => {});
