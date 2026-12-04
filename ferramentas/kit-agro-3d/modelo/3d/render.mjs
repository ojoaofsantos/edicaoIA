// Renderiza os quadros do storyboard num Chrome sem janela:  node render.mjs [q01 q02 ...] [--escala 0.5]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const proj = path.resolve(aqui, '..'), raiz = path.resolve(proj, '..', '..');
const URL_PALCO = '/' + path.relative(raiz, aqui).split(path.sep).map(encodeURIComponent).join('/') + '/palco.html';
const kit = path.join(raiz, 'ferramentas', 'kit-video-3d');
const require = createRequire(path.join(kit, 'package.json'));
const puppeteer = (await import(pathToFileURL(require.resolve('puppeteer-core')).href)).default;
const { acharNavegador } = await import(pathToFileURL(path.join(kit, 'tools', 'navegador.mjs')).href);

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2' };
const permitidos = [proj, path.join(kit, 'node_modules', 'three')];
const s = http.createServer((req, res) => {
  const arq = path.join(raiz, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!permitidos.some((p) => arq.startsWith(p + path.sep))) { res.writeHead(403).end(); return; }
  fs.readFile(arq, (e, d) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'Content-Type': tipos[path.extname(arq)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(d); });
});
await new Promise((ok) => s.listen(0, '127.0.0.1', ok));

const args = process.argv.slice(2);
let escala = 1; const i = args.indexOf('--escala'); if (i >= 0) { escala = Number(args[i + 1]); args.splice(i, 2); }
const W = Math.round(1080 * escala), H = Math.round(1920 * escala);
const saida = path.join(aqui, '..', 'storyboard', 'base'); fs.mkdirSync(saida, { recursive: true });
const arqAnc = path.join(saida, 'ancoras.json');
const ancoras = fs.existsSync(arqAnc) ? JSON.parse(fs.readFileSync(arqAnc, 'utf8')) : {};
const browser = await puppeteer.launch({ executablePath: acharNavegador(), headless: 'new', protocolTimeout: 600000, args: ['--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=d3d11'], defaultViewport: { width: W, height: H } });
try {
  const page = await browser.newPage();
  page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) console.error('[página]', m.text().slice(0, 700)); });
  page.on('pageerror', (e) => console.error('[erro]', e.message));
  await page.goto(`http://127.0.0.1:${s.address().port}${URL_PALCO}?w=${W}&h=${H}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__pronto === true || window.__erro', { timeout: 300000 });
  const erro = await page.evaluate('window.__erro'); if (erro) throw new Error(erro);
  // sem argumentos: todos os quadros da tabela SEGMENTOS de anim.js
  const animSrc = fs.readFileSync(path.join(aqui, 'anim.js'), 'utf8'), iSeg = animSrc.indexOf('export const SEGMENTOS = ') + 25;
  const nomes = args.length ? args : new Function(`return ${animSrc.slice(iSeg, animSrc.indexOf('];', iSeg) + 1)}`)().map((s) => s[0]);
  for (const n of nomes) {
    const t0 = Date.now();
    const r = await page.evaluate((c) => window.renderCena(c, 1.3), n);
    fs.writeFileSync(path.join(saida, `${n}.jpg`), Buffer.from(r.url.split(',')[1], 'base64'));
    ancoras[n] = Object.fromEntries(Object.entries(r.anc).map(([k, [x, y]]) => [k, [Math.round(x / escala), Math.round(y / escala)]]));
    console.log(`${n} (${Date.now() - t0} ms) ${JSON.stringify(ancoras[n])}`);
  }
  fs.writeFileSync(arqAnc, JSON.stringify(ancoras, null, 1));
} finally { await browser.close(); s.close(); }
