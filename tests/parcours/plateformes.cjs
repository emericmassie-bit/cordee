// Premier écran selon l’appareil et installation.
const SHOTS = process.env.SHOTS || require('os').tmpdir();
const {chromium,devices}=require('playwright'),assert=require('assert/strict');
(async()=>{const b=await chromium.launch(),errs=[];
const mk=async(o)=>{const c=await b.newContext({locale:'fr-FR',serviceWorkers:'block',...o}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.goto('http://localhost:8123/');await p.waitForSelector('.intro');return p};
const shot=(p,n)=>p.screenshot({path:SHOTS+'/pl-'+n+'.png',scale:'css'});
const fire=(p,out)=>p.evaluate(o=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.asked=(window.asked||0)+1};e.userChoice=Promise.resolve({outcome:o});dispatchEvent(e);if(o==='accepted')window.acc=1},out);
const finish=async p=>{await p.click('form .btn');await p.click('form .btn');await p.click('form .btn');await p.waitForSelector('.mot');await p.click('.mot .btn');const s=p.locator('#sheet[open]');await p.waitForTimeout(150);if(await s.count())await p.keyboard.press('Escape');assert(await p.locator('.hero').isVisible());await p.click('nav [data-v=me]')};
const A=async()=>{const p=await mk(devices['Pixel 7']);assert(await p.locator('ol.steps').isVisible());assert(!(await p.locator('[data-act=install]').isVisible()));await shot(p,'1menu');
 await fire(p,'dismissed');assert(await p.locator('[data-act=install]').isVisible());assert(!(await p.locator('ol.steps').isVisible()));await shot(p,'2bouton');
 await p.click('[data-act=install]');assert.equal(await p.evaluate('asked'),1);assert(await p.locator('ol.steps').isVisible(),'refus → consignes');
 await p.click('text=Continuer sans installer');await finish(p);assert.match(await p.textContent('#view'),/app de rappels[\s\S]*données de ton navigateur/);assert(!/iPhone/.test(await p.textContent('#view')));
 await fire(p,'accepted');assert(await p.locator('.body [data-act=install]').isVisible());await p.click('.body [data-act=install]');await p.evaluate(()=>dispatchEvent(new Event('appinstalled')));assert.match(await p.textContent('#sheet'),/installée/)};
const A2=async()=>{const p=await mk({...devices['Pixel 7'],viewport:{width:320,height:568}});await fire(p,'accepted');await p.click('[data-act=install]');await p.evaluate(()=>dispatchEvent(new Event('appinstalled')));assert.match(await p.textContent('h1'),/est installée/);await shot(p,'3installee')};
const I=async()=>{const p=await mk(devices['iPhone 15']);assert.match(await p.textContent('.card'),/Partager.*Safari/s);await shot(p,'4ios');await p.click('[data-act=intro]');await finish(p);assert.match(await p.textContent('#view'),/Rappels de l’iPhone/)};
const W=async()=>{const d=devices['Pixel 7'];const p=await mk({...d,viewport:{width:360,height:640},permissions:['clipboard-write','clipboard-read'],userAgent:d.userAgent.replace(')','; wv)')+' [FB_IAB/Orca-Android;FBAV/485.0;]'});await p.click('[data-act=copylink]');await p.waitForFunction(()=>/copié/.test(document.querySelector('#copied').textContent));assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'http://localhost:8123/');await shot(p,'5messenger');
 await p.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject()});await p.click('[data-act=copylink]');await p.waitForFunction(()=>/impossible/.test(document.querySelector('#copied').textContent))};
const D=async()=>{const p=await mk({viewport:{width:1280,height:800}});assert(await p.locator('form[data-form=intro1]').isVisible());await shot(p,'6ordi');await finish(p)};
await Promise.all([A(),A2(),I(),W(),D()]);assert.deepEqual(errs,[]);console.log('plateformes OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
