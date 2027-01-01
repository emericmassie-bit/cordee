// npm run parcours [nom…] : lance les parcours d'écran dans Chromium. Captures dans SHOTS (dossier temporaire par défaut).
const { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '../..'), SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'cordee-captures');
fs.mkdirSync(SHOTS, { recursive: true });
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x').pathname, f = path.join(ROOT, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/json' }); r.end(d); });
});
const one = n => new Promise(done => {
  const pre = ['message', 'plateformes'].includes(n) ? [] : ['-r', path.join(__dirname, 'message-lu.cjs')];
  const p = spawn(process.execPath, [...pre, path.join(__dirname, `${n}.cjs`)], { env: { ...process.env, SHOTS }, timeout: 9e4 });
  let out = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  p.on('close', c => { console.log(`${c === 0 ? 'OK   ' : 'ÉCHEC'} ${n}${c === 0 ? '' : `\n${out.slice(0, 1500)}`}`); done(c === 0); });
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? 'Le port 8123 est occupé : arrête l’autre serveur de test.' : e); process.exit(1); });
server.listen(8123, async () => {
  const want = process.argv.slice(2), pick = l => l.filter(n => !want.length || want.includes(n));
  const ok = await Promise.all(pick(['general', 'meteo', 'bas-ecran', 'message', 'plateformes', 'mise-a-jour', 'boulets', 'jeux']).map(one));
  for (const n of pick(['defis', 'victoire'])) ok.push(await one(n)); // l’un est lourd, l’autre minuté : chacun seul
  console.log('Captures :', SHOTS); server.close(); process.exit(ok.length && ok.every(Boolean) ? 0 : 1);
});
