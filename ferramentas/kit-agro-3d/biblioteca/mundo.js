// Talhão de soja, obstáculos (árvore dentro do talhão, árvores de borda, postes e cabos), estradas,
// mata, morros e o piloto visto de costas. Base de vegetação reaproveitada de ../gota_vento/3d/mundo.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './materiais.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

export const CAMPO = { x0: -16, x1: 16, z0: -52, z1: 10 };
// borda marcada pelo piloto (x, z)
export const BORDA = [[-11, 4], [11, 4], [11, -30], [6.5, -44], [-11, -44]];
export const ARVORE = { x: 3.6, z: -20, r: 2.6 };           // árvore dentro do talhão (r = área de exclusão)
export const REDE = { x: 13.4, postes: [10.5, -4, -18.5, -33, -47.5], alt: 5.2 };
export const BORDA_ARVORES = [[-13.8, -9, 1.0], [-14.4, -27, 1.15], [-13.6, -39, 0.85]];

function pintar(geo, fn) {
  const p = geo.attributes.position, cor = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(c, p.getX(i), p.getY(i), p.getZ(i), i); cor.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  return geo;
}
function foliolo(comp, larg, nu, tom) {
  const pos = [], cor = [], idx = [];
  const A = new THREE.Color(tom), B = new THREE.Color('#9ed65a'), C = new THREE.Color('#2f7f26'), t = new THREE.Color();
  const vs = [-1, -0.55, 0, 0.55, 1];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const w = larg * Math.pow(Math.sin(Math.PI * Math.min(0.985, u * 0.9 + 0.06)), 0.8) * (1 - u * u * u * 0.55) / 2;
    const arco = Math.sin(u * Math.PI * 0.8) * comp * 0.17 - u * u * comp * 0.08;
    for (const v of vs) {
      pos.push(v * w, arco + Math.abs(v) * w * 0.34, u * comp);
      t.copy(A); if (v === 0) t.lerp(B, 0.75 * (1 - u * 0.5)); if (Math.abs(v) === 1) t.lerp(C, 0.55);
      t.multiplyScalar(0.82 + u * 0.3); cor.push(t.r, t.g, t.b);
    }
  }
  const n = vs.length;
  for (let i = 0; i < nu; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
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
    const k = i / trios, ang = i * 2.39996 + r() * 0.5, alt = 0.1 + k * 0.34 + r() * 0.05, raio = (1 - k * 0.65) * (0.11 + r() * 0.09);
    const base = V(Math.sin(ang) * raio, alt, Math.cos(ang) * raio);
    const comp = (detalhe ? 0.125 : 0.16) + r() * 0.045;
    for (const d of detalhe ? [-1.05, 0, 1.05] : [0]) {
      const f = foliolo(comp * (d ? 0.86 : 1), comp * (detalhe ? 0.66 : 0.98), detalhe ? 5 : 3, ['#46a032', '#55b238', '#3b9030', '#63ba3c'][Math.floor(r() * 4)]);
      f.rotateZ((r() - 0.5) * 0.5); f.rotateX(-0.38 + (1 - k) * 0.25 + (r() - 0.5) * 0.35 + (detalhe ? 0 : -0.1)); f.rotateY(ang + d + (r() - 0.5) * 0.3);
      f.translate(base.x, base.y, base.z); partes.push(f);
    }
  }
  return mergeGeometries(partes.map((p) => (p.index ? p.toNonIndexed() : p)));
}
function lavoura(cena) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, emissive: '#0d2a06', emissiveIntensity: 0.55 });
  const r = rng(5), perto = [1, 2, 3, 4].map((s) => pe(s * 11, true)), longe = [1, 2].map((s) => pe(s * 31, false));
  const listas = [...perto, ...longe].map(() => []);
  for (let x = CAMPO.x0; x <= CAMPO.x1; x += 0.6) {
    for (let z = CAMPO.z0; z <= CAMPO.z1;) {
      const prox = z > -9 && Math.abs(x) < 11;
      z += prox ? 0.25 : 0.29;
      if (Math.hypot(x - ARVORE.x, z - ARVORE.z) < 1.0 || Math.abs(x - REDE.x) < 0.35) continue;
      listas[prox ? Math.floor(r() * 4) : 4 + Math.floor(r() * 2)].push({ x: x + (r() - 0.5) * 0.07, z: z + (r() - 0.5) * 0.08, ry: r() * TAU, s: (0.92 + r() * 0.28) * (prox ? 1 : 1.12), tom: 0.84 + r() * 0.28 });
    }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), eixo = V(0, 1, 0);
  const grupos = [...perto, ...longe].map((geo, k) => {
    const lista = listas[k], im = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach((p, i) => { c.setRGB(p.tom, p.tom * (0.98 + (i % 5) * 0.012), p.tom * 0.94); im.setColorAt(i, c); });
    im.castShadow = k < 4; im.receiveShadow = true; im.frustumCulled = false; cena.add(im);
    return { im, lista };
  });
  return (t, { vento = [0.2, 0], sopro = null } = {}) => {
    for (const { im, lista } of grupos) {
      lista.forEach((p, i) => {
        const onda = Math.sin(t * 2.2 + p.x * 0.8 + p.z * 0.55);
        let ix = vento[0] * 0.13 + onda * (0.025 + Math.abs(vento[0]) * 0.04), iz = vento[1] * 0.13 + onda * 0.02, achata = 1;
        if (sopro) {
          const dx = p.x - sopro.x, dz = p.z - sopro.z, d = Math.hypot(dx, dz);
          if (d < sopro.raio * 2) {
            const f = sopro.forca * Math.exp(-Math.pow((d - sopro.raio * 0.7) / (sopro.raio * 0.55), 2)) * (0.85 + 0.15 * Math.sin(d * 5 - t * 11));
            ix += (dx / (d + 0.01)) * f * 0.75; iz += (dz / (d + 0.01)) * f * 0.75; achata = 1 - Math.max(0, 1 - d / sopro.raio) * sopro.forca * 0.22;
          }
        }
        q.setFromEuler(new THREE.Euler(iz, 0, -ix)).multiply(new THREE.Quaternion().setFromAxisAngle(eixo, p.ry));
        m.compose(V(p.x, 0, p.z), q, V(p.s, p.s * achata, p.s)); im.setMatrixAt(i, m);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  };
}

const ruido = (base, claro, escuro, n = 2600, seed = 3, tam = [2, 22]) => (g, w, h) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = tam[0] + r() * r() * (tam[1] - tam[0]);
    g.globalAlpha = 0.16 + r() * 0.3; g.fillStyle = r() > 0.5 ? claro : escuro;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, s, s * (0.5 + r() * 0.5), r() * 3, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
};
function placa(cena, x0, x1, z0, z1, y, tex) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; cena.add(m); return m;
}
function chao(cena) {
  placa(cena, -420, 420, -420, 420, -0.03, canvasTex(512, 512, ruido('#6f9c3c', '#8fbb4e', '#527d2c'), { repeat: [60, 60] }));
  const C = CAMPO;
  placa(cena, C.x0 - 1.2, C.x1 + 1.2, C.z0 - 1.2, C.z1 + 1.4, 0, canvasTex(512, 512, ruido('#7a4527', '#96592f', '#562d18', 3400, 8, [1, 10]), { repeat: [12, 24] }));
  const estrada = (seed, rep) => canvasTex(512, 512, ruido('#b47a4a', '#cf9a66', '#8d5a36', 3000, seed, [1, 9]), { repeat: rep });
  placa(cena, -200, 200, C.z1 + 1.8, C.z1 + 5.4, 0.006, estrada(12, [60, 1]));
  placa(cena, -200, 200, C.z0 - 5.4, C.z0 - 2, 0.006, estrada(13, [60, 1]));
}
function capim(cena) {
  const r = rng(17), partes = [];
  for (let i = 0; i < 7; i++) { const f = new THREE.ConeGeometry(0.016, 0.2 + r() * 0.18, 3); f.translate(0, 0.14, 0); f.rotateZ((r() - 0.5) * 1.1); f.rotateY(r() * TAU); f.translate((r() - 0.5) * 0.14, 0, (r() - 0.5) * 0.14); partes.push(f); }
  const N = 3600, im = new THREE.InstancedMesh(mergeGeometries(partes), new THREE.MeshStandardMaterial({ color: '#7fb342', roughness: 0.9 }), N);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    let x, z;
    if (i % 4 === 0) { x = -40 + r() * 80; z = CAMPO.z1 + 1.3 + r() * 0.5; }
    else if (i % 4 === 1) { x = -40 + r() * 80; z = CAMPO.z1 + 5.5 + Math.pow(r(), 1.5) * 12; }
    else if (i % 4 === 2) { x = (r() > 0.5 ? 1 : -1) * (17.6 + Math.pow(r(), 1.6) * 16); z = CAMPO.z0 + r() * 62; }
    else { x = -45 + r() * 90; z = CAMPO.z0 - 6 - r() * 9; }
    const s = 0.55 + r() * 0.9;
    m.compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s, s, s)); im.setMatrixAt(i, m);
    c.setHSL(0.23 + r() * 0.07, 0.5, 0.34 + r() * 0.2); im.setColorAt(i, c);
  }
  im.receiveShadow = true; cena.add(im);
}
function copaGeo(seed) {
  const r = rng(seed), partes = [];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, k = i / 13, rr = i === 0 ? 1.15 : 0.55 + r() * 0.42;
    const g = new THREE.IcosahedronGeometry(rr, 2), p = g.attributes.position;
    for (let v = 0; v < p.count; v++) { const x = p.getX(v), y = p.getY(v), z = p.getZ(v); const n = 1 + 0.2 * Math.sin(x * 7.1 + seed) * Math.sin(y * 6.3 + i) * Math.sin(z * 5.7); p.setXYZ(v, x * n, y * n * 0.86, z * n); }
    const d = i === 0 ? 0 : 0.95;
    g.translate(Math.cos(a) * d * (0.6 + r() * 0.5), 2.7 + (i === 0 ? 0.2 : (k - 0.4) * 1.7 + r() * 0.3), Math.sin(a) * d * (0.6 + r() * 0.5));
    g.computeVertexNormals();
    const tom = new THREE.Color(['#2f7d2e', '#3b8f33', '#256b2b', '#4a9a35'][Math.floor(r() * 4)]);
    pintar(g, (c, x, y) => c.copy(tom).multiplyScalar(0.72 + THREE.MathUtils.clamp((y - 1.4) / 3, 0, 1) * 0.55));
    g.deleteAttribute('uv'); partes.push(g);
  }
  return mergeGeometries(partes.map((p) => (p.index ? p.toNonIndexed() : p)));
}
function arvores(cena) {
  const r = rng(23);
  const tronco = new THREE.CylinderGeometry(0.13, 0.24, 2.3, 9); tronco.translate(0, 1.15, 0);
  const galho = new THREE.CylinderGeometry(0.05, 0.1, 1.1, 6); galho.translate(0, 0.55, 0); galho.rotateZ(0.7); galho.translate(0, 1.5, 0);
  const madeira = mergeGeometries([tronco, galho]);
  const copas = [3, 8, 15].map(copaGeo);
  const matC = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
  const matT = new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.95, flatShading: true });
  const pontos = [];
  for (let i = 0; i < 46; i++) pontos.push([-52 + i * 2.35 + (r() - 0.5) * 2, CAMPO.z0 - 9 - r() * 4, 0.85 + r() * 0.6]);
  for (let i = 0; i < 190; i++) pontos.push([-110 + r() * 220, CAMPO.z0 - 17 - r() * 55, 0.9 + r()]);
  for (let i = 0; i < 60; i++) pontos.push([CAMPO.x1 + 9 + r() * 40, -60 + r() * 76, 0.75 + r() * 0.8]);
  for (let i = 0; i < 60; i++) pontos.push([CAMPO.x0 - 5 - r() * 36, -60 + r() * 76, 0.75 + r() * 0.8]);
  for (const [x, z, s] of BORDA_ARVORES) pontos.push([x, z, s]);
  pontos.push([ARVORE.x, ARVORE.z, 1.05]);
  const grupos = [[], [], []]; pontos.forEach((p, i) => grupos[i % 3].push(p));
  const m = new THREE.Matrix4();
  grupos.forEach((g, k) => {
    const c = new THREE.InstancedMesh(copas[k], matC, g.length), t = new THREE.InstancedMesh(madeira, matT, g.length);
    g.forEach(([x, z, s], i) => { m.compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s, s * (0.9 + r() * 0.25), s)); c.setMatrixAt(i, m); t.setMatrixAt(i, m); });
    c.castShadow = t.castShadow = true; c.receiveShadow = true; c.frustumCulled = t.frustumCulled = false; cena.add(c, t);
  });
}
function morros(cena) {
  for (const [dist, alt, cor, seed] of [[150, 12, '#4c7f34', 2], [230, 22, '#578266', 7], [330, 34, '#6f97b4', 12]]) {
    const g = new THREE.PlaneGeometry(900, 60, 90, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), v = (p.getY(i) + 30) / 60;
      const n = 0.55 + 0.25 * Math.sin(x * 0.021 + seed) + 0.14 * Math.sin(x * 0.057 + seed * 2) + 0.07 * Math.sin(x * 0.13 + seed);
      p.setXYZ(i, x + Math.sin(i * 7.7) * 2.5, Math.sin(v * Math.PI * 0.62) * alt * n * 1.3 - 0.5 + (v > 0.05 ? Math.sin(i * 3.3) * alt * 0.03 : 0), -v * 40);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cor, flatShading: true, roughness: 1, fog: false })); m.position.z = -dist; cena.add(m);
  }
}

// postes de concreto com cruzeta, isoladores e três cabos em catenária
function rede(cena) {
  const concreto = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, ruido('#b9b6ac', '#d4d1c8', '#8f8c83', 1800, 41, [1, 5]), { repeat: [1, 4] }), roughness: 0.9 });
  const madeira = new THREE.MeshStandardMaterial({ color: '#6d5037', roughness: 0.9 });
  const louca = new THREE.MeshPhysicalMaterial({ color: '#2f6d62', roughness: 0.15, clearcoat: 1 });
  const cabo = new THREE.MeshStandardMaterial({ color: '#1c1f23', metalness: 0.75, roughness: 0.35 });
  const g = new THREE.Group(); cena.add(g);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const fios = [-0.75, 0, 0.75];
  for (const z of REDE.postes) {
    add(new THREE.CylinderGeometry(0.1, 0.17, REDE.alt, 20), concreto, REDE.x, REDE.alt / 2, z);
    add(new RoundedBoxGeometry(1.8, 0.14, 0.14, 2, 0.03), madeira, REDE.x, REDE.alt - 0.22, z);
    for (const s of [1, -1]) { const b = add(new THREE.BoxGeometry(0.75, 0.045, 0.045), madeira, REDE.x + s * 0.3, REDE.alt - 0.5, z); b.rotation.z = s * 0.7; }
    for (const dx of fios) for (let k = 0; k < 3; k++) add(new THREE.CylinderGeometry(0.075 - k * 0.012, 0.085 - k * 0.012, 0.045, 20), louca, REDE.x + dx, REDE.alt - 0.11 + k * 0.058, z);
  }
  const curvas = [];
  for (let i = 0; i < REDE.postes.length - 1; i++) for (const dx of fios) {
    const a = REDE.postes[i], b = REDE.postes[i + 1], pts = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(V(REDE.x + dx, REDE.alt + 0.06 - 4 * 0.55 * u * (1 - u), a + (b - a) * u)); }
    const c = new THREE.CatmullRomCurve3(pts); curvas.push(c);
    add(new THREE.TubeGeometry(c, 60, 0.022, 8, false), cabo, 0, 0, 0);
  }
  return { grupo: g, curvas };
}

// Piloto visto de costas: colete refletivo, boné, luvas e o controle nas mãos. Olha para -Z.
function piloto() {
  const g = new THREE.Group();
  const mat = (cor, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.82, ...o });
  const tecido = (base, claro, escuro, seed, rep) => canvasTex(256, 256, ruido(base, claro, escuro, 1500, seed, [1, 3]), { repeat: rep });
  const pele = mat('#a96f4b', { roughness: 0.62 }), calca = mat('#ffffff', { map: tecido('#3a4a66', '#52668a', '#27344a', 61, [2, 3]) }),
    camisa = mat('#ffffff', { map: tecido('#4a7288', '#5d8aa2', '#375a6e', 62, [2, 2]) }),
    colete = mat('#ffffff', { map: tecido('#c4ee2c', '#d8ff52', '#a6cc1c', 63, [3, 2]), roughness: 0.62, emissive: '#33420a', emissiveIntensity: 0.4 });
  const faixa = mat('#dfe6ea', { roughness: 0.28, metalness: 0.65 }), bota = mat('#4a2e1b', { roughness: 0.7 }), sola = mat('#1d140d'), couro = mat('#2a2018', { roughness: 0.6 }),
    luva = mat('#2c3238', { roughness: 0.7 }), cabelo = mat('#1f150e', { roughness: 0.95 }), bone = mat('#14663f', { roughness: 0.75 }), debrum = mat('#0d4a2d'), cinza = mat('#9aa39c', { roughness: 0.5 });
  const add = (geo, m, x, y, z, pai = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const bloco = (w, h, d, r, m, x, y, z, pai = g) => add(new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z, pai);
  // membro: tubo afunilado ao longo de uma curva, com pontas arredondadas e junta suave
  const membro = (pts, raios, m, pai = g) => {
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), N = 36, seg = 24, pos = [], uv = [], idx = [];
    const q = c.computeFrenetFrames(N, false);
    const raio = (u) => { const s = u * (raios.length - 1), i = Math.min(raios.length - 2, Math.floor(s)); return THREE.MathUtils.lerp(raios[i], raios[i + 1], s - i); };
    for (let i = 0; i <= N; i++) { const u = i / N, p = c.getPointAt(u), r = raio(u); for (let k = 0; k <= seg; k++) { const a = (k / seg) * TAU; const v = q.normals[i].clone().multiplyScalar(Math.cos(a) * r).addScaledVector(q.binormals[i], Math.sin(a) * r).add(p); pos.push(v.x, v.y, v.z); uv.push(k / seg, u); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    add(geo, m, 0, 0, 0, pai);
    for (const [p, r] of [[pts[0], raios[0]], [pts[pts.length - 1], raios[raios.length - 1]]]) add(new THREE.SphereGeometry(r, 24, 16), m, p.x, p.y, p.z, pai);
  };
  const lathe = (pontos, m, ez, k = 1, pai = g) => { const geo = new THREE.LatheGeometry(new THREE.SplineCurve(pontos.map(([r, y]) => new THREE.Vector2(r * k, y))).getPoints(40), 64); geo.scale(1, 1, ez); return add(geo, m, 0, 0, 0, pai); };
  for (const s of [1, -1]) {
    membro([V(s * 0.095, 0.99, 0), V(s * 0.125, 0.76, 0.004), V(s * 0.135, 0.54, -0.006), V(s * 0.148, 0.33, 0.014), V(s * 0.158, 0.13, 0.012)], [0.103, 0.083, 0.068, 0.067, 0.055], calca);
    bloco(0.082, 0.1, 0.012, 0.006, calca, s * 0.088, 0.91, 0.112).rotation.set(-0.12, s * 0.35, s * 0.05);
    bloco(0.15, 0.13, 0.27, 0.052, bota, s * 0.158, 0.105, -0.025); bloco(0.158, 0.04, 0.29, 0.018, sola, s * 0.158, 0.025, -0.032);
    add(new THREE.CylinderGeometry(0.072, 0.072, 0.045, 32), couro, s * 0.157, 0.17, 0.012);
  }
  lathe([[0.02, 0.87], [0.12, 0.885], [0.175, 0.93], [0.188, 0.99], [0.172, 1.06]], calca, 0.68);
  // tronco
  lathe([[0.168, 1.03], [0.174, 1.12], [0.197, 1.24], [0.228, 1.35], [0.236, 1.42], [0.214, 1.475], [0.15, 1.52], [0.082, 1.55], [0.058, 1.56]], camisa, 0.62);
  lathe([[0.176, 1.075], [0.181, 1.12], [0.204, 1.24], [0.235, 1.35], [0.242, 1.405], [0.218, 1.462], [0.168, 1.5]], colete, 0.65, 1.02);
  for (const [y, r] of [[1.16, 0.196], [1.275, 0.222]]) { const f = add(new THREE.CylinderGeometry(r + 0.0085, r - 0.0035, 0.042, 64, 1, true), faixa, 0, y, 0); f.scale.z = 0.655; }
  for (const s of [1, -1]) membro([V(s * 0.088, 1.3, 0.138), V(s * 0.094, 1.4, 0.147), V(s * 0.106, 1.47, 0.116), V(s * 0.116, 1.51, 0.06)], [0.011, 0.012, 0.012, 0.01], faixa);
  const barra = add(new THREE.TorusGeometry(0.1785, 0.008, 10, 64), debrum, 0, 1.075, 0); barra.rotation.x = Math.PI / 2; barra.scale.y = 0.65;
  const cinto = add(new THREE.CylinderGeometry(0.183, 0.183, 0.048, 48, 1, true), couro, 0, 1.035, 0); cinto.scale.z = 0.69;
  bloco(0.1, 0.11, 0.055, 0.016, couro, 0.12, 0.99, 0.12).rotation.y = 0.55;
  bloco(0.055, 0.12, 0.04, 0.012, luva, -0.15, 1.04, 0.095).rotation.y = -0.8;
  add(new THREE.CylinderGeometry(0.005, 0.007, 0.07, 10), luva, -0.158, 1.13, 0.095);
  const gola = add(new THREE.TorusGeometry(0.064, 0.017, 12, 40), camisa, 0, 1.558, 0); gola.rotation.x = Math.PI / 2 - 0.12;
  const bracos = [];
  for (const s of [1, -1]) {
    const ombro = V(s * 0.185, 1.445, 0), cot = V(s * 0.315, 1.17, 0.005), pulso = V(s * 0.175, 1.145, -0.245);
    membro([ombro, V(s * 0.262, 1.39, 0), V(s * 0.3, 1.28, 0.004), cot], [0.092, 0.073, 0.061, 0.055], camisa);
    const meioA = cot.clone().lerp(pulso, 0.34);
    membro([cot, meioA], [0.056, 0.05], camisa);
    membro([meioA, pulso], [0.043, 0.03], pele);
    const punho = add(new THREE.TorusGeometry(0.05, 0.012, 10, 32), camisa, meioA.x, meioA.y, meioA.z); punho.lookAt(pulso);
    const mao = V(s * 0.145, 1.15, -0.3);
    membro([pulso, mao], [0.032, 0.043], luva);
    membro([mao, V(s * 0.12, 1.18, -0.345), V(s * 0.082, 1.19, -0.34)], [0.024, 0.019, 0.014], luva);
  }
  // cabeça em grupo próprio, para acompanhar o drone
  const cabeca = new THREE.Group(); cabeca.position.set(0, 1.6, 0); g.add(cabeca);
  const H = (geo, m, x, y, z) => add(geo, m, x, y - 1.6, z, cabeca);
  H(new THREE.CylinderGeometry(0.054, 0.063, 0.12, 32), pele, 0, 1.59, 0);
  const cab = H(new THREE.SphereGeometry(0.11, 48, 36), pele, 0, 1.702, -0.004); cab.scale.set(0.93, 1.08, 1);
  const cb = H(new THREE.SphereGeometry(0.1145, 48, 36, 0, TAU, 0, Math.PI * 0.67), cabelo, 0, 1.706, 0.003); cb.scale.set(0.94, 1.07, 1.015); cb.rotation.x = 0.44;
  for (const s of [1, -1]) { const o = H(new THREE.TorusGeometry(0.019, 0.01, 10, 24), pele, s * 0.104, 1.69, -0.002); o.rotation.y = Math.PI / 2 - s * 0.25; o.scale.set(0.85, 1.25, 1); }
  const copa = H(new THREE.SphereGeometry(0.1215, 48, 24, 0, TAU, 0, Math.PI * 0.5), bone, 0, 1.745, -0.006); copa.scale.set(0.97, 0.84, 1.04); copa.rotation.x = 0.1;
  const aro = H(new THREE.TorusGeometry(0.118, 0.007, 10, 64), debrum, 0, 1.745, -0.006); aro.rotation.x = Math.PI / 2 + 0.1; aro.scale.y = 1.04;
  const aba = H(new THREE.CylinderGeometry(0.1, 0.1, 0.011, 48, 1, false, Math.PI / 2, Math.PI), bone, 0, 1.752, -0.108); aba.scale.z = 0.95; aba.rotation.x = -0.1;
  H(new THREE.SphereGeometry(0.012, 16, 12), debrum, 0, 1.847, -0.012);
  bloco(0.07, 0.014, 0.012, 0.005, cinza, 0, 0.138, 0.115, cabeca);
  // controle nas mãos
  const ctl = new THREE.Group(); ctl.position.set(0, 1.19, -0.36); ctl.rotation.x = 0.8; g.add(ctl);
  bloco(0.32, 0.2, 0.042, 0.017, mat('#464e57', { roughness: 0.4 }), 0, 0, 0, ctl);
  add(new THREE.PlaneGeometry(0.22, 0.13), new THREE.MeshBasicMaterial({ color: '#3fbf6a' }), 0, 0.006, 0.0225, ctl);
  for (const s of [1, -1]) { const a = add(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 12), luva, s * 0.12, 0.17, -0.005, ctl); a.rotation.z = -s * 0.2; }
  g.userData.atualizar = ({ cabeca: giro = 0, tempo = 0 }) => { cabeca.rotation.set(0.06 + Math.sin(tempo * 1.3) * 0.015, giro, 0); g.scale.y = 1 + Math.sin(tempo * 2.2) * 0.0025; };
  return g;
}

export function criarMundo(cena) {
  const g = new THREE.Group(); g.name = 'mundo'; cena.add(g);
  chao(g);
  const atualizarLavoura = lavoura(g);
  capim(g); arvores(g); morros(g);
  const redes = rede(g);
  const pil = piloto(); g.add(pil);
  function atualizar(t, o = {}) {
    atualizarLavoura(t, o);
    pil.visible = !!o.piloto;
    if (o.piloto) { pil.position.set(...o.piloto.pos); pil.rotation.y = o.piloto.giro || 0; pil.userData.atualizar(o.piloto); }
  }
  return { grupo: g, atualizar, rede: redes };
}
