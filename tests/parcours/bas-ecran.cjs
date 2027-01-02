// Bande du bas oubliée par iOS (bug WebKit 313800).
const SHOTS = process.env.SHOTS || require('os').tmpdir();
const { chromium } = require('playwright'); const assert = require('assert');
(async () => { const b = await chromium.launch();
  const run = async (name, standalone, h, want, sheet) => {
    const c = await b.newContext({ viewport: { width: 402, height: h }, screen: { width: 402, height: 874 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', locale: 'fr-FR' }), p = await c.newPage(), cdp = await c.newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 62, bottom: 34 } });
    await p.addInitScript(s => { if (s) Object.defineProperty(navigator, 'standalone', { value: true }); localStorage['cordee.v1'] = JSON.stringify({ v: 1, ready: true, start: new Date().toLocaleDateString('sv'), perDay: 2, price: 3, goals: [{ from: '2027-01-01', days: 3, cap: 10 }], kept: [], review: '2099-12', days: {}, items: [], urges: [] }); }, standalone);
    await p.goto('http://localhost:8123/'); const nav = () => p.evaluate(() => [document.querySelector('nav').getBoundingClientRect().bottom, getComputedStyle(document.querySelector('nav')).paddingBottom]);
    const [bot, pad] = await nav(); assert.equal(bot, want, name); assert.equal(pad, name==='iOS tronqué'?'8px':'20px');
    await p.screenshot({ path: SHOTS + '/gap-' + h + '.png' }); await p.click('.meteo'); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => document.querySelector('#sheet').getBoundingClientRect().bottom), want, name + ' feuille');
    await p.keyboard.press('Escape'); await p.click('[data-act=wave]'); assert.equal(await p.evaluate(() => document.querySelector('#full').getBoundingClientRect().bottom), want, name + ' plein écran');
    const bg=()=>p.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor);
    await p.keyboard.press('Escape'); await p.click('[data-act=mot]'); await p.waitForTimeout(800); const btn=await p.evaluate(()=>document.querySelector('.mot .btn').getBoundingClientRect().bottom); assert(btn<=want-20,'bouton visible');
    await p.screenshot({path:SHOTS+'/gapm-'+h+'.png'}); if(standalone&&want>=812)assert.equal(btn,788,'même place'); {const e=await p.evaluate(()=>[document.documentElement,document.body].map(x=>getComputedStyle(x).backgroundColor)); assert(e[0]===e[1]&&/0\.39/.test(e[0]),e.join())} if(want===812){await p.keyboard.press('Escape');await p.evaluate(()=>document.documentElement.classList.remove('short'));await p.waitForTimeout(1200);assert.equal((await nav())[1],'8px','remesure')} console.log('ok', btn, await bg(), name, bot, pad); await c.close(); };
  await run('iOS tronqué', true, 812, 812); await run('iOS complet', true, 874, 874); await run('Safari', false, 720, 720); await run('fenêtre iPad', true, 700, 700);
  await b.close(); })().catch(e => { console.error(e); process.exit(1); });
