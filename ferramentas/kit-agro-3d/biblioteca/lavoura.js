// Lavoura 3D: fileiras de soja (folhas com frente e verso, instanciadas), plantas "herói" para o corte raio-X
// e chão com fileiras. Reaproveita o shader da folhagem do cafezal (balanço, mapa de cobertura, gotas, fatia).
import * as THREE from 'three';
import { canvasTex, rng } from './materiais.js';
import { criarFolhagem } from './cafe.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const ALTURA = 1.2;   // altura da planta baixa em destaque (m)
export const ALTA = 2.5;     // altura da lavoura "alta e fechada"
export const PASSO = 0.9;    // espaço entre fileiras (m), ao longo de x

function texChao() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(5);
    g.fillStyle = '#5b3d27'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.globalAlpha = 0.22; g.fillStyle = r() > 0.5 ? '#6d4a30' : '#432b1a'; g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5); }
    g.globalAlpha = 1;
    for (let k = 0; k < 10; k++) {
      const cx = k * w / 10, l = w / 10 * 0.62;
      const gr = g.createLinearGradient(cx - l / 2, 0, cx + l / 2, 0);
      gr.addColorStop(0, 'rgba(84,160,52,0)'); gr.addColorStop(0.3, '#58a835'); gr.addColorStop(0.5, '#6dbd42'); gr.addColorStop(0.7, '#58a835'); gr.addColorStop(1, 'rgba(84,160,52,0)');
      g.fillStyle = gr; g.fillRect(cx - l / 2, 0, l, h);
      g.fillRect(cx - l / 2 + w, 0, l, h);
      for (let i = 0; i < 700; i++) { g.globalAlpha = 0.35; g.fillStyle = r() > 0.5 ? '#8bd25a' : '#2f6d22'; g.beginPath(); g.arc(cx + (r() - 0.5) * l * 0.9, r() * h, 2 + r() * 5, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }, { repeat: [34, 34] });
}
function texSolo() {
  return canvasTex(512, 256, (g, w, h) => {
    const r = rng(9);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a2c18'); gr.addColorStop(0.4, '#5d3a22'); gr.addColorStop(1, '#2d1b10');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.3; g.fillStyle = r() > 0.5 ? '#2a170b' : '#8a6038'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  });
}

export function criarLavoura(scene) {
  const U = {
    uT: { value: 0 }, uSopro: { value: 0 }, uFlip: { value: 0 }, uTop: { value: ALTURA }, uC: { value: V(0, 0, 1.6) },
    uCob: { value: V(0.5, 0.5, 0.5) }, uMapa: { value: 0 }, uBaixo: { value: 1 }, uGotas: { value: 0 },
    uGotasEsc: { value: 52 }, uFatia: { value: 0 }, uFatiaZ: { value: 0 }, uFatiaX: { value: 1.7 },
  };
  const r = rng(11);
  const novo = () => ({ M: [], C: [], ramos: [] });
  let M, C, ramos;
  const usar = (l) => { ({ M, C, ramos } = l); };
  const base = new THREE.Matrix4();
  const verde = () => { const k = 0.8 + r() * 0.34; return [k * (0.9 + r() * 0.2), k, k * (0.88 + r() * 0.15)]; };
  function folha(p, dir, L) {
    const x = dir.clone().normalize(), up = V(0, 1, 0), y = up.clone().addScaledVector(x, -x.dot(up)).normalize(), z = new THREE.Vector3().crossVectors(x, y);
    base.makeBasis(x.multiplyScalar(L), y.multiplyScalar(L), z.multiplyScalar(L)).setPosition(p);
    M.push(base.clone()); C.push(verde());
  }
  function ramo(a, b, raio) {
    const d = b.clone().sub(a), len = d.length();
    base.compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(raio, len, raio));
    ramos.push(base.clone());
  }
  // planta de soja: haste com folhas de três folíolos em cada nó; alta=true → lavoura fechada, mais alta e densa
  function planta(cx, cz, esc, alta = false, dens = 1) {
    const H = (alta ? ALTA : ALTURA) * esc, nos = Math.round((alta ? 11 : 7) * (0.7 + 0.3 * dens)), LF = (alta ? 0.5 : 0.42) * esc;
    ramo(V(cx, 0, cz), V(cx + (r() - 0.5) * 0.04, H * 0.98, cz), (alta ? 0.03 : 0.018) * esc);
    for (let k = 0; k < nos; k++) {
      const t = k / (nos - 1), y = (0.16 + t * 0.82) * H, np = alta ? 3 : 2 + (k % 2);
      for (let b = 0; b < np; b++) {
        const az = k * 2.4 + b * TAU / np + (r() - 0.5) * 0.5, dir = V(Math.cos(az), 0, Math.sin(az));
        const lp = (0.14 + 0.34 * Math.sin(Math.PI * (0.15 + 0.85 * t))) * esc * (alta ? 1.35 : 1);
        const queda = 0.05 + 0.12 * (1 - t);
        const fim = V(cx, y, cz).addScaledVector(dir, lp).add(V(0, -queda * lp, 0));
        ramo(V(cx, y, cz), fim, 0.008 * esc);
        for (const yaw of [0, 0.75, -0.75]) {
          const dd = dir.clone().applyAxisAngle(V(0, 1, 0), yaw); dd.y = -0.12 - 0.22 * (1 - t) + (r() - 0.5) * 0.16;
          folha(fim.clone().addScaledVector(dd.clone().setY(0).normalize(), yaw === 0 ? 0.02 : 0.0), dd, LF * (yaw === 0 ? 1.08 : 0.9) * (0.88 + r() * 0.24));
        }
      }
    }
  }
  // heróis para o corte raio-X: uma fileira vista de lado (x) em z≈0
  const heroBaixa = novo(), heroAlta = novo(), resto = novo(), restoAlta = novo();
  usar(heroBaixa); for (let i = -4; i <= 4; i++) planta(i * 0.4 + (r() - 0.5) * 0.1, (r() - 0.5) * 0.12, 0.95 + r() * 0.15, false);
  usar(heroAlta); for (let i = -5; i <= 5; i++) planta(i * 0.34 + (r() - 0.5) * 0.08, (r() - 0.5) * 0.1, 0.95 + r() * 0.15, true);
  usar(resto);
  for (let ix = -11; ix <= 11; ix++) for (let iz = -26; iz <= 16; iz++) {
    const x = ix * PASSO, z = iz * 0.5 + (r() - 0.5) * 0.12;
    planta(x + (r() - 0.5) * 0.06, z, 0.9 + r() * 0.25, false, Math.abs(ix) < 5 ? 1 : 0.5);
  }
  usar(restoAlta);
  for (let ix = -7; ix <= 7; ix++) for (let iz = -22; iz <= 12; iz++) planta(ix * PASSO + (r() - 0.5) * 0.08, iz * 0.5 + (r() - 0.5) * 0.12, 0.92 + r() * 0.2, true, 1);
  const ramoMat = new THREE.MeshStandardMaterial({ color: '#4f7a2e', roughness: 0.8 });
  const montar = (l) => {
    const g = new THREE.Group();
    const folhagem = criarFolhagem(U, l.M, l.C);
    const rm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.3, 1, 5), ramoMat, l.ramos.length);
    l.ramos.forEach((m, i) => rm.setMatrixAt(i, m)); rm.castShadow = true; rm.frustumCulled = false;
    g.add(folhagem, rm); scene.add(g); return g;
  };
  const baixaG = montar(heroBaixa), altaG = montar(heroAlta), restoG = montar(resto), campoAltoG = montar(restoAlta);

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(306, 306), new THREE.MeshStandardMaterial({ map: texChao(), roughness: 0.95 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);
  const colinas = new THREE.Group();
  for (const [x, z, w, h, cor] of [[-60, -170, 150, 40, '#4f8d4a'], [50, -190, 190, 54, '#5a9a58'], [-170, -120, 120, 30, '#477f43'], [190, -130, 140, 38, '#4f8d4a'], [0, -230, 260, 70, '#7aab86']]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: cor, roughness: 1, fog: true }));
    m.scale.set(w, h, w * 0.6); m.position.set(x, -2, z); colinas.add(m);
  }
  scene.add(colinas);
  const solo = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.6, 0.7), [new THREE.MeshStandardMaterial({ color: '#3a2415' }), new THREE.MeshStandardMaterial({ color: '#3a2415' }), new THREE.MeshStandardMaterial({ color: '#4d7f2f' }), new THREE.MeshStandardMaterial({ color: '#2a170b' }), new THREE.MeshStandardMaterial({ map: texSolo(), roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: texSolo(), roughness: 0.95 })]);
  solo.position.set(0, -0.3, 0); solo.visible = false; scene.add(solo);

  // p.fatia = {z, esp, x, alta}; p.mundo: 'campo' (padrão) | 'nenhum'
  function ajustar(p = {}, T = 0) {
    U.uT.value = T;
    U.uSopro.value = p.sopro ?? 0; U.uFlip.value = p.flip ?? 0;
    U.uC.value.set(...(p.jato ? [p.jato.x, p.jato.z, p.jato.raio] : [0, 0, 0.001]));
    const f = p.fatia, alta = !!f?.alta;
    U.uTop.value = alta ? ALTA : ALTURA;
    const m = p.mapa; U.uMapa.value = m && m.tinge !== false ? (m.alfa ?? 1) : 0; if (m) { U.uCob.value.set(...m.cob); U.uBaixo.value = m.baixo ?? 1; }
    U.uGotas.value = p.gotas ?? (m ? 1 : 0); U.uGotasEsc.value = p.gotasEsc ?? 52;
    U.uFatia.value = f ? (f.esp ?? 0.3) : 0; U.uFatiaZ.value = f?.z ?? 0; U.uFatiaX.value = f?.x ?? 1.9;
    const planos = f ? [new THREE.Plane(V(0, 0, 1), -(f.z ?? 0) + (f.esp ?? 0.3)), new THREE.Plane(V(0, 0, -1), (f.z ?? 0) + (f.esp ?? 0.3)), new THREE.Plane(V(1, 0, 0), (f.x ?? 1.9)), new THREE.Plane(V(-1, 0, 0), (f.x ?? 1.9))] : null;
    { const liga = !!ramoMat.clippingPlanes !== !!planos; ramoMat.clippingPlanes = planos; if (liga) ramoMat.needsUpdate = true; }
    const iso = !!f || !!p.isolado;
    baixaG.visible = !!f && !alta; altaG.visible = alta;
    chao.visible = !iso && p.mundo !== 'nenhum'; colinas.visible = chao.visible; restoG.visible = chao.visible && !p.alta; campoAltoG.visible = chao.visible && !!p.alta;
    solo.visible = !!f; solo.position.z = f?.z ?? 0; solo.scale.x = alta ? 1.1 : 1;
  }
  return { U, ajustar, chao, colinas, solo };
}
