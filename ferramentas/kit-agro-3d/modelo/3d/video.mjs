// Render do 3D animado no tempo da narração.
//   node video.mjs --amostras 0.5,5.2,9 [--escala 0.5]              quadros soltos para conferir
//   node video.mjs [--workers 2] [--blocos 0,3,4]                    vídeo completo (ou só refaz blocos)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const proj = path.resolve(aqui, '..'), raiz = path.resolve(proj, '..', '..');
// palco servido a partir da raiz da pasta de edição (o projeto pode ter qualquer nome em trabalho/)
const URL_PALCO = '/' + path.relative(raiz, aqui).split(path.sep).map(encodeURIComponent).join('/') + '/palco.html';
const kit = path.join(raiz, 'ferramentas', 'kit-video-3d');
const require = createRequire(path.join(kit, 'package.json'));
const puppeteer = (await import(pathToFileURL(require.resolve('puppeteer-core')).href)).default;
const { acharNavegador } = await import(pathToFileURL(path.join(kit, 'tools', 'navegador.mjs')).href);

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const escala = Number(val('escala', 1));
const W = Math.round(1080 * escala), H = Math.round(1920 * escala), FPS = 30;
const palavras = JSON.parse(fs.readFileSync(path.join(proj, 'audio', 'palavras.json'), 'utf8'));
const saida = path.join(proj, 'video3d');
fs.mkdirSync(path.join(saida, 'amostras'), { recursive: true });

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2' };
const permitidos = [proj, path.join(kit, 'node_modules', 'three')];
const servidor = http.createServer((req, res) => {
  const arq = path.join(raiz, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!permitidos.some((p) => arq.startsWith(p + path.sep))) { res.writeHead(404).end(); return; }
  fs.readFile(arq, (e, d) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'Content-Type': tipos[path.extname(arq)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(d); });
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));

async function preparar() {
  const browser = await puppeteer.launch({ executablePath: acharNavegador(), headless: 'new', protocolTimeout: 900000, args: ['--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=d3d11', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'], defaultViewport: { width: W, height: H } });
  const page = await browser.newPage();
  page.on('console', (m) => { if (['error', 'warn'].includes(m.type()) && !m.text().includes('Failed to load resource')) console.error('[página]', m.text().slice(0, 700)); });
  page.on('pageerror', (e) => console.error('[erro]', e.message));
  await page.goto(`http://127.0.0.1:${servidor.address().port}${URL_PALCO}?w=${W}&h=${H}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__pronto === true || window.__erro', { timeout: 600000 });
  const erro = await page.evaluate('window.__erro'); if (erro) throw new Error(erro);
  const dur = await page.evaluate((p) => window.iniciar(p), palavras);
  return { page, dur, fechar: () => browser.close() };
}

if (val('amostras')) {
  const { page, fechar, dur } = await preparar();
  console.log('duração', dur);
  for (const t of val('amostras').split(',').map(Number)) {
    const t0 = Date.now();
    const r = await page.evaluate((x) => window.quadro(x, 0.9), t);
    fs.writeFileSync(path.join(saida, 'amostras', `${t.toFixed(2).padStart(6, '0')}.jpg`), Buffer.from(r.imagem.split(',')[1], 'base64'));
    console.log(t, `${Date.now() - t0} ms`, JSON.stringify(r.ancoras));
  }
  await fechar(); servidor.close();
  process.exit(0);
}

const workers = Number(val('workers', 2));
const primeiro = await preparar();
const total = Math.round(primeiro.dur * FPS);
const arqAnc = path.join(saida, 'ancoras.json');
const ancoras = fs.existsSync(arqAnc) ? JSON.parse(fs.readFileSync(arqAnc, 'utf8')) : [];
ancoras.length = total;
const BLOCO = 60;
const parte = (n) => path.join(saida, `parte_${String(n).padStart(3, '0')}.mp4`);
const nPartes = Math.ceil(total / BLOCO);
const so = val('blocos') ? val('blocos').split(',').map(Number) : null;
// blocos prontos (com âncoras) são mantidos: dá para retomar um render interrompido
const feito = (n) => !so && args.includes('--retomar') && fs.existsSync(parte(n)) && fs.existsSync(path.join(saida, `parte_${String(n).padStart(3, '0')}.ok`));
const fila = Array.from({ length: nPartes }, (_, n) => n).filter((n) => (so ? so.includes(n) : !feito(n))).map((n) => [n, n * BLOCO, Math.min(total, (n + 1) * BLOCO)]);
const alvo = fila.reduce((s, [, a, b]) => s + b - a, 0);
const inicio = Date.now();
let feitos = 0;

async function trabalhar(sessao) {
  while (fila.length) {
    const [n, de, ate] = fila.shift();
    const ff = spawn('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', 'mjpeg', '-i', 'pipe:0',
      '-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-threads', '4',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-g', '30', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', parte(n)],
    { stdio: ['pipe', 'inherit', 'inherit'] });
    const fim = new Promise((ok) => ff.on('close', ok));
    for (let f = de; f < ate; f++) {
      const r = await sessao.page.evaluate((x) => window.quadro(x, 0.95), f / FPS);
      ancoras[f] = r.ancoras;
      if (!ff.stdin.write(Buffer.from(r.imagem.split(',')[1], 'base64'))) await new Promise((ok) => ff.stdin.once('drain', ok));
      if (++feitos % 30 === 0) {
        const s = (Date.now() - inicio) / 1000;
        console.log(`${feitos}/${alvo} quadros · ${(feitos / s).toFixed(2)} q/s · faltam ~${Math.round((alvo - feitos) / (feitos / s))} s · RAM livre ${Math.round(os.freemem() / 1048576)} MB`);
      }
    }
    ff.stdin.end();
    if (await fim !== 0) throw new Error(`ffmpeg falhou no bloco ${n}`);
    fs.writeFileSync(path.join(saida, `parte_${String(n).padStart(3, '0')}.ok`), '');
    fs.writeFileSync(arqAnc, JSON.stringify(ancoras));
  }
  await sessao.fechar();
}

const sessoes = [primeiro];
for (let i = 1; i < workers; i++) sessoes.push(await preparar());
await Promise.all(sessoes.map(trabalhar));
const lista = path.join(saida, 'partes.txt');
fs.writeFileSync(lista, Array.from({ length: nPartes }, (_, n) => `file '${path.basename(parte(n))}'`).join('\n'));
const r = spawnSync('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', '-movflags', '+faststart', path.join(saida, 'base3d.mp4')], { stdio: 'inherit' });
if (r.status !== 0) process.exit(1);
fs.writeFileSync(arqAnc, JSON.stringify(ancoras));
console.log(`pronto: ${total} quadros em ${Math.round((Date.now() - inicio) / 1000)} s → ${path.join(saida, 'base3d.mp4')}`);
servidor.close();
process.exit(0);
