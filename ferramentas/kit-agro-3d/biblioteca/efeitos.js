// Camadas explicativas em 3D: borda do talhão, zonas de exclusão, rota, mapa de aplicação,
// varredura, setas, anéis de posição e satélites/planeta (GPS).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './materiais.js';
import { V, CAMPO, BORDA, ARVORE, REDE } from './mundo.js';

export const COR = { borda: '#ffc21a', obst: '#ff3045', rota: '#ffffff', ok: '#2be36a', gps: '#35d6ff' };
export const FAIXA = 2.4;
const TAU = Math.PI * 2;

// ---------- rota em vai-e-vem, contornando a árvore ----------
export function calcularRota(passo = FAIXA) {
  const pts = [], passadas = [];
  const norte = (x) => (x <= 6.5 ? -42.6 : -44 + ((x - 6.5) / 4.5) * 14 + 1.9);
  const sul = 2.6;
  for (let i = 0; i < 9; i++) {
    const x = -9.6 + i * passo, ida = i % 2 === 0, z0 = ida ? sul : norte(x), z1 = ida ? norte(x) : sul;
    const n = Math.ceil(Math.abs(z1 - z0) / 0.3), ini = pts.length;
    for (let k = 0; k <= n; k++) {
      const z = z0 + (z1 - z0) * (k / n); let xx = x;
      const dz = z - ARVORE.z, d = x - ARVORE.x;
      if (Math.abs(d) < ARVORE.r && Math.abs(dz) < ARVORE.r) {
        const lim = Math.sqrt(ARVORE.r ** 2 - dz ** 2);
        if (lim > Math.abs(d)) { const alvo = ARVORE.x + Math.sign(d) * lim; xx = x + (alvo - x) * 0.92; }
      }
      pts.push([xx, z]);
    }
    passadas.push({ x, de: ini, ate: pts.length - 1, ida });
    if (i < 8) {
      const xb = x + passo, za = z1, zb = ida ? norte(xb) : sul, s = ida ? -1 : 1;
      for (let k = 1; k < 12; k++) { const u = k / 12; pts.push([x + passo * (1 - Math.cos(u * Math.PI)) / 2, za + (zb - za) * u + s * Math.sin(u * Math.PI) * 0.75]); }
    }
  }
  const comp = [0];
  for (let i = 1; i < pts.length; i++) comp.push(comp[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = comp[comp.length - 1];
  const em = (u) => {
    const L = THREE.MathUtils.clamp(u, 0, 1) * total; let i = 1; while (i < comp.length - 1 && comp[i] < L) i++;
    const f = (L - comp[i - 1]) / Math.max(1e-6, comp[i] - comp[i - 1]), a = pts[i - 1], b = pts[i];
    return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, dx: b[0] - a[0], dz: b[1] - a[1], i };
  };
  return { pts, passadas, comp, total, em };
}

// tubo que se desenha por progresso
export function linha3d(pts, { y = 0.8, r = 0.09, cor = COR.rota, alfa = 1, tracejado = 0 } = {}) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: cor, transparent: alfa < 0.98, opacity: alfa, toneMapped: false, depthWrite: alfa > 0.9 });
  const v = pts.map((p) => V(p[0], p.length > 2 ? p[2] : y, p[1]));
  const comp = [0]; for (let i = 1; i < v.length; i++) comp.push(comp[i - 1] + v[i].distanceTo(v[i - 1]));
  const total = comp[comp.length - 1];
  const em = (L) => { let i = 1; while (i < v.length - 1 && comp[i] < L) i++; return v[i - 1].clone().lerp(v[i], THREE.MathUtils.clamp((L - comp[i - 1]) / Math.max(1e-6, comp[i] - comp[i - 1]), 0, 1)); };
  const traco = tracejado || total, pecas = [];
  for (let ini = 0; ini < total - 0.01; ini += tracejado ? tracejado * 1.75 : total) {
    const fim = Math.min(total, ini + traco), n = Math.max(2, Math.ceil((fim - ini) / 0.22)), p = [];
    for (let k = 0; k <= n; k++) p.push(em(ini + (fim - ini) * (k / n)));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), n * 2, r, 8, false);
    const m = new THREE.Mesh(geo, mat); g.add(m);
    const bola = (q) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat); b.position.copy(q); g.add(b); return b; };
    pecas.push({ m, ini, fim, n: n * 2, a: bola(p[0]), b: bola(p[p.length - 1]) });
  }
  g.userData.ajustar = (prog = 1, { opacidade = alfa, cor: c } = {}) => {
    const ate = prog * total; mat.opacity = opacidade; if (c) mat.color.set(c);
    for (const q of pecas) {
      const f = THREE.MathUtils.clamp((ate - q.ini) / (q.fim - q.ini), 0, 1), seg = Math.floor(q.n * f);
      q.m.visible = seg > 0; q.a.visible = f > 0; q.m.geometry.setDrawRange(0, seg * 8 * 6); q.b.position.copy(em(q.ini + (q.fim - q.ini) * (seg / q.n))); q.b.visible = seg > 0;
    }
  };
  g.userData.ponta = (prog) => em(prog * total);
  g.userData.ajustar(1);
  return g;
}

const cortina = (cor, alfa, linhas = 5) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { cor: { value: new THREE.Color(cor) }, forca: { value: alfa }, linhas: { value: linhas } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 cor; uniform float forca, linhas; varying vec2 vUv;
    void main(){ float base = pow(1.0 - vUv.y, 1.6); float l = smoothstep(0.86, 1.0, fract(vUv.y * linhas)) * 0.45; float topo = smoothstep(0.93, 1.0, vUv.y) * 0.9;
      float a = (base * 0.85 + l * (1.0 - vUv.y * 0.5) + topo) * forca; gl_FragColor = vec4(cor, clamp(a, 0.0, 1.0));
      #include <colorspace_fragment>
    }`,
});

function parede(a, b, h, mat, y0 = 0.3) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L, h), mat);
  m.position.set((a[0] + b[0]) / 2, y0 + h / 2, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  m.userData.noAO = true; m.renderOrder = 7; return m;
}

export function criarBorda() {
  const g = new THREE.Group();
  const mat = cortina(COR.borda, 0.6, 4);
  const topo = [];
  for (let i = 0; i < BORDA.length; i++) topo.push(parede(BORDA[i], BORDA[(i + 1) % BORDA.length], 1.7, mat));
  g.add(...topo);
  const chao = linha3d([...BORDA, BORDA[0]], { y: 0.72, r: 0.13, cor: COR.borda }); g.add(chao);
  const mp = new THREE.MeshStandardMaterial({ color: COR.borda, emissive: COR.borda, emissiveIntensity: 0.9, roughness: 0.3 });
  const pinos = BORDA.map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, 0, z);
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.03, 2.2, 16), mp); haste.position.y = 1.4;
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 20), mp); bola.position.y = 2.75;
    const miolo = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshBasicMaterial({ color: '#2a1c00' })); miolo.position.set(0, 2.75, 0.3);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.045, 8, 48), new THREE.MeshBasicMaterial({ color: COR.borda, transparent: true, opacity: 0.8 })); anel.rotation.x = Math.PI / 2; anel.position.y = 0.7;
    p.add(haste, bola, miolo, anel); g.add(p); return p;
  });
  g.userData.ajustar = ({ progresso = 1, altura = 1, pinos: n = BORDA.length, salto = null } = {}) => {
    chao.userData.ajustar(progresso);
    topo.forEach((m, i) => { m.visible = progresso * BORDA.length > i + 0.2; m.scale.y = Math.max(0.01, altura); m.position.y = 0.3 + 0.85 * altura; });
    pinos.forEach((p, i) => { p.visible = i < n; const k = salto === null ? 1 : THREE.MathUtils.clamp((salto - 0.08 - i * 0.1) / 0.3, 0, 1); p.scale.y = Math.max(0.001, k < 1 ? k * (1 + 0.5 * Math.sin(k * Math.PI)) : 1); });
    chao.visible = progresso > 0.001;
  };
  return g;
}

export function criarZonas(curvas = []) {
  const g = new THREE.Group();
  const mat = cortina(COR.obst, 0.62, 7), leve = cortina(COR.obst, 0.34, 7);
  const aro = new THREE.MeshBasicMaterial({ color: COR.obst, toneMapped: false });
  const arvore = new THREE.Group(); arvore.position.set(ARVORE.x, 0, ARVORE.z);
  const cil = new THREE.Mesh(new THREE.CylinderGeometry(ARVORE.r - 0.25, ARVORE.r - 0.25, 5.4, 64, 1, true), mat); cil.position.y = 3.0; arvore.add(cil);
  for (const [y, r] of [[0.75, ARVORE.r - 0.25], [5.7, ARVORE.r - 0.25]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 80), aro); t.rotation.x = Math.PI / 2; t.position.y = y; arvore.add(t); }
  const rede = new THREE.Group();
  const z0 = REDE.postes[0] + 0.5, z1 = REDE.postes[REDE.postes.length - 1] - 0.5, x0 = REDE.x - 1.5, x1 = REDE.x + 1.5, h = 5.9;
  for (const [a, b] of [[[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]], [[x0, z0], [x1, z0]], [[x0, z1], [x1, z1]]]) rede.add(parede(a, b, h, leve, 0.2));
  const cabos = new THREE.Group(), matCabo = new THREE.MeshBasicMaterial({ color: new THREE.Color(COR.obst).multiplyScalar(1.4), transparent: true });
  for (const c of curvas) cabos.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, 0.05, 8, false), matCabo));
  rede.add(linha3d([[x0, z0], [x0, z1], [x1, z1], [x1, z0], [x0, z0]], { y: h + 0.2, r: 0.05, cor: COR.obst }));
  rede.add(linha3d([[x0, z0], [x0, z1], [x1, z1], [x1, z0], [x0, z0]], { y: 0.75, r: 0.07, cor: COR.obst }));
  g.add(arvore, rede, cabos); g.traverse((o) => { o.userData.noAO = true; });
  g.userData.ajustar = ({ arvore: a = 0, rede: r = 0, cabos: c = r }) => {
    arvore.visible = a > 0.01; arvore.scale.y = Math.max(0.01, a); rede.visible = r > 0.01; rede.scale.y = Math.max(0.01, r);
    cabos.visible = c > 0.01; matCabo.opacity = c;
  };
  return g;
}

export function criarVarredura() {
  const g = new THREE.Group();
  const mat = cortina(COR.gps, 0.75, 9);
  const folha = parede([-14, 0], [14, 0], 3.4, mat, 0.3); g.add(folha);
  const rastro = new THREE.Mesh(new THREE.PlaneGeometry(28, 6), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { cor: { value: new THREE.Color(COR.gps) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 cor; varying vec2 vUv; void main(){ float a = pow(1.0 - vUv.y, 2.0) * 0.5; gl_FragColor = vec4(cor, a);
      #include <colorspace_fragment>
    }`,
  }));
  rastro.rotation.x = Math.PI / 2; rastro.position.set(0, 0.72, 3); g.add(rastro);
  g.traverse((o) => { o.userData.noAO = true; });
  return g;
}

// mapa de aplicação pintado sobre a lavoura (e reaproveitado na tela do controle)
export function criarCobertura(rota) {
  const E = 32, W = (CAMPO.x1 - CAMPO.x0) * E, H = (CAMPO.z1 - CAMPO.z0) * E;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.68, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(CAMPO.x1 - CAMPO.x0, CAMPO.z1 - CAMPO.z0), mat);
  m.rotation.x = -Math.PI / 2; m.position.set((CAMPO.x0 + CAMPO.x1) / 2, 0.66, (CAMPO.z0 + CAMPO.z1) / 2); m.userData.noAO = true; m.renderOrder = 4;
  const P = (x, z) => [(x - CAMPO.x0) * E, (z - CAMPO.z0) * E];
  let chave = '';
  // progresso: fração da rota já aplicada; largura: largura pintada; falha: pinta de vermelho o que sobra entre as faixas
  function atualizar({ progresso = 1, largura = FAIXA + 0.12, falha = false, brilho = 0.68, faixas = null }) {
    mat.opacity = brilho;
    const k = `${progresso}|${largura}|${falha}|${faixas}`; if (k === chave) return; chave = k;
    g.clearRect(0, 0, W, H); g.save();
    g.beginPath(); BORDA.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z)))); g.closePath(); g.clip();
    if (faixas) {
      // passadas retas [x, z até onde chegou]; o vermelho preenche só o vão entre faixas já feitas
      const meia = FAIXA / 2;
      for (let i = 0; falha > 0.01 && i < faixas.length - 1; i++) { const [xa, za] = faixas[i], [xb, zb] = faixas[i + 1]; const [a, b] = P(xa + meia, Math.max(za, zb)), [c, d] = P(xb - meia, 2.8); if (c > a) { g.globalAlpha = falha; g.fillStyle = '#ff2438'; g.fillRect(a, b, c - a, d - b); } }
      g.globalAlpha = 1;
      for (const [x, z] of faixas) { const [a, b] = P(x - meia, z), [c, d] = P(x + meia, 2.8); g.fillStyle = '#23e065'; g.fillRect(a, b, c - a + 1, d - b); g.fillStyle = 'rgba(234,255,241,.6)'; g.fillRect(a, b, 3, d - b); g.fillRect(c - 3, b, 3, d - b); }
      g.restore(); tex.needsUpdate = true; return;
    }
    if (falha) { g.fillStyle = '#ff2438'; g.fillRect(0, 0, W, H); }
    g.strokeStyle = '#23e065'; g.lineWidth = largura * E; g.lineJoin = 'round'; g.lineCap = 'butt';
    for (const p of rota.passadas) {
      const fim = rota.comp[p.de] / rota.total; if (progresso <= fim) continue;
      g.beginPath(); g.moveTo(...P(...rota.pts[p.de]));
      for (let i = p.de + 1; i <= p.ate && rota.comp[i] / rota.total <= progresso; i++) g.lineTo(...P(...rota.pts[i]));
      g.stroke();
      // bordas das faixas, para a largura ficar legível
      g.save(); g.globalAlpha = 0.55; g.lineWidth = 3; g.strokeStyle = '#eafff1';
      for (const s of [-1, 1]) { g.beginPath(); for (let i = p.de; i <= p.ate && rota.comp[i] / rota.total <= progresso; i++) { const [a, b] = P(rota.pts[i][0] + s * largura / 2, rota.pts[i][1]); if (i === p.de) g.moveTo(a, b); else g.lineTo(a, b); } g.stroke(); }
      g.restore();
    }
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(...P(ARVORE.x, ARVORE.z), (ARVORE.r - 1.15) * E, 0, TAU); g.fill();
    g.restore(); tex.needsUpdate = true;
  }
  return { obj: m, atualizar, canvas: c };
}

export function seta3d(cor, r = 0.07) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 16), mat), a = new THREE.Mesh(new THREE.ConeGeometry(r * 3, r * 7, 24), mat), b = a.clone();
  g.add(h, a, b);
  g.userData.ligar = (de, ate, dupla = false) => {
    const A = V(...de), B = V(...ate), d = B.clone().sub(A), L = d.length(), n = d.normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n);
    // em vãos curtos as pontas encolhem, para a seta não virar um laço
    const k = Math.min(1, L / (r * (dupla ? 18 : 10)));
    h.position.copy(A).addScaledVector(n, L / 2); h.scale.set(1, Math.max(0.01, L - r * (dupla ? 12 : 6) * k), 1); h.quaternion.copy(q);
    a.scale.setScalar(k); a.position.copy(B).addScaledVector(n, -r * 3.5 * k); a.quaternion.copy(q);
    b.scale.setScalar(k); b.visible = dupla; b.position.copy(A).addScaledVector(n, r * 3.5 * k); b.quaternion.setFromUnitVectors(V(0, 1, 0), n.clone().negate());
  };
  return g;
}

export function aneis(cor, raios = [0.6, 1.15, 1.8]) {
  const g = new THREE.Group();
  raios.forEach((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045 - i * 0.008, 8, 96), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 1 - i * 0.27, toneMapped: false, depthWrite: false }));
    m.rotation.x = Math.PI / 2; m.userData.noAO = true; m.renderOrder = 8; g.add(m);
  });
  return g;
}

// ---------- GPS: planeta, satélites e os círculos de distância que se cruzam num ponto ----------
function satelite() {
  const g = new THREE.Group();
  const ouro = new THREE.MeshStandardMaterial({ color: '#e5b458', metalness: 0.9, roughness: 0.32, emissive: '#4a3208', emissiveIntensity: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: '#d5dbe2', metalness: 0.8, roughness: 0.3 });
  const celulas = canvasTex(512, 160, (c, w, h) => {
    c.fillStyle = '#c9d6e6'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < 12; x++) for (let y = 0; y < 4; y++) { const gr = c.createLinearGradient(x * w / 12, y * h / 4, (x + 1) * w / 12, (y + 1) * h / 4); gr.addColorStop(0, '#0b2a6b'); gr.addColorStop(1, '#1d56b8'); c.fillStyle = gr; c.fillRect(x * w / 12 + 3, y * h / 4 + 3, w / 12 - 5, h / 4 - 5); }
  });
  const painel = new THREE.MeshStandardMaterial({ map: celulas, metalness: 0.5, roughness: 0.25, emissive: '#ffffff', emissiveMap: celulas, emissiveIntensity: 0.35 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new RoundedBoxGeometry(0.85, 1.0, 0.8, 4, 0.08), ouro, 0, 0, 0);
  add(new RoundedBoxGeometry(0.92, 0.12, 0.86, 3, 0.04), metal, 0, 0.52, 0);
  for (const s of [1, -1]) {
    const h = add(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 10), metal, s * 0.75, 0, 0); h.rotation.z = Math.PI / 2;
    add(new THREE.BoxGeometry(2.3, 0.78, 0.04), painel, s * 2.2, 0, 0);
  }
  const prato = add(new THREE.SphereGeometry(0.46, 32, 12, 0, TAU, 0, Math.PI * 0.3), new THREE.MeshStandardMaterial({ color: '#eef1f4', metalness: 0.4, roughness: 0.35, side: THREE.DoubleSide }), 0, -0.95, 0.12);
  prato.rotation.x = 0.1;
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), metal, 0, -0.75, 0.12);
  add(new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshBasicMaterial({ color: COR.gps }), 0, -1.02, 0.12);
  return g;
}

function texturaPlaneta() {
  const W = 1600, H = 800, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), r = rng(77);
  const P = Array.from({ length: 512 }, () => r());
  const h = (x, y, z) => P[((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 511];
  const ruido = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi), L = (a, b, t) => a + (b - a) * t;
    return L(L(L(h(xi, yi, zi), h(xi + 1, yi, zi), u), L(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), L(L(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), L(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
  };
  const fbm = (x, y, z, n) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * ruido(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };
  for (let j = 0; j < H; j++) {
    const th = (j / H) * Math.PI;
    for (let i = 0; i < W; i++) {
      const ph = (i / W) * TAU, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
      const terra = fbm(x * 2.1 + 5, y * 2.1 + 9, z * 2.1 + 2, 6), det = fbm(x * 9, y * 9, z * 9, 4);
      let cor;
      if (terra > 0.5) { const k = Math.min(1, (terra - 0.5) * 6); cor = det > 0.52 ? [150 - 40 * k, 128, 70] : [48 + det * 50, 118 + det * 40 - k * 20, 52]; }
      else { const k = Math.min(1, (0.5 - terra) * 7); cor = [24 - 14 * k, 105 - 50 * k, 170 - 55 * k]; }
      const nuv = Math.max(0, fbm(x * 3.4 + 30, y * 7 + 11, z * 3.4 + 4, 5) - 0.52) * 3.2;
      const a = Math.min(0.85, nuv);
      const o = (j * W + i) * 4;
      for (let k = 0; k < 3; k++) img.data[o + k] = cor[k] * (1 - a) + 245 * a;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function criarEspaco() {
  const g = new THREE.Group();
  const R = 7, centro = V(0, -4.6, 0);
  const planeta = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), new THREE.MeshStandardMaterial({ map: texturaPlaneta(), roughness: 0.85, emissive: '#0a1c33', emissiveIntensity: 0.6 }));
  planeta.position.copy(centro); planeta.rotation.set(0.5, 1.9, 0); g.add(planeta);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.045, 96, 64), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); float borda = smoothstep(1.0, 0.72, f); gl_FragColor = vec4(vec3(0.25,0.65,1.0) * f * borda * 2.2, f * borda); }',
  }));
  atm.position.copy(centro); g.add(atm);
  const r = rng(31), n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1); pos.set([Math.sin(b) * Math.cos(a) * 200, Math.cos(b) * 200, Math.sin(b) * Math.sin(a) * 200], i * 3); }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Points(eg, new THREE.PointsMaterial({ color: '#dbe8ff', size: 2.2, sizeAttenuation: false, fog: false })));

  const ponto = centro.clone().add(V(0.02, 0.62, 0.78).normalize().multiplyScalar(R * 1.004));
  const sats = [[-3.1, 6.3, 4], [3.0, 7.2, 2], [-3.3, 2.7, 7], [3.2, 3.5, 6]].map((p) => V(...p));
  const circulos = new THREE.Group(), feixes = new THREE.Group(), viajantes = [];
  const pd = ponto.clone().sub(centro).normalize();
  sats.forEach((s, i) => {
    const sat = satelite(); sat.position.copy(s); sat.scale.setScalar(0.34); sat.lookAt(ponto.x, s.y, ponto.z + 30); sat.rotation.z = [0.35, -0.3, 0.15, -0.2][i]; g.add(sat);
    const eixo = s.clone().sub(centro).normalize(), pts = [];
    for (let k = 0; k <= 200; k++) pts.push(pd.clone().applyAxisAngle(eixo, (k / 200) * TAU).multiplyScalar(R * 1.006).add(centro));
    const mat = new THREE.MeshBasicMaterial({ color: COR.gps, transparent: true, opacity: 0.85, toneMapped: false });
    circulos.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 260, 0.022, 6, true), mat));
    const d = ponto.clone().sub(s), L = d.length(), dir = d.normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir);
    const raio = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, L - 0.3, 8), new THREE.MeshBasicMaterial({ color: COR.gps, transparent: true, opacity: 0.45 }));
    raio.position.copy(s).addScaledVector(dir, (L + 0.3) / 2); raio.quaternion.setFromUnitVectors(V(0, 1, 0), dir); feixes.add(raio);
    for (let k = 1; k <= 4; k++) {
      const u = k / 4.6, anel = new THREE.Mesh(new THREE.TorusGeometry(0.1 + u * 0.34, 0.016, 6, 48), new THREE.MeshBasicMaterial({ color: COR.gps, transparent: true, opacity: 1 - u * 0.65, toneMapped: false }));
      anel.position.copy(s).addScaledVector(dir, 0.7 + u * (L - 1.1)); anel.quaternion.copy(q); feixes.add(anel); viajantes.push({ anel, i, k, s, dir, L, raio: 0.1 + u * 0.34 });
    }
  });
  const marca = new THREE.Group(); marca.position.copy(ponto); marca.quaternion.setFromUnitVectors(V(0, 1, 0), pd);
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(2.4) }));
  marca.add(luz, aneis(COR.gps, [0.34, 0.58, 0.86]));
  g.add(circulos, feixes, marca);
  g.traverse((o) => { o.userData.noAO = true; });
  function atualizar({ circulos: prog = [1, 1, 1, 1], fase = null }) {
    circulos.children.forEach((m, i) => { m.visible = prog[i] > 0.005; m.geometry.setDrawRange(0, Math.floor(260 * prog[i]) * 36); });
    if (fase === null) return;
    for (const v of viajantes) { const u = (fase * 0.75 + v.k / 4) % 1; v.anel.position.copy(v.s).addScaledVector(v.dir, 0.6 + u * (v.L - 0.9)); v.anel.scale.setScalar((0.1 + u * 0.34) / v.raio); v.anel.material.opacity = Math.min(1, prog[v.i] * 2) * (1 - u * 0.6); }
  }
  return { grupo: g, ponto, sats, atualizar };
}
