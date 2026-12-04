// Terra vista do espaço com satélites e feixes (copiado do vídeo da rota do drone).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './materiais.js';
import { V, aneis } from './ar.js';
const COR = { gps: '#35d6ff' };
const TAU = Math.PI * 2;
export function satelite() {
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
