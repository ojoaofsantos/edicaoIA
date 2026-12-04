// Peças explicativas em 3D: jato de ar das hélices, riscos de corrente, ventilador gigante, livro de páginas,
// pulverizador autopropelido, setas, anéis e linhas. Tudo é função pura do tempo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './materiais.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const COR = { ar: '#35d6ff', ok: '#2be36a', ruim: '#ff3045', chave: '#ffc21a', branco: '#ffffff' };

// ---------- linha (opcionalmente tracejada) que se desenha; pontos [x, z, y?] ----------
export function linha3d(pts, { y = 0.8, r = 0.09, cor = '#ffffff', alfa = 1, tracejado = 0 } = {}) {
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

export function seta3d(cor, r = 0.07) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 16), mat), a = new THREE.Mesh(new THREE.ConeGeometry(r * 3, r * 7, 24), mat), b = a.clone();
  g.add(h, a, b);
  g.userData.ligar = (de, ate, dupla = false) => {
    const A = V(...de), B = V(...ate), d = B.clone().sub(A), L = d.length(), n = d.normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n);
    const k = Math.min(1, L / (r * (dupla ? 18 : 10)));
    h.position.copy(A).addScaledVector(n, L / 2); h.scale.set(1, Math.max(0.01, L - r * (dupla ? 12 : 6) * k), 1); h.quaternion.copy(q);
    a.scale.setScalar(k); a.position.copy(B).addScaledVector(n, -r * 3.5 * k); a.quaternion.copy(q);
    b.scale.setScalar(k); b.visible = dupla; b.position.copy(A).addScaledVector(n, r * 3.5 * k); b.quaternion.setFromUnitVectors(V(0, 1, 0), n.clone().negate());
  };
  return g;
}

export function aneis(cor, raios = [0.6, 1.15, 1.8], espessura = 0.045) {
  const g = new THREE.Group();
  raios.forEach((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, espessura - i * 0.008, 8, 96), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 1 - i * 0.27, toneMapped: false, depthWrite: false }));
    m.rotation.x = Math.PI / 2; m.userData.noAO = true; m.renderOrder = 8; g.add(m);
  });
  return g;
}

// ---------- jato de ar: cone aberto com fios de corrente que correm para baixo ----------
export function criarJato() {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uR0: { value: 1.8 }, uR1: { value: 2 }, uComp: { value: 3 }, uAlfa: { value: 1 }, uVel: { value: 2.4 }, uQueda: { value: 0.6 }, uCor: { value: new THREE.Color(COR.ar) }, uPonta: { value: 1 } },
    vertexShader: `uniform float uR0, uR1; varying vec2 vUv; varying vec3 vN, vV; varying float vAng;
      void main(){ vUv = uv; vAng = atan(position.z, position.x); float rad = mix(uR1, uR0, uv.y);
        vec4 p = vec4(position.x * rad, position.y, position.z * rad, 1.0); vec4 mv = modelViewMatrix * p;
        vN = normalize(normalMatrix * vec3(position.x, 0.0, position.z)); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uComp, uAlfa, uVel, uQueda, uPonta; uniform vec3 uCor; varying vec2 vUv; varying vec3 vN, vV; varying float vAng;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float y = vUv.y;
        float a1 = rn(vec2(vAng * 9.0, y * uComp * 1.1 + uT * uVel)), a2 = rn(vec2(vAng * 23.0 + 4.0, y * uComp * 2.3 + uT * uVel * 1.35));
        float fio = smoothstep(0.42, 0.9, a1 * 0.55 + a2 * 0.45);
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.3);
        float entra = smoothstep(0.0, 0.1, 1.0 - y);
        float sai = pow(clamp(y + 0.02, 0.0, 1.0), uQueda) * smoothstep(0.0, uPonta, y + 0.001);
        float al = uAlfa * (0.1 + 0.9 * rim) * (0.25 + 0.75 * fio) * entra * mix(1.0, sai, 0.9);
        gl_FragColor = vec4(uCor * (0.7 + 0.6 * fio), al);
      }`,
  });
  const m = new THREE.Mesh(geo, mat); m.userData.noAO = true; m.renderOrder = 5; m.frustumCulled = false;
  // riscos de corrente: fitas finas que descem dentro do cone
  const N = 260, rr = rng(21), base = Array.from({ length: N }, () => ({ a: rr() * TAU, q: 0.15 + 0.85 * Math.sqrt(rr()), f: rr(), v: 0.75 + rr() * 0.5 }));
  const riscos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 1, 0.014), new THREE.MeshBasicMaterial({ color: COR.ar, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }), N);
  riscos.frustumCulled = false; riscos.userData.noAO = true; riscos.renderOrder = 6;
  const g = new THREE.Group(); g.add(m, riscos);
  const tmp = new THREE.Matrix4(), q0 = new THREE.Quaternion();
  // p = { x, z, y0 (topo), y1 (base), r0, r1, alfa, vel, queda, riscos }
  g.userData.ajustar = (p, T) => {
    const H = p.y0 - p.y1; m.position.set(p.x, (p.y0 + p.y1) / 2, p.z); m.scale.set(1, H, 1);
    const u = mat.uniforms; u.uT.value = T; u.uR0.value = p.r0; u.uR1.value = p.r1; u.uComp.value = H; u.uAlfa.value = p.alfa ?? 1; u.uVel.value = p.vel ?? 2.4; u.uQueda.value = p.queda ?? 0.6; u.uPonta.value = p.ponta ?? 0.02;
    if (p.cor) u.uCor.value.set(p.cor);
    riscos.visible = (p.riscos ?? 1) > 0.01; riscos.material.opacity = 0.85 * (p.riscos ?? 1) * (p.alfa ?? 1); if (p.cor) riscos.material.color.set(p.cor);
    if (riscos.visible) base.forEach((b, i) => {
      const k = ((T * 0.9 * (p.vel ?? 2.4) / 2.4 * b.v + b.f) % 1 + 1) % 1, y = p.y0 - k * H, rad = THREE.MathUtils.lerp(p.r0, p.r1, k) * b.q * 0.95;
      const len = 0.35 + 0.5 * (p.vel ?? 2.4) / 2.4, fade = Math.min(1, k * 8) * Math.pow(1 - k, p.queda ?? 0.6);
      tmp.compose(V(p.x + Math.cos(b.a) * rad, y, p.z + Math.sin(b.a) * rad), q0, V(1, len * Math.max(0.05, fade), 1)); riscos.setMatrixAt(i, tmp);
    });
    riscos.instanceMatrix.needsUpdate = true;
  };
  return g;
}

// ---------- ventilador de coluna gigante (mesma ideia do original, mas com grade e pás de verdade) ----------
export function criarVentilador() {
  const g = new THREE.Group(), cinza = new THREE.MeshStandardMaterial({ color: '#cfd5da', roughness: 0.3, metalness: 0.7 }), fosco = new THREE.MeshStandardMaterial({ color: '#8d97a0', roughness: 0.4, metalness: 0.6 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.16, 48), cinza); base.position.y = 0.08;
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 6.6, 24), cinza); haste.position.y = 3.4;
  const braco = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.1, 16, 40, Math.PI / 2), cinza); braco.position.set(1.1, 6.7, 0); braco.rotation.z = Math.PI / 2;
  const cabeca = new THREE.Group(); cabeca.position.set(2.2, 6.7, 0); cabeca.rotation.x = Math.PI / 2;     // face voltada para baixo (−Y)
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.7, 32), fosco); motor.rotation.x = Math.PI / 2; motor.position.z = -0.1;
  cabeca.add(motor);
  const gradeMat = new THREE.MeshStandardMaterial({ color: '#e8f0f4', roughness: 0.25, metalness: 0.8 });
  for (const rr of [0.35, 0.75, 1.15, 1.55, 1.9]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rr, rr > 1.8 ? 0.06 : 0.025, 10, 72), gradeMat); t.position.z = 0.28; cabeca.add(t); }
  for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.55, 0.03), gradeMat); const a = i / 18 * TAU; b.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.28); b.rotation.z = a - Math.PI / 2; cabeca.add(b); }
  const helice = new THREE.Group(); helice.position.z = 0.1;
  const paMat = new THREE.MeshPhysicalMaterial({ color: '#7fd4ee', roughness: 0.2, transparent: true, opacity: 0.8, clearcoat: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.2, 0.5, 0.75, 0.85, 0.5, 1.6); s.bezierCurveTo(0.1, 1.75, -0.35, 1.2, 0, 0); const pa = new THREE.Mesh(new THREE.ShapeGeometry(s, 16), paMat); pa.rotation.z = i / 5 * TAU; pa.rotation.y = 0.35; helice.add(pa); }
  const cubo = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), cinza); cubo.position.z = 0.1; helice.add(cubo);
  cabeca.add(helice); g.add(base, haste, braco, cabeca);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.ajustar = (T, giro = 1) => { helice.rotation.z = T * 22 * giro; };
  g.userData.boca = V(2.2, 6.7, 0);
  return g;
}

// ---------- livro com páginas que viram ----------
export function criarLivro() {
  const g = new THREE.Group();
  const capa = new THREE.MeshStandardMaterial({ color: '#8b2f2b', roughness: 0.6 });
  const folhaTex = canvasTex(256, 360, (c, w, h) => { c.fillStyle = '#f6f1e3'; c.fillRect(0, 0, w, h); c.fillStyle = '#b8b09c'; for (let i = 0; i < 17; i++) c.fillRect(28, 38 + i * 17, 150 + ((i * 53) % 60), 6); });
  const pagMat = new THREE.MeshStandardMaterial({ map: folhaTex, roughness: 0.8, side: THREE.DoubleSide });
  const W = 0.5, Hh = 0.7;
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(W, 0.025, Hh), capa); c1.position.set(-W / 2, -0.04, 0);
  const c2 = c1.clone(); c2.position.x = W / 2;
  const lombo = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, Hh), capa); lombo.position.y = -0.02;
  const pags = []; g.add(c1, c2, lombo);
  for (let i = 0; i < 9; i++) {
    const pivo = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.96, Hh * 0.96, 8, 1), pagMat); m.rotation.x = -Math.PI / 2; m.position.x = W * 0.48; pivo.add(m); pivo.position.y = -0.02 + i * 0.004; g.add(pivo); pags.push(pivo);
  }
  // t: tempo; cada página sobe e cai de um lado ao outro em ciclos defasados
  g.userData.ajustar = (T, ritmo = 1) => pags.forEach((p, i) => { const f = ((T * 0.55 * ritmo + i / pags.length) % 1), s = THREE.MathUtils.smootherstep(f, 0.0, 1.0); p.rotation.z = THREE.MathUtils.lerp(0.06, Math.PI - 0.06, s); p.position.y = -0.02 + i * 0.004 + Math.sin(s * Math.PI) * 0.1; });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- pulverizador autopropelido (frente = +Z) ----------
export function criarPulverizador() {
  const g = new THREE.Group();
  const amarelo = new THREE.MeshPhysicalMaterial({ color: '#d93a2b', roughness: 0.35, metalness: 0.15, clearcoat: 0.7 });
  const cinza = new THREE.MeshStandardMaterial({ color: '#3a4046', roughness: 0.5, metalness: 0.5 });
  const pneu = new THREE.MeshStandardMaterial({ color: '#111315', roughness: 0.92 });
  const vidro = new THREE.MeshPhysicalMaterial({ color: '#0b1a26', roughness: 0.05, metalness: 0.5, clearcoat: 1 });
  const caixa = (w, h, d, mat, x, y, z, r = 0.08) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(x, y, z); g.add(m); return m; };
  caixa(1.5, 0.55, 5.6, cinza, 0, 2.3, 0);                       // chassi
  caixa(1.7, 1.55, 1.6, amarelo, 0, 3.3, 1.9);                    // cabine
  caixa(1.55, 0.8, 0.06, vidro, 0, 3.55, 2.72, 0.02);             // para-brisa
  caixa(1.2, 0.3, 1.1, amarelo, 0, 2.7, 1.0);                     // capô
  for (const [x, z] of [[-1.3, 1.9], [1.3, 1.9], [-1.3, -1.9], [1.3, -1.9]]) {
    const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.0, 12), cinza); pe.position.set(x * 0.82, 1.5, z); g.add(pe);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.55, 36), pneu); p.rotation.z = Math.PI / 2; p.position.set(x, 0.85, z); g.add(p);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.58, 24), cinza); c.rotation.z = Math.PI / 2; c.position.set(x, 0.85, z); g.add(c);
  }
  // tanque grande de calda (cheio)
  const tanque = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 3.4, 48), new THREE.MeshPhysicalMaterial({ color: '#eef6f8', roughness: 0.1, transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false }));
  tanque.rotation.x = Math.PI / 2; tanque.position.set(0, 3.55, -1.4); g.add(tanque);
  const calda = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 3.3, 48), new THREE.MeshPhysicalMaterial({ color: '#2fb4d8', emissive: '#0a4a5c', emissiveIntensity: 0.4, roughness: 0.1, transparent: true, opacity: 0.85, clearcoat: 1 }));
  calda.rotation.x = Math.PI / 2; calda.position.copy(tanque.position); g.add(calda);
  for (const z of [-3.1, 0.3]) { const a = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.045, 12, 48), cinza); a.position.set(0, 3.55, z); g.add(a); }
  // barra de aplicação com bicos
  const barra = new THREE.Group(); barra.position.set(0, 1.5, -3.2);
  const eixo = new THREE.Mesh(new THREE.BoxGeometry(11, 0.09, 0.09), cinza); barra.add(eixo);
  const bicos = [];
  for (let i = -6; i <= 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.18, 8), amarelo); b.position.set(i * 0.43, -0.12, 0); barra.add(b); bicos.push(V(i * 0.43, 1.3, -3.2)); }
  g.add(barra);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
  g.userData.bicos = bicos; g.userData.calda = calda;
  return g;
}
