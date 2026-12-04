// Cenas macro: folha de soja de perto, gota que se divide em 8, cobertura e evaporação.
import * as THREE from 'three';
import { canvasTex, rng } from './materiais.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

const meiaLargura = (u) => Math.pow(Math.sin(Math.PI * Math.min(0.995, u * 0.93 + 0.045)), 0.72) * (1 - u * u * u * 0.5) * 0.5;
// superfície da folha: u (0..1) ao longo da nervura, v (-1..1) de lado a lado
function ponto(u, v, comp, larg) {
  const w = meiaLargura(u) * larg;
  return V(v * w, Math.sin(u * Math.PI * 0.85) * comp * 0.07 + v * v * w * 0.22 + Math.sin(v * 7 + u * 4) * 0.006 * comp - Math.exp(-v * v * 160) * 0.012 * comp, (u - 0.5) * comp);
}
function texturaFolha(relevo) {
  return canvasTex(1024, 1536, (g, w, h) => {
    const r = rng(41);
    if (relevo) { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); }
    else {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3f9128'); gr.addColorStop(0.5, '#55ab31'); gr.addColorStop(1, '#357f24');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) { g.globalAlpha = 0.12; g.fillStyle = r() > 0.5 ? '#7cc646' : '#256b1b'; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 9, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    const risco = (pts, larg, cor, a) => { g.globalAlpha = a; g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = 'round'; g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.stroke(); g.globalAlpha = 1; };
    const clara = relevo ? '#d8d8d8' : '#b4e07a';
    risco([[w / 2, h], [w / 2 + 6, h * 0.5], [w / 2, 0]], 22, clara, 0.9);
    for (let i = 0; i < 9; i++) for (const l of [1, -1]) {
      const y = h * (0.9 - i * 0.095) - (l > 0 ? 24 : 0);
      risco([[w / 2, y], [w / 2 + l * w * 0.22, y - h * 0.03], [w / 2 + l * w * 0.48, y - h * 0.13]], 9 - i * 0.55, clara, 0.72);
      for (let k = 1; k < 5; k++) {
        const bx = w / 2 + l * w * 0.095 * k, by = y - h * 0.024 * k;
        risco([[bx, by], [bx + l * 22, by - 42], [bx + l * 70, by - 62]], 2.6, clara, 0.45);
        risco([[bx, by], [bx + l * 40, by + 8], [bx + l * 72, by + 30]], 2.2, clara, 0.35);
      }
    }
  }, { srgb: !relevo });
}

function criarFolha(comp = 4.2, larg = 3.0) {
  const nu = 90, nv = 48, pos = [], uv = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = (j / nv) * 2 - 1, p = ponto(u, v, comp, larg);
    pos.push(p.x, p.y, p.z); uv.push((v * meiaLargura(u)) + 0.5, 1 - u);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, c = a + nv + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: texturaFolha(false), bumpMap: texturaFolha(true), bumpScale: 2.2, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45, side: THREE.DoubleSide, emissive: '#102e06', emissiveIntensity: 0.5 }));
  m.receiveShadow = true; m.castShadow = true;
  m.userData.ponto = (u, v) => ponto(u, v, comp, larg);
  return m;
}

const agua = () => new THREE.MeshPhysicalMaterial({
  color: '#ffffff', roughness: 0.015, metalness: 0, transmission: 1, ior: 1.34, thickness: 0.55,
  attenuationColor: new THREE.Color('#8fdcff'), attenuationDistance: 0.9, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.4,
});

function fundoDesfocado() {
  const tex = canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(77);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfe0ee'); gr.addColorStop(0.34, '#cfe2b4'); gr.addColorStop(0.55, '#5f9a3a'); gr.addColorStop(1, '#20461a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.filter = 'blur(13px)';
    for (let i = 0; i < 520; i++) {
      const y = h * (0.28 + r() * 0.75), s = 12 + r() * 46 * (y / h);
      g.globalAlpha = 0.35 + r() * 0.5; g.fillStyle = ['#4f9a2f', '#78bd45', '#2f6a22', '#9ad65c', '#245219'][Math.floor(r() * 5)];
      g.beginPath(); g.ellipse(r() * w, y, s, s * 0.55, r() * 3, 0, TAU); g.fill();
    }
    g.filter = 'blur(5px)';
    for (let i = 0; i < 60; i++) { g.globalAlpha = 0.08 + r() * 0.22; g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(r() * w, h * r() * 0.8, 6 + r() * 26, 0, TAU); g.fill(); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }));
  m.userData.noAO = true;
  return m;
}

export function criarMacro(cena) {
  const g = new THREE.Group(); g.name = 'macro'; cena.add(g);
  const fundo = fundoDesfocado(); g.add(fundo);
  const matAgua = agua();
  const esfera = new THREE.SphereGeometry(1, 64, 48);
  const calota = new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI * 0.56);

  // --- A: uma gota -> oito gotas com metade do diâmetro (mesmo volume)
  const divide = new THREE.Group(); g.add(divide);
  const grande = new THREE.Mesh(esfera, matAgua); divide.add(grande);
  const oito = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(esfera, matAgua); divide.add(m); return m; });
  const folhaA = criarFolha(); folhaA.position.set(0.3, -2.55, -1.1); folhaA.rotation.set(0.35, -0.55, 0.06); divide.add(folhaA);

  // --- B: cobertura (mesma calda): N gotas grossas x 8N gotas finas
  const cobre = new THREE.Group(); g.add(cobre);
  const manchas = (folha, n, raio, seed) => {
    const r = rng(seed), usados = [];
    let tent = 0;
    while (usados.length < n && tent++ < 60000) {
      const u = 0.1 + r() * 0.78, v = (r() - 0.5) * 1.7, p = folha.userData.ponto(u, v);
      if (usados.some((q) => q.distanceTo(p) < raio * 2.15)) continue;
      usados.push(p);
      const grupo = new THREE.Group(); folha.add(grupo); (folha.userData.gotas ||= []).push(grupo);
      const d = new THREE.Mesh(calota, matAgua); d.position.copy(p).add(V(0, raio * 0.04, 0)); d.scale.set(raio, raio * 0.72, raio); grupo.add(d); grupo.userData.centro = d.position.clone();
      const brilho = new THREE.Mesh(new THREE.SphereGeometry(raio * 0.13, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); brilho.position.copy(d.position).add(V(-raio * 0.3, raio * 0.62, -raio * 0.1)); grupo.add(brilho);
    }
  };
  const fFina = criarFolha(3.0, 2.15); manchas(fFina, 112, 0.062, 5); fFina.position.set(0, 1.35, 0); fFina.rotation.set(1.02, 0, 0.62); cobre.add(fFina);
  const fGrossa = criarFolha(3.0, 2.15); manchas(fGrossa, 14, 0.124, 9); fGrossa.position.set(0, -1.55, 0); fGrossa.rotation.set(1.02, 0, -0.62); cobre.add(fGrossa);

  // --- C: evaporação sob calor
  const evapora = new THREE.Group(); g.add(evapora);
  const folhaC = criarFolha(); folhaC.position.set(-0.15, -2.1, -0.3); folhaC.rotation.set(0.42, 0.5, -0.1); evapora.add(folhaC);
  const alturas = [[-0.55, 1.72, 0.34], [0.48, 1.05, 0.27], [-0.35, 0.42, 0.19], [0.42, -0.3, 0.11], [-0.08, -0.82, 0.055]];
  const gotasC = alturas.map(([x, y, s]) => { const m = new THREE.Mesh(esfera, matAgua); m.position.set(x, y, 0.2); m.scale.setScalar(s); evapora.add(m); return m; });
  const vapor = new THREE.Group(); evapora.add(vapor);
  const matVapor = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false });
  alturas.forEach(([x, y, s], k) => {
    if (k === 0) return;
    for (let j = 0; j < 3; j++) {
      const pts = [];
      for (let i = 0; i <= 20; i++) pts.push(V(x + (j - 1) * s * 0.7 + Math.sin(i * 0.55 + j * 2 + k) * 0.07 * (i / 20), y + s * 0.9 + (i / 20) * (0.35 + k * 0.09), 0.2));
      const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 6, false), matVapor); t.userData.noAO = true; vapor.add(t);
    }
  });

  const sm = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
  const L8 = [[-0.72, 0.36], [0, 0.4], [0.72, 0.36], [-0.37, -0.3], [0.37, -0.3], [-0.72, -0.96], [0, -0.92], [0.72, -0.96]];
  const L4 = [[-0.52, 0.5], [0.52, 0.5], [-0.52, -0.55], [0.52, -0.55]];
  const L2 = [[-0.6, 0.15], [0.6, 0.15]];
  const filhoDe4 = [0, 0, 1, 0, 1, 2, 2, 3];   // de qual das 4 gotas cada uma das 8 nasce
  function atualizar(t, modo, p = {}) {
    divide.visible = modo === 'divide'; cobre.visible = modo === 'cobre'; evapora.visible = modo === 'evapora';
    fundo.position.set(0, 0, -11);
    if (modo === 'divide') {
      const e = p.divide || { chega: 1, a: 1, b: 1, c: 1 };
      const R = 0.62;
      const onda = (i) => Math.sin(t * 2.1 + i * 1.7) * 0.03;
      // quantas gotas e onde estão, conforme o estágio; o volume total se conserva
      let lista;
      if (e.c > 0) lista = L8.map((q, i) => ({ de: L4[filhoDe4[i]], para: q, k: e.c, r0: R * Math.cbrt(1 / 4), r1: R / 2 }));
      else if (e.b > 0) lista = L4.map((q, i) => ({ de: L2[i % 2], para: q, k: e.b, r0: R * Math.cbrt(1 / 2), r1: R * Math.cbrt(1 / 4) }));
      else if (e.a > 0) lista = L2.map((q) => ({ de: [0, 1.45], para: q, k: e.a, r0: R, r1: R * Math.cbrt(1 / 2) }));
      else { const y = 1.45 + (1 - e.chega) * 3.2; lista = [{ de: [0, y], para: [0, y], k: 1, r0: R, r1: R }]; }
      grande.visible = false;
      oito.forEach((m, i) => {
        const q = lista[i]; m.visible = !!q; if (!q) return;
        const k = sm(q.k), salto = 1 + Math.sin(Math.min(1, q.k) * Math.PI) * 0.14;
        const r = q.r0 + (q.r1 - q.r0) * k;
        m.position.set(q.de[0] + (q.para[0] - q.de[0]) * k, q.de[1] + (q.para[1] - q.de[1]) * k + onda(i), (i % 3) * 0.08 * k);
        m.scale.set(r * (2 - salto), r * salto * (1 + Math.sin(t * 5 + i) * 0.012), r);
      });
    }
    if (modo === 'cobre') {
      const c = p.cobre || { fina: 1, grossa: 1 };
      for (const [folha, k] of [[fFina, c.fina], [fGrossa, c.grossa]]) {
        const l = folha.userData.gotas;
        l.forEach((gr, i) => { const s = sm(k * 1.5 - (i / l.length) * 0.5); const q = gr.userData.centro; gr.visible = s > 0.01; gr.scale.setScalar(Math.max(0.001, s)); gr.position.copy(q).multiplyScalar(1 - s); });
      }
    }
    if (modo === 'evapora') {
      const e = p.evapora || null;
      gotasC.forEach((m, i) => {
        const [x, y, s] = alturas[i];
        if (!e) { m.position.set(x, y, 0.2); m.scale.setScalar(s); m.visible = true; return; }
        // cada gota desce e encolhe; em "evaporar" o encolhimento acelera e nenhuma chega à folha
        const antes = sm(e.t / e.fim), depois = sm((e.t - e.some) / Math.max(0.5, e.fim - e.some));
        const escala = Math.max(0, 1 - antes * 0.18 - depois * (0.3 + i * 0.2));
        m.visible = escala > 0.04;
        m.position.set(x + Math.sin(e.t * 1.6 + i) * 0.04, y - e.t * (i < 2 ? 0.16 : 0.12), 0.2);
        m.scale.set(s * escala, s * escala * (1 + Math.sin(e.t * 7 + i) * 0.02), s * escala);
      });
      matVapor.opacity = e ? 0.34 * sm((e.t - e.some * 0.35) / 0.8) : 0.3;
      vapor.position.y = e ? -e.t * 0.11 + Math.sin(e.t * 3) * 0.04 : 0;
    }
  }
  return { grupo: g, atualizar };
}
