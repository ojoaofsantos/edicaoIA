// Controle remoto genérico (sem marca) com mãos enluvadas e tela viva: o mapa da tela é o mesmo
// talhão da cena 3D (borda, obstáculos, rota, aplicação e posição do drone).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, CAMPO, BORDA, ARVORE, REDE, BORDA_ARVORES } from './mundo.js';
import { rng } from './materiais.js';

const TAU = Math.PI * 2;
export const TW = 1280, TH = 800;
const K = 18.2, X0 = (TW - (CAMPO.z1 - CAMPO.z0) * K) / 2, Y0 = 122;
// mundo (x, z) -> tela: norte (-z) para a direita
export const P = (x, z) => [X0 + (CAMPO.z1 - z) * K, Y0 + (x - CAMPO.x0) * K];

function fundoMapa() {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d'), r = rng(9);
  g.fillStyle = '#42702f'; g.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 2200; i++) { g.fillStyle = r() > 0.5 ? 'rgba(110,150,70,.22)' : 'rgba(20,50,18,.25)'; g.beginPath(); g.arc(r() * TW, r() * TH, 3 + r() * 20, 0, TAU); g.fill(); }
  const [a, b] = P(CAMPO.x0, CAMPO.z1), [d, e] = P(CAMPO.x1, CAMPO.z0);
  g.fillStyle = '#6d4a2b'; g.fillRect(a - 8, b - 8, d - a + 16, e - b + 16);
  for (let x = CAMPO.x0; x <= CAMPO.x1; x += 0.6) { const [, y] = P(x, 0); g.fillStyle = '#4f9a34'; g.fillRect(a, y - 3.6, d - a, 7.4); for (let u = a; u < d; u += 6) { g.fillStyle = r() > 0.5 ? '#63b142' : '#44862d'; g.beginPath(); g.arc(u + r() * 4, y + (r() - 0.5) * 3, 2.6 + r() * 2, 0, TAU); g.fill(); } }
  for (const x of [CAMPO.x1 + 3.6, CAMPO.x0 - 3.6]) { const [, y] = P(x, 0); g.fillStyle = '#35602c'; g.fillRect(0, y - 20, TW, 40); }
  const copa = (x, z, s) => { const [u, v] = P(x, z); for (let i = 0; i < 12; i++) { g.fillStyle = ['#1d4d1c', '#2a6a25', '#1a431b'][i % 3]; g.beginPath(); g.arc(u + Math.cos(i * 2.4) * 17 * s, v + Math.sin(i * 2.4) * 17 * s, 17 * s, 0, TAU); g.fill(); } };
  for (const [x, z, s] of BORDA_ARVORES) copa(x, z, s);
  copa(ARVORE.x, ARVORE.z, 1);
  g.strokeStyle = '#1a1c1f'; g.lineWidth = 2;
  for (const dx of [-0.75, 0, 0.75]) { g.beginPath(); g.moveTo(...P(REDE.x + dx, REDE.postes[0])); g.lineTo(...P(REDE.x + dx, REDE.postes[REDE.postes.length - 1])); g.stroke(); }
  for (const z of REDE.postes) { const [u, v] = P(REDE.x, z); g.fillStyle = '#e3ded0'; g.beginPath(); g.arc(u, v, 8, 0, TAU); g.fill(); g.stroke(); }
  return c;
}

const F = "800 {s}px 'inter-0','inter-1',Segoe UI,Arial";
const fonte = (s) => F.replace('{s}', s);
function pilula(g, x, y, w, h, cor, texto, corT = '#fff', s = 30) {
  g.fillStyle = cor; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
  g.fillStyle = corT; g.font = fonte(s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, x + w / 2, y + h / 2 + 2);
}

function desenharDrone(g, x, y, esc = 1) {
  g.save(); g.translate(x, y); g.scale(esc, esc);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14;
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(-22, -22); g.lineTo(22, 22); g.moveTo(22, -22); g.lineTo(-22, 22); g.stroke();
  for (const [a, b] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(a, b, 17, 0, TAU); g.fill(); g.stroke(); }
  g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill();
  g.restore();
}

export function criarControle(rota) {
  const mapa = fundoMapa();
  const tela = document.createElement('canvas'); tela.width = TW; tela.height = TH;
  const g = tela.getContext('2d');
  const tex = new THREE.CanvasTexture(tela); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const aux = document.createElement('canvas'); aux.width = TW; aux.height = TH; const h = aux.getContext('2d');

  // modo: marcar | rota | voo | pausado | salvo
  function pintar({ modo = 'voo', pinos = 5, obst = true, progresso = 0.5, botoes = true, onda = null, cartao = 1 } = {}) {
    g.drawImage(mapa, 0, 0);
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const trilha = (de, ate) => { g.beginPath(); let ini = true; for (let i = 0; i < rota.pts.length; i++) { const u = rota.comp[i] / rota.total; if (u < de || u > ate) continue; const [x, y] = P(...rota.pts[i]); if (ini) { g.moveTo(x, y); ini = false; } else g.lineTo(x, y); } g.stroke(); };
    if (modo === 'voo' || modo === 'pausado' || modo === 'salvo') {
      h.save(); h.clearRect(0, 0, TW, TH);
      h.beginPath(); BORDA.forEach(([x, z], i) => (i ? h.lineTo(...P(x, z)) : h.moveTo(...P(x, z)))); h.closePath(); h.clip();
      h.strokeStyle = '#2bf070'; h.lineWidth = 2.55 * K; h.lineJoin = 'round';
      for (const p of rota.passadas) { h.beginPath(); let n = 0; for (let i = p.de; i <= p.ate && rota.comp[i] / rota.total <= progresso; i++, n++) { const [x, y] = P(...rota.pts[i]); if (n) h.lineTo(x, y); else h.moveTo(x, y); } if (n > 1) h.stroke(); }
      h.restore(); g.globalAlpha = modo === 'salvo' ? 0.85 : 0.68; g.drawImage(aux, 0, 0); g.globalAlpha = 1;
    }
    // borda
    const cheios = Math.min(BORDA.length, Math.floor(pinos + 0.001)), frac = pinos - cheios, vs = BORDA.slice(0, cheios);
    g.strokeStyle = '#ffc21a'; g.lineWidth = 9; g.beginPath(); vs.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z))));
    if (frac > 0.001 && cheios >= 1 && cheios < BORDA.length) { const a = BORDA[cheios - 1], b = BORDA[cheios]; g.lineTo(...P(a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac)); }
    if (cheios >= BORDA.length) g.closePath(); g.stroke();
    vs.forEach(([x, z], i) => { const [a, b] = P(x, z); g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(a, b, 17, 0, TAU); g.fill(); g.fillStyle = '#231a00'; g.font = fonte(22); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), a, b + 1); });
    if (modo === 'marcar' && cheios >= 1) { const [a, b] = P(...BORDA[cheios - 1]), o = onda ?? 0.45; for (const [r, al] of [[22 + o * 40, 1 - o], [34 + o * 70, (1 - o) * 0.55]]) { g.strokeStyle = `rgba(255,255,255,${al})`; g.lineWidth = 6; g.beginPath(); g.arc(a, b, r, 0, TAU); g.stroke(); } }
    if (obst && modo !== 'marcar') {
      g.fillStyle = 'rgba(255,48,69,.42)'; g.strokeStyle = '#ff3045'; g.lineWidth = 5;
      const [a, b] = P(ARVORE.x, ARVORE.z); g.beginPath(); g.arc(a, b, (ARVORE.r - 0.25) * K, 0, TAU); g.fill(); g.stroke();
      const [c, d] = P(REDE.x - 1.5, REDE.postes[0]), [e, f] = P(REDE.x + 1.5, REDE.postes[REDE.postes.length - 1]); g.beginPath(); g.rect(c, d, e - c, f - d); g.fill(); g.stroke();
    }
    if (modo === 'rota' || modo === 'voo' || modo === 'pausado') {
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3.5; g.setLineDash([12, 10]); trilha(0, 1); g.setLineDash([]);
      g.strokeStyle = '#fff'; g.lineWidth = 5.5; trilha(0, progresso);
      const q = rota.em(modo === 'rota' ? 0 : progresso); desenharDrone(g, ...P(q.x, q.z), 1.05);
    }
    g.restore();
    // barra superior e botões
    g.fillStyle = 'rgba(7,12,10,.9)'; g.fillRect(0, 0, TW, 96);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = fonte(38);
    const titulo = { marcar: 'Marcar borda', rota: 'Rota calculada', voo: 'Aplicando', pausado: 'Voo pausado', salvo: 'Relatório' }[modo];
    g.fillText(titulo, 40, 50);
    g.fillStyle = modo === 'pausado' ? '#ffc21a' : '#2be36a'; g.beginPath(); g.arc(TW - 190, 49, 10, 0, TAU); g.fill(); g.fillStyle = '#cfe9da'; g.font = fonte(30); g.fillText('GPS', TW - 165, 51);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#2be36a'; g.fillRect(TW - 90 + i * 15, 66 - (i + 1) * 9, 10, (i + 1) * 9); }
    const yb = TH - 112;
    if (!botoes) { tex.needsUpdate = true; return; }
    if (modo === 'marcar') pilula(g, TW / 2 - 230, yb, 460, 80, '#ffc21a', cheios ? `Ponto ${cheios} marcado` : 'Toque no primeiro canto', '#231a00', 34);
    if (modo === 'rota') pilula(g, TW / 2 - 200, yb, 400, 80, '#2be36a', 'Iniciar voo', '#04210f', 36);
    if (modo === 'voo') { pilula(g, TW - 360, yb, 320, 84, '#e5202d', '❚❚  PAUSAR', '#fff', 38); pilula(g, 40, yb, 250, 84, 'rgba(7,12,10,.88)', '● AO VIVO', '#2be36a', 32); }
    if (modo === 'pausado') {
      g.fillStyle = 'rgba(4,8,6,.5)'; g.fillRect(0, 96, TW, TH - 96);
      g.fillStyle = 'rgba(255,194,26,.35)'; g.beginPath(); g.roundRect(TW - 378, yb - 18, 356, 120, 60); g.fill(); pilula(g, TW - 360, yb, 320, 84, '#ffc21a', '❚❚  PAUSAR', '#231a00', 38);
      g.fillStyle = '#ffc21a'; for (const x of [TW / 2 - 72, TW / 2 + 22]) { g.beginPath(); g.roundRect(x, 290, 50, 180, 12); g.fill(); }
      g.fillStyle = '#fff'; g.font = fonte(64); g.textAlign = 'center'; g.fillText('PAUSADO', TW / 2, 545);
    }
    if (modo === 'salvo') {
      g.save(); const kc = 0.7 + 0.3 * cartao; g.globalAlpha = Math.min(1, cartao * 1.6); g.translate(TW / 2, TH - 190); g.scale(kc, kc); g.translate(-TW / 2, -(TH - 190));
      g.fillStyle = 'rgba(7,16,11,.93)'; g.beginPath(); g.roundRect(TW / 2 - 330, TH - 330, 660, 280, 34); g.fill();
      g.fillStyle = '#2be36a'; g.beginPath(); g.arc(TW / 2 - 215, TH - 218, 66, 0, TAU); g.fill();
      g.strokeStyle = '#04210f'; g.lineWidth = 18; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(TW / 2 - 248, TH - 218); g.lineTo(TW / 2 - 222, TH - 192); g.lineTo(TW / 2 - 178, TH - 244); g.stroke();
      g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = fonte(60); g.fillText('Mapa salvo', TW / 2 - 110, TH - 240);
      g.fillStyle = '#9fd9b6'; g.font = fonte(34); g.fillText('área aplicada registrada', TW / 2 - 108, TH - 178);
      pilula(g, TW / 2 - 250, TH - 122, 500, 54, '#123522', 'talhão · rota · obstáculos', '#cfe9da', 28);
      g.restore();
    }
    if (modo === 'pausado' && onda !== null) { g.strokeStyle = `rgba(255,194,26,${1 - onda})`; g.lineWidth = 10; g.beginPath(); g.arc(TW - 200, yb + 42, 60 + onda * 190, 0, TAU); g.stroke(); }
    tex.needsUpdate = true;
  }

  // ---------- modelo 3D ----------
  const grupo = new THREE.Group();
  const fis = (o) => new THREE.MeshPhysicalMaterial(o);
  const corpo = fis({ color: '#464e57', roughness: 0.42, metalness: 0.35, clearcoat: 0.5 }), preto = fis({ color: '#101215', roughness: 0.6 }),
    borracha = fis({ color: '#181a1e', roughness: 0.92 }), metal = fis({ color: '#aab2ba', roughness: 0.28, metalness: 0.95 }), laranja = fis({ color: '#ff7a1a', roughness: 0.35, clearcoat: 0.7 }),
    luva = fis({ color: '#66747f', roughness: 0.72, sheen: 0.8, sheenColor: new THREE.Color('#b9cad6') }), luva2 = fis({ color: '#ff7a1a', roughness: 0.7 }), manga = fis({ color: '#1f5e43', roughness: 0.85 });
  const add = (geo, m, x = 0, y = 0, z = 0, pai = grupo) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = false; o.receiveShadow = false; pai.add(o); return o; };
  const LW = 0.7, LH = LW * TH / TW;
  add(new RoundedBoxGeometry(0.88, 0.62, 0.085, 6, 0.04), corpo, 0, -0.04, -0.05);
  add(new RoundedBoxGeometry(LW + 0.045, LH + 0.045, 0.03, 4, 0.014), preto, 0, 0.02, -0.002);
  add(new THREE.PlaneGeometry(LW, LH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0.02, 0.0145);
  for (const s of [1, -1]) {
    add(new RoundedBoxGeometry(0.19, 0.4, 0.12, 6, 0.055), borracha, s * 0.43, -0.17, -0.07);
    add(new THREE.CylinderGeometry(0.058, 0.064, 0.025, 32), preto, s * 0.3, -0.285, -0.005).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 16), metal, s * 0.3, -0.285, 0.03).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 32), borracha, s * 0.3, -0.285, 0.072).rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(0.036, 0.005, 8, 32), laranja, s * 0.3, -0.285, 0.083);
    const ant = add(new RoundedBoxGeometry(0.055, 0.3, 0.032, 4, 0.015), preto, s * 0.3, 0.405, -0.075); ant.rotation.z = -s * 0.22;
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 16), metal, s * 0.265, 0.27, -0.075).rotation.z = Math.PI / 2;
  }
  for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.011, 12, 10), i < 4 ? new THREE.MeshBasicMaterial({ color: '#2be36a' }) : laranja, -0.08 + i * 0.04, -0.285, -0.004);
  add(new RoundedBoxGeometry(0.2, 0.016, 0.008, 2, 0.004), metal, 0, -0.325, -0.008);

  // dedo / polegar: cadeia de segmentos arredondados ao longo de uma curva
  function dedo(pts, r0, r1, m = luva, pai = grupo) {
    const c = new THREE.CatmullRomCurve3(pts), n = 22, d = new THREE.Group(); pai.add(d);
    let ant = c.getPoint(0);
    for (let i = 1; i <= n; i++) {
      const p = c.getPoint(i / n), ra = r0 + (r1 - r0) * ((i - 1) / n), rb = r0 + (r1 - r0) * (i / n), v = p.clone().sub(ant), L = v.length();
      const o = add(new THREE.CylinderGeometry(rb, ra, L, 20, 1, true), m, 0, 0, 0, d); o.position.copy(ant).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
      add(new THREE.SphereGeometry(rb, 20, 14), m, p.x, p.y, p.z, d); ant = p;
    }
    return d;
  }
  const maos = [1, -1].map((s) => {
    const m = new THREE.Group(); grupo.add(m);
    const palma = add(new THREE.SphereGeometry(0.12, 32, 24), luva, s * 0.505, -0.33, -0.09, m); palma.scale.set(0.82, 1.15, 0.7); palma.rotation.z = s * 0.35;
    for (let i = 0; i < 3; i++) dedo([V(s * 0.55, -0.22 - i * 0.075, -0.13), V(s * 0.48, -0.19 - i * 0.08, -0.17), V(s * 0.37, -0.17 - i * 0.085, -0.15)], 0.036, 0.027, luva, m);
    dedo([V(s * 0.56, -0.43, -0.12), V(s * 0.62, -0.62, -0.1), V(s * 0.7, -0.9, -0.02), V(s * 0.82, -1.3, 0.12)], 0.105, 0.14, manga, m);
    const punho = add(new THREE.TorusGeometry(0.098, 0.02, 12, 40), luva2, s * 0.575, -0.47, -0.11, m); punho.rotation.x = Math.PI / 2; punho.rotation.y = -s * 0.25;
    return m;
  });
  const polegares = [1, -1].map((s) => dedo([V(s * 0.52, -0.38, -0.04), V(s * 0.45, -0.395, 0.05), V(s * 0.37, -0.35, 0.105), V(s * 0.31, -0.295, 0.11)], 0.056, 0.033));
  let toque = null;
  // ponto da tela (px do canvas) -> coordenada local do controle
  const naTela = (u, v, z = 0.03) => V((u / TW - 0.5) * LW, 0.02 + (0.5 - v / TH) * LH, z);
  function ajustar({ modo = 'voo', pinos = 5, progresso = 0.5, dedoEm = null, polegarEm = null, toque: tq = null, ...resto } = {}) {
    pintar({ modo, pinos, progresso, ...resto });
    if (tq?.tipo === 'dedo') dedoEm = tq.uv; else if (tq?.tipo === 'polegar') polegarEm = tq.uv;
    const alto = tq?.alto || 0;
    if (toque) { grupo.remove(toque); toque.traverse((o) => o.geometry?.dispose()); toque = null; }
    polegares[0].visible = !polegarEm && !dedoEm;
    if (dedoEm || polegarEm) {
      const [u, v] = dedoEm || polegarEm, a = naTela(u, v, 0.045);
      if (dedoEm) a.add(V(0.05 * alto, -0.07 * alto, 0.1 * alto));
      else a.lerp(V(0.31, -0.295, 0.11), alto);
      if (dedoEm) {
        // mão direita apontando: indicador esticado, três dedos recolhidos, palma e manga
        toque = new THREE.Group(); grupo.add(toque);
        const b = V(a.x + 0.13, a.y - 0.25, 0.17);
        dedo([b, V(a.x + 0.075, a.y - 0.13, 0.115), V(a.x + 0.028, a.y - 0.048, 0.062), a], 0.043, 0.021, luva, toque);
        for (let i = 1; i <= 3; i++) dedo([V(b.x + 0.045 * i, b.y - 0.022 * i, b.z), V(b.x + 0.042 * i - 0.025, b.y + 0.055 - 0.03 * i, b.z - 0.012), V(b.x + 0.042 * i - 0.05, b.y + 0.02 - 0.034 * i, b.z - 0.07)], 0.036, 0.024, luva, toque);
        const palma = add(new THREE.SphereGeometry(0.09, 32, 24), luva, b.x + 0.075, b.y - 0.09, b.z - 0.005, toque); palma.scale.set(1.05, 1.15, 0.62); palma.rotation.z = 0.65;
        dedo([V(b.x + 0.02, b.y - 0.13, b.z), V(b.x - 0.055, b.y - 0.06, b.z + 0.005), V(b.x - 0.065, b.y + 0.01, b.z - 0.025)], 0.042, 0.027, luva, toque);
        dedo([V(b.x + 0.11, b.y - 0.15, b.z), V(b.x + 0.21, b.y - 0.33, b.z + 0.04), V(b.x + 0.37, b.y - 0.66, b.z + 0.1), V(b.x + 0.55, b.y - 1.05, b.z + 0.2)], 0.075, 0.13, manga, toque);
        const punho = add(new THREE.TorusGeometry(0.074, 0.017, 12, 40), luva2, b.x + 0.12, b.y - 0.165, b.z + 0.003, toque); punho.rotation.set(Math.PI / 2, -0.45, 0);
      } else toque = dedo([V(0.52, -0.39, -0.04), V(0.52 - 0.07 * alto, -0.36 - 0.035 * alto, 0.09 - 0.03 * alto), V(a.x + 0.075, a.y - 0.07 * (1 - alto * 0.6), 0.11), a], 0.058, 0.033);
    }
    maos[0].visible = !dedoEm;
  }
  return { grupo, ajustar, tela, tex, naTela, mapa };
}
