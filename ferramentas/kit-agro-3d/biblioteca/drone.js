// Drone agrícola quadrimotor (sem marca), modelado por código: fuselagem esculpida em seções, bateria, tanque
// translúcido com calda, braços de carbono com travas, motores aletados, hélices com perfil e torção,
// atomizadores centrífugos, mangueiras e trem de pouso. Frente = +Z, Y para cima, unidades ≈ metros.
import * as THREE from 'three';
import { LoftGeometry } from 'three/addons/geometries/LoftGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { criarMateriais, canvasTex } from './materiais.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

export const ROTORES = [
  { p: V(1.18, 0.2, 0.96), dir: 1 }, { p: V(-1.18, 0.2, 0.96), dir: -1 },
  { p: V(1.18, 0.2, -0.96), dir: -1 }, { p: V(-1.18, 0.2, -0.96), dir: 1 },
];
export const RAIO_HELICE = 0.74;

function add(pai, geo, mat, pos, rot, esc) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.copy(Array.isArray(pos) ? V(...pos) : pos);
  if (rot) m.rotation.set(...rot);
  if (esc) m.scale.set(...esc);
  m.castShadow = !mat.transparent;
  m.receiveShadow = true;
  pai.add(m);
  return m;
}
const caixa = (w, h, d, r = 0.02, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cil = (r1, r2, h, n = 32, aberto = false) => new THREE.CylinderGeometry(r1, r2, h, n, 1, aberto);

// cilindro entre dois pontos
function barra(pai, a, b, r, mat, n = 24) {
  const d = b.clone().sub(a), L = d.length();
  const m = add(pai, cil(r, r, L, n), mat, a.clone().add(b).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
function tubo(pai, pts, r, mat, seg = 120, tensao = 0.25) {
  const curva = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', tensao);
  return add(pai, new THREE.TubeGeometry(curva, seg, r, 14, false), mat);
}

// seção superelíptica no plano XY, em z: largura w, topo yt, base yb, expoentes (quanto maior, mais "quadrada")
function secaoZ(z, w, yt, yb, eT = 3.2, eB = 5, n = 56) {
  const yc = (yt + yb) / 2, hh = (yt - yb) / 2, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), e = s >= 0 ? eT : eB;
    const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * w / 2;
    const y = yc + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * hh;
    // chanfro lateral: o topo afina um pouco
    const afina = y > yc ? 1 - 0.16 * ((y - yc) / hh) : 1;
    pts.push(V(x * afina, y, z));
  }
  return pts;
}
// seção superelíptica no plano XZ, na altura y (para o tanque)
function secaoY(y, w, d, e = 3.4, zc = 0, n = 56) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = -(i / n) * TAU, c = Math.cos(a), s = Math.sin(a);
    pts.push(V(Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * w / 2, y, zc + Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * d / 2));
  }
  return pts;
}
const loft = (secs) => new LoftGeometry(secs, { closed: true, capStart: true, capEnd: true });

// interpola uma tabela de estações [z, w, yt, yb]
function amostra(tab, z) {
  let i = 0;
  while (i < tab.length - 2 && z > tab[i + 1][0]) i++;
  const a = tab[i], b = tab[i + 1];
  const k = THREE.MathUtils.clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
  return a.map((v, j) => v + (b[j] - v) * k);
}

function fuselagem(g, M) {
  // [z, largura, topo, base]
  const casco = [
    [-0.600, 0.30, 0.150, 0.020], [-0.560, 0.46, 0.205, -0.015], [-0.440, 0.60, 0.255, -0.030],
    [-0.220, 0.66, 0.290, -0.035], [0.100, 0.66, 0.295, -0.035], [0.300, 0.62, 0.270, -0.035],
    [0.470, 0.50, 0.205, -0.030], [0.575, 0.36, 0.130, -0.010], [0.610, 0.22, 0.085, 0.015],
  ];
  add(g, loft(casco.map(([z, w, t, b]) => secaoZ(z, w, t, b))), M.casco);
  // chassi inferior escuro
  const chassi = [[-0.52, 0.30, 0.01, -0.09], [-0.42, 0.50, 0.012, -0.135], [0.30, 0.50, 0.012, -0.135], [0.44, 0.38, 0.01, -0.11], [0.52, 0.22, 0.005, -0.07]];
  add(g, loft(chassi.map(([z, w, t, b]) => secaoZ(z, w, t, b, 6, 4))), M.grafite);
  // frisos (juntas do casco)
  for (const z of [-0.425, 0.325]) {
    const [, w, t, b] = amostra(casco, z);
    const pts = secaoZ(z, w * 1.004, t + 0.0015, b - 0.001);
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.0042, 6, true), M.grafite);
  }
  // filete de cor nas laterais
  for (const lado of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const z = -0.50 + (i / 24) * 1.02;
      const [, w, t, b] = amostra(casco, z);
      pts.push(V(lado * (w / 2 * 0.985 + 0.002), b + (t - b) * 0.34, z));
    }
    tubo(g, pts, 0.0085, M.laranja, 80, 0.5);
    // grelhas de ventilação
    for (let i = 0; i < 5; i++) {
      const z = -0.30 + i * 0.062;
      const [, w, t, b] = amostra(casco, z);
      add(g, caixa(0.012, 0.075, 0.022, 0.005), M.preto, V(lado * (w / 2 * 0.955), b + (t - b) * 0.58, z), [-0.45, 0, lado * 0.12]);
    }
    // parafusos
    for (const z of [-0.47, -0.1, 0.22, 0.4]) {
      const [, w, t, b] = amostra(casco, z);
      add(g, cil(0.011, 0.011, 0.008, 16), M.metalEsc, V(lado * (w / 2 * 0.995), b + (t - b) * 0.2, z), [0, 0, Math.PI / 2]);
    }
  }
}

function bateria(g, M) {
  const b = new THREE.Group(); b.position.set(0, 0.305, -0.04); g.add(b);
  add(b, caixa(0.40, 0.035, 0.56, 0.014), M.preto, V(0, 0, 0));
  add(b, caixa(0.37, 0.14, 0.50, 0.045, 5), M.grafite, V(0, 0.08, 0));
  add(b, caixa(0.30, 0.03, 0.40, 0.014), M.preto, V(0, 0.158, -0.01));
  for (const lado of [1, -1]) {
    for (let i = 0; i < 4; i++) add(b, caixa(0.012, 0.075, 0.07, 0.005), M.preto, V(lado * 0.19, 0.075, -0.15 + i * 0.1));
    add(b, caixa(0.05, 0.05, 0.09, 0.012), M.laranja, V(lado * 0.17, 0.035, 0.205));
  }
  // alça
  tubo(b, [V(-0.115, 0.165, -0.12), V(-0.11, 0.225, -0.09), V(0, 0.232, -0.085), V(0.11, 0.225, -0.09), V(0.115, 0.165, -0.12)], 0.016, M.borracha, 60, 0.4);
  // LEDs de carga
  for (let i = 0; i < 4; i++) add(b, caixa(0.032, 0.012, 0.014, 0.004), M.ledVerde, V(-0.063 + i * 0.042, 0.106, 0.252));
  add(b, cil(0.021, 0.021, 0.014, 24), M.metal, V(0, 0.062, 0.253), [Math.PI / 2, 0, 0]);
}

function antenas(g, M) {
  // mastro de radar/GNSS traseiro
  const m = new THREE.Group(); m.position.set(0, 0.26, -0.43); g.add(m);
  add(m, cil(0.075, 0.095, 0.07), M.grafite, V(0, 0.02, 0));
  add(m, cil(0.062, 0.062, 0.2), M.casco2, V(0, 0.15, 0));
  add(m, cil(0.067, 0.067, 0.018), M.preto, V(0, 0.085, 0));
  add(m, new THREE.SphereGeometry(0.062, 32, 16, 0, TAU, 0, Math.PI / 2), M.casco2, V(0, 0.25, 0), null, [1, 0.45, 1]);
  for (const lado of [1, -1]) {
    add(g, cil(0.026, 0.034, 0.07, 24), M.casco2, V(lado * 0.2, 0.285, 0.31));
    add(g, cil(0.029, 0.029, 0.012, 24), M.preto, V(lado * 0.2, 0.322, 0.31));
    add(g, new THREE.SphereGeometry(0.026, 20, 12, 0, TAU, 0, Math.PI / 2), M.casco2, V(lado * 0.2, 0.327, 0.31));
  }
}

function frente(g, M) {
  // câmera frontal
  const c = new THREE.Group(); c.position.set(0, -0.025, 0.575); g.add(c);
  add(c, caixa(0.21, 0.135, 0.10, 0.035, 5), M.preto, V(0, 0, 0.01));
  add(c, cil(0.052, 0.056, 0.035, 40), M.metalEsc, V(0, 0, 0.07), [Math.PI / 2, 0, 0]);
  add(c, cil(0.043, 0.043, 0.012, 40), M.preto, V(0, 0, 0.09), [Math.PI / 2, 0, 0]);
  add(c, new THREE.SphereGeometry(0.034, 32, 16, 0, TAU, 0, Math.PI / 2), M.lenteAzul, V(0, 0, 0.093), [Math.PI / 2, 0, 0], [1, 0.5, 1]);
  add(c, new THREE.TorusGeometry(0.046, 0.0045, 10, 48), M.metal, V(0, 0, 0.097));
  // faróis
  for (const lado of [1, -1]) {
    add(c, caixa(0.075, 0.05, 0.05, 0.018), M.preto, V(lado * 0.175, 0.0, -0.045), [0, lado * 0.3, 0]);
    add(c, caixa(0.052, 0.028, 0.012, 0.006), M.ledBranco, V(lado * 0.183, 0.0, -0.016), [0, lado * 0.3, 0]);
  }
  // barra de visão binocular
  const s = new THREE.Group(); s.position.set(0, 0.168, 0.525); s.rotation.x = 0.45; g.add(s);
  add(s, caixa(0.27, 0.05, 0.05, 0.02), M.preto);
  for (const lado of [1, -1]) {
    add(s, cil(0.019, 0.019, 0.014, 24), M.lente, V(lado * 0.095, 0, 0.027), [Math.PI / 2, 0, 0]);
    add(s, new THREE.TorusGeometry(0.019, 0.0028, 8, 32), M.metalEsc, V(lado * 0.095, 0, 0.034));
  }
  // luzes traseiras
  for (const lado of [1, -1]) add(g, caixa(0.06, 0.022, 0.016, 0.007), M.ledLaranja, V(lado * 0.09, 0.07, -0.594), [0, lado * -0.35, 0]);
}

function tanque(g, M) {
  // [y, largura(x), comprimento(z)]
  const est = [[-0.135, 0.34, 0.44], [-0.165, 0.50, 0.60], [-0.24, 0.56, 0.66], [-0.40, 0.55, 0.64], [-0.50, 0.45, 0.52], [-0.565, 0.28, 0.32], [-0.60, 0.17, 0.18]];
  const secs = (k, de = -9, ate = 9) => {
    const l = est.filter((e) => e[0] >= de && e[0] <= ate);
    return l.map(([y, w, d]) => secaoY(y, w * k, d * k));
  };
  // calda (nível ~65%)
  const nivel = -0.30;
  const liq = [[nivel, 0.525, 0.625], [-0.40, 0.515, 0.605], [-0.495, 0.42, 0.49], [-0.555, 0.26, 0.30], [-0.588, 0.15, 0.16]];
  const l = add(g, loft(liq.map(([y, w, d]) => secaoY(y, w, d)).reverse()), M.liquido); l.renderOrder = 1;
  const casca = add(g, loft(secs(1).reverse()), M.tanque); casca.renderOrder = 2;
  // gargalo e tampa
  add(g, cil(0.075, 0.085, 0.07, 32), M.casco2, V(0.285, -0.17, 0.12), [0, 0, -0.9]);
  add(g, cil(0.092, 0.092, 0.055, 14), M.laranja, V(0.322, -0.14, 0.12), [0, 0, -0.9]);
  // cintas
  for (const z of [0.19, -0.19]) {
    const pts = [V(-0.255, -0.11, z), V(-0.285, -0.27, z), V(-0.27, -0.43, z), V(-0.17, -0.54, z * 0.8), V(0, -0.575, z * 0.72),
      V(0.17, -0.54, z * 0.8), V(0.27, -0.43, z), V(0.285, -0.27, z), V(0.255, -0.11, z)];
    tubo(g, pts, 0.017, M.preto, 100, 0.35);
  }
  // marcas de nível
  for (let i = 0; i < 4; i++) add(g, caixa(i % 2 ? 0.045 : 0.07, 0.006, 0.006, 0.002), M.grafite, V(0, -0.25 - i * 0.065, 0.334 - Math.max(0, i - 2) * 0.012));
  // bomba
  add(g, caixa(0.24, 0.085, 0.22, 0.025), M.grafite, V(0, -0.645, 0));
  for (const lado of [1, -1]) {
    add(g, cil(0.05, 0.05, 0.1, 24), M.metalEsc, V(lado * 0.075, -0.65, 0.135), [Math.PI / 2, 0, 0]);
    add(g, cil(0.036, 0.036, 0.025, 24), M.laranja, V(lado * 0.075, -0.65, 0.197), [Math.PI / 2, 0, 0]);
  }
}

function motor(g, M, p, ledMat) {
  const m = new THREE.Group(); m.position.set(p.x, p.y - 0.17, p.z); g.add(m);
  add(m, caixa(0.17, 0.105, 0.17, 0.035, 4), M.preto, V(0, 0, 0));
  add(m, cil(0.118, 0.105, 0.028, 40), M.grafite, V(0, 0.066, 0));
  // estator com aletas
  add(m, cil(0.082, 0.082, 0.055, 32), M.metalEsc, V(0, 0.105, 0));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    add(m, caixa(0.006, 0.048, 0.03, 0.002, 1), M.metalEsc, V(Math.cos(a) * 0.094, 0.104, Math.sin(a) * 0.094), [0, -a + Math.PI / 2, 0]);
  }
  // sino
  const perfil = [[0, 0], [0.108, 0], [0.114, 0.008], [0.114, 0.042], [0.102, 0.056], [0.06, 0.064], [0.026, 0.066], [0, 0.066]].map(([x, y]) => new THREE.Vector2(x, y));
  add(m, new THREE.LatheGeometry(perfil, 48), M.preto, V(0, 0.13, 0));
  add(m, new THREE.TorusGeometry(0.1145, 0.0065, 10, 64), M.metal, V(0, 0.152, 0), [Math.PI / 2, 0, 0]);
  // anel de LED sob o suporte
  add(m, new THREE.TorusGeometry(0.062, 0.0105, 10, 48), ledMat, V(0, -0.058, 0), [Math.PI / 2, 0, 0]);
}

function geometriaPa() {
  const secs = [], N = 26, M = 20;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const r = 0.055 + u * (RAIO_HELICE - 0.055);
    // corda: estreita na raiz, larga a 30%, afina na ponta arredondada
    let c = u < 0.28 ? THREE.MathUtils.lerp(0.05, 0.128, Math.sin((u / 0.28) * Math.PI / 2)) : THREE.MathUtils.lerp(0.128, 0.062, (u - 0.28) / 0.72);
    if (u > 0.9) c *= Math.sqrt(Math.max(0.04, 1 - Math.pow((u - 0.9) / 0.1, 2)));
    const torcao = THREE.MathUtils.lerp(0.42, 0.09, Math.pow(u, 0.7));
    const flecha = -0.035 * u * u + 0.012 * Math.sin(u * Math.PI);
    const esp = c * 0.1;
    const pts = [];
    for (let j = 0; j < M; j++) {
      const a = (j / M) * TAU;
      const z = Math.cos(a) * c / 2;
      const y = Math.sin(a) * esp / 2 * (Math.sin(a) > 0 ? 1.5 : 0.6) * (0.6 + 0.4 * Math.cos(a));
      pts.push(V(r, y + z * Math.sin(torcao) + 0.014 * u * u, z * Math.cos(torcao) - y * Math.sin(torcao) + flecha));
    }
    secs.push(pts);
  }
  const g = loft(secs);
  g.computeVertexNormals();
  return g;
}

const discoTex = () => canvasTex(512, 512, (g, w) => {
  const c = w / 2;
  const rad = g.createRadialGradient(c, c, 0, c, c, c);
  rad.addColorStop(0, 'rgba(30,34,40,0)'); rad.addColorStop(0.12, 'rgba(30,34,40,0.10)');
  rad.addColorStop(0.55, 'rgba(30,34,40,0.20)'); rad.addColorStop(0.9, 'rgba(30,34,40,0.12)');
  rad.addColorStop(0.945, 'rgba(255,122,26,0.17)'); rad.addColorStop(0.975, 'rgba(30,34,40,0.08)'); rad.addColorStop(1, 'rgba(30,34,40,0)');
  g.fillStyle = rad; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
  // rastros angulares das pás
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 60; i++) {
      g.beginPath(); g.moveTo(c, c);
      const a0 = k * Math.PI + i * 0.02;
      g.arc(c, c, c * 0.95, a0, a0 + 0.022); g.closePath();
      g.fillStyle = `rgba(20,24,30,${0.10 * Math.pow(i / 60, 2)})`; g.fill();
    }
  }
});

function helices(g, M) {
  const geo = geometriaPa();
  const tex = discoTex();
  const matDisco = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const matFantasma = new THREE.MeshBasicMaterial({ color: '#171a1f', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const matPonta = M.laranja;
  return ROTORES.map(({ p, dir }, idx) => {
    const eixo = new THREE.Group(); eixo.position.copy(p); g.add(eixo);
    add(eixo, cil(0.016, 0.016, 0.07, 16), M.metal, V(0, -0.005, 0));
    const rot = new THREE.Group(); eixo.add(rot);
    add(rot, caixa(0.19, 0.036, 0.07, 0.016), M.preto, V(0, 0.022, 0));
    add(rot, cil(0.03, 0.036, 0.04, 24), M.metal, V(0, 0.046, 0));
    add(rot, new THREE.SphereGeometry(0.03, 24, 12, 0, TAU, 0, Math.PI / 2), M.metal, V(0, 0.066, 0));
    const solidas = [], fantasmas = [];
    for (let k = 0; k < 2; k++) {
      const base = new THREE.Group(); base.rotation.y = k * Math.PI; base.position.y = 0.022; rot.add(base);
      const pa = add(base, geo, M.helice); if (dir < 0) pa.scale.z = -1;
      // ponta laranja
      const ponta = add(base, caixa(0.06, 0.006, 0.05, 0.002), matPonta, V(RAIO_HELICE - 0.075, 0.012, -0.03 * dir), [0.09 * dir, 0, 0]);
      solidas.push(pa, ponta);
      for (let q = 1; q <= 3; q++) {
        const f = new THREE.Mesh(geo, matFantasma); f.rotation.y = -dir * q * 0.075; if (dir < 0) f.scale.z = -1;
        f.userData.noAO = true; base.add(f); fantasmas.push(f);
      }
    }
    const disco = new THREE.Mesh(new THREE.CircleGeometry(RAIO_HELICE, 64), matDisco);
    disco.rotation.x = -Math.PI / 2; disco.position.y = 0.04; disco.userData.noAO = true; disco.renderOrder = 3; eixo.add(disco);
    return { eixo, rot, disco, solidas, fantasmas, dir, fase: idx * 1.3 };
  });
}

function bracos(g, M) {
  for (const [i, { p }] of ROTORES.entries()) {
    const sx = Math.sign(p.x), sz = Math.sign(p.z);
    const raiz = V(sx * 0.30, 0.012, sz * 0.31), ponta = V(p.x - sx * 0.05, p.y - 0.17, p.z - sz * 0.035);
    const dir = ponta.clone().sub(raiz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir);
    barra(g, raiz, ponta, 0.047, M.carbono, 32);
    const em = (k) => raiz.clone().lerp(ponta, k);
    // junta dobrável
    const j = add(g, caixa(0.17, 0.13, 0.135, 0.038, 4), M.grafite, em(0.07)); j.quaternion.copy(q);
    const t = add(g, caixa(0.1, 0.028, 0.075, 0.01), M.laranja, em(0.085).add(V(0, 0.074, 0))); t.quaternion.copy(q);
    add(g, cil(0.022, 0.022, 0.175, 20), M.metalEsc, em(0.035));
    // abraçadeiras
    for (const [k, r, L] of [[0.22, 0.062, 0.055], [0.74, 0.058, 0.035], [0.94, 0.064, 0.07]]) {
      const a = em(k - L / 2 / raiz.distanceTo(ponta)), b = em(k + L / 2 / raiz.distanceTo(ponta));
      barra(g, a, b, r, M.preto, 32);
      barra(g, em(k - 0.004), em(k + 0.004), r + 0.003, M.metalEsc, 32);
    }
    // controlador (ESC) aletado
    const e = new THREE.Group(); e.position.copy(em(0.6)).add(V(0, 0.07, 0)); e.quaternion.copy(q); g.add(e);
    add(e, caixa(0.17, 0.045, 0.095, 0.014), M.preto);
    for (let n = 0; n < 6; n++) add(e, caixa(0.012, 0.03, 0.082, 0.003, 1), M.metalEsc, V(-0.06 + n * 0.024, 0.027, 0));
    // cabo
    tubo(g, [em(0.12).add(V(0, 0.07, sz * 0.02)), em(0.32).add(V(0, 0.056, sz * 0.03)), em(0.52).add(V(0, 0.07, 0)),
      em(0.7).add(V(0, 0.072, 0)), em(0.85).add(V(0, 0.052, -sz * 0.02)), em(0.97).add(V(0, 0.058, 0))], 0.0095, M.borracha, 60, 0.5);
    motor(g, M, p, i < 2 ? M.ledLaranja : M.ledVerde);
  }
}

function atomizadores(g, M) {
  const discos = [], bocais = [];
  for (const { p } of ROTORES) {
    const sx = Math.sign(p.x), sz = Math.sign(p.z);
    const x = p.x - sx * 0.05, z = p.z - sz * 0.035, y = p.y - 0.17;
    barra(g, V(x, y - 0.05, z), V(x, y - 0.20, z), 0.022, M.carbono, 16);
    add(g, cil(0.05, 0.04, 0.075, 32), M.grafite, V(x, y - 0.225, z));
    add(g, new THREE.TorusGeometry(0.047, 0.007, 8, 40), M.laranja, V(x, y - 0.205, z), [Math.PI / 2, 0, 0]);
    const d = new THREE.Group(); d.position.set(x, y - 0.285, z); g.add(d);
    add(d, cil(0.018, 0.018, 0.05, 16), M.metal, V(0, 0.028, 0));
    add(d, cil(0.092, 0.07, 0.016, 48), M.casco2, V(0, 0, 0));
    add(d, cil(0.06, 0.03, 0.022, 32), M.preto, V(0, -0.018, 0));
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      add(d, caixa(0.022, 0.008, 0.007, 0.002, 1), M.preto, V(Math.cos(a) * 0.097, 0, Math.sin(a) * 0.097), [0, -a, 0]);
    }
    discos.push(d);
    bocais.push(V(x, y - 0.29, z));
    // mangueira: da bomba, por baixo do braço, até o atomizador
    tubo(g, [V(sx * 0.075, -0.65, sz * 0.09), V(sx * 0.27, -0.56, sz * 0.27), V(sx * 0.37, -0.22, sz * 0.35),
      V(THREE.MathUtils.lerp(sx * 0.35, x, 0.4), -0.085, THREE.MathUtils.lerp(sz * 0.35, z, 0.4)),
      V(THREE.MathUtils.lerp(sx * 0.35, x, 0.82), -0.07, THREE.MathUtils.lerp(sz * 0.35, z, 0.82)),
      V(x - sx * 0.07, y - 0.16, z - sz * 0.05), V(x - sx * 0.035, y - 0.215, z - sz * 0.025)], 0.016, M.mangueira, 120, 0.5);
  }
  return { discos, bocais };
}

function trem(g, M) {
  for (const lado of [1, -1]) {
    const X = (x) => lado * x;
    tubo(g, [V(X(0.24), -0.07, 0.30), V(X(0.36), -0.17, 0.335), V(X(0.49), -0.55, 0.365), V(X(0.535), -0.82, 0.385),
      V(X(0.55), -0.915, 0.43), V(X(0.55), -0.93, 0.52), V(X(0.545), -0.865, 0.575)], 0.028, M.carbono, 120, 0.2);
    tubo(g, [V(X(0.24), -0.07, -0.30), V(X(0.36), -0.17, -0.335), V(X(0.49), -0.55, -0.365), V(X(0.535), -0.82, -0.385),
      V(X(0.55), -0.915, -0.43), V(X(0.55), -0.93, -0.52), V(X(0.545), -0.865, -0.575)], 0.028, M.carbono, 120, 0.2);
    barra(g, V(X(0.55), -0.928, 0.50), V(X(0.55), -0.928, -0.50), 0.027, M.carbono);
    for (const z of [0.34, -0.34]) barra(g, V(X(0.55), -0.928, z + 0.075), V(X(0.55), -0.928, z - 0.075), 0.037, M.borracha);
    for (const z of [0.335, -0.335]) {
      const c = add(g, caixa(0.07, 0.1, 0.085, 0.022), M.preto, V(X(0.345), -0.16, z)); c.rotation.z = lado * 0.5;
    }
  }
  for (const z of [0.36, -0.36]) {
    barra(g, V(-0.47, -0.50, z), V(0.47, -0.50, z), 0.017, M.carbono);
    for (const l of [1, -1]) add(g, caixa(0.062, 0.075, 0.07, 0.02), M.preto, V(l * 0.475, -0.50, z));
  }
}

export function criarDrone() {
  const M = criarMateriais();
  const g = new THREE.Group(); g.name = 'drone';
  fuselagem(g, M); bateria(g, M); antenas(g, M); frente(g, M); tanque(g, M); bracos(g, M); trem(g, M);
  const { discos, bocais } = atomizadores(g, M);
  const hel = helices(g, M);

  // giro: 0 = hélices paradas (visíveis), 1 = girando (disco borrado)
  function atualizar(t, { giro = 1 } = {}) {
    for (const h of hel) {
      h.rot.rotation.y = giro > 0.5 ? h.dir * (t * 38.5 + h.fase) : h.dir * 0.62 + (h.fase > 2 ? 1.1 : 0);
      h.disco.visible = giro > 0.5;
      h.fantasmas.forEach((f) => { f.visible = giro > 0.5; });
    }
    discos.forEach((d, i) => { d.rotation.y = giro > 0.5 ? t * 31 + i : i; });
  }
  atualizar(0);
  return { grupo: g, atualizar, bocais, materiais: M };
}
