// Monta o storyboard: quadro final (3D + motion), páginas em PNG, PDF e roteiro em Markdown.
//   node montar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { QUADROS, INFO } from './dados.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..', '..');
const kit = path.join(raiz, 'ferramentas', 'kit-video-3d');
const require = createRequire(path.join(kit, 'package.json'));
const puppeteer = (await import(pathToFileURL(require.resolve('puppeteer-core')).href)).default;
const { acharNavegador } = await import(pathToFileURL(path.join(kit, 'tools', 'navegador.mjs')).href);
const ancoras = JSON.parse(fs.readFileSync(path.join(aqui, 'base', 'ancoras.json'), 'utf8'));
const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')},${Math.floor((s % 1) * 10)}`;

// fontes locais (os subconjuntos entram como famílias em cascata)
const familias = {}, ordem = {};
let faces = '';
for (const a of fs.readdirSync(path.join(aqui, 'fontes'))) {
  const [fam, resto] = a.split('__'); const [peso, estilo] = resto.split('-');
  const chave = `${fam}-${peso}-${estilo}`, i = (ordem[chave] = (ordem[chave] ?? -1) + 1), nome = `${fam}-${i}`;
  (familias[fam] ||= new Set()).add(`'${nome}'`);
  faces += `@font-face{font-family:'${nome}';font-weight:${peso};font-style:${estilo};src:url('${pathToFileURL(path.join(aqui, 'fontes', a)).href}') format('woff2')}\n`;
}
const F = (f) => [...familias[f]].join(',');

const css = `${faces}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;font-family:${F('inter')},sans-serif;color:#fff;font-weight:800;position:relative}
.fundo{position:absolute;inset:0;width:1080px;height:1920px}
.veu{position:absolute;left:0;right:0;top:0;background:linear-gradient(rgba(5,14,22,.66),rgba(5,14,22,.36) 55%,transparent)}
.veu.forte{background:linear-gradient(rgba(5,14,10,.85),rgba(5,14,10,.62) 62%,transparent)}
.desfoque{position:absolute;inset:0;backdrop-filter:blur(16px);background:rgba(5,15,11,.55)}
.letra{position:absolute;left:70px;width:940px;text-align:center;line-height:1.02;text-shadow:0 5px 14px rgba(0,0,0,.6),0 0 46px rgba(0,0,0,.4)}
.serif{font-family:${F('playfair-display')},serif;font-style:italic;font-weight:400;font-size:74px;line-height:1.15}
.peso{font-family:${F('archivo-black')},sans-serif;font-weight:400;letter-spacing:-.015em}
.am{color:#ffc21a}.verde-t{color:#2be36a}
.legenda{position:absolute;left:70px;width:817px;text-align:center;font-size:66px;font-weight:800;line-height:1.14;text-shadow:0 3px 4px rgba(0,0,0,.95),0 0 18px rgba(0,0,0,.85),0 0 42px rgba(0,0,0,.65)}
.legenda.faixa{background:rgba(5,12,9,.82);border-radius:30px;padding:14px 22px;box-shadow:0 12px 30px rgba(0,0,0,.45)}.legenda b{font-weight:800}.legenda span{color:rgba(255,255,255,.5)}
.pilula{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font-size:38px;padding:15px 28px;border-radius:60px;background:rgba(8,18,13,.9);border:3px solid rgba(255,255,255,.3);box-shadow:0 12px 30px rgba(0,0,0,.38)}
.pilula.verde{background:#2be36a;color:#04210f;border-color:#2be36a}.pilula.verm{background:#e5202d;border-color:#ff7a82}.pilula.am{background:#ffc21a;color:#231a00;border-color:#ffc21a}.pilula.gps{background:#35d6ff;color:#021c26;border-color:#35d6ff}
.traco{position:absolute;left:0;top:0;width:1080px;height:1920px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.6))}
.traco line{stroke:#fff;stroke-width:4}.traco circle{fill:#fff}
.liga path{fill:none;stroke:#2be36a;stroke-width:8;stroke-dasharray:18 14;stroke-linecap:round}.liga circle{fill:#2be36a}.liga circle.oco{fill:none;stroke:#2be36a;stroke-width:7}
.onda circle{fill:none;stroke:#ffc21a;stroke-width:8}
.trilho{position:absolute;left:70px;width:940px;top:262px;display:flex;justify-content:center;gap:12px}
.passo{display:flex;align-items:center;gap:14px;height:62px;padding:0 9px;border-radius:40px;background:rgba(8,18,13,.82);font-size:32px;box-shadow:0 8px 22px rgba(0,0,0,.3)}
.passo b{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.18);font-size:26px}
.passo.on{padding:0 26px 0 9px;background:#fff;color:#07130c}.passo.on b{background:#07130c;color:#fff}.passo.feito b{background:#2be36a;color:#04210f}
.duvida{position:absolute;transform:translate(-50%,-50%);width:104px;height:104px;border-radius:50%;border:6px solid;background:rgba(8,18,13,.9);display:flex;align-items:center;justify-content:center;font-family:${F('archivo-black')};font-weight:400;font-size:62px;box-shadow:0 12px 30px rgba(0,0,0,.4)}
.tag{position:absolute;left:76px;font-family:${F('space-mono')},monospace;font-size:26px;letter-spacing:.06em;background:rgba(7,14,10,.72);padding:5px 14px;border-radius:8px}
.desfoque{position:absolute;inset:0;backdrop-filter:blur(16px);background:rgba(5,15,11,.55)}
.pip{position:absolute;padding:12px;border-radius:24px;background:rgba(12,18,22,.94);border:3px solid #5a6772;box-shadow:0 20px 50px rgba(0,0,0,.45)}
.pip img{display:block;width:100%;border-radius:12px}.pip span{position:absolute;left:26px;bottom:-24px;background:#ffc21a;color:#231a00;font-size:30px;padding:6px 18px;border-radius:30px}
.passada{position:absolute;transform:translate(-50%,-50%);width:62px;height:62px;border-radius:50%;background:#fff;color:#07130c;display:flex;align-items:center;justify-content:center;font-size:34px;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.barra{position:absolute;left:150px;width:660px;height:84px;border-radius:50px;background:rgba(8,18,13,.9);display:flex;align-items:center;gap:22px;padding:0 20px 0 32px;font-size:34px}
.barra i{flex:1;height:22px;border-radius:12px;background:rgba(255,255,255,.2);overflow:hidden}.barra s{display:block;width:92%;height:100%;background:#2be36a}.barra b{width:52px;height:52px;border-radius:50%;background:#2be36a;color:#04210f;display:flex;align-items:center;justify-content:center}
.comentario{position:absolute;left:78px;width:800px;height:140px;border-radius:80px;background:#fff;color:#3d463f;display:flex;align-items:center;gap:28px;padding:0 26px;font-size:50px;font-weight:600;box-shadow:0 22px 60px rgba(0,0,0,.45)}
.comentario i{width:92px;height:92px;border-radius:50%;background:linear-gradient(135deg,#2be36a,#12803c)}.comentario span{flex:1}.comentario u{display:inline-block;width:5px;height:56px;background:#12803c;vertical-align:middle;margin-left:4px}.comentario em{font-style:normal;color:#12a352;font-size:62px}
.envio{position:absolute;left:150px;width:660px;height:170px}
.medidor{position:absolute;left:150px;width:780px;height:84px;border-radius:50px;background:rgba(8,18,13,.9);display:flex;align-items:center;gap:22px;padding:0 30px;font-size:34px}.medidor i{flex:1;height:24px;border-radius:12px;background:rgba(255,255,255,.2);overflow:hidden}.medidor s{display:block;height:100%}
.camadas{position:absolute;display:flex;flex-direction:column;gap:70px;font-size:30px}.camadas div{display:flex;align-items:center;gap:14px;opacity:.9;background:rgba(8,18,13,.8);padding:8px 18px 8px 10px;border-radius:30px}.camadas i{width:26px;height:26px;border-radius:50%;background:#2be36a}
.escalaha{position:absolute;left:100px;width:790px;height:210px}.escalaha .trilha{position:absolute;left:0;right:0;top:70px;height:34px;border-radius:20px;background:linear-gradient(90deg,#2be36a 0 14%,rgba(255,255,255,.22) 14% 100%);box-shadow:0 10px 26px rgba(0,0,0,.4)}
.escalaha .faixa{position:absolute;left:0;width:14%;top:-6px;bottom:-6px;border:4px solid #2be36a;border-radius:24px}
.escalaha b{position:absolute;top:-62px;font-size:44px;background:rgba(8,18,13,.92);padding:6px 20px;border-radius:40px;transform:translateX(-50%);box-shadow:0 8px 22px rgba(0,0,0,.4)}.escalaha .m150{left:96%;color:#ff7a82}.escalaha .mfaixa{left:7%;color:#2be36a}
.escalaha .un{position:absolute;left:0;right:0;top:128px;display:flex;justify-content:center;gap:24px;font-size:40px;font-family:${F('space-mono')},monospace}
.giro{position:absolute}.giro path{fill:none;stroke:#ffc21a;stroke-width:5;stroke-linecap:round}.giro .ponta{stroke-linejoin:round}
.material{position:absolute;left:120px;width:760px;height:560px;border-radius:36px;background:rgba(10,20,15,.9);border:3px solid rgba(255,255,255,.28);box-shadow:0 30px 70px rgba(0,0,0,.55);display:flex;gap:30px;padding:34px}
.material .capa{width:230px;border-radius:22px;background:linear-gradient(160deg,#2be36a,#0e7a3a);color:#04210f;display:flex;flex-direction:column;justify-content:flex-end;padding:20px;font-size:26px;box-shadow:0 14px 30px rgba(0,0,0,.4)}.material .capa b{font-family:${F('archivo-black')};font-weight:400;font-size:34px;line-height:1.05}
.material ul{list-style:none;flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:6px 0}.material li{display:flex;align-items:center;gap:18px;font-size:34px}.material li i{font-style:normal;width:46px;height:46px;border-radius:50%;background:#2be36a;color:#04210f;display:flex;align-items:center;justify-content:center;font-size:28px;flex:none}
.avatar{position:absolute;left:0;top:10px;width:150px;height:150px;border-radius:50%;background:#2be36a;display:flex;align-items:center;justify-content:center}.avatar svg{width:112px;fill:#06341a}
.rota{position:absolute;left:165px;top:25px;width:330px;height:90px}.rota path{fill:none;stroke:#fff;stroke-width:7;stroke-dasharray:14 14;stroke-linecap:round}
.aviao{position:absolute;right:0;top:10px;width:150px;height:150px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}.aviao svg{width:92px;fill:#12a352}
`;

const dirQ = path.join(aqui, 'quadros');
fs.mkdirSync(dirQ, { recursive: true });
const browser = await puppeteer.launch({ executablePath: acharNavegador(), headless: 'new', args: ['--allow-file-access-from-files', '--hide-scrollbars'] });
const page = await browser.newPage();
const abrirHtml = async (nome, html) => {
  const arq = path.join(aqui, nome); fs.writeFileSync(arq, html, 'utf8');
  await page.goto(pathToFileURL(arq).href, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
};

await page.setViewport({ width: 1080, height: 1920 });
const estouros = [];
const num = (i) => String(i + 1).padStart(2, '0');
for (const [i, q] of QUADROS.entries()) {
  await abrirHtml('_quadro.html', `<!doctype html><meta charset="utf-8"><style>${css}</style><body><img class="fundo" src="base/${q.id}.jpg">${q.ui(ancoras[q.id])}</body>`);
  await new Promise((r) => setTimeout(r, 100));
  // safe zone do Reels: y 250–1500; x 70–1025 até y 860 e 70–887 abaixo
  const fora = await page.evaluate(() => [...document.querySelectorAll('.letra p,.legenda,.pilula,.trilho .passo,.pip,.barra,.comentario,.envio,.tag,.duvida,.passada,.material,.escalaha .trilha,.escalaha .un,.camadas')].map((e) => {
    let r = e.getBoundingClientRect();
    if (e.matches('.letra p,.legenda')) { const rg = document.createRange(); rg.selectNodeContents(e); r = rg.getBoundingClientRect(); }
    const lim = r.bottom > 860 ? 887 : 1025;
    return r.left < 66 || r.right > lim + 4 || r.top < 246 || r.bottom > 1512 ? `${e.className || e.parentElement.className} [${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)}]` : null;
  }).filter(Boolean));
  if (fora.length) estouros.push(`Q${i + 1}: ${fora.join(' | ')}`);
  await page.screenshot({ path: path.join(dirQ, `${num(i)}.jpg`), type: 'jpeg', quality: 92 });
}

// ---------- páginas ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const L = 1920, A = 1500, POR = 4, paginas = Math.ceil(QUADROS.length / POR) + 1;
const cssP = `${faces}
*{margin:0;padding:0;box-sizing:border-box}body{font-family:${F('inter')},sans-serif;background:#0d1210;color:#eef3ef;width:${L}px;font-weight:600}
.pg{width:${L}px;height:${A}px;padding:36px 44px;page-break-after:always;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:22px}h1{font-family:${F('archivo-black')};font-weight:400;font-size:34px}header span{font-size:21px;color:#8fa497}
.grade{display:grid;grid-template-columns:repeat(4,1fr);gap:26px}
figure>img{width:100%;display:block;border-radius:18px;border:1px solid #243029}
.cab{display:flex;justify-content:space-between;margin:12px 0 6px;font-weight:800;font-size:21px;color:#2be36a}.cab small{color:#8fa497;font-weight:600;font-size:18px}
.fala{font-size:20px;line-height:1.3;font-weight:800;min-height:56px}
.antes{display:flex;gap:14px;background:#1c1614;border:1px solid #3a2522;border-radius:14px;padding:10px;min-height:196px}.antes img{width:100px;height:178px;border-radius:8px}
dt{font-weight:800;font-size:12.5px;letter-spacing:.09em;margin-bottom:3px}dd{font-size:15.5px;line-height:1.34;color:#cbd8cf}
.antes dt{color:#ff8a80}.novo{margin-top:10px}.novo dt{color:#2be36a;margin-top:8px}.novo dt.m{color:#ffc21a}
h2{font-size:15px;letter-spacing:.12em;color:#2be36a;font-weight:800;margin-bottom:12px}
.caixa{background:#141c18;border:1px solid #243029;border-radius:18px;padding:16px 24px}
table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.25}td,th{padding:4px 12px 4px 0;border-bottom:1px solid #243029;vertical-align:top;text-align:left}th{font-size:13px;color:#8fa497;letter-spacing:.08em}
li{font-size:15px;line-height:1.3;margin:0 0 4px 20px}
.cor{display:flex;align-items:center;gap:12px;font-size:17px;margin-bottom:5px}.cor i{width:26px;height:26px;border-radius:8px;flex:none}
.tira{display:grid;grid-template-columns:repeat(13,1fr);gap:2px 10px;padding:0 20px}.tira figure img{border-radius:8px}.tira p{font-size:13px;color:#8fa497;text-align:center;margin-top:4px}`;

const projNome = path.basename(path.resolve(aqui, '..'));
const I = { titulo: projNome, resumo: '', comp: [], mantido: '', cores: [], texto: [], som: [], ...(INFO || {}) };
const lista = (xs) => `<ul>${xs.map((t) => `<li>${t}</li>`).join('')}</ul>`;
const capa = `<section class="pg" id="p0"><header><h1>${esc(I.titulo).toUpperCase()} · storyboard</h1><span>9:16 · ${I.resumo} · ${QUADROS.length} quadros · safe zone do Reels · página 1/${paginas}</span></header>
<div class="tira" style="grid-template-columns:repeat(${Math.min(16, Math.ceil(QUADROS.length / 2))},1fr)">${QUADROS.map((q, i) => `<figure><img src="quadros/${num(i)}.jpg" style="width:100%;display:block"><p>${i + 1} · ${mm(q.de)}</p></figure>`).join('')}</div>
<div style="display:grid;grid-template-columns:1.55fr 1fr;gap:26px;margin-top:18px">
<div class="caixa"><h2>COMO A REFERÊNCIA EXPLICA × COMO MELHORAMOS</h2><table><tr><th>MOMENTO</th><th>REFERÊNCIA</th><th>NOSSA VERSÃO</th></tr>${I.comp.map((l) => `<tr><td><b>${l[0]}</b></td><td style="color:#e5b3ad">${l[1]}</td><td>${l[2]}</td></tr>`).join('')}</table>
<p style="font-size:17px;color:#8fa497;margin-top:14px;line-height:1.4">${I.mantido}</p></div>
<div style="display:flex;flex-direction:column;gap:12px">
<div class="caixa"><h2>CADA COR SIGNIFICA UMA COISA</h2>${I.cores.map(([c, t]) => `<div class="cor"><i style="background:${c}"></i>${t}</div>`).join('')}</div>
<div class="caixa"><h2>TEXTO NA TELA</h2>${lista(I.texto)}</div>
<div class="caixa"><h2>SOM</h2>${lista(I.som)}</div>
</div></div></section>`;

let corpo = capa;
for (let p = 0; p < paginas - 1; p++) {
  corpo += `<section class="pg" id="p${p + 1}"><header><h1>QUADROS ${p * POR + 1}–${Math.min((p + 1) * POR, QUADROS.length)}</h1><span>no bloco vermelho: o vídeo original no mesmo trecho · página ${p + 2}/${paginas}</span></header><div class="grade">`;
  QUADROS.slice(p * POR, (p + 1) * POR).forEach((q, k) => {
    const i = p * POR + k;
    corpo += `<figure><img src="quadros/${num(i)}.jpg"><div class="cab">QUADRO ${i + 1}<small>${mm(q.de)} – ${mm(q.ate)}</small></div><div class="fala">“${esc(q.fala)}”</div><div class="antes">${fs.existsSync(path.join(aqui, `original/${num(i)}.jpg`)) ? `<img src="original/${num(i)}.jpg">` : `<div style="width:100px;height:178px;border-radius:8px;background:#2a1d1b;color:#ff8a80;font-size:13px;padding:10px;text-align:center;display:flex;align-items:center">só na sua narração</div>`}<dl><dt>NO ORIGINAL</dt><dd>${esc(q.orig)}</dd></dl></div><dl class="novo"><dt>3D · NOSSA VERSÃO</dt><dd>${esc(q.novo)}</dd><dt class="m">MOTION E TEXTO</dt><dd>${esc(q.motion)}</dd><dt class="m">ENTRADA</dt><dd>${esc(q.trans)}</dd></dl></figure>`;
  });
  corpo += '</div></section>';
}
await page.setViewport({ width: L, height: A });
await abrirHtml('storyboard.html', `<!doctype html><meta charset="utf-8"><title>Storyboard · ${esc(I.titulo)}</title><style>${cssP}</style><body>${corpo}</body>`);
const dirF = path.join(aqui, 'folhas');
fs.mkdirSync(dirF, { recursive: true });
const transbordo = await page.evaluate(() => [...document.querySelectorAll('.pg')].map((s, i) => { const b = s.getBoundingClientRect().bottom, m = Math.max(...[...s.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom)); return m > b + 1 ? `página ${i + 1}: sobra ${Math.round(m - b)} px` : null; }).filter(Boolean));
for (let p = 0; p < paginas; p++) await (await page.$(`#p${p}`)).screenshot({ path: path.join(dirF, `pagina_${p + 1}.jpg`), type: 'jpeg', quality: 90 });
await page.pdf({ path: path.join(aqui, `storyboard_${projNome}.pdf`), width: `${L}px`, height: `${A}px`, printBackground: true });
await browser.close();

const md = `# ${I.titulo} — storyboard\n\n9:16 · ${I.resumo} · narração: ../audio/narracao_cortada.wav · referência: ../referencia/\n\n| # | Tempo | Fala | No original | Nossa cena 3D | Motion e texto | Entrada |\n|---|---|---|---|---|---|---|\n${QUADROS.map((q, i) => `| ${i + 1} | ${mm(q.de)} | ${q.fala} | ${q.orig} | ${q.novo} | ${q.motion} | ${q.trans} |`).join('\n')}\n`;
fs.writeFileSync(path.join(aqui, '..', 'roteiro.md'), md, 'utf8');
console.log(`${QUADROS.length} quadros, ${paginas} páginas`);
console.log(estouros.length ? `FORA DA SAFE ZONE:\n${estouros.join('\n')}` : 'safe zone: ok');
console.log(transbordo.length ? transbordo.join('\n') : 'páginas: ok');
