// Décor de l'écran principal : le grimpeur va d'un camp au suivant sur la montagne du mois,
// le paysage change avec la progression et l'heure. m : un mois de compute(), ou { days, goal }.
import { section, CAMPS } from './logic.js';

// Palettes de référence ; le ciel affiché est un mélange continu selon la hauteur du soleil.
const SKIES = {
  nuit: ['#070f2e', '#14296b', '#35589e'], matin: ['#2a5cae', '#8fa9dc', '#ffd0a8'],
  soir: ['#33306f', '#a5527c', '#ffab73'], jour: ['#1857d6', '#4f93f2', '#bfe0ff'],
};
const GREY = [['#141c2e', '#222d45', '#36435c'], ['#62748f', '#8c9bb0', '#bcc8d4']]; // couvert : nuit, jour
const clamp = x => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const mix3 = (a, b, t) => a.map((c, i) => mix(c, b[i], t));
function skyOf({ el, rising }, wx) {
  const dawn = SKIES[rising ? 'matin' : 'soir'], light = clamp((el + 9) / 15);
  const clear = el < 0 ? mix3(SKIES.nuit, dawn, clamp((el + 11) / 9)) : mix3(dawn, SKIES.jour, clamp((el - 2) / 10));
  const grey = mix3(...GREY, light);
  return { c: mix3(clear, grey, [0, 0, .25, .88][wx?.clouds || 0]), light, dark: (1 - light) * .5 };
}

const ZONES = [
  { back: '#4f9a5b', ground: '#79c257', edge: '#a4dd74', path: '#f4e3b8', props: 'vallee' },
  { back: '#256a4b', ground: '#3f9157', edge: '#69b46b', path: '#ecd9aa', props: 'foret' },
  { back: '#6d9c5c', ground: '#9dbd57', edge: '#c9dc7c', path: '#f6ecc8', props: 'alpage' },
  { back: '#5f6f86', ground: '#8492a6', edge: '#b4bfcd', path: '#e9edf2', props: 'roche' },
  { back: '#a9c8ea', ground: '#e8f2fd', edge: '#ffffff', path: '#9fc0e4', props: 'neige' },
];

// Numéro du décor affiché, de 0 (vallée) à 4 (neige).
export const zoneOf = m => section(m).zone;

// Courbe du sol (Bézier cubique) et point à la position t.
const P = [[-20, 452], [110, 446], [200, 366], [410, 330]];
const at = t => [0, 1].map(i => (1 - t) ** 3 * P[0][i] + 3 * (1 - t) ** 2 * t * P[1][i] + 3 * (1 - t) * t * t * P[2][i] + t ** 3 * P[3][i]);
const curve = `M${P[0]} C${P[1]} ${P[2]} ${P[3]}`;

const tree = (x, y, s, c = '#1f6b47', d = '#17543a') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-8" width="6" height="12" fill="#6b4630"/><path d="M0-62 18-34H10L24-8H-24L-10-34H-18Z" fill="${c}"/><path d="M0-62 18-34H10L24-8H0Z" fill="${d}"/></g>`;
const rock = (x, y, s, c = '#6f7d92') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-26 6-18-14 2-24 22-10 28 6Z" fill="${c}"/><path d="M2-24 22-10 28 6H6Z" fill="#0002"/></g>`;
const chalet = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-26" width="52" height="28" fill="#8a5636"/><rect x="-26" y="-8" width="52" height="10" fill="#efe6d8"/><path d="M-36-24 0-50 36-24Z" fill="#5b3524"/><path d="M-36-24 0-50 4-47-28-22Z" fill="#fff"/><rect x="-16" y="-21" width="10" height="9" fill="#ffd873"/><rect x="6" y="-21" width="10" height="9" fill="#ffd873"/></g>`;
const flower = (x, y, c) => `<path d="M${x} ${y}v-9" stroke="#4c7a35" stroke-width="2"/><circle cx="${x}" cy="${y - 11}" r="4" fill="${c}"/>`;
const PROPS = {
  vallee: [chalet(66, 402, 1), chalet(140, 384, .7), tree(20, 418, .9), tree(108, 398, .7), tree(190, 372, .6), tree(345, 352, .7), flower(50, 500, '#fff'), flower(250, 470, '#ffcf3f'), flower(330, 450, '#fff')],
  foret: [...[12, 44, 78, 112, 150, 186, 222, 356, 384].map((x, i) => tree(x, 428 - x * .27, .85 + (i * 7 % 5) * .12)), tree(30, 530, 1.5, '#1a5b3d', '#12452e'), tree(360, 486, 1.4, '#1a5b3d', '#12452e')],
  alpage: [rock(60, 420, .7, '#8f9a92'), rock(200, 368, .5, '#8f9a92'), tree(120, 402, .5), ...[30, 90, 150, 215, 270, 340].map((x, i) => flower(x, 500 - x * .12 + (i % 2) * 14, ['#ff6b8b', '#fff', '#3558d8'][i % 3]))],
  roche: [rock(40, 434, 1.3), rock(150, 400, .9), rock(215, 372, .7), rock(360, 350, 1.1), rock(70, 510, 1, '#75839a'), rock(300, 470, 1.2, '#75839a')],
  neige: [`<path d="M-20 430 40 380 78 408 120 372 170 400 210 366 240 380V470H-20Z" fill="#c8def5"/>`, rock(40, 500, .6, '#8fa3bd'), rock(345, 462, .5, '#8fa3bd')],
};

// Position du grimpeur : done = 0 au départ du tronçon, 1 à son dernier jour, au-delà du drapeau ensuite.
const T0 = .2, T1 = .8, pos = t => at(T0 + (T1 - T0) * t);
const place = done => { const [x, y] = pos(done * .86); return `translate(${x} ${y + 8})`; };
export const progress = (m, s = section(m)) => Math.min(1, (m.days - s.from) / (s.to - s.from));
// Fait avancer le grimpeur d'un dessin déjà affiché. step : phase de la foulée, null à l'arrêt.
export function pose(svg, done, step = null) {
  svg.querySelector('.me').setAttribute('transform', place(done));
  const a = step == null ? 0 : Math.sin(step) * 24, [l, r] = svg.querySelectorAll('.leg');
  l.setAttribute('transform', `rotate(${a} 0 -20)`); r.setAttribute('transform', `rotate(${-a} 0 -20)`);
  svg.querySelector('.pole').setAttribute('transform', `rotate(${a * .5} 19 -37)`);
}
const tent = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-22 4 0-28 22 4Z" fill="#ffc531"/><path d="M0-28 22 4H8Z" fill="#d99a12"/><path d="M-7 4 0-14 7 4Z" fill="#22304a"/></g>`;

// Tenues gagnées aux mini-jeux. dos : derrière le corps ; over : devant. Les palmes remplacent les chaussures.
const WEAR = {
  pompon: { over: '<circle cx="2" cy="-80" r="13" fill="#ff8fb0"/><path d="M-7-86l5 4M4-90l-1 6M12-83l-6 3M-6-74l6-3M9-73l-4-3" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>' },
  etoiles: { over: '<path d="M10-66l2.600 6 6.400.5-4.900 4.200 1.600 6.300-5.700-3.400-5.700 3.400 1.600-6.300-4.900-4.200 6.400-.5Z" fill="#ff3d8b" stroke="#fff" stroke-width="1.300"/><path d="M3-56h-10" stroke="#fff" stroke-width="1.800"/>' },
  cape: { dos: '<path d="M4-47C-20-47-36-26-44-8c8-3 10 2 15 0s8 2 15-1L2-16Z" fill="#7a3fc4"/><path d="M4-47C-10-40-20-22-22-8c3 1 5 0 8-1L2-16Z" fill="#5d2aa0"/>', over: '<path d="M-5-46h14" stroke="#ffc531" stroke-width="4" stroke-linecap="round"/>' },
  canard: { over: '<ellipse cx="1" cy="-25" rx="21" ry="8.500" fill="#ffd21f"/><path d="M-19-22c10 6 30 6 40 0-4 8-36 8-40 0Z" fill="#e5a90c"/><circle cx="23" cy="-35" r="8" fill="#ffd21f"/><path d="M29-36l9 2-8 4Z" fill="#f07a1a"/><circle cx="25" cy="-37" r="1.600" fill="#22304a"/>' },
  toque: { over: '<path d="M-9-60c-9-5-7-18 3-18 2-9 15-9 17 0 10 0 12 13 3 18Z" fill="#fff"/><path d="M-9-62h23v7H-9Z" fill="#e7edf5"/><path d="M-1-63v-8M6-63v-8" stroke="#c9d3e0" stroke-width="1.600"/>' },
  marmotte: { dos: '<path d="M-12-18c-16 0-20-10-26-4-4 8 14 16 27 12Z" fill="#6b4527"/>', over: '<rect x="-10" y="-48" width="21" height="32" rx="9" fill="#9a6a42"/><ellipse cx="4" cy="-31" rx="6" ry="11" fill="#dcb98d"/><circle cx="-7" cy="-69" r="4.500" fill="#7d5231"/><circle cx="11" cy="-70" r="4.500" fill="#7d5231"/><path d="M-11-50c-4-26 30-26 26 0-3-5-4-13-12-13s-9 8-14 13Z" fill="#9a6a42"/><path d="M6-50h6v5H6Z" fill="#fff"/><path d="M9-50v5" stroke="#b9a88f"/>' },
  couronne: { over: '<path d="M-10-61l-3-19 8 8 7-12 7 12 8-8-3 19Z" fill="#ffc531" stroke="#c98a08" stroke-width="1.300" stroke-linejoin="round"/><circle cx="2" cy="-67" r="2.600" fill="#e2401b"/><circle cx="-6" cy="-66" r="1.900" fill="#1d7f86"/><circle cx="10" cy="-66" r="1.900" fill="#1d7f86"/>' },
};
const shoe = (x, y, w) => (w === 'palmes' ? `<path d="M${x - 1} ${y - 3}h8l15 6H${x - 1}Z" fill="#12b0a0"/><path d="M${x + 7} ${y}l11 3" stroke="#0a7f74" stroke-width="1.400"/>` : `<path d="M${x} ${y}h9" stroke="#6b3b22" stroke-width="5" stroke-linecap="round"/>`);
const person = wear => `
  <path class="pole" d="M19-37 27 1" stroke="#22304a" stroke-width="2.6" stroke-linecap="round"/>
  <g class="leg"><path d="M-4-20-9-2" stroke="#22304a" stroke-width="7.5" stroke-linecap="round"/>${shoe(-13, -1, wear)}</g>
  <g class="leg"><path d="M4-20 10-3" stroke="#22304a" stroke-width="7.5" stroke-linecap="round"/>${shoe(7, -2, wear)}</g>
  <rect x="-20" y="-46" width="14" height="23" rx="5" fill="#ffc531"/><rect x="-19" y="-51" width="12" height="6" rx="3" fill="#1d7f86"/>${WEAR[wear]?.dos || ''}
  <rect x="-9" y="-48" width="19" height="31" rx="8" fill="#f04a23"/>
  <g class="arm"><path d="M4-40 18-33" stroke="#c93614" stroke-width="6.5" stroke-linecap="round"/><circle cx="19" cy="-33" r="3.6" fill="#f2bd94"/></g>
  <g class="arms"><path d="M-5-42-18-62M7-42 21-62" stroke="#c93614" stroke-width="6.5" stroke-linecap="round"/><circle cx="-19" cy="-65" r="3.8" fill="#f2bd94"/><circle cx="22" cy="-65" r="3.8" fill="#f2bd94"/></g>
  <circle cx="2" cy="-57" r="9.5" fill="#f2bd94"/><path d="M-9-58a11 11 0 0 1 22 0Z" fill="#1d4fc4"/><rect x="-9" y="-60" width="23" height="4.5" rx="2" fill="#fff"/><circle cx="2" cy="-71" r="3.6" fill="#fff"/>
  <circle cx="7" cy="-53" r="1.4" fill="#22304a"/>${WEAR[wear]?.over || ''}`;
const climber = (done, wear) => `<g class="me" transform="${place(done)}"><g class="climber">${person(wear)}</g></g>`;
// Le personnage seul, pour choisir une tenue.
export const figure = wear => `<svg class="fig" viewBox="-46 -98 92 104" aria-hidden="true">${person(wear)}</svg>`;

const CLOUD = 'M20 300a13 13 0 0 1 20-12 20 20 0 0 1 37 2 12 12 0 0 1 9 22H24a9 9 0 0 1-4-12Z';
// Nuages : position, taille, vitesse de dérive.
const CLOUDS = [[0, -20, 1, 26], [150, -160, 1.15, 34], [-30, -215, 1.5, 44], [215, -60, .9, 30], [60, -330, 1.9, 52], [200, -400, 2.1, 60], [-60, -120, 1.3, 38]];
function clouds(n, light, wind) {
  const fill = mix('#4a5a7c', n === 3 ? '#dfe5ec' : '#ffffff', light), many = [1, 1, 4, 7][n];
  return CLOUDS.slice(0, many).map(([x, y, s, t]) => `<g transform="translate(${x} ${y + 300 * (1 - s)}) scale(${s})"><path class="cloud" style="animation-duration:${Math.round(t / (1 + wind / 30))}s" d="${CLOUD}" fill="${fill}" opacity="${n === 3 ? .5 : .15 + .45 * light}"/></g>`).join('');
}
// Pluie et neige : un motif de 600 de haut, dessiné deux fois et décalé en boucle.
function falling({ fx, force }, wind) {
  if (!force || fx === 'fog') return '';
  const snow = fx === 'snow', n = [0, 22, 42, 66][force], lean = Math.min(16, 3 + wind / 4);
  const one = Array.from({ length: n }, (_, i) => { const x = (i * 137.5) % 430 - 20, y = (i * 223.7) % 600; return snow ? `<circle cx="${x}" cy="${y}" r="${1.6 + i % 3 * .8}"/>` : `<path d="M${x} ${y}l${-lean * .6} ${15 + i % 3 * 4}"/>`; }).join('');
  return `<g class="${snow ? 'snow' : 'rain'}" style="animation-duration:${snow ? 11 - force * 2 : 1.15 - force * .13}s" ${snow ? 'fill="#fff" opacity=".9"' : 'stroke="#d5e6fb" stroke-width="1.7" stroke-linecap="round" opacity=".62"'}>${one}<g transform="translate(0 -600)">${one}</g></g>`;
}
const fog = `<defs><linearGradient id="fg" x2="0" y2="1"><stop stop-color="#e6ecf2" stop-opacity="0"/><stop offset=".45" stop-color="#e6ecf2" stop-opacity=".78"/><stop offset="1" stop-color="#e6ecf2" stop-opacity=".4"/></linearGradient><radialGradient id="fr"><stop stop-color="#f2f5f8" stop-opacity=".8"/><stop offset="1" stop-color="#f2f5f8" stop-opacity="0"/></radialGradient></defs>
  <rect y="170" width="390" height="390" fill="url(#fg)"/><g class="fog" fill="url(#fr)"><ellipse cx="40" cy="330" rx="230" ry="46"/><ellipse cx="290" cy="385" rx="250" ry="52"/><ellipse cx="-80" cy="440" rx="220" ry="44"/></g>`;
const bolt = '<path class="bolt" d="M120 150 92 214h22l-16 52 46-68h-24l20-48Z" fill="#fff2a8"/>';

// sky : { el, rising } du soleil ; wx : météo ou null ; wind en km/h.
export function scene(m, { sky, wx = null, wind = 0, wear = null }) {
  const s = section(m), k = skyOf(sky, wx), cover = wx?.clouds || 0;
  const z = ZONES[s.zone];
  const span = s.to - s.from, done = progress(m, s);
  const grow = .68 + s.zone / CAMPS * .22, [ex, ey] = pos(1);
  const dots = Array.from({ length: span - 1 }, (_, i) => { const [x, y] = pos((i + 1) / span * .86); return `<circle cx="${x}" cy="${y + 9}" r="3.4" fill="${i < done * span ? '#f04a23' : '#fff'}"/>`; }).join('');
  const night = clamp((-5 - sky.el) / 6), stars = night && cover < 3 ? `<g opacity="${night}">${Array.from({ length: 34 }, (_, i) => `<circle cx="${i * 97 % 390}" cy="${i * 53 % 250}" r="${i % 4 ? .9 : 1.6}" fill="#fff" opacity="${.4 + i % 3 * .25}"/>`).join('')}</g>` : '';
  // Le soleil descend derrière la montagne, la lune prend le relais.
  const isSun = sky.el > -5, oy = isSun ? 300 - 190 * clamp(sky.el / 28) : 110, orb = isSun ? mix('#ffb45e', '#fff3c4', clamp(sky.el / 15)) : '#eef3ff', seen = [1, 1, .8, .12][cover];
  return `<svg viewBox="0 0 390 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${k.c[0]}"/><stop offset=".42" stop-color="${k.c[1]}"/><stop offset=".68" stop-color="${k.c[2]}"/></linearGradient></defs>
  <rect y="-600" width="390" height="601" fill="${k.c[0]}"/><rect width="390" height="560" fill="url(#sky)"/>${stars}
  <g opacity="${seen}"><circle cx="326" cy="${oy}" r="46" fill="${orb}" opacity=".18"/><circle cx="326" cy="${oy}" r="25" fill="${orb}"/>${isSun ? '' : `<g fill="#c3cfe8"><circle cx="318" cy="${oy - 7}" r="5"/><circle cx="333" cy="${oy + 6}" r="6.500"/><circle cx="330" cy="${oy - 13}" r="3"/></g>`}</g>
  <g transform="translate(262 408) scale(${grow})">
    <path d="M-300 20-214-92-176-62-118-142-84-112-20-206 8-188 52-132 84-148 150-62 186-84 290 20Z" fill="#dcebfb"/>
    <path d="M-20-206 8-188 52-132 84-148 150-62 186-84 290 20H60L24-58 34-98 2-132Z" fill="#8fb0d8"/>
    <path d="M-118-142-84-112-70-60-96-20-60 20H-150L-122-50Z" fill="#a9c5e6"/><path d="M-214-92-176-62-184-20-160 20H-240L-206-40Z" fill="#a9c5e6"/>
    <path d="M-300 20-240-40-206-22-160-52-110-6-58-44-6-2 50-40 104-4 160-34 214-8 290 20V60H-300Z" fill="#5b7fb4"/>
  </g>
  ${wx && !cover ? '' : clouds(cover, k.light, wind)}
  <path d="M-10 400C60 340 130 380 200 346S330 330 400 300V560H-10Z" fill="${z.back}"/>
  ${PROPS[z.props].slice(0, z.props === 'neige' ? 1 : 0).join('')}
  <path d="${curve} V560H-20Z" fill="${z.ground}"/><path d="${curve}" fill="none" stroke="${z.edge}" stroke-width="5"/>
  ${PROPS[z.props].slice(z.props === 'neige' ? 1 : 0).join('')}
  <path d="${curve}" transform="translate(0 9)" fill="none" stroke="${z.path}" stroke-width="10"/>${dots}
  ${k.dark > .02 ? `<rect y="-600" width="390" height="1160" fill="#07123a" opacity="${k.dark.toFixed(2)}"/>` : ''}
  ${cover === 3 ? '<rect y="-600" width="390" height="1160" fill="#33425c" opacity=".16"/>' : ''}${wx?.fx === 'fog' ? fog : ''}
  ${s.camp ? tent(ex + 34, ey - 6) : ''}<g transform="translate(${ex} ${ey + 6})"><path d="M0 4v-64" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path class="flag" d="M1-60 31-50 1-39Z" fill="#f04a23"/></g>
  ${climber(done, wear)}${wx ? falling(wx, wind) : ''}${wx?.fx === 'storm' ? bolt : ''}</svg>`;
}

// Un sommet de la collection. i : 0 à 11, de plus en plus haut ; camp : 0 à CAMPS ; top : sommet atteint ; on : mois vécu.
export function peak(i, { camp = 0, top = false, on = true } = {}) {
  const h = 30 + i * 2.3, y = 66 - h, w = 34 + i, x = 50, f = top ? 1 : camp / (CAMPS + 1), snow = i > 4, c = on ? ['#3f9157', '#2c7347'] : ['#9aa8ba', '#8494a8'], r = on && snow ? ['#8492a6', '#66758c'] : c;
  return `<svg viewBox="0 0 100 70" aria-hidden="true"><path d="M${x - w} 66 ${x - w * .45} ${y + h * .5} ${x - w * .3} ${y + h * .44} ${x} ${y} ${x + w * .34} ${y + h * .42} ${x + w * .5} ${y + h * .4} ${x + w} 66Z" fill="${r[0]}"/><path d="M${x} ${y} ${x + w * .34} ${y + h * .42} ${x + w * .5} ${y + h * .4} ${x + w} 66H${x + 8}L${x - 4} ${y + h * .55}Z" fill="${r[1]}"/>
    ${snow ? `<path d="M${x} ${y} ${x + w * .2} ${y + h * .25} ${x + w * .08} ${y + h * .2} ${x} ${y + h * .32} ${x - w * .08} ${y + h * .22} ${x - w * .17} ${y + h * .25}Z" fill="#fff"/>` : ''}
    ${on && !top ? `<circle cx="${x - w * .9 * (1 - f)}" cy="${66 - h * f * .9}" r="4.500" fill="#f04a23" stroke="#fff" stroke-width="1.600"/>` : ''}${top ? `<path d="M${x} ${y + 1}v-16" stroke="#22304a" stroke-width="2"/><path d="M${x + .6} ${y - 15}l13 4.500-13 4.500Z" fill="#f04a23"/>` : ''}</svg>`;
}

// --- Objets de collection, 48 × 48 ---
const O = {
  gentiane: '<path d="M24 46V26" stroke="#3b8a4b" stroke-width="3"/><path d="M24 38c-8 0-10-5-10-7 6 0 10 3 10 7Zm0 0c8 0 10-5 10-7-6 0-10 3-10 7Z" fill="#3b8a4b"/><path d="M15 10l5 4 4-8 4 8 5-4-3 14c-1 5-11 5-12 0Z" fill="#2748c9"/><path d="M24 6l4 8 5-4-3 14c-1 2-3 4-6 4Z" fill="#1a318f"/>',
  edelweiss: `${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="24" cy="12" rx="5" ry="10" fill="#fff" stroke="#b9c6d3" transform="rotate(${a} 24 24)"/>`).join('')}<circle cx="24" cy="24" r="7" fill="#f4c83a"/><circle cx="24" cy="24" r="2.5" fill="#c8941a"/>`,
  sapin: '<rect x="21" y="36" width="6" height="9" fill="#6b4630"/><path d="M24 4 34 18H30L40 37H8L18 18H14Z" fill="#257a50"/><path d="M24 4 34 18H30L40 37H24Z" fill="#195a3a"/>',
  marmotte: '<ellipse cx="24" cy="33" rx="13" ry="13" fill="#9a6a42"/><ellipse cx="24" cy="36" rx="7" ry="9" fill="#dcb98d"/><circle cx="15" cy="9" r="3.5" fill="#7d5231"/><circle cx="33" cy="9" r="3.5" fill="#7d5231"/><ellipse cx="24" cy="16" rx="12" ry="10" fill="#9a6a42"/><circle cx="19" cy="14" r="1.8" fill="#1c1c1c"/><circle cx="29" cy="14" r="1.8" fill="#1c1c1c"/><ellipse cx="24" cy="18" rx="2.6" ry="1.9" fill="#1c1c1c"/><rect x="21.500" y="20.500" width="5" height="5" rx="1" fill="#fff"/>',
  bouquetin: '<path d="M18 18C12 14 8 8 11 2M30 18c6-4 10-10 7-16" fill="none" stroke="#5c4634" stroke-width="5" stroke-linecap="round"/><path d="M12 20 18 17h12l6 3-5 4-2 15c-1 6-9 6-10 0l-2-15Z" fill="#b58a5f"/><path d="M20 38h8c0 6-8 6-8 0Z" fill="#6f5038"/><circle cx="19.500" cy="25" r="1.700" fill="#1c1c1c"/><circle cx="28.500" cy="25" r="1.700" fill="#1c1c1c"/>',
  chocard: '<path d="M6 30c4-12 14-16 22-14 2-7 12-8 13 0l-3 3c0 12-9 18-19 16L8 42Z" fill="#1d2433"/><path d="M14 28c6-6 13-5 16-3-3 8-10 10-16 3Z" fill="#3b465e"/><path d="M40 14l7 2-7 3Z" fill="#ffc531"/><circle cx="35.500" cy="15" r="1.600" fill="#fff"/><path d="M22 35v9M27 34v10" stroke="#e2401b" stroke-width="2.500"/>',
  gourde: '<rect x="19" y="3" width="10" height="7" rx="2" fill="#22304a"/><rect x="13" y="10" width="22" height="35" rx="8" fill="#1d7f86"/><path d="M24 10h3a8 8 0 0 1 8 8v19a8 8 0 0 1-8 8h-3Z" fill="#145d63"/><path d="M13 32l7-8 5 5 4-4 6 7Z" fill="#fff"/>',
  lanterne: '<path d="M16 12a8 8 0 0 1 16 0" fill="none" stroke="#22304a" stroke-width="3"/><rect x="13" y="12" width="22" height="6" rx="2" fill="#22304a"/><rect x="15" y="18" width="18" height="20" fill="#ffe9a3"/><path d="M24 21c5 6 4 13 0 13s-5-7 0-13Z" fill="#f04a23"/><path d="M15 18v20M33 18v20" stroke="#22304a" stroke-width="3"/><rect x="11" y="38" width="26" height="6" rx="2" fill="#22304a"/>',
  boussole: '<circle cx="24" cy="25" r="19" fill="#22304a"/><circle cx="24" cy="25" r="15" fill="#fff"/><path d="M33 16 27 28 21 22Z" fill="#e2401b"/><path d="M15 34l6-12 6 6Z" fill="#22304a"/><rect x="21" y="1" width="6" height="6" rx="2" fill="#22304a"/>',
  piolet: '<path d="M14 45 31 11" stroke="#a46a3c" stroke-width="4.500" stroke-linecap="round"/><path d="M10 12C20 3 34 3 44 18 36 12 28 11 22 14l-4 4Z" fill="#5d6c83"/><path d="M14 45l-3 3" stroke="#5d6c83" stroke-width="4"/>',
  mousqueton: '<path d="M17 5h12c8 0 10 7 7 13l-9 21c-3 6-13 6-14-2V14c0-5 0-9 4-9Z" fill="none" stroke="#e2401b" stroke-width="5"/><path d="M13 18v15" stroke="#22304a" stroke-width="6"/>',
  cristal: '<path d="M17 44 11 20 18 6l8 12-1 26Z" fill="#8fd6f2"/><path d="M18 6l8 12-1 26H19Z" fill="#4fa9d8"/><path d="M25 44l3-24 7-8 5 12-6 20Z" fill="#c5edfb"/><path d="M35 12l5 12-6 20h-3Z" fill="#6cc0e6"/>',
  refuge: '<rect x="9" y="22" width="30" height="21" fill="#8a5636"/><path d="M4 24 24 6 44 24Z" fill="#a3271a"/><path d="M4 24 24 6l3 3-17 15Z" fill="#fff"/><rect x="20" y="30" width="8" height="13" fill="#4b2c1b"/><rect x="12" y="28" width="6" height="6" fill="#ffd873"/><rect x="30" y="28" width="6" height="6" fill="#ffd873"/>',
};
export const item = id => `<svg viewBox="0 0 48 48" aria-hidden="true">${O[id]}</svg>`;
