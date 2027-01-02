// Message du jour : une fois par jour, relecture, aucun débordement.
const SHOTS = process.env.SHOTS || require('os').tmpdir();
const {chromium}=require('playwright'),assert=require('assert/strict');const D=SHOTS + '/m-';
(async()=>{const b=await chromium.launch();const st={v:1,ready:true,start:'2027-01-01',perDay:2,price:3,goals:[{from:'2027-01-01',days:3,cap:10}],kept:[],review:'2099-12',days:{'2027-01-01':{s:'ok'}},reasons:['Mieux dormir','Mes proches']};
const errs=[];
const c=await b.newContext({viewport:{width:390,height:844},locale:'fr-FR',timezoneId:'Europe/Paris'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.addInitScript(s=>{localStorage['cordee.v1']??=s;localStorage['cordee.semaine']='9999-12-31'},JSON.stringify(st));
await p.clock.install({time:new Date('2027-01-03T09:00:00+01:00')});await p.goto('http://localhost:8123/');
assert(await p.locator('.mot').isVisible());assert(!(await p.locator('#sheet').evaluate(e=>e.open)));
await p.click('.mot .btn');await p.waitForSelector('#sheet form[data-form=pending]',{timeout:3000});await p.keyboard.press('Escape');
await p.clock.runFor(600);await p.screenshot({path:D+'home.png'});
await p.reload();assert.equal(await p.locator('.mot').count(),0,'une seule fois');assert(await p.locator('#sheet').evaluate(e=>e.open));await p.keyboard.press('Escape');
await p.click('[data-act=mot]');const t1=await p.textContent('.mot h2');await p.keyboard.press('Escape');assert(!(await p.locator('#sheet').evaluate(e=>e.open)),'relecture sans question');
// retour le lendemain, app restée en veille
await p.clock.setSystemTime(new Date('2027-01-04T08:00:00+01:00'));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));assert(await p.locator('.mot').isVisible());assert.notEqual(await p.textContent('.mot h2'),t1);
await p.evaluate(()=>{const s=JSON.parse(localStorage['cordee.v1']);s.start='2027-01-01';for(let d=Date.UTC(2027,0,1);d<Date.UTC(2029,0,1);d+=864e5)s.days[new Date(d).toISOString().slice(0,10)]={s:'ok'};localStorage['cordee.v1']=JSON.stringify(s)});await p.reload();await p.evaluate(()=>{document.querySelector('#sheet').close()});
// toutes les hauteurs : aucun message ne déborde
for(const [w,h] of [[390,844],[320,568]]){await p.setViewportSize({width:w,height:h});
 const r=await p.evaluate(async()=>{const {MESSAGES}=await import('./messages.js');const out=[];return MESSAGES.length});
 let over=0,max=0;for(let i=0;i<r;i++){await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelector('#sheet').close());await p.clock.setSystemTime(new Date(Date.UTC(2027,0,5+i+(w===320?400:0),8)));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  const o=await p.evaluate(()=>{const f=document.querySelector('#full'),m=f.querySelector('.mot');return [f.open,f.scrollHeight-f.clientHeight,f.scrollWidth-f.clientWidth,m.className,m.querySelector('h2').textContent.length]});assert(o[0]);assert(o[2]<=0);if(o[1]>1){over++;max=Math.max(max,o[1])}
  if(w===390&&[0,1,2,3,5,8].includes(i)||w===320&&o[4]>165&&!global['z'+w]){await p.clock.runFor(900);await new Promise(r=>setTimeout(r,750));await p.screenshot({path:D+w+'-'+i+'.png'});if(w===320)global['z'+w]=1}}
 console.log(w,h,'à faire défiler :',over,max);}
await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelector('#sheet').close());await p.clock.runFor(500);await p.screenshot({path:D+'home320.png'});
assert.deepEqual(errs,[]);console.log('mot OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
