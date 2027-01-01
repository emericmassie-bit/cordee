import * as L from './logic.js';
import { scene, item } from './scene.js';

const STORE = 'cordee.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pl = (n, w) => `${n.toLocaleString('fr-FR')} ${w}${n >= 2 ? 's' : ''}`;
const num = n => Math.round(n).toLocaleString('fr-FR');
const euro = n => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const day = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => L.toDate(k).toLocaleDateString('fr-FR', o);
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

// --- État ---
let today = L.key(new Date()), tab = 'home', month = today.slice(0, 7), intro = 0, saveFailed = false;
let S = load(), C = L.compute(S, today);

function load() {
  try { return L.sanitize(JSON.parse(localStorage.getItem(STORE)), today) || L.newState(today); } catch { return L.newState(today); }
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
const needsBackup = () => C.total >= 14 && (!S.lastExport || L.addDays(S.lastExport, 30) <= today);

// --- Petits morceaux ---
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
  const v = $('#view'), y = v.scrollTop;
  $('#tabs').hidden = !S.ready;
  v.className = S.ready && tab === 'home' ? 'home' : '';
  v.innerHTML = S.ready ? { home, log, win, me }[tab]() : welcome();
  v.scrollTop = y;
  $('#tabs').innerHTML = [['home', 'Aujourd’hui'], ['log', 'Carnet'], ['win', 'Trophées'], ['me', 'Moi']].map(([id, n]) =>
    `<button data-act="tab" data-v="${id}" ${tab === id ? 'aria-current="page"' : ''} class="${id === 'win' && C.chests || id === 'me' && needsBackup() ? 'dot' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>${n}</button>`).join('');
}

function home() {
  const d = S.days[today] || {}, left = L.levelXp(C.level + 1) - C.xp;
  const main = d.s === 'ok'
    ? `<div class="state"><div>Journée sobre validée</div><button class="link" data-act="day" data-v="${today}">Modifier</button></div>
       <div class="moods" role="group" aria-label="Humeur du jour">${MOODS.map((m, i) => `<button class="face ${d.mood === i + 1 ? 'on' : ''}" aria-pressed="${d.mood === i + 1}" aria-label="${m}" data-act="mood" data-v="${i + 1}">${face(i)}</button>`).join('')}</div>`
    : d.s === 'slip'
      ? `<div class="state"><div>On repart demain</div><button class="link" data-act="day" data-v="${today}">Modifier</button></div><p class="mute">Ton altitude, ton niveau et tes badges n’ont pas bougé.</p>`
      : `<button class="hold" id="hold"><i></i><span>Journée sobre</span><small>Maintiens appuyé</small></button>`;
  return `<div class="hero">${scene(C, new Date().getHours())}<div class="over">
    <button class="lvl" data-act="tab" data-v="win" aria-label="Niveau ${C.level}, rang ${C.rank}. Voir les trophées"><b>${C.level}</b><div><small><span>Rang ${C.rank}</span><span>encore ${num(left)} XP</span></small><div class="bar"><i style="width:${C.levelPct * 100}%"></i></div></div></button>
    <div class="count"><strong>${C.streak}</strong><span>${C.streak >= 2 ? 'jours' : 'jour'}<br>de suite</span></div></div><p class="alt">${num(C.altitude)} m${C.next ? `, ${C.next.name} dans ${pl(C.daysToNext, 'jour')}` : ', sommet du mont Blanc'}</p></div>
  <div class="card">
    ${saveFailed ? '<p class="note" role="alert">Sauvegarde impossible sur ce téléphone. Exporte tes données depuis « Moi ».</p>' : ''}
    ${C.pending.length ? `<button class="note" data-act="pending"><span>${C.pending.length > 1 ? `${C.pending.length} jours à confirmer` : `${day(C.pending[0], { weekday: 'long' })} à confirmer`.replace(/^./, c => c.toUpperCase())}</span><span>Répondre</span></button>` : ''}
    ${C.chests ? `<button class="note" data-act="chest">${chestIcon}<span style="flex:1">${C.chests > 1 ? `${C.chests} coffres à ouvrir` : 'Un coffre à ouvrir'}</span><span>Ouvrir</span></button>` : ''}
    ${main}
    <div class="two">
      <button class="tile ${d.quest ? 'done' : ''}" data-act="quest" aria-pressed="${!!d.quest}"><span>${L.questOf(today)}</span><small>${d.quest ? 'Défi relevé' : 'Défi du jour, 30 XP'}</small></button>
      <button class="tile sea" data-act="wave"><span>J’ai envie de boire</span><small>10 minutes, 40 XP</small></button>
    </div>
    ${d.s ? '' : '<button class="link" data-act="slip">J’ai bu aujourd’hui</button>'}
  </div>`;
}

function log() {
  const [y, m] = month.split('-').map(Number), first = `${month}-01`, pad = (L.toDate(first).getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
  const cells = Array.from({ length: n }, (_, i) => {
    const k = `${month}-${String(i + 1).padStart(2, '0')}`, s = S.days[k]?.s, off = k > today || k < S.start, pend = !off && !s && k < today;
    return `<button data-act="day" data-v="${k}" ${off ? 'disabled' : ''} class="${off ? '' : s || (pend ? 'pend' : '')} ${k === today ? 'today' : ''}" aria-label="${day(k)}${s === 'ok' ? ', sobre' : s === 'slip' ? ', écart' : pend ? ', à confirmer' : ''}">${i + 1}</button>`;
  }).join('');
  return `<header class="head"><h1>Carnet</h1><p>Depuis le ${day(S.start, { day: 'numeric', month: 'long', year: 'numeric' })}</p></header><div class="body">
  <section><div class="month"><button data-act="month" data-v="-1" aria-label="Mois précédent" ${month <= S.start.slice(0, 7) ? 'disabled' : ''}>‹</button><h2>${day(first, { month: 'long', year: 'numeric' })}</h2><button data-act="month" data-v="1" aria-label="Mois suivant" ${month >= today.slice(0, 7) ? 'disabled' : ''}>›</button></div>
  <div class="cal">${['lu', 'ma', 'me', 'je', 've', 'sa', 'di'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(pad)}${cells}</div>
  <div class="key"><span><i style="background:var(--ok)"></i>Sobre</span><span><i style="box-shadow:inset 0 0 0 2.5px var(--hottext)"></i>Écart</span><span><i style="background:var(--sun)"></i>À confirmer</span></div></section>
  <section class="figs">${[[pl(C.total, 'jour'), 'sans alcool au total'], [pl(C.best, 'jour'), 'record de suite'], [euro(C.saved), 'économisés environ'], [pl(Math.round(C.drinks), 'verre'), 'évités environ']].map(([a, b]) => `<div><b>${a}</b><span class="mute">${b}</span></div>`).join('')}</section>
  ${notes()}</div>`;
}
function notes() {
  const l = Object.entries(S.days).filter(([k, d]) => d.note && k <= today).sort().reverse().slice(0, 10);
  return l.length ? `<section><h2>Dernières notes</h2>${l.map(([k, d]) => `<div><b>${day(k)}</b><p class="mute" style="overflow-wrap:anywhere;white-space:pre-line">${esc(d.note)}</p></div>`).join('')}</section>` : '';
}

const medal = code => { const [i, f] = code.split(':'); return { html: `<div class="medal ${f}">${item(i)}</div>`, name: L.ITEMS.find(x => x.id === i).name, finish: L.FINISHES.find(x => x.id === f).name }; };
function win() {
  return `<header class="head"><h1>Trophées</h1><p>Niveau ${C.level}, rang ${C.rank}, ${num(C.xp)} XP</p></header><div class="body">
  ${C.chests ? `<button class="note" data-act="chest">${chestIcon}<span style="flex:1">${C.chests > 1 ? `${C.chests} coffres à ouvrir` : 'Un coffre à ouvrir'}</span><span>Ouvrir</span></button>` : ''}
  <section><h2>${C.badges.length} badges sur ${L.BADGES.length}</h2><div class="badges">${L.BADGES.map(b => { const got = C.badges.includes(b.id); return `<div class="badge ${got ? 'got' : ''} k-${b.id[0]}"><div class="hex">${b.mark}</div><b>${b.name}</b><small>${b.desc}${got ? '' : `<br>${num(Math.min(b.get(C), b.goal))} / ${b.goal}`}</small></div>`; }).join('')}</div></section>
  <section><h2>Collection, ${S.items.length} sur ${L.ITEMS.length * L.FINISHES.length}</h2>${S.items.length ? `<div class="items">${S.items.map(c => { const o = medal(c); return `<div>${o.html}<b>${o.name}</b><br><span class="mute">${o.finish}</span></div>`; }).join('')}</div>` : ''}
  <p class="mute">Un coffre tous les 7 jours sobres, écart ou pas.${C.chests ? '' : ` Prochain dans ${pl(7 - C.total % 7, 'jour')}.`}</p></section>
  <section><h2>L’itinéraire</h2><ol class="route">${L.WAYPOINTS.map(w => `<li class="${C.altitude >= w.alt ? 'got' : ''}"><span>${w.name}</span><span>${num(w.alt)} m, jour ${L.daysTo(w.alt)}</span></li>`).join('')}</ol><p class="mute small">Un jour sobre fait monter, un écart ne fait jamais redescendre.</p></section></div>`;
}

function me() {
  return `<header class="head"><h1>Moi</h1><p>Tout reste sur ce téléphone</p></header><div class="body">
  ${needsBackup() ? '<button class="note" data-act="export"><span>Pense à sauvegarder tes données</span><span>Exporter</span></button>' : ''}
  <section><h2>Mes raisons</h2>${S.reasons.length ? `<div class="chips">${S.reasons.map(r => `<span class="chip">${esc(r)}</span>`).join('')}</div>` : '<p class="mute">Elles s’affichent quand une envie arrive.</p>'}<button class="btn alt2" data-act="reasons">Modifier mes raisons</button></section>
  <section class="help"><h2>Besoin d’aide</h2><p>Quand on buvait tous les jours, l’arrêt peut provoquer un sevrage, surtout les premiers jours.</p>
    <ul class="list"><li><b>Sueurs, tremblements, forte anxiété :</b> parles-en vite à un médecin.</li><li><b>Confusion, hallucinations, convulsions :</b> appelle le 15 ou le 112 tout de suite.</li></ul>
    <a href="tel:0980980930"><span>Alcool Info Service<br><span class="small">7 j/7, 8 h à 2 h, anonyme, non surtaxé</span></span><span style="white-space:nowrap">0 980 980 930</span></a><a href="tel:15"><span>SAMU</span><span>15</span></a><a href="tel:112"><span>Urgences</span><span>112</span></a>
    <p class="small">Dans tous les cas, ton médecin peut t’accompagner. L’app ne remplace pas son avis.</p></section>
  <section><h2>Ce qui peut changer</h2><p>Après un mois sans alcool, beaucoup de participants au Dry January disent mieux dormir et avoir plus d’énergie. La tension peut aussi baisser. C’est variable selon les personnes.</p>
    <p class="small mute">Pour en savoir plus : <a href="https://www.alcool-info-service.fr" target="_blank" rel="noopener">alcool-info-service.fr</a></p></section>
  <section><h2>Réglages</h2><form class="stack" data-form="settings">${habits()}<button class="btn alt2">Enregistrer</button></form></section>
  <section><h2>Rappel du soir</h2><p>Une app web ne peut pas t’envoyer de rappel toute seule. Dans l’app Rappels de l’iPhone, crée « Valider ma journée » et répète-le chaque jour à l’heure qui te va.</p></section>
  <section><h2>Mes données</h2><p class="mute">Supprimer l’icône de l’écran d’accueil efface tout. ${S.lastExport ? `Dernière sauvegarde le ${day(S.lastExport, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Aucune sauvegarde pour l’instant.'}</p>
    <div class="two"><button class="btn alt2" data-act="export">Exporter</button><button class="btn alt2" data-act="import">Importer</button></div><input class="vh" type="file" id="file" accept=".json,application/json" tabindex="-1" aria-hidden="true"><button class="link" data-act="wipe">Tout effacer</button></section></div>`;
}
const habits = () => `<label class="field">Premier jour sans alcool<input type="date" name="start" required max="${today}" min="2000-01-01" value="${S.start}"></label>
  <div class="two"><label class="field">Verres par jour avant<input name="perDay" inputmode="decimal" required value="${String(S.perDay).replace('.', ',')}"></label><label class="field">Prix d’un verre, en €<input name="price" inputmode="decimal" required value="${String(S.price).replace('.', ',')}"></label></div>`;
const reasonChips = () => `<div class="chips">${[...new Set([...REASONS, ...S.reasons])].map(r => `<label class="chip"><input type="checkbox" name="r" value="${esc(r)}" ${S.reasons.includes(r) ? 'checked' : ''}>${esc(r)}</label>`).join('')}</div><label class="field">Une autre raison<input name="other" maxlength="120" autocomplete="off"></label>`;

function welcome() {
  if (!intro) intro = installed() ? 2 : 1;
  const share = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  const page = {
    1: `<h1>Installe Cordée d’abord</h1><p class="mute">Tes jours sont enregistrés dans l’app installée, pas dans Safari.</p><ol class="steps"><li>Touche Partager ${share} dans Safari</li><li>Choisis « Sur l’écran d’accueil »</li><li>Ouvre Cordée depuis son icône</li></ol><button class="link" data-act="intro" data-v="2">Continuer dans le navigateur</button>`,
    2: `<h1>Un jour sobre, un pas vers le sommet</h1><form class="stack" data-form="intro1">${habits()}<button class="btn">Continuer</button></form>`,
    3: `<h1>Pourquoi tu arrêtes ?</h1><p class="mute">L’app te le rappellera quand une envie arrive.</p><form class="stack" data-form="intro2">${reasonChips()}<button class="btn bad">Commencer l’ascension</button></form>`,
  }[intro];
  return `<div class="intro"><div class="hero">${scene(C, new Date().getHours())}</div><div class="card">${page}</div></div>`;
}

// --- Feuilles ---
const sheet = html => { const d = $('#sheet'); d.innerHTML = html; d.scrollTop = 0; if (!d.open) d.showModal(); };
const closeSheet = () => $('#sheet').close();
const full = html => { const d = $('#full'); d.innerHTML = html; if (!d.open) d.showModal(); };

function daySheet(k) {
  const d = S.days[k] || {};
  sheet(`<form class="stack" data-form="day" data-k="${k}"><h2>${day(k).replace(/^./, c => c.toUpperCase())}</h2>
    <div class="seg"><label><input type="radio" name="s" value="ok" ${d.s === 'ok' ? 'checked' : ''}>Sobre</label><label class="s"><input type="radio" name="s" value="slip" ${d.s === 'slip' ? 'checked' : ''}>J’ai bu</label></div>
    <div class="moods">${MOODS.map((m, i) => `<label class="face" title="${m}"><input type="radio" name="mood" value="${i + 1}" aria-label="${m}" ${d.mood === i + 1 ? 'checked' : ''}>${face(i)}</label>`).join('')}</div>
    <label class="field">Note<textarea name="note" maxlength="500">${esc(d.note || '')}</textarea></label>
    <button class="btn">Enregistrer</button>${d.s ? `<button type="button" class="link" data-act="clear" data-v="${k}">Remettre à confirmer</button>` : ''}</form>`);
}
const slipSheet = () => sheet(`<form class="stack" data-form="slip"><h2>Merci de le noter</h2><p>Un écart ne défait pas le chemin parcouru. Ta série repart de zéro, mais tu gardes ${num(C.altitude)} m d’altitude, ton niveau ${C.level} et tous tes badges.</p>
  <p><b>Qu’est-ce qui a joué ?</b> <span class="mute">Facultatif</span></p><div class="chips">${TRIGGERS.map(t => `<label class="chip"><input type="checkbox" name="t" value="${t}">${t}</label>`).join('')}</div>
  <label class="field">Un mot pour t’en souvenir<textarea name="note" maxlength="400"></textarea></label><button class="btn">Noter et repartir demain</button><button type="button" class="link" data-act="close">Annuler</button></form>`);
const pendingSheet = () => sheet(`<form class="stack" data-form="pending"><h2>${C.pending.length > 1 ? 'Et ces jours-là ?' : 'Et ce jour-là ?'}</h2><p class="mute">Ta série est en attente, pas perdue.</p>${C.pending.map(k => `<div class="row"><b>${day(k)}</b><div class="seg"><label><input type="radio" name="${k}" value="ok">Sobre</label><label class="s"><input type="radio" name="${k}" value="slip">J’ai bu</label></div></div>`).join('')}
  <button class="btn">Enregistrer</button>${C.pending.length > 2 ? '<button type="button" class="link" data-act="allok">Tous sobres</button>' : ''}</form>`);
const confirmSheet = (title, text, label, act) => sheet(`<div class="stack"><h2>${title}</h2><p>${text}</p><button class="btn bad" data-act="${act}">${label}</button><button class="btn alt2" data-act="close">Annuler</button></div>`);
const message = (title, text) => sheet(`<div class="stack"><h2>${title}</h2><p>${text}</p><button class="btn" data-act="close">D’accord</button></div>`);

// --- Récompenses ---
function celebrate(b, title, always) {
  const g = [], up = C.level > b.level;
  if (C.total > b.total) g.push([pl(C.total - b.total, 'jour') + (C.total - b.total > 1 ? ' sobres' : ' sobre'), `+${(C.total - b.total) * L.XP.day} XP`]);
  if (C.quests > b.quests) g.push(['Défi relevé', `+${L.XP.quest} XP`]);
  if (C.urges > b.urges) {
    const paid = S.urges.filter(u => u === today).length <= L.URGES_PER_DAY;
    g.push(['Envie surmontée', paid ? `+${L.XP.urge} XP` : 'Bravo']);
  }
  for (const [n, x] of Object.entries(L.MILESTONES)) if (C.best >= n && b.best < n) g.push([`Palier ${n} jours`, `+${num(x)} XP`]);
  for (const id of C.badges) if (!b.badges.includes(id)) g.push([`Badge ${L.BADGES.find(x => x.id === id).name}`, `+${L.XP.badge} XP`]);
  if (C.waypoint.alt > b.waypoint.alt) g.push([C.waypoint.name, `${num(C.waypoint.alt)} m`]);
  else if (C.altitude > b.altitude) g.push(['Altitude', `+${num(C.altitude - b.altitude)} m`]);
  if (up) g.push([`Niveau ${C.level}`, C.rank]);
  if (C.chests > b.chests) g.push(['Coffre gagné', 'À ouvrir']);
  if (!g.length || (!always && g.length === 1 && C.total === b.total)) { if (C.xp > b.xp) confetti(40); return; }
  full(`<div class="party">${C.total > b.total ? `<div class="big">${C.streak}</div><h2>${C.streak > 1 ? 'jours de suite' : title}</h2>` : `<h2>${title}</h2>`}
    <div class="gains">${g.map(([a, x]) => `<div><span>${a}</span><b>${x}</b></div>`).join('')}</div>
    ${C.chests > b.chests ? '<button class="btn sun" data-act="chest">Ouvrir le coffre</button>' : ''}<button class="btn ${C.chests > b.chests ? 'alt2' : 'sun'}" data-act="closefull">Continuer</button></div>`);
  confetti(up || C.best in L.MILESTONES ? 180 : 90);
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
let bits = [], raf = 0;
function confetti(n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = canvas, x = c.getContext('2d'), w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio);
  // Une boîte modale passe au-dessus de tout : le canevas doit être dedans pour rester visible.
  ($('#full').open ? $('#full') : document.body).append(c);
  c.width = w * r; c.height = h * r;
  const col = ['#ffc531', '#f04a23', '#fff', '#3bb0b0', '#8db4ff'];
  for (let i = 0; i < n; i++) bits.push({ x: w / 2, y: h * .42, a: (Math.random() - .5) * 15, b: -Math.random() * 15 - 3, r: Math.random() * 6, c: col[i % 5], s: 5 + Math.random() * 7 });
  cancelAnimationFrame(raf);
  let last = performance.now();
  (function step(now) {
    const d = Math.min(3, Math.max(0, (now - last) / 16.7)); last = now;
    x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
    for (const p of bits) { p.b += .42 * d; p.x += p.a * d; p.y += p.b * d; p.r += .15 * d; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    bits = bits.filter(p => p.y < h + 20);
    if (bits.length) raf = requestAnimationFrame(step);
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
const ACT = {
  tab: v => { tab = v; render(); $('#view').scrollTop = 0; },
  intro: v => { intro = +v; render(); },
  month: v => { const [y, m] = month.split('-').map(Number); month = L.key(new Date(y, m - 1 + +v, 1, 12)).slice(0, 7); render(); },
  day: daySheet, slip: slipSheet, pending: pendingSheet, close: closeSheet,
  closefull: () => $('#full').close(),
  mood: v => commit(() => setDay(today, { mood: S.days[today]?.mood === +v ? null : +v })),
  quest: () => celebrate(commit(() => setDay(today, { quest: !S.days[today]?.quest })), 'Défi relevé'),
  clear: k => { closeSheet(); commit(() => setDay(k, { s: null })); },
  allok: () => { closeSheet(); celebrate(commit(() => C.pending.forEach(k => setDay(k, { s: 'ok' }))), 'C’est noté'); },
  chest: openChest, wave: startWave,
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
  S.start = L.isKey(k) && k <= today ? k : S.start; S.perDay = n(f.get('perDay'), S.perDay, 50); S.price = n(f.get('price'), S.price, 500);
  if (month < S.start.slice(0, 7)) month = S.start.slice(0, 7);
};
const saveReasons = f => { S.reasons = [...new Set([...f.getAll('r'), f.get('other').trim()])].filter(Boolean).slice(0, 12); };
const FORM = {
  intro1: f => { intro = 3; commit(() => saveHabits(f)); $('#view').scrollTop = 0; },
  intro2: f => { commit(s => { saveReasons(f); s.ready = true; }); $('#view').scrollTop = 0; navigator.storage?.persist?.().catch(() => {}); if (C.pending.length) pendingSheet(); },
  settings: f => { commit(() => saveHabits(f)); message('C’est enregistré', 'Tes compteurs sont à jour.'); },
  reasons: f => { closeSheet(); commit(() => saveReasons(f)); },
  day: (f, el) => { closeSheet(); celebrate(commit(() => setDay(el.dataset.k, { s: f.get('s'), mood: +f.get('mood') || null, note: f.get('note').trim() })), 'C’est noté'); },
  slip: f => { closeSheet(); commit(() => setDay(today, { s: 'slip', note: [f.getAll('t').join(', '), f.get('note').trim()].filter(Boolean).join('\n') || S.days[today]?.note })); },
  pending: f => { closeSheet(); celebrate(commit(() => { for (const [k, s] of f) setDay(k, { s }); }), 'C’est noté'); },
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) { refreshDay(); return ACT[b.dataset.act](b.dataset.v); }
  if (e.target.id === 'sheet') closeSheet();
  // Clavier et VoiceOver : un simple appui suffit.
  if (e.target.closest('#hold') && e.detail === 0) validate();
});
document.addEventListener('submit', e => { e.preventDefault(); const el = e.target; FORM[el.dataset.form]?.(new FormData(el), el); });
document.addEventListener('change', e => { if (e.target.id === 'file' && e.target.files[0]) { importFile(e.target.files[0]); e.target.value = ''; } });
document.addEventListener('contextmenu', e => { if (e.target.closest('#hold')) e.preventDefault(); });

let holding = 0;
const validate = () => { refreshDay(); if (!S.days[today]?.s) celebrate(commit(() => setDay(today, { s: 'ok' })), 'Premier jour de la série', true); };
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
  today = k; C = L.compute(S, today);
  if (S.ready && !$('#sheet').open) render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { refreshDay(); if (S.ready && tab === 'home' && !$('#sheet').open) render(); } });
setInterval(refreshDay, 30000);
addEventListener('storage', e => { if (e.key === STORE) { S = load(); C = L.compute(S, today); render(); } });

render();
if (S.ready && C.pending.length) pendingSheet();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
