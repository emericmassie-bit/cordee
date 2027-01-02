// Préchargé (-r) : fait comme si le message du jour et la fête de la semaine étaient déjà vus (voir « fete » pour la garder).
const pw=require('playwright'),L=pw.chromium.launch.bind(pw.chromium);
const f=()=>{const g=Storage.prototype.getItem;Storage.prototype.getItem=function(k){if(k==='cordee.semaine'&&!g.call(this,'fete'))return '9999-12-31';if(k!=='cordee.message')return g.call(this,k);const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}};
pw.chromium.launch=async o=>{const b=await L(o);for(const k of ['newContext','newPage']){const g=b[k].bind(b);b[k]=async o=>{const c=await g(o);await c.addInitScript(f);return c}}return b};
