// Cenário: talhão de soja (reage ao vento e ao downwash), estrada, vizinhança com casa e represa,
// árvores, morros, cercas, biruta, operador, linhas de marcação. Tudo determinístico.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './materiais.js';
import { makePreset } from '/ferramentas/kit-video-3d/assets/characters/presets.js';
import { playClip } from '/ferramentas/kit-video-3d/assets/animations/animator.js';
import { makeScenery } from '/ferramentas/kit-video-3d/assets/scenery/index.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const TALHAO = { x0: -22, x1: 9, z0: -62, z1: 16 };
export const CASA = { x: 31.5, z: -8 };
export const REPRESA = { x: 31, z: 6 };

function pintarCores(geo, fn) {
  const p = geo.attributes.position, cor = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(c, p.getX(i), p.getY(i), p.getZ(i), i); cor.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  return geo;
}

// folíolo: oval pontudo, dobrado na nervura e arqueado
export function folioloGeo(comp, larg, nu = 6, tom = '#4faa35', nervura = '#9ed65a', borda = '#2f7f26') {
  const pos = [], cor = [], idx = [];
  const A = new THREE.Color(tom), B = new THREE.Color(nervura), C = new THREE.Color(borda), t = new THREE.Color();
  const vs = [-1, -0.55, 0, 0.55, 1];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const w = larg * Math.pow(Math.sin(Math.PI * Math.min(0.985, u * 0.9 + 0.06)), 0.8) * (1 - u * u * u * 0.55) / 2;
    const arco = Math.sin(u * Math.PI * 0.8) * comp * 0.17 - u * u * comp * 0.08;
    for (const v of vs) {
      pos.push(v * w, arco + Math.abs(v) * w * 0.34, u * comp);
      t.copy(A);
      if (v === 0) t.lerp(B, 0.75 * (1 - u * 0.5));
      if (Math.abs(v) === 1) t.lerp(C, 0.55);
      t.multiplyScalar(0.82 + u * 0.3);
      cor.push(t.r, t.g, t.b);
    }
  }
  const n = vs.length;
  for (let i = 0; i < nu; i++) for (let j = 0; j < n - 1; j++) {
    const a = i * n + j, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function pe(seed, detalhe) {
  const r = rng(seed), partes = [];
  const trios = detalhe ? 13 : 9;
  for (let i = 0; i < trios; i++) {
    const k = i / trios;
    const ang = i * 2.39996 + r() * 0.5;
    const alt = 0.1 + k * 0.34 + r() * 0.05;
    const raio = (1 - k * 0.65) * (0.11 + r() * 0.09);
    const base = V(Math.sin(ang) * raio, alt, Math.cos(ang) * raio);
    const comp = (detalhe ? 0.125 : 0.155) + r() * 0.045;
    for (const d of detalhe ? [-1.05, 0, 1.05] : [0]) {
      const f = folioloGeo(comp * (d ? 0.86 : 1), comp * (detalhe ? 0.66 : 0.95), detalhe ? 5 : 3,
        ['#46a032', '#55b238', '#3b9030', '#63ba3c'][Math.floor(r() * 4)]);
      f.rotateZ((r() - 0.5) * 0.5);
      f.rotateX(-0.38 + (1 - k) * 0.25 + (r() - 0.5) * 0.35 + (detalhe ? 0 : -0.1));
      f.rotateY(ang + d + (r() - 0.5) * 0.3);
      f.translate(base.x, base.y, base.z);
      partes.push(f);
    }
    if (detalhe) {
      const haste = new THREE.CylinderGeometry(0.004, 0.007, alt, 4);
      haste.translate(0, alt / 2, 0); haste.deleteAttribute('uv');
      const dir = base.clone().sub(V(0, 0.02, 0));
      haste.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()));
      pintarCores(haste, (c) => c.set('#5b8a2c'));
      const np = haste.toNonIndexed(); np.computeVertexNormals(); partes.push(np);
    }
  }
  return mergeGeometries(partes.map((p) => (p.index ? p.toNonIndexed() : p)));
}

function lavoura(cena) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, metalness: 0, emissive: '#0d2a06', emissiveIntensity: 0.55 });
  const grupos = [];
  const r = rng(5);
  const perto = [1, 2, 3, 4].map((s) => pe(s * 11, true));
  const longe = [1, 2].map((s) => pe(s * 31, false));
  const listas = [...perto, ...longe].map(() => []);
  for (let x = TALHAO.x0; x <= TALHAO.x1 - 0.2; x += 0.58) {
    for (let z = TALHAO.z0; z <= TALHAO.z1; z += 0.0) {
      const prox = z > -17 && x > -13;
      z += prox ? 0.25 : 0.28;
      const p = { x: x + (r() - 0.5) * 0.07, z: z + (r() - 0.5) * 0.08, ry: r() * TAU, s: (0.92 + r() * 0.28) * (prox ? 1 : 1.1), tom: 0.84 + r() * 0.28 };
      listas[prox ? Math.floor(r() * 4) : 4 + Math.floor(r() * 2)].push(p);
    }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  [...perto, ...longe].forEach((geo, k) => {
    const lista = listas[k];
    const im = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach((p, i) => { c.setRGB(p.tom, p.tom * (0.98 + (i % 5) * 0.012), p.tom * 0.94); im.setColorAt(i, c); });
    im.castShadow = k < 4; im.receiveShadow = true; im.frustumCulled = false; cena.add(im);
    grupos.push({ im, lista });
  });
  // vento: inclina os pés; downwash: abre em anel ao redor do drone
  function atualizar(t, { vento = [0.2, 0], sopro = null } = {}) {
    for (const { im, lista } of grupos) {
      lista.forEach((p, i) => {
        const onda = Math.sin(t * 2.2 + p.x * 0.8 + p.z * 0.55);
        let ix = vento[0] * 0.13 + onda * (0.025 + Math.abs(vento[0]) * 0.04);
        let iz = vento[1] * 0.13 + onda * 0.02;
        let achata = 1;
        if (sopro) {
          const dx = p.x - sopro.x, dz = p.z - sopro.z, d = Math.hypot(dx, dz);
          if (d < sopro.raio * 2) {
            const f = sopro.forca * Math.exp(-Math.pow((d - sopro.raio * 0.7) / (sopro.raio * 0.55), 2)) * (0.85 + 0.15 * Math.sin(d * 5 - t * 11));
            ix += (dx / (d + 0.01)) * f * 0.75; iz += (dz / (d + 0.01)) * f * 0.75;
            achata = 1 - Math.max(0, 1 - d / sopro.raio) * sopro.forca * 0.22;
          }
        }
        e.set(iz, p.ry, -ix, 'XZY');
        q.setFromEuler(new THREE.Euler(iz, 0, -ix)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), p.ry));
        m.compose(V(p.x, 0, p.z), q, V(p.s, p.s * achata, p.s));
        im.setMatrixAt(i, m);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  }
  atualizar(0);
  return atualizar;
}

const ruido = (base, claro, escuro, n = 2600, seed = 3, tam = [2, 22]) => (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = tam[0] + r() * r() * (tam[1] - tam[0]);
    g.globalAlpha = 0.16 + r() * 0.3; g.fillStyle = r() > 0.5 ? claro : escuro;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, s, s * (0.5 + r() * 0.5), r() * 3, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
};
function placa(cena, x0, x1, z0, z1, y, tex, cor = '#ffffff', rug = 0.95) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: tex, color: cor, roughness: rug }));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; cena.add(m);
  return m;
}

function chao(cena) {
  placa(cena, -420, 420, -420, 420, -0.03, canvasTex(512, 512, ruido('#6f9c3c', '#8fbb4e', '#527d2c'), { repeat: [60, 60] }));
  const T = TALHAO;
  placa(cena, T.x0 - 1.2, T.x1 + 0.6, T.z0 - 1, T.z1 + 3, 0, canvasTex(512, 512, ruido('#7a4527', '#96592f', '#562d18', 3400, 8, [1, 10]), { repeat: [12, 28] }));
  placa(cena, T.x1 + 0.6, T.x1 + 3.6, -200, 80, 0.006, canvasTex(512, 512, ruido('#b47a4a', '#cf9a66', '#8d5a36', 3000, 12, [1, 9]), { repeat: [1, 60] }));
  placa(cena, -200, 200, T.z0 - 6, T.z0 - 1.5, 0.004, canvasTex(512, 512, ruido('#b0764a', '#cb9764', '#8a5835', 3000, 13, [1, 9]), { repeat: [60, 1] }));
}

function capim(cena) {
  const r = rng(17), partes = [];
  for (let i = 0; i < 7; i++) {
    const f = new THREE.ConeGeometry(0.016, 0.2 + r() * 0.18, 3);
    f.translate(0, 0.14, 0); f.rotateZ((r() - 0.5) * 1.1); f.rotateY(r() * TAU); f.translate((r() - 0.5) * 0.14, 0, (r() - 0.5) * 0.14);
    partes.push(f);
  }
  const geo = mergeGeometries(partes);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#7fb342', roughness: 0.9 }), 2600);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < 2600; i++) {
    let x, z;
    if (i % 3 === 0) { x = TALHAO.x1 + 0.35 + r() * 0.35; z = -60 + r() * 76; }
    else if (i % 3 === 1) { x = TALHAO.x1 + 3.8 + Math.pow(r(), 1.6) * 24; z = -45 + r() * 66; }
    else { x = -45 + r() * 90; z = TALHAO.z0 - 7 - r() * 14; }
    const s = 0.55 + r() * 0.9;
    m.compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s, s, s)); im.setMatrixAt(i, m);
    c.setHSL(0.23 + r() * 0.07, 0.5, 0.34 + r() * 0.2); im.setColorAt(i, c);
  }
  im.receiveShadow = true; cena.add(im);
}

function copaGeo(seed) {
  const r = rng(seed), partes = [];
  const bolas = 11;
  for (let i = 0; i < bolas; i++) {
    const a = i * 2.4, k = i / bolas;
    const rr = (i === 0 ? 1.15 : 0.55 + r() * 0.42);
    let g = new THREE.IcosahedronGeometry(rr, 1);
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
      const n = 1 + 0.16 * Math.sin(x * 7.1 + seed) * Math.sin(y * 6.3 + i) * Math.sin(z * 5.7);
      p.setXYZ(v, x * n, y * n * 0.86, z * n);
    }
    const d = i === 0 ? 0 : 0.95;
    g.translate(Math.cos(a) * d * (0.6 + r() * 0.5), 2.7 + (i === 0 ? 0.2 : (k - 0.4) * 1.7 + r() * 0.3), Math.sin(a) * d * (0.6 + r() * 0.5));
    g.computeVertexNormals();
    const tom = new THREE.Color(['#2f7d2e', '#3b8f33', '#256b2b', '#4a9a35'][Math.floor(r() * 4)]);
    pintarCores(g, (c, x, y) => c.copy(tom).multiplyScalar(0.72 + THREE.MathUtils.clamp((y - 1.4) / 3, 0, 1) * 0.55));
    g.deleteAttribute('uv'); partes.push(g);
  }
  return mergeGeometries(partes);
}
function arvores(cena) {
  const r = rng(23);
  const tronco = new THREE.CylinderGeometry(0.13, 0.24, 2.3, 7); tronco.translate(0, 1.15, 0);
  const galho = new THREE.CylinderGeometry(0.05, 0.1, 1.1, 5); galho.translate(0, 0.55, 0); galho.rotateZ(0.7); galho.translate(0, 1.5, 0);
  const madeira = mergeGeometries([tronco, galho]);
  const copas = [3, 8, 15].map(copaGeo);
  const matC = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
  const matT = new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.95, flatShading: true });
  const pontos = [];
  for (let i = 0; i < 46; i++) pontos.push([-52 + i * 2.35 + (r() - 0.5) * 2, TALHAO.z0 - 9 - r() * 4, 0.85 + r() * 0.6]);
  for (let i = 0; i < 150; i++) pontos.push([-110 + r() * 220, TALHAO.z0 - 18 - r() * 55, 0.9 + r() * 1.0]);
  for (let i = 0; i < 50; i++) pontos.push([TALHAO.x1 + 32 + r() * 40, -55 + r() * 80, 0.8 + r() * 0.8]);
  for (let i = 0; i < 30; i++) pontos.push([TALHAO.x0 - 6 - r() * 25, -60 + r() * 80, 0.8 + r() * 0.8]);
  pontos.push([37, -13, 1.15], [39, -3, 0.9], [24, -22, 1.0], [37.5, 12, 0.85], [27, -17, 0.75]);
  const grupos = [[], [], []];
  pontos.forEach((p, i) => grupos[i % 3].push(p));
  const m = new THREE.Matrix4();
  grupos.forEach((g, k) => {
    const c = new THREE.InstancedMesh(copas[k], matC, g.length), t = new THREE.InstancedMesh(madeira, matT, g.length);
    g.forEach(([x, z, s], i) => {
      m.compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s, s * (0.9 + r() * 0.25), s));
      c.setMatrixAt(i, m); t.setMatrixAt(i, m);
    });
    c.castShadow = t.castShadow = true; c.receiveShadow = true; c.frustumCulled = t.frustumCulled = false; cena.add(c, t);
  });
}

function morros(cena) {
  const matM = (cor) => new THREE.MeshStandardMaterial({ color: cor, flatShading: true, roughness: 1, fog: false });
  for (const [dist, alt, cor, seed] of [[150, 12, '#4c7f34', 2], [230, 22, '#578266', 7], [330, 34, '#6f97b4', 12]]) {
    const g = new THREE.PlaneGeometry(900, 60, 90, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), v = (p.getY(i) + 30) / 60;
      const n = 0.55 + 0.25 * Math.sin(x * 0.021 + seed) + 0.14 * Math.sin(x * 0.057 + seed * 2) + 0.07 * Math.sin(x * 0.13 + seed);
      const h = Math.sin(v * Math.PI * 0.62) * alt * n * 1.3;
      p.setXYZ(i, x + Math.sin(i * 7.7) * 2.5, h - 0.5 + (v > 0.05 ? Math.sin(i * 3.3) * alt * 0.03 : 0), -v * 40);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, matM(cor)); m.position.z = -dist; cena.add(m);
  }
}

function cerca(cena, de, ate, passo = 2.4) {
  const mat = new THREE.MeshStandardMaterial({ color: '#8a5f3c', roughness: 0.95 });
  const a = V(...de), b = V(...ate), L = a.distanceTo(b), n = Math.floor(L / passo);
  const poste = new THREE.CylinderGeometry(0.05, 0.065, 0.95, 7);
  for (let i = 0; i <= n; i++) {
    const m = new THREE.Mesh(poste, mat); m.position.copy(a.clone().lerp(b, i / n)).y = 0.47; m.castShadow = true; cena.add(m);
  }
  for (const y of [0.45, 0.75]) {
    const fio = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, L, 5), new THREE.MeshStandardMaterial({ color: '#9a9fa5', metalness: 0.7, roughness: 0.4 }));
    fio.position.copy(a.clone().add(b).multiplyScalar(0.5)).y = y; fio.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); cena.add(fio);
  }
}

function represa(cena, x, z, rx, rz) {
  const forma = (k, y, mat) => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * TAU, w = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5);
      const px = Math.cos(a) * rx * k * w, py = Math.sin(a) * rz * k * w;
      if (i) s.lineTo(px, py); else s.moveTo(px, py);
    }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; cena.add(m);
  };
  forma(1.2, 0.012, new THREE.MeshStandardMaterial({ color: '#c9a56b', roughness: 1 }));
  const ondas = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8080ff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      g.strokeStyle = i % 2 ? 'rgba(150,170,255,0.55)' : 'rgba(104,90,255,0.55)'; g.lineWidth = 3;
      g.beginPath(); g.ellipse((i * 97) % w, (i * 61) % h, 14 + (i % 7) * 3, 3, 0, 0, Math.PI); g.stroke();
    }
  }, { srgb: false, repeat: [0.35, 0.35] });
  forma(1, 0.025, new THREE.MeshPhysicalMaterial({ color: '#1f86b8', roughness: 0.07, metalness: 0.15, clearcoat: 1, normalMap: ondas, normalScale: new THREE.Vector2(0.35, 0.35) }));
}

function biruta() {
  const g = new THREE.Group();
  const aco = new THREE.MeshStandardMaterial({ color: '#c3c9cf', metalness: 0.8, roughness: 0.35 });
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 3.4, 16), aco); poste.position.y = 1.7; poste.castShadow = true; g.add(poste);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.12, 20), aco); base.position.y = 0.06; g.add(base);
  const giro = new THREE.Group(); giro.position.y = 3.38; g.add(giro);
  const segs = [];
  let pai = giro;
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.017, 10, 40), aco); aro.rotation.y = Math.PI / 2; aro.position.x = 0.16; giro.add(aro);
  for (let i = 0; i < 5; i++) {
    const j = new THREE.Group(); j.position.x = i ? 0.27 : 0.16; pai.add(j);
    const geo = new THREE.CylinderGeometry(0.27 - (i + 1) * 0.032, 0.27 - i * 0.032, 0.28, 24, 3, true);
    const p = geo.attributes.position;
    for (let v = 0; v < p.count; v++) { const a = Math.atan2(p.getZ(v), p.getX(v)); const k = 1 + 0.035 * Math.sin(a * 8 + i); p.setX(v, p.getX(v) * k); p.setZ(v, p.getZ(v) * k); }
    geo.computeVertexNormals(); geo.rotateZ(-Math.PI / 2); geo.translate(0.14, 0, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: i % 2 ? '#f4f4f2' : '#ff6a13', side: THREE.DoubleSide, roughness: 0.7 }));
    m.castShadow = true; j.add(m); segs.push(j); pai = j;
  }
  // forca: 0 = caída, 1 = esticada; direcao: graus (0 = +X)
  g.userData.atualizar = (t, forca = 0.5, direcao = 0) => {
    giro.rotation.y = -THREE.MathUtils.degToRad(direcao) + Math.sin(t * 3.1) * 0.05 * forca;
    segs.forEach((s, i) => { s.rotation.z = (i === 0 ? -(1 - forca) * 0.85 : -(1 - forca) * 0.2) + Math.sin(t * (6 + forca * 6) - i * 1.1) * 0.055 * (0.3 + forca); s.rotation.y = Math.sin(t * 5.3 - i * 0.9) * 0.05 * forca; });
  };
  return g;
}

function agronomo() {
  const p = makePreset('engenheiro', {
    top: { color: '#d9e6ee', sleeves: 'long' }, bottom: { color: '#6a5a3e', type: 'pants' }, shoes: '#3a2a1e',
    hat: { type: 'cap', color: '#1f6b45' },
  });
  p.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return p;
}

function operador() {
  const p = makePreset('construtor', {
    top: { color: '#16794a', stripe: '#d8f64b', sleeves: 'long' }, bottom: { color: '#2f3a48', type: 'pants' }, shoes: '#3a2a1e',
    hat: { type: 'cap', color: '#f2f2ee' }, face: { mustache: false },
  });
  const controle = new THREE.Group();
  const m = (g, cor, x, y, z, rx = 0, extra = {}) => {
    const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.4, ...extra })); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; controle.add(o); return o;
  };
  m(new RoundedBoxGeometry(0.4, 0.055, 0.24, 3, 0.024), '#2b3036', 0, 0, 0);
  m(new THREE.BoxGeometry(0.22, 0.012, 0.15), '#0a1830', 0, 0.035, -0.005, 0, { emissive: '#1c6fd0', emissiveIntensity: 0.9 });
  for (const l of [1, -1]) {
    m(new THREE.CylinderGeometry(0.015, 0.02, 0.05, 12), '#111317', l * 0.15, 0.05, 0.01);
    m(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 10), '#16181c', l * 0.14, 0.075, 0.17, 0.75);
  }
  p.root.add(controle);
  p.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { boneco: p, controle };
}

// faixa luminosa que segue uma linha de pontos [x,z] (bordas de talhão, rotas, distâncias)
export function faixa(pts, { y = 0.62, larg = 0.16, cor = '#ffc21a', tracejado = 0 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false, transparent: true });
  const pecas = [];
  let andado = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = V(pts[i][0], y, pts[i][1]), b = V(pts[i + 1][0], y, pts[i + 1][1]);
    const L = a.distanceTo(b), dir = b.clone().sub(a).normalize();
    const n = tracejado ? Math.max(1, Math.floor(L / (tracejado * 1.7))) : 1;
    for (let k = 0; k < n; k++) {
      const c = tracejado ? tracejado : L;
      const m = new THREE.Mesh(new RoundedBoxGeometry(larg, 0.035, c + (tracejado ? 0 : larg), 2, 0.016), mat);
      m.position.copy(a).addScaledVector(dir, tracejado ? (k + 0.5) * (L / n) : L / 2);
      m.quaternion.setFromUnitVectors(V(0, 0, 1), dir); m.userData.noAO = true; g.add(m);
      pecas.push({ m, ini: andado + (tracejado ? k * (L / n) : 0), comp: c, a: a.clone(), dir: dir.clone() });
    }
    andado += L;
  }
  // progresso 0..1 desenha a linha; apaga 0..1 some; brilho pisca
  g.userData.ajustar = (progresso, apaga, brilho) => {
    const ate = progresso * andado;
    for (const q of pecas) {
      const f = THREE.MathUtils.clamp((ate - q.ini) / q.comp, 0, 1);
      q.m.visible = f > 0.001;
      if (!tracejado) { q.m.scale.z = Math.max(0.001, f); q.m.position.copy(q.a).addScaledVector(q.dir, q.comp * f / 2); }
    }
    mat.opacity = (1 - apaga) * brilho; g.visible = mat.opacity > 0.01;
  };
  return g;
}

export function criarMundo(cena) {
  const g = new THREE.Group(); g.name = 'mundo'; cena.add(g);
  chao(g);
  const atualizarLavoura = lavoura(g);
  capim(g); arvores(g); morros(g);
  cerca(g, [TALHAO.x1 + 4.1, 0, -58], [TALHAO.x1 + 4.1, 0, 18]);
  // vizinhança a ~20 m da borda do talhão (x = 9)
  const casa = makeScenery('casa_simples', { wall: '#f4ead2', roof: '#c8522f' });
  casa.position.set(CASA.x, 0, CASA.z); casa.rotation.y = -0.65; g.add(casa);
  represa(g, REPRESA.x, REPRESA.z, 4.8, 3.6);
  const bir = biruta(); g.add(bir);
  const op = operador(); g.add(op.boneco.root);
  const agro = agronomo(); g.add(agro.root);
  function atualizar(t, o = {}) {
    atualizarLavoura(t, o);
    const b = o.biruta;
    bir.visible = !!b;
    if (b) { bir.position.set(...b.pos); bir.userData.atualizar(t, b.forca, b.direcao || 0); }
    op.boneco.root.visible = !!o.operador;
    if (o.operador) {
      playClip(op.boneco, 'carry', o.tBoneco ?? t, { params: { walking: 0 } });
      op.boneco.root.position.set(...o.operador.pos); op.boneco.root.rotation.y = o.operador.giro || 0;
      op.controle.position.set(0, 1.06, 0.44); op.controle.rotation.x = -0.35;
    }
    agro.root.visible = !!o.agronomo;
    if (o.agronomo) {
      playClip(agro, 'talk', o.tBoneco ?? t, { expression: 'happy' });
      agro.root.position.set(...o.agronomo.pos); agro.root.rotation.y = o.agronomo.giro || 0;
    }
  }
  return { grupo: g, atualizar };
}
