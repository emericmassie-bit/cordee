// Vérifie que chaque citation figure mot pour mot dans sa page : node tests/citations.mjs DOSSIER
// DOSSIER contient les pages téléchargées, nommées d'après leur clé dans SOURCES (ex. pd1.html). Ne pas les publier.
import fs from 'fs'; import {MESSAGES as M,SOURCES} from '../messages.js';
const D=process.argv[2]+'/';
const n=s=>s.toLowerCase().replace(/[’‘`]/g,"'").replace(/[“”«»"]/g,'').replace(/[\s\u00a0\u202f]+/g,' ').replace(/ ([!?:;%])/g,'$1').trim();
const un=s=>s.replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,x)=>String.fromCharCode(x)).replace(/&#x([0-9a-f]+);/gi,(_,x)=>String.fromCharCode(parseInt(x,16))).replace(/&rsquo;/g,"'").replace(/&nbsp;/g,' ').replace(/&([a-z])(acute|grave|circ|cedil|uml);/gi,(_,a,t)=>(a+{acute:'\u0301',grave:'\u0300',circ:'\u0302',cedil:'\u0327',uml:'\u0308'}[t.toLowerCase()]).normalize('NFC')).replace(/&[lr]aquo;|&quot;/g,'');
if(!process.argv[2])throw Error('Dossier des pages sources manquant');
let ok=0,bad=0;const missing=new Set();const by={};
for(const m of M){by[m.label]=(by[m.label]||0)+1; if(m.src&&!SOURCES[m.src])console.log('SRC?',m.text);
 if(!m.by)continue; if(!fs.existsSync(D+m.src+'.html')){missing.add(m.src);continue} const t=n(un(fs.readFileSync(D+m.src+'.html','utf8')));
 for(const part of (m.tr||m.text).split('[…]')){const q=n(part).replace(/[.]$/,''); if(t.includes(q))ok++;else{bad++;console.log('ABSENT',m.src,part)}}}
console.log(M.length,by,{ok,bad},'doublons',M.length-new Set(M.map(m=>m.text)).size);

console.log('pages absentes, non vérifiées :',[...missing].join(' ')||'aucune');if(bad)process.exit(1);
