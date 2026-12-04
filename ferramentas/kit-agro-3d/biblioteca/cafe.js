// Cafezal 3D: pés de café com tronco, ramos, folhas (frente e verso) e frutos, tudo instanciado.
// O balanço das folhas, o mapa de cobertura (verde = recebeu, vermelho = não recebeu), as gotas pousadas
// e o corte transversal ("fatia") são calculados no shader — cada quadro é função pura do tempo.
import * as THREE from 'three';
import { canvasTex, rng } from './materiais.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const ALTURA = 2.3;          // altura do pé de café em destaque (m)
export const RAIO = 1.15;           // raio da copa na base

// ---------- folha: oval pontuda, dobrada na nervura, com frente (escura) e verso (clara) ----------
function folhaGeo() {
  const nu = 10, nv = 4;
  const larg = (u) => Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.04 + u * 0.93)), 0.8) * 0.5 * 0.46;
  const topo = { p: [], n: [], i: [] }, N = (nu + 1) * (nv * 2 + 1);
  for (let i = 0; i <= nu; i++) for (let j = -nv; j <= nv; j++) {
    const u = i / nu, v = j / nv, w = larg(u);
    topo.p.push(u, -u * u * 0.09 + Math.abs(v) * w * 0.35 - Math.sin(u * 3.1) * 0.01, v * w); topo.uv = (topo.uv || []); topo.uv.push(u, v);
  }
  const W = nv * 2 + 1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv * 2; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    topo.i.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(topo.p, 3)); g.setIndex(topo.i); g.computeVertexNormals();
  const gb = g.clone(); // verso: normal invertida, enrolado ao contrário
  const idx = gb.index.array.slice(); for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  gb.setIndex(new THREE.BufferAttribute(idx, 1));
  const nb = gb.attributes.normal; for (let k = 0; k < nb.count; k++) nb.setXYZ(k, -nb.getX(k), -nb.getY(k), -nb.getZ(k));
  const pb = gb.attributes.position; for (let k = 0; k < pb.count; k++) pb.setY(k, pb.getY(k) - 0.006);
  const face = (n, v) => new THREE.Float32BufferAttribute(new Float32Array(n).fill(v), 1);
  g.setAttribute('face', face(N, 0)); gb.setAttribute('face', face(N, 1));
  const cor = (n, r, gg, b) => { const a = new Float32Array(n * 3); for (let k = 0; k < n; k++) { a[k * 3] = r; a[k * 3 + 1] = gg; a[k * 3 + 2] = b; } return new THREE.BufferAttribute(a, 3); };
  g.setAttribute('color', cor(N, 0.17, 0.5, 0.2)); gb.setAttribute('color', cor(N, 0.5, 0.74, 0.36));
  const off = g.attributes.position.count;
  const pos = new Float32Array([...g.attributes.position.array, ...gb.attributes.position.array]);
  const nor = new Float32Array([...g.attributes.normal.array, ...gb.attributes.normal.array]);
  const fa = new Float32Array([...g.attributes.face.array, ...gb.attributes.face.array]);
  const co = new Float32Array([...g.attributes.color.array, ...gb.attributes.color.array]);
  const ix = new Uint32Array([...g.index.array, ...Array.from(gb.index.array, (k) => k + off)]);
  const luv = new Float32Array([...topo.uv, ...topo.uv]);
  const out = new THREE.BufferGeometry();
  out.setAttribute('luv', new THREE.BufferAttribute(luv, 2));
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('face', new THREE.BufferAttribute(fa, 1)); out.setAttribute('color', new THREE.BufferAttribute(co, 3)); out.setIndex(new THREE.BufferAttribute(ix, 1));
  return out;
}

// ---------- shader da folhagem ----------
const CAB = `
uniform float uT, uSopro, uFlip, uTop; uniform vec3 uC;
attribute float face; attribute vec2 luv; varying float vFace; varying vec3 vW; varying vec2 vL;
float anguloFolha(vec3 ip){
  float d = length(ip.xz - uC.xy);
  float m = 1.0 - smoothstep(uC.z * 0.45, uC.z, d);
  float fase = fract(sin(dot(ip, vec3(12.9898, 78.233, 37.719))) * 43758.5453) * 6.2831;
  float osc = sin(uT * 11.0 + fase) * 0.6 + sin(uT * 17.3 + fase * 1.7) * 0.4;
  return m * (uSopro * osc * 0.5 + uFlip * (0.55 + 0.4 * sin(fase * 2.3)));
}`;
const FRAG_CAB = `
uniform vec3 uCob; uniform float uGotasEsc; uniform float uMapa, uBaixo, uTop, uGotas, uFatia, uFatiaZ, uFatiaX;
varying float vFace; varying vec3 vW; varying vec2 vL;`;

export function criarFolhagem(U, matrizes, cores) {
  const geo = folhaGeo();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, side: THREE.FrontSide });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${CAB}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float ang = anguloFolha(vec3(instanceMatrix[3])); float ca = cos(ang), sa = sin(ang);
        objectNormal = vec3(ca * objectNormal.x - sa * objectNormal.y, sa * objectNormal.x + ca * objectNormal.y, objectNormal.z);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed = vec3(ca * transformed.x - sa * transformed.y, sa * transformed.x + ca * transformed.y, transformed.z); vFace = face; vL = luv;`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n vW = (instanceMatrix * vec4(transformed, 1.0)).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_CAB}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uFatia > 0.0 && (abs(vW.z - uFatiaZ) > uFatia || abs(vW.x) > uFatiaX)) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nerv = (1.0 - smoothstep(0.0, 0.035, abs(vL.y))) * 0.7 + (1.0 - smoothstep(0.0, 0.06, abs(fract(vL.x * 6.0 - abs(vL.y) * 1.3) - 0.5))) * step(abs(vL.y), 0.88) * 0.42;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + vec3(0.05, 0.07, 0.02), nerv * 0.7);
        float hh = clamp(vW.y / uTop, 0.0, 1.0);
        float cov = hh < 0.5 ? mix(uCob.x, uCob.y, hh * 2.0) : mix(uCob.y, uCob.z, (hh - 0.5) * 2.0);
        cov = clamp(cov * mix(1.0, uBaixo, vFace), 0.0, 1.0);
        vec3 mapaCor = mix(vec3(1.0, 0.16, 0.22), vec3(0.16, 0.95, 0.42), smoothstep(0.15, 0.7, cov));
        diffuseColor.rgb = mix(diffuseColor.rgb, mapaCor * 0.82, uMapa * 0.8);
        vec3 cel = floor(vW * uGotasEsc); float hs = fract(sin(dot(cel, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float gota = (1.0 - smoothstep(0.1, 0.22, length(fract(vW * uGotasEsc) - 0.5))) * step(1.0 - 0.2 * cov * uGotas, hs);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.97, 1.0), gota);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(0.25, 0.75, 1.0) * gota * 0.95 + mapaCor * uMapa * 0.16;`);
  };
  const m = new THREE.InstancedMesh(geo, mat, matrizes.length);
  const c = new THREE.Color();
  matrizes.forEach((mx, i) => { m.setMatrixAt(i, mx); c.setRGB(...cores[i]); m.setColorAt(i, c); });
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  return m;
}

// ---------- texturas ----------
function texChao() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(5);
    g.fillStyle = '#4d7f2f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.globalAlpha = 0.16; g.fillStyle = r() > 0.5 ? '#6ba43c' : '#35641f'; g.fillRect(r() * w, r() * h, 3 + r() * 5, 8 + r() * 16); }
    g.globalAlpha = 1;
    const gr = g.createLinearGradient(w * 0.3, 0, w * 0.7, 0); gr.addColorStop(0, 'rgba(70,42,24,0)'); gr.addColorStop(0.18, 'rgba(70,42,24,1)'); gr.addColorStop(0.82, 'rgba(70,42,24,1)'); gr.addColorStop(1, 'rgba(70,42,24,0)');
    g.fillStyle = gr; g.fillRect(w * 0.3, 0, w * 0.4, h);
    for (let i = 0; i < 5000; i++) { g.globalAlpha = 0.28; g.fillStyle = r() > 0.5 ? '#2c1a0e' : '#7a5033'; g.fillRect(w * (0.34 + r() * 0.32), r() * h, 2 + r() * 6, 2 + r() * 5); }
    g.globalAlpha = 1;
  }, { repeat: [90, 90] });
}
function texSolo() {
  return canvasTex(512, 256, (g, w, h) => {
    const r = rng(9);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a2c18'); gr.addColorStop(0.4, '#5d3a22'); gr.addColorStop(1, '#2d1b10');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.3; g.fillStyle = r() > 0.5 ? '#2a170b' : '#8a6038'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, TAU); g.fill(); }
    g.globalAlpha = 0.5; g.strokeStyle = '#1b0f07'; g.lineWidth = 3;
    for (let i = 0; i < 14; i++) { g.beginPath(); let x = r() * w, y = 0; g.moveTo(x, y); while (y < h * (0.4 + r() * 0.5)) { x += (r() - 0.5) * 22; y += 12 + r() * 10; g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = 1;
  });
}

// ---------- o cafezal ----------
export function criarCafezal(scene) {
  const U = {
    uT: { value: 0 }, uSopro: { value: 0 }, uFlip: { value: 0 }, uTop: { value: ALTURA }, uC: { value: V(0, 0, 1.6) },
    uCob: { value: V(0.5, 0.5, 0.5) }, uMapa: { value: 0 }, uBaixo: { value: 1 }, uGotas: { value: 0 },
    uGotasEsc: { value: 52 }, uFatia: { value: 0 }, uFatiaZ: { value: 0 }, uFatiaX: { value: 1.7 },
  };
  const r = rng(11);
  const novo = () => ({ M: [], C: [], ramos: [], frutos: [], corFruto: [] });
  const heroL = novo(), restoL = novo();
  let M, C, ramos, frutos, corFruto;
  const usar = (l) => { ({ M, C, ramos, frutos, corFruto } = l); };
  const base = new THREE.Matrix4(), tmp = new THREE.Matrix4();
  const verde = () => { const k = 0.82 + r() * 0.32; return [k * (0.9 + r() * 0.2), k, k * (0.9 + r() * 0.15)]; };

  function folha(p, dir, L) {
    // dir: direção da ponta (horizontal, já girada); normal ≈ para cima
    const x = dir.clone().normalize(), up = V(0, 1, 0), y = up.clone().addScaledVector(x, -x.dot(up)).normalize(), z = new THREE.Vector3().crossVectors(x, y);
    base.makeBasis(x.multiplyScalar(L), y.multiplyScalar(L), z.multiplyScalar(L)).setPosition(p);
    M.push(base.clone()); C.push(verde());
  }
  function ramo(a, b, raio) {
    const d = b.clone().sub(a), len = d.length();
    base.compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(raio, len, raio));
    ramos.push(base.clone());
  }
  function fruto(p, esc) {
    const s = (0.03 + r() * 0.012) * esc;
    base.compose(p, new THREE.Quaternion(), V(s, s * 1.12, s)); frutos.push(base.clone());
    const q = r(); corFruto.push(q < 0.55 ? [0.78, 0.07, 0.1] : q < 0.72 ? [0.96, 0.46, 0.1] : [0.28, 0.6, 0.18]);
  }
  function pe(cx, cz, esc, dens, extra = false) {
    const H = ALTURA * esc, tiers = Math.round(8 + 7 * dens) + (extra ? 5 : 0), nb = extra ? 7 : dens > 0.6 ? 4 : 3;
    ramo(V(cx, 0, cz), V(cx, H * 0.97, cz), 0.045 * esc);
    for (let k = 0; k < tiers; k++) {
      const t = k / (tiers - 1), y = (0.3 + t * (ALTURA - 0.5)) * esc, Rk = (RAIO * (1 - 0.93 * Math.pow(t, 1.55)) + 0.14) * esc;
      for (let b = 0; b < nb; b++) {
        const az = k * 2.4 + b * TAU / nb + (r() - 0.5) * 0.45, len = Rk * (0.85 + r() * 0.3), dir = V(Math.cos(az), 0, Math.sin(az));
        const pts = [V(cx, y, cz)]; for (let s = 1; s <= 3; s++) pts.push(V(cx, y, cz).addScaledVector(dir, len * s / 3).add(V(0, 0.05 * esc * s - 0.045 * esc * s * s * 0.5, 0)));
        for (let s = 0; s < 3; s++) ramo(pts[s], pts[s + 1], 0.016 * esc * (1 - s * 0.25));
        const paso = (extra ? 0.085 : 0.13 / dens) * esc;
        for (let d = len * 0.2; d < len; d += paso) {
          const s = d / len, p = V(cx, y, cz).addScaledVector(dir, d).add(V(0, 0.05 * esc * s * 3 - 0.07 * esc * s * s * 3, 0)), L = (0.34 - 0.11 * s) * esc * (0.85 + r() * 0.3) * (dens < 0.6 ? 1.35 : 1);
          for (const lado of [1, -1]) {
            const yaw = lado * (1.0 + (r() - 0.5) * 0.5), dd = dir.clone().applyAxisAngle(V(0, 1, 0), yaw); dd.y = -0.18 + (r() - 0.5) * 0.3;
            folha(p, dd, L);
            if (dens > 0.6 && r() > 0.55) { const d2 = dir.clone().applyAxisAngle(V(0, 1, 0), lado * (1.9 + r() * 0.5)); d2.y = -0.1 + (r() - 0.5) * 0.4; folha(p.clone().add(V(0, 0.03 * esc, 0)), d2, L * 0.9); }
          }
          if (dens > 0.6 && r() > 0.5) for (let q = 0; q < 2 + Math.floor(r() * 2); q++) fruto(p.clone().add(V((r() - 0.5) * 0.12, -0.06 * esc, (r() - 0.5) * 0.12)), esc);
        }
        const fim = pts[3]; for (const lado of [1, -1]) { const dd = dir.clone().applyAxisAngle(V(0, 1, 0), lado * 0.5); dd.y = -0.2; folha(fim, dd, 0.26 * esc); }
      }
    }
  }
  // fileiras ao longo de z; o pé x=0,z=0 é o "herói" (completo e denso) e fica em malhas separadas
  usar(heroL); pe(0, 0, 1, 1, true);
  usar(restoL);
  for (let ix = -2; ix <= 2; ix++) for (let iz = 0; iz < 26; iz++) {
    const x = ix * 3.4, z = 6 - iz * 1.5 - (ix === 0 ? 0 : 0.4 * (ix % 2));
    if (ix === 0 && Math.abs(z) < 0.05) continue;
    const perto = Math.abs(ix) <= 1 && z > -7;
    pe(x, z, 0.92 + r() * 0.2, perto ? 1 : 0.4);
  }
  const ramoMat = new THREE.MeshStandardMaterial({ color: '#5b3b24', roughness: 0.85 });
  const frutoMat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0 });
  const montar = (l) => {
    const g = new THREE.Group();
    const folhagem = criarFolhagem(U, l.M, l.C);
    const rm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.3, 1, 7), ramoMat, l.ramos.length);
    l.ramos.forEach((m, i) => rm.setMatrixAt(i, m)); rm.castShadow = true; rm.frustumCulled = false;
    const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), frutoMat, l.frutos.length);
    const cc = new THREE.Color(); l.frutos.forEach((m, i) => { fm.setMatrixAt(i, m); cc.setRGB(...l.corFruto[i]); fm.setColorAt(i, cc); }); fm.frustumCulled = false; fm.castShadow = true;
    g.add(folhagem, rm, fm); scene.add(g); return g;
  };
  const heroiG = montar(heroL), restoG = montar(restoL);


  // macro: galho grande e isolado (x=40) para os quadros de folha de perto
  const macroG = new THREE.Group(); macroG.visible = false; scene.add(macroG);
  {
    const mM = [], mC = [], mx = new THREE.Matrix4(), rr = rng(31), MX = 40, MY = 1.5;
    const galho = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 2.8, 12), ramoMat); galho.rotation.z = Math.PI / 2 + 0.08; galho.position.set(MX + 0.7, MY, 0); galho.castShadow = true; macroG.add(galho);
    for (let i = 0; i < 6; i++) {
      const x = MX - 0.5 + i * 0.5; const y = MY + 0.06 * (i - 2) * -0.4 - 0.02 * i;
      for (const lado of [1, -1]) {
        const dir = V(0.9 + (rr() - 0.5) * 0.2, -0.1 + (rr() - 0.5) * 0.2, lado * 0.55).normalize(), up = V(0, 1, 0), xx = dir.clone(), yy = up.clone().addScaledVector(xx, -xx.dot(up)).normalize(), zz = new THREE.Vector3().crossVectors(xx, yy), L = 0.98 - i * 0.05;
        mx.makeBasis(xx.multiplyScalar(L), yy.multiplyScalar(L), zz.multiplyScalar(L)).setPosition(V(x, y, 0)); mM.push(mx.clone()); mC.push([0.95 + rr() * 0.1, 1, 0.95]);
      }
      for (let q = 0; q < 3; q++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), new THREE.MeshStandardMaterial({ color: q === 1 ? '#f0731c' : '#c9141f', roughness: 0.3 })); f.scale.y = 1.12; f.position.set(x + (rr() - 0.5) * 0.12, y - 0.09 - rr() * 0.05, (rr() - 0.5) * 0.14); f.castShadow = true; macroG.add(f); }
    }
    macroG.add(criarFolhagem(U, mM, mC));
  }

  // chão, colinas ao fundo e bloco de solo (corte)
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(306, 306), new THREE.MeshStandardMaterial({ map: texChao(), roughness: 0.95 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);
  const colinas = new THREE.Group();
  for (const [x, z, w, h, cor] of [[-60, -170, 150, 46, '#3c7d5a'], [50, -190, 190, 62, '#4a8a68'], [-170, -120, 120, 34, '#356f50'], [190, -130, 140, 44, '#3c7d5a'], [0, -230, 260, 80, '#6a9d86']]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: cor, roughness: 1, fog: true }));
    m.scale.set(w, h, w * 0.6); m.position.set(x, -2, z); colinas.add(m);
  }
  scene.add(colinas);
  const solo = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.8, 0.7), [new THREE.MeshStandardMaterial({ color: '#3a2415' }), new THREE.MeshStandardMaterial({ color: '#3a2415' }), new THREE.MeshStandardMaterial({ color: '#4d7f2f' }), new THREE.MeshStandardMaterial({ color: '#2a170b' }), new THREE.MeshStandardMaterial({ map: texSolo(), roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: texSolo(), roughness: 0.95 })]);
  solo.position.set(0, -0.4, 0); solo.receiveShadow = true; solo.visible = false; scene.add(solo);

  function ajustar(p = {}, T = 0) {
    U.uT.value = T;
    U.uSopro.value = p.sopro ?? 0; U.uFlip.value = p.flip ?? 0;
    U.uC.value.set(...(p.jato ? [p.jato.x, p.jato.z, p.jato.raio] : [0, 0, 0.001]));
    const m = p.mapa; U.uMapa.value = m && m.tinge !== false ? (m.alfa ?? 1) : 0; if (m) { U.uCob.value.set(...m.cob); U.uBaixo.value = m.baixo ?? 1; }
    U.uGotas.value = p.gotas ?? (m ? 1 : 0); U.uGotasEsc.value = p.gotasEsc ?? 52;
    const f = p.fatia; U.uFatia.value = f ? (f.esp ?? 0.3) : 0; U.uFatiaZ.value = f?.z ?? 0; U.uFatiaX.value = f?.x ?? 1.75;
    const planos = f ? [new THREE.Plane(V(0, 0, 1), -(f.z ?? 0) + (f.esp ?? 0.3)), new THREE.Plane(V(0, 0, -1), (f.z ?? 0) + (f.esp ?? 0.3)), new THREE.Plane(V(1, 0, 0), (f.x ?? 1.75)), new THREE.Plane(V(-1, 0, 0), (f.x ?? 1.75))] : null;
    for (const mt of [ramoMat, frutoMat]) { const liga = !!mt.clippingPlanes !== !!planos; mt.clippingPlanes = planos; if (liga) mt.needsUpdate = true; }
    macroG.visible = !!p.macro;
    const iso = !!f || !!p.isolado || !!p.macro;
    chao.visible = !iso; colinas.visible = !iso; restoG.visible = !iso; solo.visible = iso && (f?.solo !== false); solo.position.z = f?.z ?? 0; solo.scale.z = f ? 1 : 3.4;
  }
  return { U, ajustar, chao, colinas, solo };
}
