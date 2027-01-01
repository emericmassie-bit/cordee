// Les Boulets : des bouteilles prétentieuses qui veulent suivre l'ascension.
// On se moque de l'alcool et de ses arguments, jamais des gens. Aucune marque, rien d'appétissant.
import { dayNumber } from './logic.js';

const WINE = 'M33 8h14v22c0 9 13 10 13 22v36c0 4-2 6-6 6H26c-4 0-6-2-6-6V52c0-12 13-13 13-22Z';
const BEER = 'M34 12h12v20c0 8 11 10 11 20v36c0 4-2 6-6 6H29c-4 0-6-2-6-6V52c0-10 11-12 11-20Z';
const FIZZ = 'M34 10h12v18c0 12 17 14 17 30v30c0 4-2 6-6 6H23c-4 0-6-2-6-6V58c0-16 17-18 17-30Z';
const FLASK = 'M34 14h12v22c12 4 19 14 19 27 0 18-10 31-25 31S15 81 15 63c0-13 7-23 19-27Z';
const SQUARE = 'M33 12h14v20h9c4 0 6 2 6 6v50c0 4-2 6-6 6H24c-4 0-6-2-6-6V38c0-4 2-6 6-6h9Z';

// lines : au départ, essoufflé (dès 1 800 m), givré (dès 3 835 m).
export const BOULETS = [
  { id: 'rouge', name: 'Jean-Rouge', d: WINE, c: '#5d1a33', label: '#f4ead2', top: '<rect x="32" y="6" width="16" height="13" rx="2" fill="#9c2242"/>',
    over: '<path d="M26 46c9 5 19 5 28 0l3 8c-11 6-23 6-34 0Z" fill="#e0a92e"/><path d="M50 52l9 19-9 2-5-19Z" fill="#c48d1c"/>',
    lines: [['Je ne transpire pas, je m’exprime.', 'Je suis un marcheur complexe, avec du fond.', 'J’ai des notes de fruits rouges. Surtout de mauvaises notes.'], ['Je dois m’aérer. Deux heures, au moins.', 'Ce sentier manque de rondeur.'], ['Servir à 16 degrés. Il fait moins 12.', 'Mon bouquet a gelé.']] },
  { id: 'mousse', name: 'Mousse', d: BEER, c: '#9a5b22', label: '#ffd24a', top: '<path d="M31 14l2-7h14l2 7Z" fill="#c8ced8"/>',
    over: '<path d="M24 15c0-9 32-9 32 0Z" fill="#2c8c5a"/><path d="M50 15h16v-4H52Z" fill="#1f6b43"/>',
    lines: [['Allez, juste une ! Ça fait 14 fois que je le dis.', 'On avait dit une petite marche. Petite !', 'Je te suis ! Enfin, je te roule après.'], ['Attends, j’ai un coup de mou. Comme d’habitude.', 'Pause ? Et après la pause, une pause ?'], ['Je suis enfin bien frais. Je déteste.', 'Ma mousse a fait une avalanche.']] },
  { id: 'rose', name: 'Rosé Piscine', d: WINE, c: '#e58fa4', label: '#fff3f0', top: '<rect x="33" y="5" width="14" height="10" rx="2" fill="#fff"/>', flop: 1, shades: 1,
    lines: [['C’est encore loin, la plage ?', 'J’ai pris les tongs. Et rien d’autre.', 'Je ne marche pas, je fais une story.'], ['Il n’y a pas de transats, ici ?', 'J’ai une ampoule. Je suis une ampoule.'], ['Cette piscine est vraiment trop froide.', 'Qui a mis autant de glaçons ?']] },
  { id: 'bulles', name: 'Champagnette', d: FIZZ, c: '#2f5b3d', label: '#f6e7b4', top: '<path d="M31 32V12h18v20c-5 4-13 4-18 0Z" fill="#dcb23c"/><rect x="34" y="4" width="12" height="9" rx="4" fill="#d9b48a"/>',
    over: '<g fill="#fff" stroke="#c9c2b0" stroke-width=".6"><circle cx="25" cy="48" r="3"/><circle cx="31" cy="51.500" r="3"/><circle cx="37" cy="53" r="3"/><circle cx="43" cy="53" r="3"/><circle cx="49" cy="51.500" r="3"/><circle cx="55" cy="48" r="3"/></g>',
    lines: [['Sans moi, ce n’est pas une fête. C’est une randonnée.', 'On me secoue, et je fais une scène.', 'Où est le tapis rouge ? Ça ? Un sentier ?'], ['Je pétille moins. C’est l’altitude, pas l’âge.', 'Appelez mon chauffeur.'], ['Plus une bulle. Plus une. C’est la fin.', 'Même mon bouchon claque des dents.']] },
  { id: 'pastaga', name: 'Baron Pastaga', d: SQUARE, c: '#d9a520', label: '#fdf3c9', top: '<rect x="32" y="9" width="16" height="9" rx="2" fill="#245a9c"/>', tache: '#4a3520',
    over: '<path d="M19 13c2-10 38-12 43-2-6 6-34 7-43 2Z" fill="#22304a"/><path d="M41 5l2-5" stroke="#22304a" stroke-width="3"/>',
    lines: [['Il est bien midi quelque part.', 'Je pars dans cinq minutes. Depuis 1987.', 'Une ascension ? Moi, je vise la chaise.'], ['Ajoute de l’eau. Non, garde l’eau. Et garde tout.', 'À l’ombre, je veux bien grimper.'], ['Je suis devenu trouble. C’est le froid.', 'Personne n’a pensé à apporter le soleil ?']] },
  { id: 'digeo', name: 'Tonton Digeo', d: FLASK, c: '#7b4a1e', label: '#efe0bd', top: '<rect x="33" y="8" width="14" height="11" rx="4" fill="#4b2c1b"/>', tache: '#f2f2f2',
    over: '<path d="M27 56h10v7H27ZM43 56h10v7H43ZM37 59h6" fill="none" stroke="#22304a" stroke-width="2"/>',
    lines: [['Je t’ai raconté la fois où… oui ? Je recommence.', 'De mon temps, la montagne venait à nous.', 'Je suis là pour aider. À quoi ? Bonne question.'], ['Où en étais-je ? Ah oui : au début.', 'Mes genoux datent de la même année que moi.'], ['Ça réchauffe, qu’ils disaient. Je grelotte.', 'Cette histoire-là, je la raconterai moins.']] },
  { id: 'gin', name: 'Gin Tonique', d: SQUARE, c: '#8fc7c4', label: '#eefaf6', top: '<rect x="32" y="8" width="16" height="8" rx="2" fill="#39424f"/>',
    over: '<rect x="17" y="47" width="46" height="7" rx="2" fill="#f04a23"/><circle cx="62" cy="36" r="10" fill="#4f9a45"/><circle cx="62" cy="36" r="7.500" fill="#d3efb4"/><g fill="#8fbf6c"><circle cx="60" cy="33" r="1"/><circle cx="65" cy="35" r="1"/><circle cx="61" cy="39" r="1"/></g>',
    lines: [['J’ai du concombre, donc je suis un légume.', 'Je suis coach bien-être. Ne cherche pas le diplôme.', 'Respire. Visualise. Porte-moi.'], ['Mon application dit que j’ai fait 11 pas.', 'Écoute ton corps. Le mien dit non.'], ['C’est de la cryothérapie. Au secours.', 'Mon concombre est un surgelé.']] },
];
// Jamais le même deux jours de suite, ni toujours le même jour de la semaine.
export const bouletOf = k => { const n = dayNumber(k); return BOULETS[(n + Math.floor(n / 7)) % BOULETS.length]; };
// zone : numéro du décor (voir ZONES dans scene.js). 0 fringant, 1 essoufflé, 2 givré.
export const shapeOf = zone => (zone < 2 ? 0 : zone < 4 ? 1 : 2);
// n : nombre d'appuis. Renvoie null quand le Boulet boude.
export function lineOf(b, shape, n, k) {
  const l = b.lines[shape], i = n % (l.length + 1);
  return i === l.length ? null : l[(dayNumber(k) + i) % l.length];
}

// Dessin 80 × 108. back : vu de dos, quand il boude.
export function drawBoulet(b, shape = 0, back = false) {
  const ink = '#22304a', eyes = shape === 1
    ? `<path d="M27 64l6 3-6 3M53 64l-6 3 6 3" fill="none" stroke="${ink}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<circle cx="31" cy="66" r="4.500" fill="#fff"/><circle cx="49" cy="66" r="4.500" fill="#fff"/><circle cx="32.500" cy="66.500" r="2.200" fill="${ink}"/><circle cx="47.500" cy="66.500" r="2.200" fill="${ink}"/><path d="M26 ${shape ? 58 : 60}l9 ${shape ? -2 : 2}M54 ${shape ? 58 : 60}l-9 ${shape ? -2 : 2}" stroke="${ink}" stroke-width="2.200" stroke-linecap="round"/>`;
  const mouth = ['<path d="M34 78q7 5 13-2" fill="none" stroke="#22304a" stroke-width="2.400" stroke-linecap="round"/>',
    '<ellipse cx="40" cy="79" rx="5.500" ry="4.500" fill="#6b1c2a"/><path d="M37 80h6v6a3 3 0 0 1-6 0Z" fill="#ff7d8e"/>',
    '<path d="M31 79l3-3 3 3 3-3 3 3 3-3 3 3" fill="none" stroke="#22304a" stroke-width="2.200" stroke-linejoin="round"/>'][shape];
  const face = `<rect x="22.500" y="56" width="35" height="31" rx="4" fill="${b.label}"/>${b.shades && shape !== 1 ? '<path d="M24 61h32v5a7 7 0 0 1-14 1h-4a7 7 0 0 1-14-1Z" fill="#1c2436"/><path d="M28 63l4 0-3 5Z" fill="#fff8"/>' : eyes}${mouth}
    ${b.tache ? `<path d="M40 73c-4-3-10-1-12 3 5 2 9 1 12-1 3 2 7 3 12 1-2-4-8-6-12-3Z" fill="${b.tache}"/>` : ''}<circle cx="40" cy="71" r="2.800" fill="${shape === 2 ? '#6fa8e8' : '#e8604a'}"/>`;
  const leg = x => `<path d="M${x} 92v9" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>${b.flop ? `<path d="M${x - 6} 105h13" stroke="#1d9bb0" stroke-width="3.500" stroke-linecap="round"/><path d="M${x} 102l4 2" stroke="#ffc531" stroke-width="2"/>` : `<path d="M${x - 4} 104h9" stroke="#6b3b22" stroke-width="5" stroke-linecap="round"/>`}`;
  return `<svg class="bt" viewBox="0 0 80 108" aria-hidden="true">${leg(32)}${leg(48)}
    <path d="M21 66C12 66 8 72 9 80M59 66c9 0 13 6 ${shape === 1 ? '12 15' : '11-7'}" fill="none" stroke="${ink}" stroke-width="3.600" stroke-linecap="round"/>
    <path d="${b.d}" fill="${b.c}"/>${b.top}${back ? '' : face}${b.over || ''}
    ${shape === 1 && !back ? '<g fill="#58b7ef"><path d="M14 46c4 5 4 9 0 9s-4-4 0-9ZM66 52c4 5 4 9 0 9s-4-4 0-9ZM10 30c3 4 3 7 0 7s-3-3 0-7Z"/></g>' : ''}
    ${shape === 2 ? `<path d="${b.d}" fill="#bfe4ff" opacity=".28"/><path d="M27 12c0-9 8-12 13-12s14 3 13 12c-4 3-5-1-8 1s-5 2-8-1-6 3-10 0Z" fill="#fff"/>${back ? '' : '<path d="M38 73h4l-2 11Z" fill="#a8dcff" stroke="#fff" stroke-width=".8"/>'}` : ''}</svg>`;
}
