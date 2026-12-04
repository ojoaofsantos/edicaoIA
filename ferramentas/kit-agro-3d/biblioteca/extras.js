// Peças novas deste vídeo: gotas de vidro (esferas), folha em close com mapa de cobertura, parcela de 1 hectare
// com preenchimento por passadas, bico rotativo com atomização, tablet de programação, sol e nuvens.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './materiais.js';
import { pontos } from './gotas.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

// ---------- gotas de vidro (esferas instanciadas); cada uma: {p:[x,y,z], r, sy?, cor?} ----------
export function criarEsferas(n = 120) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#cdeeff', emissive: '#2a79a8', emissiveIntensity: 0.38, roughness: 0.03, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.6, transparent: true, opacity: 0.93 });
  const obj = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 36, 24), mat, n);
  obj.frustumCulled = false; obj.castShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  function ajustar(lista = []) {
    obj.count = Math.max(1, lista.length); obj.visible = lista.length > 0;
    lista.forEach((e, i) => {
      m.compose(V(...e.p), q, V(e.r, e.r * (e.sy ?? 1), e.r)); obj.setMatrixAt(i, m);
      c.set(e.cor || '#ffffff'); obj.setColorAt(i, c);
    });
    obj.instanceMatrix.needsUpdate = true; if (obj.instanceColor) obj.instanceColor.needsUpdate = true;
  }
  return { obj, ajustar };
}

// ---------- folha grande em close (u: 0 base → 1 ponta; v: −1 → 1 de lado a lado) ----------
const FL = { L: 3.2, W: 1.15, TW: 1024, TH: 1792 };
const larg = (u) => FL.W * Math.pow(Math.sin(Math.PI * clamp(0.035 + u * 0.93, 0.001, 0.999)), 0.85) * (1 - 0.18 * u);
export function criarFolha() {
  const nu = 40, nv = 14, pos = [], uv = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = (j / nv) * 2 - 1, x = v * larg(u);
    pos.push(x, u * FL.L - FL.L / 2, Math.abs(x) * 0.22 + Math.sin(u * 3) * 0.04 - u * u * 0.1); uv.push(v * 0.5 + 0.5, u);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const cv = document.createElement('canvas'); cv.width = FL.TW; cv.height = FL.TH; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, side: THREE.DoubleSide });
  const folha = new THREE.Mesh(geo, mat); folha.rotation.x = -Math.PI / 2; folha.castShadow = true; folha.receiveShadow = true;
  const grupo = new THREE.Group(); grupo.add(folha);
  const px = (u, v) => [(v * 0.5 + 0.5) * FL.TW, (1 - u) * FL.TH];
  function pintar(gotas, mapa, cobre) {
    const r = rng(4); g.clearRect(0, 0, FL.TW, FL.TH);
    const gr = g.createLinearGradient(0, FL.TH, 0, 0); gr.addColorStop(0, '#2f7a2a'); gr.addColorStop(1, '#4da23a'); g.fillStyle = gr; g.fillRect(0, 0, FL.TW, FL.TH);
    for (let i = 0; i < 5000; i++) { g.globalAlpha = 0.07; g.fillStyle = r() > 0.5 ? '#8fd461' : '#1f5a1c'; g.beginPath(); g.arc(r() * FL.TW, r() * FL.TH, 2 + r() * 9, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    // nervuras: central e laterais
    g.lineCap = 'round';
    const linha = (a, b, w, cor) => { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.moveTo(...px(...a)); g.lineTo(...px(...b)); g.stroke(); };
    linha([0, 0], [0.96, 0], 18, '#b9e58a');
    for (let k = 1; k < 11; k++) { const u = k / 12; for (const s of [-1, 1]) linha([u, 0], [u + 0.1, s * 0.78], 7, 'rgba(185,229,138,.8)'); }
    // mapa de cobertura: vermelho onde não há gota, verde onde há (raio de molhamento = cobre × r)
    if (mapa) {
      const ov = document.createElement('canvas'); ov.width = FL.TW; ov.height = FL.TH; const o = ov.getContext('2d');
      o.fillStyle = 'rgba(255,40,56,0.62)'; o.fillRect(0, 0, FL.TW, FL.TH);
      for (const d of gotas) {
        const [cx, cy] = px(d.u, d.v), rr = Math.max(6, (d.r * cobre) / larg(clamp(d.u, 0.05, 0.95)) * FL.TW / 2), ry = (d.r * cobre) / FL.L * FL.TH;
        o.save(); o.translate(cx, cy); o.scale(rr, ry); const rg = o.createRadialGradient(0, 0, 0.3, 0, 0, 1);
        rg.addColorStop(0, 'rgba(43,227,106,0.95)'); rg.addColorStop(0.75, 'rgba(43,227,106,0.8)'); rg.addColorStop(1, 'rgba(43,227,106,0)');
        o.globalCompositeOperation = 'destination-out'; o.fillStyle = 'rgba(0,0,0,1)'; o.beginPath(); o.arc(0, 0, 1, 0, TAU); o.fill();
        o.globalCompositeOperation = 'source-over'; o.fillStyle = rg; o.beginPath(); o.arc(0, 0, 1, 0, TAU); o.fill(); o.restore();
      }
      g.drawImage(ov, 0, 0);
    }
    tex.needsUpdate = true;
  }
  // gota pousada → esfera achatada na superfície da folha (coordenadas do grupo)
  function ponto(u, v, h = 0) { const x = v * larg(u); return [x, Math.abs(x) * 0.22 + Math.sin(u * 3) * 0.04 - u * u * 0.1 + h, -(u * FL.L - FL.L / 2)]; }
  return { grupo, pintar, ponto, FL };
}

// ---------- parcela de lavoura (diorama): lâmina de terra com fileiras, enchimento por passadas e relevo opcional ----------
export function criarParcela() {
  const g = new THREE.Group(), S = 12, E = 0.7;
  const topo = canvasTex(1024, 1024, (c, w, h) => {
    const r = rng(2); c.fillStyle = '#5b3d27'; c.fillRect(0, 0, w, h);
    const n = 22;
    for (let k = 0; k < n; k++) {
      const cx = (k + 0.5) * w / n; c.fillStyle = '#5fb03a'; c.fillRect(cx - w / n * 0.38, 0, w / n * 0.76, h);
      c.fillStyle = '#7acb4a'; c.fillRect(cx - w / n * 0.2, 0, w / n * 0.4, h);
      for (let i = 0; i < 260; i++) { c.globalAlpha = 0.4; c.fillStyle = r() > 0.5 ? '#9be063' : '#357a25'; c.beginPath(); c.arc(cx + (r() - 0.5) * w / n * 0.5, r() * h, 2 + r() * 4, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  });
  const solo = new THREE.MeshStandardMaterial({ color: '#4a2f1d', roughness: 0.95 });
  const topoMat = new THREE.MeshStandardMaterial({ map: topo, roughness: 0.9 });
  const lamina = new THREE.Mesh(new THREE.BoxGeometry(S, E, S), [solo, solo, topoMat, solo, solo, solo]);
  lamina.position.y = -E / 2; lamina.receiveShadow = true; g.add(lamina);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    uniforms: { uFill: { value: 0 }, uN: { value: 6 }, uCor: { value: new THREE.Color('#2be36a') }, uSem: { value: new THREE.Color('#0b1410') }, uAs: { value: 0.5 }, uAf: { value: 0.78 }, uBorda: { value: new THREE.Color('#ffc21a') }, uSeg: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uFill, uN, uAs, uAf, uSeg; uniform vec3 uCor, uSem, uBorda; varying vec2 vUv;
      void main(){ float u = vUv.x, v = vUv.y; float pi = floor(min(u, 0.9999) * uN), fu = fract(u * uN);
        float along = mod(pi, 2.0) < 0.5 ? v : 1.0 - v; float f = (pi + along) / uN;
        float dentro = step(f, uFill) * uSeg + (1.0 - uSeg) * step(1.0 - uFill, u);
        float sep = smoothstep(0.0, 0.05, fu) * smoothstep(1.0, 0.95, fu);
        vec3 col = mix(uSem, uCor, dentro); float a = mix(uAs, uAf, dentro) * (0.5 + 0.5 * sep);
        float b = 1.0 - smoothstep(0.008, 0.016, min(min(u, 1.0 - u), min(v, 1.0 - v)));
        col = mix(col, uBorda, b); a = max(a, b * 0.95);
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
  });
  const cobertura = new THREE.Mesh(new THREE.PlaneGeometry(S, S), mat); cobertura.rotation.x = -Math.PI / 2; cobertura.position.y = 0.012; cobertura.userData.noAO = true; cobertura.renderOrder = 4; g.add(cobertura);
  function ajustar(p) { const u = mat.uniforms; u.uFill.value = p.fill ?? 0; u.uN.value = p.n ?? 6; if (p.cor) u.uCor.value.set(p.cor); if (p.sem) u.uSem.value.set(p.sem); u.uAs.value = p.as ?? 0.5; u.uAf.value = p.af ?? 0.78; u.uSeg.value = p.seg ?? 1; cobertura.visible = p.cobertura !== false; }
  // relevo opcional: colina suave com faixas de altura (curvas de nível), presa à lâmina nas bordas
  const NS = 90, rg = new THREE.PlaneGeometry(S, S, NS, NS); rg.rotateX(-Math.PI / 2);
  const rp = rg.attributes.position, cores = new Float32Array(rp.count * 3), cc = new THREE.Color();
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i), z = rp.getZ(i), ex = Math.sin(Math.PI * (x / S + 0.5)), ez = Math.sin(Math.PI * (z / S + 0.5));
    const h = ex * ez * (1.5 + 0.55 * Math.cos(x * 0.9 + 1.2) + 0.35 * Math.sin(z * 1.1)) * 0.95; rp.setY(i, h + 0.015);
    const banda = Math.floor(h * 4.2); cc.set(banda % 2 ? '#5fae3a' : '#7fcb4b').lerp(new THREE.Color('#d9c27a'), clamp(h / 3.2, 0, 1) * 0.55); cores.set([cc.r, cc.g, cc.b], i * 3);
  }
  rg.setAttribute('color', new THREE.BufferAttribute(cores, 3)); rg.computeVertexNormals();
  const relevo = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); relevo.castShadow = relevo.receiveShadow = true; relevo.visible = false; g.add(relevo);
  const ajustar0 = ajustar;
  function ajustarTudo(p) { ajustar0(p); relevo.visible = !!p.relevo; lamina.material[2] = p.relevo ? solo : topoMat; }
  g.userData.S = S;
  return { grupo: g, ajustar: ajustarTudo, S, E, material: mat, cobertura, lamina };
}

// ---------- bico rotativo: disco com dentes que gira e lança gotas finas pela borda ----------
export function criarBico() {
  const g = new THREE.Group();
  const preto = new THREE.MeshStandardMaterial({ color: '#16191c', roughness: 0.4, metalness: 0.6 });
  const metal = new THREE.MeshStandardMaterial({ color: '#c9d1d8', roughness: 0.3, metalness: 0.9 });
  const amar = new THREE.MeshPhysicalMaterial({ color: '#ffb81c', roughness: 0.32, metalness: 0.5, clearcoat: 0.6 });
  const add = (geo, mat, x, y, z, pai = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; pai.add(m); return m; };
  // braço e motor
  add(new RoundedBoxGeometry(1.9, 0.2, 0.3, 3, 0.05), preto, -1.1, 0.66, 0);
  add(new THREE.CylinderGeometry(0.38, 0.42, 0.62, 40), preto, 0, 0.42, 0);
  add(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 40), metal, 0, 0.74, 0);
  add(new THREE.CylinderGeometry(0.46, 0.5, 0.12, 40), metal, 0, 0.1, 0);
  // tubo de calda que pinga no centro do disco
  const tubo = add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 14), new THREE.MeshPhysicalMaterial({ color: '#7fd4ff', emissive: '#1a6e9a', emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.85 }), 0.16, 0.22, 0.26);
  tubo.rotation.z = 0.5; tubo.visible = false;
  // disco giratório
  const disco = new THREE.Group(); disco.position.set(0, -0.08, 0); g.add(disco);
  add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 72), amar, 0, 0, 0, disco);
  add(new THREE.ConeGeometry(0.46, 0.2, 48), amar, 0, 0.1, 0, disco);
  const dentes = 40;
  for (let i = 0; i < dentes; i++) { const a = (i / dentes) * TAU, d = add(new THREE.BoxGeometry(0.2, 0.06, 0.028), metal, Math.cos(a) * 0.52, 0.045, Math.sin(a) * 0.52, disco); d.rotation.y = -a; }
  for (let k = 1; k <= 2; k++) { const an = new THREE.Mesh(new THREE.TorusGeometry(0.2 + k * 0.15, 0.012, 6, 64), metal); an.rotation.x = Math.PI / 2; an.position.y = 0.04; disco.add(an); }
  // gotas lançadas pela borda: sobem para fora, curvam e caem
  const N = 1500, rr = rng(7), base = Array.from({ length: N }, (_, i) => ({ a: rr() * TAU, f: rr(), k: rr(), j: rr(), i }));
  const spray = pontos(N, canvasTex(128, 128, (c) => { const rg = c.createRadialGradient(64, 64, 0, 64, 64, 62); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.42, 'rgba(255,255,255,0.85)'); rg.addColorStop(0.75, 'rgba(255,255,255,0.22)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, 128, 128); }), '#e8f6ff');
  g.add(spray);
  const P = spray.geometry.attributes.position, T = spray.geometry.attributes.tam, A = spray.geometry.attributes.alfa;
  function ajustar(t, { giro = 1, gotas = 1, tamGota = 0.05, vr = 1.7, vida = 1.5 } = {}) {
    disco.rotation.y = t * 24 * giro;
    for (const b of base) {
      const idade = (((t / vida + b.f) % 1) + 1) % 1 * vida, k = idade / vida, a = b.a;
      const vrr = vr * (0.8 + b.k * 0.5), vt = vrr * 0.55;
      const x = Math.cos(a) * (0.62 + vrr * idade) - Math.sin(a) * vt * idade;
      const z = Math.sin(a) * (0.62 + vrr * idade) + Math.cos(a) * vt * idade;
      const y = -0.08 - 0.22 * idade - 0.5 * 2.6 * idade * idade;
      P.setXYZ(b.i, x, y, z); T.setX(b.i, tamGota * (0.6 + b.j * 0.8)); A.setX(b.i, gotas * Math.min(1, idade * 12) * (1 - k * k));
    }
    P.needsUpdate = T.needsUpdate = A.needsUpdate = true; spray.visible = gotas > 0.01;
  }
  g.userData.tubo = tubo;
  return { grupo: g, ajustar };
}

// ---------- tablet de programação (tela viva) ----------
export function criarTablet() {
  const g = new THREE.Group(), TW = 1280, TH = 800;
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const corpo = new THREE.Mesh(new RoundedBoxGeometry(3.4, 2.18, 0.12, 4, 0.1), new THREE.MeshStandardMaterial({ color: '#15191d', roughness: 0.35, metalness: 0.6 })); corpo.castShadow = true; g.add(corpo);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); tela.position.z = 0.062; g.add(tela);
  function pintar({ titulo = 'Programar aplicação', itens = [] } = {}) {
    c.fillStyle = '#0d1514'; c.fillRect(0, 0, TW, TH);
    const gr = c.createLinearGradient(0, 0, TW, TH); gr.addColorStop(0, '#15302a'); gr.addColorStop(1, '#0b1a17'); c.fillStyle = gr; c.fillRect(0, 0, TW, TH);
    c.fillStyle = '#2be36a'; c.beginPath(); c.arc(70, 72, 16, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.font = '800 54px sans-serif'; c.fillText(titulo, 108, 90);
    itens.forEach((it, i) => {
      const y = 190 + i * 190; c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.roundRect(60, y, TW - 120, 150, 28); c.fill();
      c.fillStyle = '#e8f1ec'; c.font = '700 46px sans-serif'; c.fillText(it.nome, 100, y + 62);
      c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.roundRect(100, y + 92, TW - 330, 18, 9); c.fill();
      c.fillStyle = it.cor || '#2be36a'; c.beginPath(); c.roundRect(100, y + 92, (TW - 330) * it.v, 18, 9); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(100 + (TW - 330) * it.v, y + 101, 22, 0, TAU); c.fill();
      c.fillStyle = it.cor || '#2be36a'; c.beginPath(); c.arc(TW - 140, y + 75, 34, 0, TAU); c.fill();
      c.fillStyle = '#04210f'; c.lineWidth = 9; c.strokeStyle = '#04210f'; c.beginPath(); c.moveTo(TW - 156, y + 76); c.lineTo(TW - 144, y + 90); c.lineTo(TW - 122, y + 60); c.stroke();
    });
    tex.needsUpdate = true;
  }
  pintar();
  return { grupo: g, pintar };
}

// ---------- sol e nuvens ----------
export function criarSol() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd25a').multiplyScalar(2.2), toneMapped: false })));
  const raios = new THREE.MeshBasicMaterial({ color: '#ffc21a', toneMapped: false });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.06), raios); m.position.set(Math.cos(a) * 1.65, Math.sin(a) * 1.65, 0); m.rotation.z = a - Math.PI / 2; g.add(m); }
  g.traverse((o) => { o.userData.noAO = true; });
  return g;
}
export function criarNuvem3d() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#f4f8fb', roughness: 1 });
  for (const [x, y, r] of [[0, 0, 0.62], [0.7, 0.1, 0.5], [-0.7, -0.05, 0.46], [0.25, 0.4, 0.5], [-0.3, 0.3, 0.38], [1.15, -0.1, 0.34]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); s.position.set(x, y, 0); s.scale.z = 0.8; g.add(s); }
  return g;
}

// ---------- base RTK: mastro com antena, caixa de equipamento e painel solar ----------
export function criarBase() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#cfd6dc', metalness: 0.8, roughness: 0.3 });
  const caixa = new THREE.MeshPhysicalMaterial({ color: '#e9eef2', roughness: 0.4, metalness: 0.1, clearcoat: 0.5 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4, p = add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), metal, Math.cos(a) * 0.38, 0.7, Math.sin(a) * 0.38); p.rotation.set(Math.sin(a) * 0.26, 0, -Math.cos(a) * 0.26); }
  add(new THREE.CylinderGeometry(0.045, 0.06, 2.2, 14), metal, 0, 1.6, 0);
  add(new THREE.SphereGeometry(0.2, 32, 18, 0, TAU, 0, Math.PI / 2), caixa, 0, 2.7, 0);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), metal, 0, 2.7, 0);
  add(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#2be36a', toneMapped: false }), 0, 2.96, 0);
  add(new RoundedBoxGeometry(0.55, 0.42, 0.3, 3, 0.04), caixa, 0.85, 0.22, 0.3);
  const painel = add(new THREE.BoxGeometry(0.7, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: '#12306e', metalness: 0.5, roughness: 0.25 }), 0.85, 0.74, 0.3); painel.rotation.x = -0.5;
  return g;
}
