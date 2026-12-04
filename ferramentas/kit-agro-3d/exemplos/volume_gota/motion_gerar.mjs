// Gera as composições HyperFrames (motion.html, legendas.html) a partir do storyboard aprovado (storyboard/dados.mjs),
// da linha do tempo (3d/anim.js) e das palavras. Uso: node motion_gerar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUADROS } from './storyboard/dados.mjs';
// anim.js importa three (só roda no navegador): lê só a tabela de quadros e a sobra final
const animSrc = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '3d', 'anim.js'), 'utf8');
const iniSeg = animSrc.indexOf('export const SEGMENTOS = ') + 'export const SEGMENTOS = '.length;
const SEGMENTOS = new Function(`return ${animSrc.slice(iniSeg, animSrc.indexOf('];', iniSeg) + 1)}`)();
const SOBRA = +animSrc.match(/export const SOBRA = ([\d.]+)/)[1];

const aqui = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(fs.readFileSync(path.join(aqui, 'audio', 'palavras.json'), 'utf8'));
const W = (i) => P[i].start;
const FIM = +(P[P.length - 1].end + SOBRA).toFixed(3);
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// ---------- tempos dos quadros (mesma linha do tempo do 3D) ----------
const seg = SEGMENTOS.map(([id, de, trans]) => ({ id, de, trans: trans && trans !== 'blur' ? trans : null }));
seg.forEach((s, i) => { s.ate = i < seg.length - 1 ? seg[i + 1].de : FIM; s.entra = s.de + (s.trans ? 0.1 : 0); s.saiTrans = seg[i + 1]?.trans ? 0.17 : 0.05; });
const S = Object.fromEntries(seg.map((s) => [s.id, s]));

// ---------- âncoras: a UI do storyboard recebe marcadores que viram "segue o ponto 3D" ----------
const nomes = [];
const A = new Proxy({}, { get: (_, n) => { if (typeof n !== 'string') return undefined; let i = nomes.indexOf(n); if (i < 0) { nomes.push(n); i = nomes.length - 1; } return [-1000 - 10 * i, -2000 - 10 * i]; } });
const decode = (html) => {
  html = html.replace(/<svg class="traco"><line x1="([-\d.]+)" y1="([-\d.]+)" x2="(-?\d+)" y2="(-?\d+)"\/><circle cx="-?\d+" cy="-?\d+" r="12"\/><\/svg>/g, (m, x1, y1, x2, y2) => {
    const i = Math.round((-1000 - +x2) / 10);
    if (i < 0 || !nomes[i]) return m;
    return `<svg class="traco" data-a="${nomes[i]}" data-dy="${+y2 - (-2000 - 10 * i)}"><line x1="${x1}" y1="${y1}" x2="${x1}" y2="${y1}"/><circle cx="${x1}" cy="${y1}" r="12"/></svg>`;
  });
  html = html.replace(/style="left:(-\d+)px;top:(-?\d+)px"/g, (m, x, y) => {
    const i = Math.round((-1000 - +x) / 10);
    return nomes[i] ? `data-f="${nomes[i]}" data-dy="${+y - (-2000 - 10 * i)}" style="left:0px;top:0px"` : m;
  });
  return html;
};

// ---------- legendas: extrai a legenda do storyboard (posição/estilo/palavras-chave) ----------
const reLeg = /<div class="legenda ([^"]*)" style="top:(\d+)px">(.*?)<\/div>/s;
const faixaPalavras = (s) => { const a = P.findIndex((w) => w.start >= s.de - 0.04), b = P.findIndex((w) => w.start >= s.ate - 0.04); return [a, b < 0 ? P.length : b]; };

// ---------- pistas de entrada de cada quadro (tempos em s, ligados às palavras) ----------
// letra: um tempo por <p> do lettering, na ordem; pil: um tempo por etiqueta, na ordem
const d0 = (id, x = 0.05) => S[id].entra + x;
const CUE = {
  q01: { letra: [0.0, W(1) - 0.05] },
  q02: { letra: [d0('q02', 0.0), W(4) - 0.08], pil: [W(8) - 0.12], conta: [d0('q02', 0.0), 0.7] },
  q03: { pil: [d0('q03', 0.35), W(12) - 0.1] },
  q04: { letra: [d0('q04'), W(19) - 0.14, W(20) - 0.04], pil: [W(21) - 0.05, W(23) - 0.05] },
  q05: { escala: W(26) - 0.1 },
  q06: { letra: [W(33) - 0.1, W(34) - 0.06, W(37) - 0.06], pil: [W(39) - 0.1] },
  q07: { pil: [W(42) - 0.05, W(44) - 0.05] },
  q08: { pil: [W(50) - 0.1, d0('q08', 0.45)], tag: d0('q08', 0.2) },
  q09: { pil: [d0('q09', 0.2)] },
  q10: { pil: [d0('q10', 0.4), W(59) - 0.05] },
  q11: { letra: [d0('q11', 0.02), W(64) - 0.05], pil: [W(67) - 0.15, W(70) - 0.05] },
  q12: { letra: [d0('q12', 0.05), W(80) - 0.06], pil: [W(81) - 0.05] },
  q13: { giro: d0('q13', 0.1), pil: [W(83) - 0.05] },
  q14: { pil: [W(88) + 0.05, W(92) - 0.05] },
  q15: { pil: [d0('q15', 0.45), W(96) - 0.1] },
  q16: { pil: [W(103) - 0.05] },
  q17: { letra: [d0('q17', 0.1), W(111) - 0.06], pil: [W(111) + 0.1] },
  q18: { pil: [W(113) + 0.05, W(119) - 0.05], tag: d0('q18', 0.2) },
  q19: { camadas: [W(124) - 0.1, W(126) - 0.1, W(128) - 0.12], tag: d0('q19', 0.2) },
  q20: { letra: [d0('q20', 0.02), W(133) - 0.06], pil: [W(133) + 0.2] },
  q21: { letra: [d0('q21', 0.05), W(137) - 0.1], pil: [W(137) + 0.1] },
  q22: { pil: [W(139) - 0.05, W(142) - 0.05, W(147) - 0.05] },
  q23: { pil: [W(153) - 0.05] },
  q24: { pil: [d0('q24', 0.1), W(157) - 0.05] },
  q25: { letra: [d0('q25', 0.05), W(170) - 0.06] },
  q26: { letra: [d0('q26', 0.0), W(178) - 0.06, W(179) - 0.05], pil: [W(178) + 0.05, W(179) + 0.1, W(181) - 0.05] },
  q27: { pil: [W(186) + 0.1] },
  q28: { letra: [d0('q28', 0.0), W(191) - 0.05], pil: [W(191) + 0.3, d0('q28', 0.5)] },
  q29: { pil: [W(193) + 0.1, W(195) - 0.05] },
  q30: { letra: [d0('q30', 0.05), W(201) - 0.06], material: [W(202) - 0.05, [60.0, 60.24, 60.46, 60.66, 60.86, 61.06]] },
  q31: { letra: [d0('q31', 0.05), W(211) - 0.06], comentario: [W(211) - 0.05, W(212) - 0.1], envio: [W(209) + 0.35, W(214) - 0.05] },
};

// ---------- monta os quadros ----------
const cfg = {}, htmlSegs = [], legSeg = [], fortes = new Set();
for (const q of QUADROS) {
  const s = S[q.id];
  let h = decode(q.ui(A));
  const m = h.match(reLeg);
  if (m) {
    h = h.replace(reLeg, '');
    const [a, b] = faixaPalavras(s);
    const ultima = b - 1;
    const negritos = [...m[3].matchAll(/<b class="am">(.*?)<\/b>/g)].map((x) => x[1].split(/\s+/).map(norm).filter(Boolean));
    for (const seq of negritos) {
      for (let i = a; i <= ultima; i++) {
        if (seq.every((t, j) => P[i + j] && norm(P[i + j].text) === t)) { seq.forEach((_, j) => fortes.add(i + j)); break; }
      }
    }
    legSeg.push({ id: q.id, a, ultima, y: +m[2], faixa: /faixa/.test(m[1]), de: s.de, entra: s.entra, ate: s.ate, trans: !!s.trans, corte: s.ate - (seg[seg.findIndex((x) => x.id === q.id) + 1]?.trans ? 0.17 : 0.03) });
  }
  cfg[q.id] = { de: s.de, entra: s.entra, ate: s.ate, sai: s.ate - s.saiTrans, ...CUE[q.id] };
  htmlSegs.push(`<div class="seg" id="s-${q.id}" data-seg="${q.id}">${h}</div>`);
}

// ---------- CSS comum (peças do storyboard, em fontes embutidas da HyperFrames) ----------
const CSS = `
    #mo{position:absolute;inset:0;color:#fff;font-family:"Inter",sans-serif;font-weight:800}
    #mo .seg{position:absolute;inset:0;visibility:hidden;opacity:0}
    #mo .veu{position:absolute;left:0;right:0;top:0;background:linear-gradient(rgba(5,14,22,.66),rgba(5,14,22,.36) 55%,rgba(5,14,22,0))}
    #mo .veu.forte{background:linear-gradient(rgba(5,14,10,.85),rgba(5,14,10,.62) 62%,rgba(5,14,10,0))}
    #mo .desfoque{position:absolute;inset:0;background:rgba(5,15,11,.34)}
    #mo .letra{position:absolute;left:70px;width:940px;text-align:center;line-height:1.02;text-shadow:0 5px 14px rgba(0,0,0,.6),0 0 46px rgba(0,0,0,.4)}
    #mo .serif{font-family:"Playfair Display",serif;font-style:italic;font-weight:400;font-size:74px;line-height:1.15}
    #mo .peso{font-family:"Archivo Black",sans-serif;font-weight:400;letter-spacing:-.015em}
    #mo .letra p{opacity:0}
    #mo .am{color:#ffc21a}
    #mo .pilula{position:absolute;white-space:nowrap;font-size:38px;padding:15px 28px;border-radius:60px;background:rgba(8,18,13,.92);border:3px solid rgba(255,255,255,.3);box-shadow:0 12px 30px rgba(0,0,0,.38);opacity:0}
    #mo .pilula.verde{background:#2be36a;color:#04210f;border-color:#2be36a}#mo .pilula.verm{background:#e5202d;border-color:#ff7a82}#mo .pilula.am{background:#ffc21a;color:#231a00;border-color:#ffc21a}#mo .pilula.gps{background:#35d6ff;color:#021c26;border-color:#35d6ff}
    #mo .pw{position:absolute;left:0;top:0;width:0;height:0}
    #mo .traco{position:absolute;left:0;top:0;width:1080px;height:1920px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.6));overflow:visible;opacity:0}
    #mo .traco line{stroke:#fff;stroke-width:4}#mo .traco circle{fill:#fff}
    #mo .trilho{position:absolute;left:70px;width:940px;top:262px;display:flex;justify-content:center;gap:12px;opacity:0}
    #mo .passo{display:flex;align-items:center;gap:14px;height:62px;padding:0 9px;border-radius:40px;background:rgba(8,18,13,.84);font-size:32px;box-shadow:0 8px 22px rgba(0,0,0,.3)}
    #mo .passo b{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.18);font-size:26px}
    #mo .passo.on{padding:0 26px 0 9px;background:#fff;color:#07130c}#mo .passo.on b{background:#07130c;color:#fff}#mo .passo.feito b{background:#2be36a;color:#04210f}
    #mo .tag{position:absolute;left:76px;font-family:"Space Mono",monospace;font-weight:700;font-size:26px;letter-spacing:.06em;background:rgba(7,14,10,.72);padding:5px 14px;border-radius:8px;opacity:0}
    #mo .camadas{position:absolute;display:flex;flex-direction:column;gap:70px;font-size:30px}
    #mo .camadas div{display:flex;align-items:center;gap:14px;background:rgba(8,18,13,.84);padding:8px 18px 8px 10px;border-radius:30px;opacity:0}
    #mo .camadas i{display:block;width:26px;height:26px;border-radius:50%;background:rgba(255,255,255,.28)}
    #mo .escalaha{position:absolute;left:100px;width:790px;height:210px;opacity:0}
    #mo .escalaha .trilha{position:absolute;left:0;right:0;top:70px;height:34px;border-radius:20px;background:linear-gradient(90deg,#2be36a 0 14%,rgba(255,255,255,.22) 14% 100%);box-shadow:0 10px 26px rgba(0,0,0,.4)}
    #mo .escalaha .faixa{position:absolute;left:0;width:14%;top:-6px;bottom:-6px;border:4px solid #2be36a;border-radius:24px}
    #mo .escalaha b{position:absolute;top:-62px;font-size:44px;background:rgba(8,18,13,.92);padding:6px 20px;border-radius:40px;box-shadow:0 8px 22px rgba(0,0,0,.4)}#mo .escalaha .m150{left:96%;color:#ff7a82}#mo .escalaha .mfaixa{left:7%;color:#2be36a;opacity:0}
    #mo .escalaha .un{position:absolute;left:0;right:0;top:128px;display:flex;justify-content:center;gap:24px;font-size:40px;font-family:"Space Mono",monospace;font-weight:700}
    #mo .giro{position:absolute;opacity:0;overflow:visible}#mo .giro path{fill:none;stroke:#ffc21a;stroke-width:5;stroke-linecap:round}#mo .giro .ponta{stroke-linejoin:round}
    #mo .material{position:absolute;left:120px;width:760px;height:560px;border-radius:36px;background:rgba(10,20,15,.9);border:3px solid rgba(255,255,255,.28);box-shadow:0 30px 70px rgba(0,0,0,.55);display:flex;gap:30px;padding:34px;opacity:0}
    #mo .material .capa{width:230px;border-radius:22px;background:linear-gradient(160deg,#2be36a,#0e7a3a);color:#04210f;display:flex;flex-direction:column;justify-content:flex-end;padding:20px;font-size:26px;box-shadow:0 14px 30px rgba(0,0,0,.4)}#mo .material .capa b{font-family:"Archivo Black",sans-serif;font-weight:400;font-size:34px;line-height:1.05}
    #mo .material ul{list-style:none;flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:6px 0}#mo .material li{display:flex;align-items:center;gap:18px;font-size:34px}#mo .material li i{font-style:normal;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.2);color:transparent;display:flex;align-items:center;justify-content:center;font-size:28px;flex:none}
    #mo .comentario{position:absolute;left:78px;width:800px;height:140px;border-radius:80px;background:#fff;color:#3d463f;display:flex;align-items:center;gap:28px;padding:0 26px;font-size:50px;font-weight:600;box-shadow:0 22px 60px rgba(0,0,0,.45);opacity:0}
    #mo .comentario i{width:92px;height:92px;border-radius:50%;background:linear-gradient(135deg,#2be36a,#12803c)}#mo .comentario span{flex:1}#mo .comentario u{display:inline-block;width:5px;height:56px;background:#12803c;vertical-align:middle;margin-left:4px;text-decoration:none}#mo .comentario em{font-style:normal;color:#12a352;font-size:62px}
    #mo .envio{position:absolute;left:150px;width:660px;height:170px}
    #mo .avatar{position:absolute;left:0;top:10px;width:150px;height:150px;border-radius:50%;background:#2be36a;display:flex;align-items:center;justify-content:center;opacity:0}#mo .avatar svg{width:112px;fill:#06341a}
    #mo .rota{position:absolute;left:165px;top:25px;width:330px;height:90px;opacity:0}#mo .rota path{fill:none;stroke:#fff;stroke-width:7;stroke-dasharray:14 14;stroke-linecap:round}
    #mo .aviao{position:absolute;right:0;top:10px;width:150px;height:150px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;opacity:0}#mo .aviao svg{width:92px;fill:#12a352}
    #mo .ok{position:absolute;left:104px;top:0;width:62px;height:62px;border-radius:50%;background:#fff;color:#12a352;font:800 40px/62px "Inter",sans-serif;text-align:center;opacity:0}
`;

const motion = `<template>
  <!-- GERADO por motion_gerar.mjs a partir do storyboard aprovado (storyboard/dados.mjs). Não editar à mão: altere dados.mjs ou o gerador. -->
  <style>${CSS}</style>
  <div id="mo" data-composition-id="motion" data-width="1080" data-height="1920">${htmlSegs.join('\n')}</div>
  <script>
    (() => {
      const tl = gsap.timeline({ paused: true });
      const A = window.ANCORAS || [];
      const CFG = ${JSON.stringify(cfg)};
      const FIM = ${FIM};
      const raiz = document.querySelector("#mo");
      const Q = (e, s) => [...e.querySelectorAll(s)];
      const blurUp = (el, t, y = 26) => tl.fromTo(el, { opacity: 0, y, filter: "blur(18px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.38, ease: "power3.out" }, t);
      const escala = (el, t) => tl.fromTo(el, { opacity: 0, scale: 1.35, filter: "blur(14px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.3, ease: "power4.out" }, t);
      const seguidores = [];
      Object.entries(CFG).forEach(([id, c]) => {
        const el = document.getElementById("s-" + id), T0 = c.entra;
        // visibilidade do quadro
        tl.set(el, { visibility: "visible", opacity: 1 }, T0);
        if (c.ate < FIM - 0.01) { tl.to(el, { opacity: 0, duration: 0.05, ease: "none" }, c.sai); tl.set(el, { visibility: "hidden" }, c.sai + 0.05); }
        // véu e desfoque
        Q(el, ".veu").forEach((v) => tl.fromTo(v, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out" }, T0));
        Q(el, ".desfoque").forEach((v) => tl.fromTo(v, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power1.out" }, T0));
        // trilho de capítulos
        Q(el, ".trilho").forEach((t) => { tl.fromTo(t, { opacity: 0, y: -40 }, { opacity: 1, y: 0, duration: 0.4, ease: "back.out(1.6)" }, T0 + 0.04); tl.fromTo(t.querySelector(".passo.on"), { scale: 0.6 }, { scale: 1, duration: 0.4, ease: "back.out(2.4)", immediateRender: false }, T0 + 0.04); });
        // lettering
        Q(el, ".letra p").forEach((p, i) => { const t = (c.letra || [])[i] ?? T0 + 0.05 + i * 0.25; if (p.classList.contains("peso")) escala(p, t); else blurUp(p, t); });
        // contador (150)
        if (c.conta) { const n = el.querySelector(".peso .am"), o = { v: 0 }; if (n) { n.textContent = "0"; tl.to(o, { v: 150, duration: c.conta[1], ease: "power2.out", onUpdate: () => { n.textContent = Math.round(o.v); } }, c.conta[0]); tl.set(n, { textContent: "150" }, c.conta[0] + c.conta[1] + 0.02); } }
        // selos
        Q(el, ".tag").forEach((t) => tl.fromTo(t, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.3, ease: "power3.out" }, c.tag ?? T0 + 0.2));
        // etiquetas (pílulas) com linha-guia
        const pils = Q(el, ".pilula"), traços = Q(el, ".traco");
        pils.forEach((e, i) => {
          const x = parseFloat(e.style.left) || 0, y = parseFloat(e.style.top) || 0;
          const w = document.createElement("div"); w.className = "pw"; w.style.transform = "translate(" + x + "px," + y + "px)"; e.parentNode.insertBefore(w, e); w.appendChild(e);
          e.style.left = "0px"; e.style.top = "0px"; gsap.set(e, { xPercent: -50, yPercent: -50 });
          const t = (c.pil || [])[i] ?? T0 + 0.3 + i * 0.25;
          Estilo.popIn(tl, e, t, { de: 0.6 });
          const sv = { id, e, w, x, y, f: e.dataset.f, dy: +(e.dataset.dy || 0) };
          // a linha-guia (svg .traco) vem logo antes da pílula no storyboard
          const tr = w.previousElementSibling && w.previousElementSibling.classList.contains("traco") ? w.previousElementSibling : null;
          if (tr) { tl.to(tr, { opacity: 1, duration: 0.2 }, t + 0.05); sv.tr = tr; sv.l = tr.querySelector("line"); sv.c = tr.querySelector("circle"); sv.a = tr.dataset.a; sv.ady = +(tr.dataset.dy || 0); }
          seguidores.push(sv);
        });
        // escala de litros por hectare: o marcador cai de 150 para a faixa
        Q(el, ".escalaha").forEach((e) => {
          tl.fromTo(e, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, T0 + 0.05);
          const m = e.querySelector(".m150"), f = e.querySelector(".mfaixa");
          gsap.set([m, f], { xPercent: -50 }); tl.to(m, { x: -703, color: "#2be36a", duration: 0.75, ease: "power3.inOut" }, c.escala);
          tl.to(m, { opacity: 0, duration: 0.15 }, c.escala + 0.72); tl.to(f, { opacity: 1, scale: 1.12, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out" }, c.escala + 0.72);
          tl.set(f, { opacity: 1 }, c.escala + 0.95);
          tl.fromTo(e.querySelector(".faixa"), { opacity: 0.3 }, { opacity: 1, duration: 0.2 }, c.escala + 0.6);
        });
        // seta circular do disco
        Q(el, ".giro").forEach((g) => { tl.fromTo(g, { opacity: 0, rotation: -90 }, { opacity: 1, rotation: 0, duration: 0.5, ease: "power3.out" }, c.giro); tl.to(g, { rotation: 360, duration: Math.max(1, c.ate - c.giro), ease: "none" }, c.giro + 0.5); });
        // medidor de camadas
        Q(el, ".camadas").forEach((cm) => [...cm.children].forEach((d, i) => {
          Estilo.popIn(tl, d, T0 + 0.1 + i * 0.05, { de: 0.7 });
          const ic = d.querySelector("i"), t = c.camadas[i];
          tl.to(ic, { backgroundColor: "#2be36a", scale: 1.35, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out" }, t);
          tl.set(ic, { backgroundColor: "#2be36a" }, t + 0.4);
        }));
        // cartão do material: sobe e cada item ganha um ✓
        Q(el, ".material").forEach((m) => {
          tl.fromTo(m, { opacity: 0, y: 120, scale: 0.94, filter: "blur(10px)" }, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.5, ease: "power3.out" }, c.material[0]);
          Q(m, "li i").forEach((ic, i) => { tl.set(ic, { color: "#04210f" }, c.material[1][i]); tl.fromTo(ic, { scale: 0.5, backgroundColor: "#2be36a" }, { scale: 1, backgroundColor: "#2be36a", duration: 0.28, ease: "back.out(3)", immediateRender: false }, c.material[1][i]); });
        });
        // CTA: caixa de comentário digitando "drone" e avião de papel até a pessoa
        Q(el, ".comentario").forEach((cm) => {
          const sp = cm.querySelector("span"), u = sp.querySelector("u"), palavra = sp.textContent.trim(), o = { n: 0 };
          sp.firstChild.textContent = "";
          tl.fromTo(cm, { opacity: 0, y: 50, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "back.out(1.6)" }, c.comentario[0]);
          tl.to(o, { n: palavra.length, duration: 0.42, ease: "none", onUpdate: () => { sp.firstChild.textContent = palavra.slice(0, Math.round(o.n)); } }, c.comentario[1]);
          tl.fromTo(u, { opacity: 1 }, { opacity: 0, duration: 0.3, yoyo: true, repeat: 9, ease: "steps(1)" }, c.comentario[0]);
          tl.set(sp.firstChild, { textContent: palavra }, c.comentario[1] + 0.45);
        });
        Q(el, ".envio").forEach((e) => {
          const av = e.querySelector(".avatar"), ro = e.querySelector(".rota"), pl = e.querySelector(".aviao");
          const ok = document.createElement("div"); ok.className = "ok"; ok.textContent = "✓"; e.appendChild(ok);
          Estilo.popIn(tl, pl, c.envio[0], { de: 0.6 }); Estilo.popIn(tl, av, c.envio[0] + 0.15, { de: 0.6 });
          tl.to(ro, { opacity: 1, duration: 0.3 }, c.envio[0] + 0.3);
          tl.to(pl, { x: -510, scale: 0.55, duration: 0.95, ease: "power2.inOut" }, c.envio[1]);
          tl.to(pl, { y: -70, duration: 0.47, ease: "sine.out", yoyo: true, repeat: 1 }, c.envio[1]);
          tl.to(pl, { opacity: 0, duration: 0.15 }, c.envio[1] + 0.95); tl.to(ro, { opacity: 0, duration: 0.2 }, c.envio[1] + 1.0);
          Estilo.popIn(tl, ok, c.envio[1] + 1.0, { de: 0.5 });
        });
      });

      // ---------- etiquetas e linhas-guia que seguem os pontos 3D (assets/ancoras.js, um registro por quadro de vídeo) ----------
      const ponto = (t, nome, c) => {
        let f = Math.round(t * 30), p = null;
        const f0 = Math.ceil(c.de * 30) + 6, f1 = Math.floor(c.ate * 30) - 6;
        f = Math.min(Math.max(f, f0), Math.max(f0, f1));
        for (let k = 0; k < 20 && !p; k++) p = (A[f - k] || {})[nome] || (A[f + k] || {})[nome];
        return p;
      };
      const grampo = (x, y) => [Math.min(Math.max(x, 70), y > 860 ? 887 : 1010), Math.min(Math.max(y, 290), 1480)];
      const por = {};
      seguidores.forEach((s) => (por[s.id] ||= []).push(s));
      Object.entries(por).forEach(([id, lista]) => {
        const c = CFG[id], d = c.entra, a = c.ate;
        const fn = (t) => lista.forEach((s) => {
          let x = s.x, y = s.y;
          if (s.f) { const q = ponto(t, s.f, c); if (q) { [x, y] = grampo(q[0], q[1] + s.dy); s.w.style.transform = "translate(" + x + "px," + y + "px)"; } }
          if (s.l && s.a) {
            const q = ponto(t, s.a, c); if (!q) return;
            const px = Math.min(Math.max(q[0], 24), 1056), py = Math.min(Math.max(q[1] + s.ady, 262), 1600);
            s.l.setAttribute("x1", x); s.l.setAttribute("y1", y); s.l.setAttribute("x2", px); s.l.setAttribute("y2", py);
            s.c.setAttribute("cx", px); s.c.setAttribute("cy", py);
          }
        });
        fn(d);
        const o = { t: d };
        tl.fromTo(o, { t: d }, { t: a, duration: a - d, ease: "none", immediateRender: false, onUpdate: () => fn(o.t) }, d);
      });
      tl.to({}, { duration: FIM }, 0);
      window.__timelines["motion"] = tl;
    })();
  </script>
</template>
`;

// ---------- legendas ----------
const legendas = `<template>
  <!-- LEGENDA só nos trechos SEM lettering (nunca os dois ao mesmo tempo). Grupos de 2–3 palavras, cada palavra acende quando é dita;
       palavra-chave em amarelo (as do storyboard). GERADO por motion_gerar.mjs. -->
  <style>
    #lg { position: absolute; inset: 0; }
    #lg .g { position: absolute; left: 70px; width: 817px; text-align: center; opacity: 0; visibility: hidden; white-space: nowrap; }
    #lg .g .leg-p { margin: 0 0.17em; }
    #lg .g.faixa { background: rgba(5,12,9,.82); border-radius: 30px; padding: 14px 22px; box-shadow: 0 12px 30px rgba(0,0,0,.45); left: 70px; width: 817px; }
  </style>
  <div id="lg" data-composition-id="legendas" data-width="1080" data-height="1920"></div>
  <script>
    (() => {
      const tl = gsap.timeline({ paused: true });
      const P = window.PALAVRAS, caixa = document.querySelector("#lg");
      const w = (i) => P[i].start;
      const FIM = ${FIM};
      const SEG = ${JSON.stringify(legSeg)};
      const FORTES = new Set(${JSON.stringify([...fortes])});
      SEG.forEach((sg) => {
        const { a, ultima, y, faixa, trans } = sg;
        // quebra em grupos de até 3 palavras / 22 letras; pontuação fecha o grupo
        const grupos = []; let atual = [];
        for (let i = a; i <= ultima; i++) {
          atual.push(i);
          const letras = atual.reduce((s, j) => s + P[j].text.length, 0);
          const fecha = /[.,?!:;]$/.test(P[i].text) || atual.length >= 3 || (i < ultima && letras + P[i + 1].text.length > 22);
          if (fecha) { grupos.push(atual); atual = []; }
        }
        if (atual.length) grupos.push(atual);
        grupos.forEach((g, gi) => {
          const div = document.createElement("div");
          div.className = "g" + (faixa ? " faixa" : ""); div.style.top = y + "px";
          const els = g.map((i) => { const s = document.createElement("span"); s.className = "leg-p"; s.textContent = P[i].text.replace(/[,;:]$/, ""); div.appendChild(s); return [s, i]; });
          caixa.appendChild(div);
          const ini = Math.max(sg.entra - 0.0, w(g[0]) - 0.07) + (gi === 0 && trans ? 0.04 : 0);
          const prox = grupos[gi + 1];
          const fimG = Math.min(prox ? w(prox[0]) - 0.07 : P[g[g.length - 1]].end + 0.45, sg.corte);
          tl.set(div, { visibility: "visible" }, ini);
          tl.fromTo(div, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.11, ease: "power2.out" }, ini);
          els.forEach(([s, i]) => {
            const forte = FORTES.has(i);
            tl.to(s, { color: forte ? "#FFC21A" : "#FFFFFF", duration: 0.07, ease: "none" }, Math.max(0, w(i) - 0.03));
            if (forte) tl.fromTo(s, { scale: 1 }, { scale: 1.06, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, w(i) - 0.03);
          });
          tl.set(div, { opacity: 0, visibility: "hidden" }, fimG);
        });
      });
      tl.to({}, { duration: FIM }, 0);
      window.__timelines["legendas"] = tl;
    })();
  </script>
</template>
`;

const dest = path.join(aqui, 'motion');
fs.writeFileSync(path.join(dest, 'compositions', 'motion.html'), motion);
fs.writeFileSync(path.join(dest, 'compositions', 'legendas.html'), legendas);
console.log(`motion.html ${motion.length} B · legendas.html ${legendas.length} B · duração ${FIM} s · ${legSeg.length} quadros com legenda · ${fortes.size} palavras-chave · âncoras: ${nomes.join(', ')}`);
