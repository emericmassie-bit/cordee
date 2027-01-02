// Guides des défis du jour : des étapes courtes, chacune avec un dessin animé.
// Sans animation (mouvement réduit), chaque dessin montre l'état final de l'étape : les images clés partent du début.
import { figure } from './scene.js';

const INK = '#22304a';
const art = s => `<svg class="art" viewBox="0 0 300 220" aria-hidden="true">${s}</svg>`;
// Un élément qui tombe à sa place, n étant son rang dans la pluie.
const fall = (s, n = 0) => `<g class="tombe" style="animation-delay:${n * .22}s">${s}</g>`;
const at = (x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})">${s}</g>`;
const steam = (x, y) => [0, 1, 2].map(i => `<path class="vapeur" style="animation-delay:${i * .6}s" d="M${x + i * 22 - 22} ${y}q-9-11 0-21t0-21" fill="none" stroke="#a9b7c6" stroke-width="5" stroke-linecap="round"/>`).join('');
const spark = (x, y) => `<path class="brille" d="M${x} ${y - 11}q2 9 11 11-9 2-11 11-2-9-11-11 9-2 11-11Z" fill="#ffb300"/>`;

// --- Boissons : un verre ou une tasse, qui se remplit d'une étape à l'autre ---
const leaf = '<path d="M0 0q12-15 27-5-9 14-27 5Z" fill="#3f9a55"/><path d="M3 0q10-4 20-4" stroke="#2b7540" stroke-width="1.6" fill="none"/>';
const cube = '<rect x="-12" y="-12" width="24" height="24" rx="6" fill="#dff3fb" stroke="#9fcfe2" stroke-width="2"/>';
const round = c => `<circle r="17" fill="${c}"/><circle r="13" fill="#fff6d8"/><circle r="11.500" fill="${c}" opacity=".55"/><path d="M0-12V12M-10-6 10 6M10-6-10 6" stroke="#fff6d8" stroke-width="2"/>`;
const berry = '<circle r="8" fill="#d8305a"/><circle cx="-3" cy="-3" r="2" fill="#f58aa5"/>';
const grain = '<circle r="2.600" fill="#c98b3c"/>';
const BITS = { glace: [cube, 3, [[132, 92, 12], [165, 98, -14], [148, 122, 30]]], menthe: [leaf, 3, [[122, 176, -8], [150, 190, 14], [146, 166, -24]]], baies: [berry, 4, [[130, 190], [150, 196], [169, 189], [144, 178]]], rondelle: [null, 2, [[134, 168, 10], [163, 182, -20]]], poudre: [grain, 7, [[128, 196], [138, 201], [147, 195], [156, 202], [165, 196], [173, 201], [150, 188]]] };
const put = (k, c, drop) => { const [s, n, pos] = BITS[k]; return pos.slice(0, n).map(([x, y, r], i) => { const g = at(x, y, s || `<g transform="scale(.8)">${round(c)}</g>`, r); return drop ? fall(g, i) : g; }).join(''); };
// de, a : niveaux de départ et d'arrivée, de 0 à 1. a déjà dedans : has ; ce qui tombe : add.
function drink({ mug, de = 0, a = de, c = '#f4d35e', slice = '#9ccc3c', has = [], add = [], act = '' }) {
  if (act === 'sert') de = a = Math.max(de, a); // boisson finie : le niveau ne bouge plus
  const top = mug ? 100 : 66, h = 212 - top, y = n => 212 - h * .86 * n;
  const box = mug ? 'M104 98v88a26 26 0 0 0 26 26h40a26 26 0 0 0 26-26V98Z' : 'M106 60l9 143q1 9 10 9h50q9 0 10-9l9-143Z';
  const jug = `<g transform="translate(226 44) rotate(-62)"><path d="M-20-30h36l6 62q0 8-8 8h-32q-8 0-8-8Z" fill="#dcebf3" stroke="${INK}" stroke-width="4"/><path d="M-22 2h42l2 30q0 6-7 6h-30q-7 0-7-6Z" fill="${c}"/></g><path class="filet" d="M176 46q-20 2-22 22V${y(a)}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`;
  const half = `<g class="presse"><path d="M118 32a32 30 0 0 1 64 0Z" fill="${slice}"/><path d="M122 32h56" stroke="#fff6d8" stroke-width="6"/></g>${[0, 1, 2].map(i => `<path class="goutte" style="animation-delay:${i * .35}s" d="M${140 + i * 10} 42q7 10 0 14-7-4 0-14Z" fill="${slice}"/>`).join('')}`;
  return art(`<ellipse cx="150" cy="213" rx="74" ry="6" fill="${INK}" opacity=".13"/>${mug ? '<path d="M194 118h12a20 20 0 0 1 0 50h-12" fill="none" stroke="#e9573a" stroke-width="12"/>' : ''}
    <clipPath id="verre"><path d="${box}"/></clipPath>${act === 'sert' && !mug ? '<path d="M158 200 186 22h20" fill="none" stroke="#e9573a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
    <path d="${box}" fill="${mug ? '#5b2c20' : '#ffffffb0'}"/><g clip-path="url(#verre)">${a || de ? `<g class="niveau" style="--de:${y(de) - y(a)}px"><rect x="90" y="${y(a)}" width="120" height="190" fill="${c}" opacity=".88"/><rect x="90" y="${y(a)}" width="120" height="5" fill="#fff" opacity=".45"/></g>` : ''}${act === 'bulles' || has.includes('bulles') ? [0, 1, 2, 3, 4].map(i => `<circle class="bulle2" style="animation-delay:${i * .45}s" cx="${126 + i * 12}" cy="${180 - i % 2 * 22}" r="3.500" fill="#fff" opacity=".8"/>`).join('') : ''}</g>
    ${has.filter(k => BITS[k]).map(k => put(k, slice)).join('')}${add.map(k => put(k, slice, true)).join('')}
    ${act === 'remue' ? `<g class="remue"><path d="M166 14 150 176" stroke="#8b98a8" stroke-width="6" stroke-linecap="round"/><ellipse cx="149" cy="184" rx="9" ry="14" fill="#8b98a8"/></g>` : ''}
    <path d="${box}" fill="${mug ? '#e9573a' : 'none'}" ${mug ? '' : `stroke="${INK}" stroke-width="4.500" stroke-linejoin="round"`}/>${mug ? `<ellipse cx="150" cy="98" rx="46" ry="9" fill="#5b2c20"/>${a ? `<ellipse cx="150" cy="99" rx="40" ry="6.500" fill="${c}"/>` : ''}` : ''}
    ${act === 'verse' || act === 'bulles' ? jug : ''}${act === 'presse' ? half : ''}${act === 'infuse' ? `<path d="M150 ${y(a) - 4}C170 60 205 90 214 116" fill="none" stroke="${INK}" stroke-width="2"/><rect x="204" y="114" width="22" height="24" rx="3" fill="#3f9a55"/>${steam(150, 82)}` : ''}
    ${act === 'sert' ? `${mug ? steam(150, 84) : at(108, 62, round(slice))}${spark(70, 70)}${spark(236, 110)}${spark(62, 150)}` : ''}`);
}
// Planche à découper : l'aliment et sa couleur.
const board = (c, long) => art(`<rect x="40" y="150" width="220" height="26" rx="12" fill="#c98f55"/><rect x="40" y="168" width="220" height="10" rx="5" fill="#a87138"/>
  ${long ? `<path d="M62 136q0-15 18-15h74v30H80q-18 0-18-15Z" fill="${c}"/>` : `<path d="M84 150a36 36 0 0 1 72 0Z" fill="${c}"/><path d="M92 146a28 28 0 0 1 56 0" fill="none" stroke="#fff" opacity=".35" stroke-width="4"/>`}
  ${[0, 1, 2].map(i => `<g class="tranche" style="animation-delay:${i * .3}s"><ellipse cx="${186 + i * 20}" cy="136" rx="8" ry="15" fill="${c}"/><ellipse cx="${184 + i * 20}" cy="136" rx="6" ry="12" fill="#fff6d8" opacity=".7"/></g>`).join('')}
  <g class="lame"><path d="M160 58h14v84q-14-6-14-24Z" fill="#c9d3dd"/><rect x="159" y="18" width="16" height="44" rx="7" fill="${INK}"/></g>`);
// Casserole sur le feu. add : couleurs de ce qui tombe dedans.
const pot = ({ c = '#f4d35e', add = [], act = '', pan }) => {
  const t = pan ? 138 : 100;
  return art(`${[0, 1, 2, 3].map(i => `<path class="flamme" style="animation-delay:${i * .17}s" d="M${102 + i * 32} 212q-13-13 0-29 13 16 0 29Z" fill="${i % 2 ? '#ff8a2b' : '#ffc531'}"/>`).join('')}
    <path d="M214 ${t + 15}h66" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M78 ${t}h144v${162 - t}q0 18-18 18H96q-18 0-18-18Z" fill="#5d6f86"/><ellipse cx="150" cy="${t}" rx="72" ry="13" fill="#46566b"/><ellipse cx="150" cy="${t + 1}" rx="64" ry="9" fill="${c}"/>
    ${add.map((f, i) => fall(`<rect x="${106 + i * 90 / add.length}" y="${t - 7}" width="17" height="13" rx="5" fill="${f}"/>`, i)).join('')}
    ${act === 'remue' ? `<g class="remue"><path d="M182 20 152 ${t}" stroke="#a87138" stroke-width="9" stroke-linecap="round"/></g>` : ''}${act === 'chauffe' ? steam(150, t - 20) : ''}`);
};
const plate = c => art(`<ellipse cx="150" cy="170" rx="112" ry="26" fill="#cfd9e3"/><ellipse cx="150" cy="164" rx="112" ry="26" fill="#fff"/><ellipse cx="150" cy="160" rx="68" ry="20" fill="${c}"/>${at(128, 154, leaf)}${at(156, 160, leaf, 20)}${steam(150, 128)}${spark(52, 92)}${spark(250, 84)}`);

// --- Autres dessins ---
const ground = '<path d="M-200 196h700v224h-700Z" fill="#6bb36f"/>';
const body = (cls, extra = '') => w => art(`${ground}${extra}<g class="${cls}">${figure(w).replace('<svg class="fig"', '<svg x="72" y="34" width="156" height="177" overflow="visible"')}</g>`);
const trees = `<g class="defile">${[20, 150, 290, 420, 550].map((x, i) => `<path d="M${x} ${130 - i % 2 * 20} ${x + 26} 196h-52Z" fill="#2f7d52"/>`).join('')}</g>`;
const walk = body('marche', trees), jump = body('saute cheer'), lean = body('penche cheer'), squat = body('plie'), still = body('souffle');
const phone = (inside, cls = '') => `<g class="${cls}"><rect x="104" y="20" width="92" height="180" rx="18" fill="${INK}"/><rect x="111" y="30" width="78" height="160" rx="10" fill="#e6eefb"/>${inside}</g>`;
const bubbles = art(phone([[118, 48, 52, '#fff'], [134, 84, 50, '#3f86ff'], [118, 120, 44, '#fff']].map(([x, y, w, c], i) => `<g class="surgit" style="animation-delay:${i * .5}s"><rect x="${x}" y="${y}" width="${w}" height="26" rx="12" fill="${c}"/><path d="M${x + 11} ${y + 13}h${w - 22}" stroke="${i === 1 ? '#fff' : '#b6c3d6'}" stroke-width="4" stroke-linecap="round"/></g>`).join('')) + spark(230, 60));
const contacts = art(phone([0, 1, 2].map(i => `<g class="surgit" style="animation-delay:${i * .35}s"><circle cx="129" cy="${62 + i * 44}" r="12" fill="${['#ff8a5c', '#3f9a55', '#8d6bd6'][i]}"/><path d="M149 ${62 + i * 44}h30" stroke="#8fa0b8" stroke-width="6" stroke-linecap="round"/></g>`).join('')));
const zzz = (x, y) => [0, 1, 2].map(i => `<text class="vapeur" style="animation-delay:${i * .7}s" x="${x + i * 17}" y="${y - i * 17}" font-size="${19 + i * 6}" font-weight="800" fill="#6b7fd0">z</text>`).join('');
const asleep = art(`<path d="M40 168h220v44H40Z" fill="#c98f55"/><path d="M134 190h32" stroke="#7c4f22" stroke-width="7" stroke-linecap="round"/><g transform="rotate(90 150 146)"><rect x="128" y="76" width="36" height="140" rx="14" fill="${INK}"/></g>${zzz(160, 104)}`);
const bed = art(`<rect x="-200" y="-200" width="700" height="620" fill="#26335f"/><path class="bat" d="M232 30a30 30 0 1 0 26 46 25 25 0 0 1-26-46Z" fill="#ffe08a"/>${[[40, 40], [92, 66], [150, 32], [186, 82]].map(([x, y], i) => `<circle class="scintille" style="animation-delay:${i * .5}s" cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}<path d="M30 110v94M270 156v48" stroke="#c98f55" stroke-width="12" stroke-linecap="round"/><path d="M36 168h230v24H36Z" fill="#dfe7f3"/><rect x="44" y="142" width="62" height="28" rx="13" fill="#fff"/><circle cx="84" cy="140" r="17" fill="#f2bd94"/><path d="M76 142q5 4 10 0" fill="none" stroke="${INK}" stroke-width="2.500"/><path class="souffle" d="M98 172q10-36 60-34h108v34Z" fill="#ff8a5c"/><g transform="translate(-40 6)">${zzz(146, 108)}</g>`);
const clock = art('<circle cx="150" cy="110" r="84" fill="#fff" stroke="#22304a" stroke-width="9"/>' + Array.from({ length: 12 }, (_, i) => `<path d="M150 38v10" stroke="#8fa0b8" stroke-width="5" stroke-linecap="round" transform="rotate(${i * 30} 150 110)"/>`).join('') + `<path d="M150 110 120 84" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><g class="aiguille"><path d="M150 110V56" stroke="#e9573a" stroke-width="6" stroke-linecap="round"/></g><circle cx="150" cy="110" r="7" fill="${INK}"/>`);
const page = art(`<rect x="70" y="26" width="160" height="176" rx="14" fill="#fff" stroke="#cfd9e3" stroke-width="4"/>${[66, 96, 126, 156].map((y, i) => `<path class="ecrit" style="animation-delay:${i * .5}s" d="M94 ${y}h${[112, 96, 108, 62][i]}" pathLength="100" stroke="#3f6fd8" stroke-width="6" stroke-linecap="round" fill="none"/>`).join('')}<g class="crayon"><path d="M214 148 244 92l15 8-30 56-17 11Z" fill="#ffc531"/><path d="m214 148 15 8-17 11Z" fill="${INK}"/></g>`);
const crate = art(`${fall('<rect x="98" y="98" width="42" height="34" rx="4" fill="#3f86ff"/>')}${fall('<circle cx="168" cy="112" r="21" fill="#ff8a5c"/>', 2)}${fall('<path d="M190 132V88h22v44Z" fill="#8d6bd6"/>', 4)}<path d="M72 122h156l-12 84H84Z" fill="#c98f55"/><path d="M78 150h144M82 178h136" stroke="#a87138" stroke-width="5"/>`);
const tidy = art(`<rect x="44" y="136" width="212" height="12" rx="5" fill="#a87138"/><path d="M66 148v60M234 148v60" stroke="#a87138" stroke-width="10"/><rect x="74" y="92" width="16" height="44" fill="#3f86ff"/><rect x="92" y="84" width="16" height="52" fill="#ff8a5c"/><rect x="110" y="98" width="16" height="38" fill="#8d6bd6"/><path d="M194 136v-22h34v22Z" fill="#e9573a"/>${at(210, 114, leaf, -60)}${at(212, 114, leaf, -110)}${spark(160, 60)}${spark(250, 50)}${spark(48, 62)}`);
const vinyl = art(`<rect x="46" y="24" width="208" height="180" rx="16" fill="#c98f55"/><g class="tourne"><circle cx="138" cy="114" r="74" fill="${INK}"/><circle cx="138" cy="114" r="56" fill="none" stroke="#4a5a78" stroke-width="2"/><circle cx="138" cy="114" r="42" fill="none" stroke="#4a5a78" stroke-width="2"/><circle cx="138" cy="114" r="24" fill="#e9573a"/><path d="M138 96v9" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g><circle cx="138" cy="114" r="4" fill="#fff"/><path d="M232 44v76l-38 26" fill="none" stroke="#eef2f7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
const book = art(`<path d="M150 70q-46-26-106-10v122q60-16 106 10 46-26 106-10V60q-60-16-106 10Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${[92, 114, 136].map(y => `<path d="M64 ${y - 8}q34-6 66 7M170 ${y - 1}q34-13 66-7" fill="none" stroke="#b6c3d6" stroke-width="5" stroke-linecap="round"/>`).join('')}<path class="feuille" d="M150 70q46-26 106-10v122q-60-16-106 10Z" fill="#fdf3dc" stroke="${INK}" stroke-width="3"/><path d="M150 70v122" stroke="${INK}" stroke-width="4"/>`);
const coin = '<circle r="15" fill="#ffc531" stroke="#d99a12" stroke-width="3"/><text y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#a46f00">€</text>';
const jar = art(`${[[126, 184], [156, 186], [182, 180], [140, 158], [168, 156]].map(([x, y], i) => fall(at(x, y, coin), i)).join('')}<path d="M106 76h88q16 14 16 38v72q0 20-20 20h-80q-20 0-20-20v-72q0-24 16-38Z" fill="#bfe3f055" stroke="${INK}" stroke-width="5"/><ellipse cx="150" cy="76" rx="45" ry="7" fill="none" stroke="${INK}" stroke-width="5"/>`);
const sky = art(`<rect x="-200" y="-200" width="700" height="620" fill="#2a4a8f"/>${Array.from({ length: 16 }, (_, i) => `<circle class="scintille" style="animation-delay:${i * .37 % 2.4}s" cx="${(i * 67) % 290 + 6}" cy="${(i * 41) % 130 + 12}" r="${2 + i % 3}" fill="#fff"/>`).join('')}<g class="defile2" fill="#fff" opacity=".4"><path d="M30 96a17 17 0 0 1 26-14 25 25 0 0 1 46 4 15 15 0 0 1 4 29H38a12 12 0 0 1-8-19Z"/><path d="M200 62a12 12 0 0 1 18-10 18 18 0 0 1 32 3 11 11 0 0 1 3 20h-47a8 8 0 0 1-6-13Z"/></g><path d="M-200 420V220L66 136l48 36 70-62 116 84 200 40v186Z" fill="#16264f"/>`);
const sign = art(`${ground}<path d="M150 204V34" stroke="#a87138" stroke-width="12" stroke-linecap="round"/><g class="balance"><path d="M150 46h74l20 19-20 19h-74Z" fill="#3f9a55"/></g><path d="M150 98H76L56 117l20 19h74Z" fill="#e9573a"/><path d="M93 117h34M172 65h38" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`);
const shield = art(`<path class="bat" d="M150 22q34 24 74 22 4 106-74 158Q72 150 76 44q40 2 74-22Z" fill="#3f9a55"/><path class="ecrit" pathLength="100" d="m114 110 26 28 48-56" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`);
const gift = art(`<rect x="82" y="106" width="136" height="98" rx="8" fill="#8d6bd6"/><path d="M139 106h22v98h-22Z" fill="#ffc531"/><g class="couvercle"><rect x="70" y="76" width="160" height="34" rx="8" fill="#7552c4"/><path d="M139 76h22v34h-22Z" fill="#ffc531"/><path d="M150 76q-46-4-40-30 24-16 40 30 16-46 40-30 6 26-40 30Z" fill="none" stroke="#ffc531" stroke-width="9" stroke-linejoin="round"/></g>${spark(46, 70)}${spark(256, 60)}`);
const heart = art(`<path class="bat" d="M150 196C40 126 62 38 112 38q28 0 38 30 10-30 38-30c50 0 72 88-38 158Z" fill="#e9573a"/><path d="M92 86q4-22 22-24" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".6"/>`);

// --- Étapes : [titre, précision, dessin, options]. min : minuteur ; tool : petit outil dessiné par app.js ---
const s = (t, d, draw, o = {}) => ({ t, d, draw, ...o });
const recipe = (name, list, cover, ...steps) => ({ name, list, steps: [s(name, '', cover), ...steps] });

const LIME = '#a8cf45', ORANGE = '#f59a2f', MINT = '#d9efb0', TEA = '#c9642f', APPLE = '#dc9a35', COCOA = '#7b4a2c';
export const DRINKS = [
  recipe('Citron vert, gingembre et bulles', ['½ citron vert', '2 cm de gingembre frais', '1 cuillère à café de miel', 'Des glaçons', '20 cl d’eau pétillante'],
    drink({ a: .9, c: '#e3eca0', has: ['glace', 'bulles'], act: 'sert', slice: LIME }),
    s('Râpe le gingembre', 'Épluche-le d’abord avec le bord d’une cuillère. Sans râpe, coupe-le très fin.', board('#d9b26a', true)),
    s('Presse le citron vert', 'Directement dans un grand verre.', drink({ a: .16, c: '#cfe08a', slice: LIME, act: 'presse' })),
    s('Ajoute le gingembre et le miel', 'Remue jusqu’à ce que le miel soit fondu.', drink({ de: .16, c: '#d9d67e', slice: LIME, has: ['poudre'], act: 'remue' })),
    s('Remplis de glaçons', 'Jusqu’en haut : le verre restera frais plus longtemps.', drink({ de: .16, c: '#d9d67e', slice: LIME, has: ['poudre'], add: ['glace'] })),
    s('Verse l’eau pétillante', 'Doucement, pour garder les bulles.', drink({ de: .16, a: .9, c: '#e3eca0', slice: LIME, has: ['glace'], act: 'bulles' })),
    s('C’est prêt', 'Pose une rondelle sur le bord. Goûte, puis ajuste avec un peu de citron ou de miel.', drink({ a: .9, de: .9, c: '#e3eca0', slice: LIME, has: ['glace', 'bulles'], act: 'sert' }))),
  recipe('Menthe et concombre', ['6 feuilles de menthe', '5 rondelles de concombre', '½ citron', '1 cuillère à café de sucre', 'Des glaçons', '20 cl d’eau, plate ou pétillante'],
    drink({ a: .9, c: MINT, has: ['menthe', 'rondelle', 'glace'], act: 'sert', slice: '#7dbb57' }),
    s('Coupe le concombre', 'Cinq rondelles fines. Garde la peau si tu l’as bien lavée.', board('#6fae4d', true)),
    s('Réveille la menthe', 'Tape les feuilles entre tes mains, puis mets-les dans le verre : leur parfum sort tout de suite.', drink({ add: ['menthe'] })),
    s('Presse le citron et sucre', 'Remue pour faire fondre le sucre.', drink({ a: .16, c: '#eee58c', slice: '#f2cf3a', has: ['menthe'], act: 'presse' })),
    s('Ajoute concombre et glaçons', 'Alterne les deux, c’est plus joli.', drink({ de: .16, c: '#eee58c', slice: '#7dbb57', has: ['menthe'], add: ['rondelle', 'glace'] })),
    s('Verse l’eau', 'Attends deux minutes avant de boire, le goût se développe.', drink({ de: .16, a: .9, c: MINT, slice: '#7dbb57', has: ['menthe', 'rondelle', 'glace'], act: 'verse' })),
    s('C’est prêt', 'Une feuille de menthe sur le dessus, et voilà.', drink({ de: .9, c: MINT, slice: '#7dbb57', has: ['menthe', 'rondelle', 'glace'], act: 'sert' }))),
  recipe('Pomme chaude aux épices', ['25 cl de jus de pomme', '1 bâton de cannelle', '1 rondelle d’orange', '1 clou de girofle, si tu aimes'],
    drink({ mug: true, a: .9, c: APPLE, act: 'sert' }),
    s('Coupe une rondelle d’orange', 'Lave bien l’orange : sa peau va parfumer la boisson.', board(ORANGE)),
    s('Verse le jus et ajoute les épices', 'Dans une petite casserole, avec l’orange.', pot({ c: APPLE, add: ['#8a4a22', ORANGE, '#5b2c20'] })),
    s('Chauffe à feu doux', 'Le jus doit fumer sans bouillir.', pot({ c: APPLE, act: 'chauffe' }), { min: 5 }),
    s('Filtre et verse dans une tasse', 'Une petite passoire retient les épices.', drink({ mug: true, a: .9, c: APPLE, act: 'verse' })),
    s('C’est prêt', 'Attention, c’est chaud. Prends la tasse à deux mains et installe-toi bien.', drink({ mug: true, de: .9, c: APPLE, act: 'sert' }))),
  recipe('Thé glacé à la framboise', ['1 sachet de thé, ou d’infusion si c’est le soir', '15 cl d’eau chaude', '1 poignée de framboises, fraîches ou surgelées', '1 cuillère à café de miel', 'Beaucoup de glaçons'],
    drink({ a: .9, c: TEA, has: ['baies', 'glace'], act: 'sert', slice: '#f2cf3a' }),
    s('Fais infuser', 'Dans une tasse d’eau bien chaude.', drink({ mug: true, de: .8, c: TEA, act: 'infuse' }), { min: 4 }),
    s('Ajoute le miel', 'Retire le sachet, puis remue pendant que c’est chaud. Laisse ensuite tiédir.', drink({ mug: true, de: .8, c: TEA, act: 'remue' })),
    s('Écrase les framboises', 'Au fond d’un grand verre, avec une fourchette.', drink({ add: ['baies'] })),
    s('Remplis de glaçons', 'N’hésite pas : ils vont fondre un peu.', drink({ has: ['baies'], add: ['glace'] })),
    s('Verse le thé tiède', 'Lentement, sur les glaçons.', drink({ a: .9, c: TEA, has: ['baies', 'glace'], act: 'verse' })),
    s('C’est prêt', 'Une rondelle de citron le rend encore plus frais.', drink({ de: .9, c: TEA, slice: '#f2cf3a', has: ['baies', 'glace'], act: 'sert' }))),
  recipe('Orange et romarin pétillants', ['1 orange', '1 petit brin de romarin', 'Des glaçons', '15 cl d’eau pétillante'],
    drink({ a: .9, c: '#f9bd55', has: ['glace', 'bulles'], act: 'sert', slice: ORANGE }),
    s('Coupe l’orange en deux', 'Garde une rondelle pour la décoration.', board(ORANGE)),
    s('Presse l’orange', 'Directement dans le verre.', drink({ a: .35, c: '#f8a93c', slice: ORANGE, act: 'presse' })),
    s('Froisse le romarin', 'Roule le brin entre tes doigts, puis glisse-le dans le verre.', drink({ de: .35, c: '#f8a93c', add: ['menthe'] })),
    s('Ajoute les glaçons', 'Trois ou quatre suffisent.', drink({ de: .35, c: '#f8a93c', has: ['menthe'], add: ['glace'] })),
    s('Verse l’eau pétillante', 'Puis remue une seule fois, de bas en haut.', drink({ de: .35, a: .9, c: '#f9bd55', has: ['menthe', 'glace'], act: 'bulles' })),
    s('C’est prêt', 'Pose la rondelle sur le bord et savoure.', drink({ de: .9, c: '#f9bd55', slice: ORANGE, has: ['menthe', 'glace', 'bulles'], act: 'sert' }))),
  recipe('Chocolat chaud à la cannelle', ['25 cl de lait, animal ou végétal', '1 cuillère à soupe de cacao', '1 cuillère à café de sucre', '1 pincée de cannelle'],
    drink({ mug: true, a: .9, c: COCOA, act: 'sert' }),
    s('Mélange le cacao et le sucre', 'Dans la tasse, avec une cuillère de lait froid : pas de grumeaux.', drink({ mug: true, de: .15, c: COCOA, act: 'remue' })),
    s('Chauffe le lait', 'À feu doux. Retire-le dès qu’il fume.', pot({ c: '#fff8ea', act: 'chauffe' }), { min: 3 }),
    s('Verse le lait chaud', 'Petit à petit, en remuant.', drink({ mug: true, de: .15, a: .9, c: '#a9713f', act: 'verse' })),
    s('C’est prêt', 'Ajoute la cannelle sur le dessus. Attention, c’est chaud.', drink({ mug: true, de: .9, c: '#a9713f', act: 'sert' }))),
];
export const DISHES = [
  recipe('Omelette aux herbes', ['3 œufs', 'Quelques brins de ciboulette ou de persil', '1 noisette de beurre', 'Sel et poivre'], plate('#f6c945'),
    s('Coupe les herbes', 'Finement, avec un couteau ou des ciseaux.', board('#3f9a55', true)),
    s('Bats les œufs', 'À la fourchette, avec les herbes, le sel et le poivre.', drink({ de: .3, c: '#f6c945', has: [], act: 'remue' })),
    s('Fais fondre le beurre', 'À feu moyen, jusqu’à ce qu’il mousse.', pot({ pan: true, c: '#46566b', add: ['#ffe58a'] })),
    s('Verse et laisse prendre', 'Ramène les bords vers le centre, puis laisse cuire jusqu’à ce que le dessus soit pris.', pot({ pan: true, c: '#f6c945', act: 'chauffe' }), { min: 3 }),
    s('À table', 'Plie l’omelette en deux et mange-la tout de suite.', plate('#f6c945'))),
  recipe('Soupe de carottes', ['4 carottes', '1 oignon', '1 cuillère à soupe d’huile', '60 cl d’eau', '½ cube de bouillon'], plate('#f0892b'),
    s('Coupe les légumes', 'Les carottes en rondelles fines, l’oignon en morceaux.', board('#f0892b', true)),
    s('Fais revenir l’oignon', 'Dans l’huile, à feu moyen, jusqu’à ce qu’il devienne transparent.', pot({ c: '#f3e3b0', act: 'remue' })),
    s('Ajoute carottes, eau et bouillon', 'L’eau doit recouvrir les légumes.', pot({ c: '#dce9ef', add: ['#f0892b', '#f0892b', '#f0892b', '#f0892b'] })),
    s('Laisse cuire', 'À petits bouillons, jusqu’à ce que les carottes soient tendres.', pot({ c: '#f0a04f', act: 'chauffe' }), { min: 20 }),
    s('Mixe', 'Hors du feu. Sans mixeur, écrase à la fourchette : c’est très bon aussi.', pot({ c: '#f0892b', act: 'remue' })),
    s('À table', 'Un filet d’huile ou un peu de crème sur le dessus, si tu aimes.', plate('#f0892b'))),
  recipe('Pâtes au citron', ['100 g de pâtes', '½ citron', '1 cuillère à soupe d’huile d’olive', '1 poignée de fromage râpé', 'Sel et poivre'], plate('#f3dc8b'),
    s('Fais bouillir l’eau', 'Une grande casserole d’eau salée.', pot({ c: '#cfe6f1', act: 'chauffe' })),
    s('Cuis les pâtes', 'Suis le temps du paquet. Le minuteur propose 9 minutes.', pot({ c: '#cfe6f1', add: ['#f3dc8b', '#f3dc8b', '#f3dc8b', '#f3dc8b'] }), { min: 9 }),
    s('Garde un peu d’eau', 'Une demi-tasse d’eau de cuisson, puis égoutte.', drink({ mug: true, a: .5, c: '#e8e0bd', act: 'verse' })),
    s('Mélange', 'Pâtes, jus de citron, huile, fromage et un peu d’eau de cuisson. Remue jusqu’à ce que ce soit crémeux.', pot({ c: '#f3dc8b', act: 'remue' })),
    s('À table', 'Poivre, et profite tant que c’est chaud.', plate('#f3dc8b'))),
];

// Un guide par défi, dans l'ordre exact de QUESTS (logic.js).
export const GUIDES = [
  [s('Enfile tes chaussures', 'Un manteau s’il fait frais, et c’est parti. Le plus dur est de passer la porte.', still), s('Marche 20 minutes', 'Dix minutes dans un sens, puis demi-tour. Va à ton rythme.', walk, { min: 20 }), s('Te voilà de retour', 'Prends un instant pour sentir la différence avec tout à l’heure.', jump)],
  { kind: 'drink', options: DRINKS },
  [s('Choisis une personne', 'Quelqu’un à qui tu penses en ce moment, sans raison spéciale.', contacts), s('Lance-toi', 'Appelle, ou pars de l’un de ces messages.', bubbles, { tool: 'send', say: () => ['Je pensais à toi. Comment tu vas ?', 'On se voit bientôt ? Ça me ferait plaisir.', 'J’ai repensé à un bon moment ensemble, ça m’a fait sourire.'] })],
  [s('Repense à ta journée', 'Un goût, une phrase, un rayon de soleil : un petit détail suffit.', heart), s('Écris-le', 'Ce texte rejoindra la note du jour, dans ton carnet.', page, { tool: 'note' })],
  [s('Trouve ton heure', 'À quelle heure te couches-tu d’habitude ?', clock, { tool: 'bed' }), s('Prépare la descente', 'Baisse les lumières et pose les écrans un peu avant.', asleep), s('Au lit', 'Le défi est relevé dès que tu as prévu ton heure. Bonne nuit.', bed)],
  [s('Remplis un grand verre', 'Fraîche ou tempérée, comme tu préfères.', drink({ a: .95, c: '#8fd0ee', act: 'verse' })), s('Bois tranquillement', 'Par petites gorgées, sans rien faire d’autre.', drink({ de: .95, a: .12, c: '#8fd0ee' })), s('Et voilà', 'Remplis-le à nouveau et garde-le près de toi.', drink({ de: .95, c: '#8fd0ee', slice: '#f2cf3a', act: 'sert' }))],
  { kind: 'dish', options: DISHES },
  [s('Choisis un tout petit coin', 'Un tiroir, une étagère, un bout de table. Pas toute la pièce.', still), s('Range pendant 10 minutes', 'Trois tas : garder ici, ranger ailleurs, jeter.', crate, { min: 10 }), s('Regarde le résultat', 'Quand le temps est écoulé, arrête-toi. C’est suffisant.', tidy)],
  [s('Choisis un album', 'Un que tu aimes depuis longtemps, ou un que tu n’as jamais écouté en entier.', contacts), s('Installe-toi', 'Casque ou enceinte, puis pose le téléphone.', asleep), s('Écoute du début à la fin', 'Sans changer de piste. Reviens ici quand c’est fini.', vinyl)],
  [s('Grandis-toi', 'Bras vers le plafond, respire lentement.', lean, { min: 1 }), s('Roule les épaules', 'Vers l’arrière, puis vers l’avant.', still, { min: 1 }), s('Penche-toi sur les côtés', 'Un bras au-dessus de la tête, puis l’autre.', lean, { min: 1 }), s('Plie les genoux, puis remonte', 'Lentement, le dos droit.', squat, { min: 1 }), s('Relâche tout', 'Secoue les bras et les jambes. Un étirement ne doit jamais faire mal.', jump, { min: 1 })],
  [s('Prends un livre', 'Celui qui attend sur la table de nuit convient très bien.', book), s('Lis 10 pages', 'Installe-toi bien et laisse le téléphone de côté.', book), s('Marque ta page', 'Dix pages par jour, c’est souvent plus d’un livre par mois.', heart)],
  { kind: 'drink', options: DRINKS },
  [s('Installe-toi', 'En position assise ou allongée, les épaules relâchées.', still), s('Respire 10 fois', 'Suis le cercle : inspire quand il grandit, souffle quand il rétrécit.', null, { tool: 'breath' })],
  [s('Préviens si besoin', 'Un mot à tes proches si quelqu’un attend une réponse.', bubbles), s('Range le téléphone', 'Dans un tiroir ou une autre pièce. Lance le minuteur, puis oublie-le.', asleep, { min: 60 }), s('Tu peux revenir', 'Qu’as-tu fait de cette heure ? Elle était à toi.', jump)],
  [s('Voici ta somme du jour', 'D’après tes réglages, c’est le prix de tes verres d’avant, pour une journée.', jar, { tool: 'money' }), s('Mets-la de côté', 'Dans un bocal, ou par un virement vers ton épargne.', jar), s('Donne-lui un but', 'Un livre, une sortie, un voyage : choisis ce qu’elle deviendra.', gift)],
  [s('Choisis une personne de confiance', 'Quelqu’un qui sait écouter.', contacts), s('Dis où tu en es', 'Avec tes mots, ou en partant de ceux-ci.', bubbles, { tool: 'send', say: days => [days > 1 ? `J’essaie de boire moins : déjà ${days} jours sans alcool. J’avais envie de te le dire.` : 'J’essaie de boire moins. J’avais envie de te le dire.', 'Je bois moins en ce moment. Ton soutien compterait pour moi.', 'Tu as cinq minutes pour parler ? J’aimerais te raconter où j’en suis.'] })],
  [s('Sors ou ouvre la fenêtre', 'Laisse tes yeux s’habituer.', sky), s('Regarde le ciel 2 minutes', 'Nuages, étoiles, couleurs. Lance le minuteur et lève la tête.', sky, { min: 2 })],
  [s('Repère un moment à risque', 'Lequel te semble le plus délicat ?', sign, { tool: 'when' }), s('Choisis ta parade', 'Une chose simple, que tu peux faire tout de suite.', shield, { tool: 'then' }), s('Ton plan est prêt', 'Il sera gardé dans la note du jour, dans ton carnet.', shield, { tool: 'plan' })],
  [s('Échauffe-toi 3 minutes', 'Marche sur place, tourne les bras, doucement.', walk, { min: 3 }), s('Bouge 10 minutes', 'Alterne flexions, petits sauts et marche rapide. Fais des pauses, et arrête-toi si tu as mal.', jump, { min: 10 }), s('Récupère 2 minutes', 'Ralentis, souffle, bois un peu d’eau.', still, { min: 2 })],
  [s('Choisis ton plaisir', 'Un bain, une pâtisserie, un film, des fleurs, un magazine, une sieste…', gift), s('Prends le temps', 'Fais-le maintenant, ou décide de l’heure. Sans te justifier : tu y as droit.', heart)],
  [s('Relis tes raisons', 'Lentement, une par une.', heart, { tool: 'why' }), s('Garde la plus forte', 'Choisis celle qui te touche le plus aujourd’hui et répète-la à voix haute.', shield)],
];
// Étapes du défi, et recette choisie s'il y en a plusieurs.
export function guideOf(id, pick = 0) {
  const g = GUIDES[id];
  if (Array.isArray(g)) return { steps: g, recipes: 0 };
  const r = g.options[pick % g.options.length];
  return { kind: g.kind, steps: r.steps, list: r.list, recipes: g.options.length };
}
export const drawStep = (step, wear) => (typeof step.draw === 'function' ? step.draw(wear) : step.draw || '');
