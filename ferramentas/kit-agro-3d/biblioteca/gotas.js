// Gotas, névoa e riscos de vento. Cada partícula é função pura do tempo (render determinístico).
import * as THREE from 'three';
import { canvasTex, rng } from './materiais.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

const spriteTex = (nucleo) => canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(nucleo, 'rgba(255,255,255,0.85)');
  r.addColorStop(Math.min(0.97, nucleo + 0.3), 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
let TEX = null;
const texturas = () => (TEX ||= { gota: spriteTex(0.42), nevoa: spriteTex(0.02) });

// nuvem de pontos: cada ponto tem posição, tamanho (em metros) e opacidade próprios
export function pontos(n, tex, cor) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('tam', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('alfa', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { mapa: { value: tex }, cor: { value: new THREE.Color(cor) }, escala: { value: 1000 } },
    vertexShader: `attribute float tam; attribute float alfa; uniform float escala; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = min(tam * escala / -mv.z, 900.0); vA = alfa * smoothstep(0.15, 1.2, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D mapa; uniform vec3 cor; varying float vA;
      void main(){ float a = texture2D(mapa, gl_PointCoord).a * vA; if (a < 0.004) discard; gl_FragColor = vec4(cor, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(geo, mat);
  p.frustumCulled = false; p.renderOrder = 5; p.userData.noAO = true;
  p.onBeforeRender = (renderer, _s, camera) => {
    const alvo = renderer.getRenderTarget();
    const h = alvo ? alvo.height : renderer.domElement.height;
    mat.uniforms.escala.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  };
  return p;
}

// Spray: sai de `origens`, cai com velocidade `queda`, é levado pelo `vento` (cresce com o tempo) e some ao chegar em yMin.
export function criarSpray({ n = 2500, tipo = 'gota', cor = '#f2fbff', seed = 1 } = {}) {
  const obj = pontos(n, texturas()[tipo], cor);
  const r = rng(seed);
  const base = Array.from({ length: n }, (_, i) => ({ f: r(), a: r() * TAU, q: Math.sqrt(r()), k: r(), j: r(), i }));
  const P = obj.geometry.attributes.position, T = obj.geometry.attributes.tam, A = obj.geometry.attributes.alfa;
  function atualizar(t, { origens, vento = [0, 0, 0], queda = 1.6, abre = 0.55, tam = 0.04, alfa = 0.9, vida = 2, yMin = 0.35, turb = 0.1, arrasto = 1 }) {
    for (const b of base) {
      const o = origens[b.i % origens.length];
      const idade = (((t / vida + b.f) % 1) + 1) % 1 * vida;
      const k = idade / vida;
      const rad = abre * b.q * Math.min(1, idade * 1.4 + 0.08);
      const vi = idade * (0.75 + b.k * 0.5);
      let x = o.x + Math.cos(b.a) * rad + vento[0] * arrasto * Math.pow(vi, 1.5) + Math.sin(idade * 5 + b.a * 3) * turb * k;
      let y = o.y - queda * vi + vento[1] * Math.pow(vi, 1.4) + Math.cos(idade * 4 + b.j * 9) * turb * 0.5 * k;
      let z = o.z + Math.sin(b.a) * rad + vento[2] * arrasto * Math.pow(vi, 1.5) + Math.cos(idade * 6 + b.j * 7) * turb * k;
      let a = alfa * Math.min(1, idade * 9) * (1 - Math.pow(k, 3));
      if (y < yMin) { a *= Math.max(0, 1 - (yMin - y) * 3); y = yMin + (b.j - 0.5) * 0.12; }
      P.setXYZ(b.i, x, y, z); T.setX(b.i, tam * (0.55 + b.j * 0.9)); A.setX(b.i, a);
    }
    P.needsUpdate = T.needsUpdate = A.needsUpdate = true;
  }
  return { obj, atualizar };
}

// Nuvem parada/derivando dentro de uma caixa (névoa de inversão, pluma que chega na vizinhança)
export function criarNuvem({ n = 900, tipo = 'nevoa', cor = '#ffffff', seed = 4 } = {}) {
  const obj = pontos(n, texturas()[tipo], cor);
  const r = rng(seed);
  const base = Array.from({ length: n }, (_, i) => ({ x: r() - 0.5, y: r() - 0.5, z: r() - 0.5, f: r() * TAU, s: r(), i }));
  const P = obj.geometry.attributes.position, T = obj.geometry.attributes.tam, A = obj.geometry.attributes.alfa;
  function atualizar(t, { centro, dim, tam = 0.9, alfa = 0.16, deriva = [0.15, 0, 0], afunila = null }) {
    for (const b of base) {
      let u = b.x + (t * deriva[0]) / dim[0]; u = ((((u + 0.5) % 1) + 1) % 1) - 0.5;
      const larg = afunila ? THREE.MathUtils.lerp(afunila, 1, u + 0.5) : 1;
      const borda = 1 - Math.pow(Math.abs(u) * 2, 4);
      P.setXYZ(b.i, centro[0] + u * dim[0], centro[1] + b.y * dim[1] * larg + Math.sin(t * 0.7 + b.f) * 0.08, centro[2] + b.z * dim[2] * larg + Math.cos(t * 0.5 + b.f) * 0.1);
      T.setX(b.i, tam * (0.4 + b.s * 1.1)); A.setX(b.i, alfa * borda * (0.6 + 0.4 * Math.sin(b.f * 3)));
    }
    P.needsUpdate = T.needsUpdate = A.needsUpdate = true;
  }
  return { obj, atualizar };
}

// Riscos de vento: fitas curvas com um traço que corre e some nas pontas
export function criarVento({ n = 14, seed = 9, cor = '#ffffff' } = {}) {
  const grupo = new THREE.Group();
  const r = rng(seed);
  const itens = Array.from({ length: n }, (_, i) => {
    const L = 2.2 + r() * 2.8, amp = 0.08 + r() * 0.2, fase = r() * TAU, laco = r() > 0.72;
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      let x = u * L, y = Math.sin(u * Math.PI * 1.6 + fase) * amp, z = Math.cos(u * Math.PI + fase) * amp * 0.5;
      if (laco && u > 0.62 && u < 0.92) { const a = ((u - 0.62) / 0.3) * TAU; x += Math.sin(a) * 0.3; y += (1 - Math.cos(a)) * 0.22; }
      pts.push(V(x, y, z));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.03 + r() * 0.022, 6, false);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { cor: { value: new THREE.Color(cor) }, cab: { value: 0 }, forca: { value: 1 } },
      vertexShader: 'varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 cor; uniform float cab, forca; varying float vU;
        void main(){ float d = cab - vU; float a = d > 0.0 ? 1.0 - smoothstep(0.0, 0.75, d) : 0.0; a *= smoothstep(0.0, 0.12, vU) * (1.0 - smoothstep(0.86, 1.0, vU)) * forca;
        if (a < 0.01) discard; gl_FragColor = vec4(cor, a);
        #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, mat); m.userData.noAO = true; m.renderOrder = 6; grupo.add(m);
    return { m, f: r(), x: r(), y: r(), z: r(), v: 0.5 + r() * 0.5 };
  });
  function atualizar(t, { caixa = [[-5, 5], [0.8, 4], [-3, 2]], direcao = 0, forca = 0.8, vel = 1 } = {}) {
    for (const it of itens) {
      const [cx, cy, cz] = caixa;
      it.m.position.set(cx[0] + it.x * (cx[1] - cx[0]) - 1.5 + t * 0.4 * vel % 2, cy[0] + it.y * (cy[1] - cy[0]), cz[0] + it.z * (cz[1] - cz[0]));
      it.m.rotation.y = -THREE.MathUtils.degToRad(direcao);
      it.m.material.uniforms.cab.value = ((t * it.v * vel + it.f) % 1) * 1.7;
      it.m.material.uniforms.forca.value = forca;
    }
  }
  return { obj: grupo, atualizar };
}

// Gotas de verdade (esferas brilhantes), para planos em que o tamanho precisa ser comparado
export function criarGotas3D({ n = 200, seed = 3 } = {}) {
  const geo = new THREE.SphereGeometry(1, 20, 14);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#d8f2ff', emissive: '#3f93c4', emissiveIntensity: 0.55, roughness: 0.04, metalness: 0.25, clearcoat: 1, envMapIntensity: 2.2 });
  const obj = new THREE.InstancedMesh(geo, mat, n);
  obj.frustumCulled = false;
  const r = rng(seed);
  const base = Array.from({ length: n }, () => ({ f: r(), a: r() * TAU, q: Math.sqrt(r()), k: r(), j: r() }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  function atualizar(t, { origens, vento = [0, 0, 0], queda = 1.4, abre = 0.3, raio = 0.04, vida = 2, yMin = 0.5, turb = 0.05 }) {
    base.forEach((b, i) => {
      const o = origens[i % origens.length];
      const idade = (((t / vida + b.f) % 1) + 1) % 1 * vida, k = idade / vida;
      const rad = abre * b.q * Math.min(1, idade * 1.4 + 0.08), vi = idade * (0.8 + b.k * 0.4);
      const x = o.x + Math.cos(b.a) * rad + vento[0] * Math.pow(vi, 1.5) + Math.sin(idade * 5 + b.a * 3) * turb * k;
      const y = o.y - queda * vi + vento[1] * Math.pow(vi, 1.4) + Math.cos(idade * 4 + b.j * 9) * turb * 0.5 * k;
      const z = o.z + Math.sin(b.a) * rad + Math.cos(idade * 6 + b.j * 7) * turb * k;
      const s = y < yMin ? 0 : raio * (0.75 + b.j * 0.5) * Math.min(1, idade * 8);
      m.compose(V(x, y, z), q, V(s, s * 1.12, s)); obj.setMatrixAt(i, m);
    });
    obj.instanceMatrix.needsUpdate = true;
  }
  return { obj, atualizar };
}
