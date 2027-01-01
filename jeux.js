// Les quatre mini-jeux du soir. Chacun s'affiche dans une zone, appelle fin(gagné) une seule fois
// et renvoie de quoi l'arrêter. Tous se jouent au doigt, par simple appui ou au clavier.
import { BOULETS, drawBoulet } from './boulets.js';
import { item } from './scene.js';

const pick = l => l[Math.floor(Math.random() * l.length)];
export const shuffle = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Boucle d'animation : dt en ms, plafonné, donc le jeu se met en pause quand l'app passe en arrière-plan.
function loop(f) {
  let id = 0, last = performance.now(), on = true;
  const step = now => { const dt = Math.min(60, Math.max(0, now - last)); last = now; f(dt); if (on) id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step);
  return () => { on = false; cancelAnimationFrame(id); };
}
const once = f => { let done = false; return x => { if (!done) { done = true; f(x); } }; };

// --- 1. Au tri ! ---
const GRUMBLES = ['Pas le verre ! Enfin si, le verre.', 'Je voulais finir en vase !', 'Aïe, mon étiquette !', 'On se rappelle ?', 'Je reviendrai en bocal !', 'Tu me recycles ? Moi ?', 'Et nos souvenirs flous ?', 'J’étais en promotion !'];
const MISSES = ['Raté ! Je suis insaisissable.', 'À côté ! On reste ensemble ?', 'Même pas mal !'];
function tri(root, fin, calm) {
  root.innerHTML = `<div class="arena tri"><div class="bac"><svg viewBox="0 0 110 96" aria-hidden="true"><path d="M8 22h94l-8 70H16Z" fill="#2f9a57"/><path d="M55 22h47l-8 70H55Z" fill="#26824a"/><rect x="2" y="12" width="106" height="14" rx="6" fill="#1d6a3b"/><text x="55" y="66" text-anchor="middle" font-size="21" font-weight="800" fill="#fff">VERRE</text></svg></div>
    <button class="jet" aria-label="Lancer la bouteille tout droit"></button></div><p class="narre" role="status">Glisse la bouteille vers le bac, ou touche l’endroit visé.</p>`;
  const arena = root.querySelector('.arena'), bac = root.querySelector('.bac'), jet = root.querySelector('.jet'), say = root.querySelector('.narre');
  const score = root.parentElement.querySelector('.score');
  let t = Math.random() * 6, bx = 0, fly = null, hits = 0, miss = 0, from = null;
  const load = () => { jet.innerHTML = drawBoulet(pick(BOULETS)); jet.style.transform = ''; jet.style.opacity = 1; };
  const count = () => { score.textContent = `${hits} sur 6`; };
  load(); count();
  const launch = x => { if (!fly) fly = { x, p: 0 }; }; // x : décalage visé par rapport au milieu, à la hauteur du bac
  const height = () => jet.offsetTop - bac.offsetTop;
  arena.onpointerdown = e => { from = [e.clientX, e.clientY]; try { arena.setPointerCapture(e.pointerId); } catch { /* facultatif */ } };
  arena.onpointercancel = () => { from = null; };
  arena.onpointerup = e => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1], r = arena.getBoundingClientRect(); from = null;
    if (Math.hypot(dx, dy) < 14) launch(e.clientX - r.left - r.width / 2);
    else if (dy < -14) launch(dx / -dy * height());
  };
  jet.onclick = e => { if (e.detail === 0) launch(0); }; // clavier, lecteur d'écran
  return loop(dt => {
    if (!calm || !fly) t += dt / 1000; // mouvement réduit : le bac attend la bouteille
    const room = Math.max(0, arena.clientWidth / 2 - 62);
    bx = calm ? [-.7, 0, .7, 0][Math.floor(t / 1.6) % 4] * room : Math.sin(t * (.9 + hits * .09)) * room;
    bac.style.transform = `translateX(${bx}px)`;
    if (!fly) return;
    fly.p += dt / 560;
    const p = Math.min(1, fly.p), q = fly.ok === false ? 1 : p;
    jet.style.transform = `translate(${fly.x * q}px,${-height() * q - Math.sin(Math.PI * q) * 70 + (fly.ok === false ? (fly.p - 1) * 420 : 0)}px) rotate(${fly.p * 400}deg) scale(${1 - .35 * q})`;
    if (fly.p >= 1 && fly.ok === undefined) {
      fly.ok = Math.abs(fly.x - bx) < 50;
      if (fly.ok) { hits++; say.textContent = GRUMBLES[(hits - 1) % GRUMBLES.length]; jet.style.opacity = 0; bac.classList.add('hop'); setTimeout(() => bac.classList.remove('hop'), 250); } else { miss++; say.textContent = MISSES[(miss - 1) % MISSES.length]; }
      count();
      if (hits === 6) return fin(true);
      if (miss === 3) return fin(false);
    }
    if (fly.p >= (fly.ok ? 1.25 : 1.9)) { fly = null; load(); }
  });
}

// --- 2. Eau ou alcool : [nom, alcool ?, couleur, précision affichée en cas d'erreur] ---
export const DRINKS = [
  ['Eau plate', 0, '#cfeaf8'], ['Eau pétillante', 0, '#dff3fb'], ['Thé glacé', 0, '#c77a2c'], ['Jus de raisin', 0, '#6a2350'], ['Jus de pomme', 0, '#e2b23c'], ['Limonade', 0, '#eef3c8'],
  ['Sirop de menthe', 0, '#3cb878'], ['Diabolo fraise', 0, '#f0627c'], ['Chocolat chaud', 0, '#6b4028'], ['Infusion', 0, '#d9b25a'], ['Citronnade', 0, '#f3e58a'], ['Lait fraise', 0, '#f7b9c6'],
  ['Vin rouge', 1, '#6a1830'], ['Bière blonde', 1, '#e8b030'], ['Rosé', 1, '#f0a0a8'], ['Champagne', 1, '#f0dc9a'], ['Cidre doux', 1, '#d99a35', 'Doux, mais alcoolisé.'], ['Panaché', 1, '#f0cf60', 'Il y a de la bière dedans.'],
  ['Vin chaud', 1, '#7c2038', 'Chaud, mais toujours du vin.'], ['Sangria', 1, '#a82840', 'Les fruits ne changent rien au vin.'], ['Kir', 1, '#c04868'], ['Pastis', 1, '#f0e6b0'], ['Punch', 1, '#f08a3c', 'Il y a du rhum dedans.'], ['Gin tonic', 1, '#e0f2ee'],
];
const glass = c => `<svg viewBox="0 0 90 110" aria-hidden="true"><path d="M17 30h56l-6 68c0 4-3 6-7 6H30c-4 0-7-2-7-6Z" fill="${c}"/><path d="M13 8h64l-8 90c0 5-4 8-9 8H30c-5 0-9-3-9-8Z" fill="none" stroke="#22304a" stroke-width="5" stroke-linejoin="round"/><path d="M27 40l3 44" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>`;
function verres(root, fin, calm) {
  const deck = shuffle([...shuffle(DRINKS.filter(d => d[1])).slice(0, 6), ...shuffle(DRINKS.filter(d => !d[1])).slice(0, 6)]);
  root.innerHTML = `<div class="arena verres"><div class="verre"></div></div><div class="jauge"><i></i></div><p class="narre" role="status">Glisse à droite pour garder, à gauche pour refuser.</p><div class="two"><button class="btn bad" data-k="0">Je refuse</button><button class="btn sun" data-k="1">Je garde</button></div>`;
  const arena = root.querySelector('.arena'), card = root.querySelector('.verre'), bar = root.querySelector('.jauge i'), say = root.querySelector('.narre'), score = root.parentElement.querySelector('.score');
  let n = 0, good = 0, bad = 0, left = 0, total = 0, wait = 0, from = null;
  const deal = () => { const [name, , c] = deck[n]; card.innerHTML = `${glass(c)}<b>${name}</b>`; card.style.transform = ''; total = left = (calm ? 7000 : 4200) - n * 150; };
  const count = () => { score.textContent = `${good} sur 10`; };
  const answer = keep => { // null : trop tard
    if (wait) return;
    const [name, alc, , why] = deck[n], ok = keep !== null && keep === !alc;
    ok ? good++ : bad++; count();
    say.textContent = ok ? (alc ? pick(['Refusé avec élégance.', 'Non merci. Point.', 'Au suivant !']) : pick(['Santé !', 'Bien vu.', 'À la tienne !'])) : keep === null ? 'Trop tard, le verre est parti.' : why || (alc ? `${name} : il y a de l’alcool.` : `${name} : aucun alcool, tu pouvais garder.`);
    if (keep !== null) card.style.transform = `translateX(${keep ? 130 : -130}%) rotate(${keep ? 18 : -18}deg)`;
    wait = ok ? 420 : 1300;
  };
  deal(); count();
  root.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => answer(b.dataset.k === '1'); });
  arena.onpointerdown = e => { if (!wait) { from = e.clientX; try { arena.setPointerCapture(e.pointerId); } catch { /* facultatif */ } } };
  arena.onpointermove = e => { if (from !== null && !wait) card.style.transform = `translateX(${e.clientX - from}px) rotate(${(e.clientX - from) / 14}deg)`; };
  arena.onpointercancel = () => { from = null; card.style.transform = ''; };
  arena.onpointerup = e => { if (from === null) return; const dx = e.clientX - from; from = null; if (Math.abs(dx) > 45) answer(dx > 0); else if (!wait) card.style.transform = ''; };
  const keys = e => { if (e.key === 'ArrowRight') answer(true); if (e.key === 'ArrowLeft') answer(false); };
  document.addEventListener('keydown', keys);
  const stop = loop(dt => {
    if (wait) {
      wait -= dt;
      if (wait > 0) return;
      wait = 0; from = null;
      if (good === 10) return fin(true);
      if (bad === 3) return fin(false);
      n++; return deal();
    }
    left -= dt; bar.style.width = `${Math.max(0, left / total) * 100}%`;
    if (left <= 0) answer(null);
  });
  return () => { stop(); document.removeEventListener('keydown', keys); };
}

// --- 3. Cause toujours : cliché, bonne réplique, deux répliques trop gentilles ---
export const CLICHES = [
  ['T’es pas drôle sans verre !', 'C’est toi qui as besoin d’un verre pour me trouver drôle.', 'Ah bon ? Pardon, je vais faire un effort.', 'C’est vrai, je plombe un peu l’ambiance.'],
  ['Allez, juste un petit !', 'Un petit non, alors.', 'Bon, tout petit alors.', 'Je ne sais pas trop, tu crois ?'],
  ['Un verre, ça n’a jamais tué personne.', 'Et un verre d’eau non plus. Santé !', 'Tu dois avoir raison.', 'Je t’explique mes raisons ? J’ai 40 minutes.'],
  ['Même pas pour trinquer ?', 'Mon eau pétillante trinque très bien.', 'Mince, je vais vexer tout le monde.', 'D’accord, mais je ne finis pas.'],
  ['T’es malade ou quoi ?', 'Non, en pleine ascension.', 'Euh… oui, voilà, malade.', 'C’est une longue histoire, pardon.'],
  ['C’est fête, quand même !', 'Oui, et demain je m’en souviendrai.', 'Oui, je gâche tout, pardon d’exister.', 'Bon, si c’est la fête…'],
  ['Tu vas tenir combien de temps ?', 'Plus longtemps que cette conversation.', 'Sûrement pas longtemps.', 'Tu penses que je devrais arrêter là ?'],
  ['Ça te détendrait !', 'Je me détends très bien. Regarde, je t’ignore.', 'Je suis si stressant que ça ?', 'Peut-être que tu as raison.'],
  ['Il est super bon, celui-là !', 'Alors garde-le, je ne voudrais pas t’en priver.', 'Juste pour goûter, alors.', 'Tu me fais de la peine, donne.'],
  ['C’était plus marrant, avant !', 'Et toi, tu racontes toujours la même blague.', 'C’est vrai, pardon d’être si sage.', 'Je peux faire semblant, si tu veux.'],
  ['Et si on t’offre un verre ?', 'Volontiers ! Avec une paille et une rondelle de citron.', 'Si c’est offert, je n’ose pas refuser.', 'Oh non, maintenant ça me gêne.'],
  ['Tu conduis, c’est ça ?', 'Oui. Ma vie, et j’aime bien la route.', 'Oui, oui, je conduis. Mon vélo. Demain.', 'Non, mais ne le dis à personne.'],
];
const KO = ['Je… je vais voir dans l’autre placard.', 'Ouille. En plein bouchon.', 'Je n’ai plus d’étiquette à mettre dessus.'];
const OK = ['Trop poli ! Je reste pour le dessert.', 'Parfait, je m’installe.', 'Ah, une hésitation ! J’adore ça.'];
function repartie(root, fin) {
  const rounds = shuffle(CLICHES).slice(0, 3), who = shuffle(BOULETS), score = root.parentElement.querySelector('.score');
  let n = 0, good = 0;
  const show = () => {
    const [cl, best, ...bad] = rounds[n], b = who[n];
    score.textContent = `${good} sur 2`;
    root.innerHTML = `<div class="duel">${drawBoulet(b)}<p class="bulle" role="status"><b>${b.name}</b>${cl}</p></div><div class="repliques">${shuffle([best, ...bad]).map(r => `<button ${r === best ? 'data-best' : ''}>${r}</button>`).join('')}</div><div class="suite"></div>`;
    root.querySelectorAll('.repliques button').forEach(x => {
      x.onclick = () => {
        const ok = 'best' in x.dataset;
        if (ok) good++;
        score.textContent = `${good} sur 2`;
        root.querySelectorAll('.repliques button').forEach(y => { y.disabled = true; y.className = 'best' in y.dataset ? 'oui' : y === x ? 'non' : ''; });
        root.querySelector('.bulle').innerHTML = `<b>${b.name}</b>${(ok ? KO : OK)[n]}`;
        root.querySelector('.duel').classList.add(ok ? 'ko' : 'ok');
        root.querySelector('.suite').innerHTML = '<button class="btn sun">Suite</button>';
        const s = root.querySelector('.suite button'); s.focus({ preventScroll: true });
        s.onclick = () => { n++; if (good === 2) fin(true); else if (n - good === 2) fin(false); else show(); };
      };
    });
  };
  show();
  return () => {};
}

// --- 4. Tape-bouteille ---
function tape(root, fin) {
  root.innerHTML = `<div class="trous">${Array.from({ length: 9 }, (_, i) => `<button aria-label="Trou ${i + 1}, vide"><span></span></button>`).join('')}</div><div class="jauge"><i></i></div><p class="narre" role="status">Renvoie les bouteilles. Épargne la marmotte !</p>`;
  const holes = [...root.querySelectorAll('.trous button')].map(el => ({ el, in: el.firstElementChild, what: null, left: 0 })), bar = root.querySelector('.jauge i'), say = root.querySelector('.narre'), score = root.parentElement.querySelector('.score');
  let time = 25000, next = 400, hits = 0, oops = 0, last = -1;
  const count = () => { score.textContent = `${hits} sur 10`; };
  const name = (h, w) => h.el.setAttribute('aria-label', `Trou ${holes.indexOf(h) + 1}, ${w}`);
  const down = h => { h.what = null; h.el.className = h.el.classList.contains('pif') ? 'pif' : ''; name(h, 'vide'); };
  const hit = h => {
    if (!h.what) return;
    if (h.what === 'marmotte') { oops++; say.textContent = oops < 3 ? 'Hé ! Moi, je bois de l’eau.' : 'La marmotte a appelé son avocat.'; } else { hits++; say.textContent = pick(['Retour à la cave !', 'Et de une !', 'Non merci !', 'Allez, ouste !', 'Bouchon !']); }
    h.el.classList.add('pif'); setTimeout(() => h.el.classList.remove('pif'), 220);
    down(h); count();
    if (hits === 10) fin(true); else if (oops === 3) fin(false);
  };
  count();
  // pointerdown : réponse immédiate ; click sans pointeur : clavier.
  holes.forEach(h => { h.el.onpointerdown = () => hit(h); h.el.onclick = e => { if (e.detail === 0) hit(h); }; });
  const keys = e => { const h = holes[+e.key - 1]; if (h) hit(h); };
  document.addEventListener('keydown', keys);
  const stop = loop(dt => {
    time -= dt; next -= dt; bar.style.width = `${Math.max(0, time / 250)}%`;
    for (const h of holes) if (h.what && (h.left -= dt) <= 0) down(h);
    if (time <= 0) return fin(false);
    if (next <= 0) {
      const pace = time / 25000, free = holes.filter((h, i) => !h.what && i !== last), h = pick(free), m = Math.random() < .24, b = pick(BOULETS);
      last = holes.indexOf(h); h.what = m ? 'marmotte' : b.id; h.left = 950 + 550 * pace;
      h.in.innerHTML = m ? item('marmotte') : drawBoulet(b); h.el.className = 'sort'; name(h, m ? 'marmotte' : 'bouteille');
      next = 520 + 280 * pace;
    }
  });
  return () => { stop(); document.removeEventListener('keydown', keys); };
}

const PLAY = { tri, verres, repartie, tape };
export const INFO = {
  tri: ['Au tri !', 'Envoie 6 bouteilles dans le bac à verre. Trois ratés, et elles restent.'],
  verres: ['Eau ou alcool', 'Garde ce qui est sans alcool, refuse le reste. Il faut 10 bonnes réponses, avec 2 erreurs au plus.'],
  repartie: ['Cause toujours', 'Un Boulet insiste. Choisis la réplique qui lui cloue le bouchon, deux fois sur trois.'],
  tape: ['Tape-bouteille', 'Renvoie 10 bouteilles en 25 secondes, sans taper la marmotte 3 fois.'],
};
// Lance un jeu dans root. Renvoie la fonction d'arrêt.
export function play(id, root, fin, calm) {
  let stop = () => {};
  const end = once(won => { stop(); setTimeout(() => fin(won), 350); });
  stop = PLAY[id](root, end, calm);
  return stop;
}
