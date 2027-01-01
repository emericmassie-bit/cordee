// Préchargé (-r) : fait comme si le message du jour était déjà lu.
const pw=require('playwright'),L=pw.chromium.launch.bind(pw.chromium);
const f=()=>{const g=Storage.prototype.getItem;Storage.prototype.getItem=function(k){if(k!=='cordee.message')return g.call(this,k);const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}};
pw.chromium.launch=async o=>{const b=await L(o);for(const k of ['newContext','newPage']){const g=b[k].bind(b);b[k]=async o=>{const c=await g(o);await c.addInitScript(f);return c}}return b};
