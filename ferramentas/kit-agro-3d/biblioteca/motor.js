// Motor de render: céu, luz de sol com sombra suave, luz ambiente por imagem, oclusão de contato,
// brilho dos LEDs e foco seletivo. Tudo é função do tempo (render determinístico).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const CLIMAS = {
  dia: { topo: '#3f8fe0', meio: '#9fd0f6', horiz: '#e4f2fb', sol: '#fff1d6', solI: 3.1, solDir: [-0.55, 0.78, 0.35], hemiC: '#cfe6ff', hemiS: '#6f7f46', hemiI: 0.75, nevoa: '#d3e8f5', nuvem: 0.55, exp: 1.0 },
  calor: { topo: '#5d9bd8', meio: '#cfe0e6', horiz: '#fbeccb', sol: '#ffe0a8', solI: 3.7, solDir: [-0.3, 0.9, 0.25], hemiC: '#ffeccc', hemiS: '#8a7440', hemiI: 0.8, nevoa: '#f1e6cc', nuvem: 0.2, exp: 1.03 },
  amanhecer: { topo: '#42558f', meio: '#c98fa0', horiz: '#ffcf96', sol: '#ffb066', solI: 2.4, solDir: [-0.85, 0.2, -0.45], hemiC: '#aab6e8', hemiS: '#4c4a3c', hemiI: 0.85, nevoa: '#e8c3a8', nuvem: 0.35, exp: 0.98 },
  vento: { topo: '#5b83b8', meio: '#a9c3da', horiz: '#dde7ee', sol: '#f4ecdf', solI: 2.5, solDir: [-0.6, 0.65, 0.4], hemiC: '#cddcf0', hemiS: '#5f6b48', hemiI: 0.9, nevoa: '#cfdde8', nuvem: 0.85, exp: 0.98 },
  vitrine: { topo: '#8fa6b8', meio: '#c3d2dc', horiz: '#d9e2e8', sol: '#fff4e4', solI: 2.4, solDir: [-0.5, 0.8, 0.5], hemiC: '#e8f2fa', hemiS: '#7d878e', hemiI: 0.9, nevoa: '#d3dde3', nuvem: 0, exp: 0.98 },
  espaco: { topo: '#02050f', meio: '#050c1f', horiz: '#081530', sol: '#fff3df', solI: 3.0, solDir: [-0.55, 0.5, 0.67], hemiC: '#6f8fc4', hemiS: '#0a1226', hemiI: 0.5, nevoa: '#050c1f', nuvem: 0, exp: 1.05 },
  estudio: { topo: '#1a222b', meio: '#2b3742', horiz: '#46535f', sol: '#fff3e0', solI: 3.0, solDir: [-0.55, 0.75, 0.55], hemiC: '#b9cde0', hemiS: '#232a30', hemiI: 0.9, nevoa: '#46535f', nuvem: 0, exp: 1.05 },
};

const SKY_VS = 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const SKY_FS = `
uniform vec3 topo, meio, horiz, solCor; uniform vec3 solDir; uniform float nuvem, tempo, solVis;
varying vec3 vDir;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float ru(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<6;i++){ s+=a*ru(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
void main(){
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(horiz, meio, smoothstep(0.0, 0.16, h));
  c = mix(c, topo, smoothstep(0.12, 0.75, h));
  float sd = max(dot(d, normalize(solDir)), 0.0);
  c += solCor * (pow(sd, 900.0) * 6.0 + pow(sd, 24.0) * 0.28 + pow(sd, 5.0) * 0.10) * solVis;
  if (nuvem > 0.001 && d.y > 0.0) {
    vec2 uv = d.xz / (d.y + 0.16) * 1.25 + vec2(tempo * 0.012, 0.0);
    float n = fbm(uv + fbm(uv * 1.7) * 0.6);
    float m = smoothstep(0.58 - nuvem * 0.16, 0.86, n) * smoothstep(0.015, 0.16, d.y);
    float luz = smoothstep(0.55, 0.95, fbm(uv * 1.6 - solDir.xz * 0.12));
    vec3 cn = mix(mix(meio, vec3(1.0), 0.72), mix(horiz, vec3(1.0), 0.92), luz);
    c = mix(c, cn, m * 0.92);
  }
  if (d.y < 0.0) c = mix(horiz, horiz * 0.55, clamp(-d.y * 3.0, 0.0, 1.0));
  gl_FragColor = vec4(c, 1.0);
}`;

export function criarMotor(canvas, W, H) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 1500);

  const uni = {
    topo: { value: new THREE.Color() }, meio: { value: new THREE.Color() }, horiz: { value: new THREE.Color() },
    solCor: { value: new THREE.Color() }, solDir: { value: new THREE.Vector3() }, nuvem: { value: 0 }, tempo: { value: 0 }, solVis: { value: 1 },
  };
  const domo = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni, vertexShader: SKY_VS, fragmentShader: SKY_FS }));
  domo.renderOrder = -10; domo.frustumCulled = false; domo.userData.noAO = true; scene.add(domo);

  const sol = new THREE.DirectionalLight('#ffffff', 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(3072, 3072);
  sol.shadow.bias = -0.0002;
  sol.shadow.normalBias = 0.025;
  sol.shadow.radius = 4;
  scene.add(sol, sol.target);
  const hemi = new THREE.HemisphereLight('#ffffff', '#445533', 1);
  scene.add(hemi);
  // contraluz que recorta as silhuetas
  const recorte = new THREE.DirectionalLight('#dbeaff', 0.9); scene.add(recorte, recorte.target);
  scene.fog = new THREE.Fog('#d3e8f5', 30, 260);

  let envAtual = null;
  const envs = {};
  function clima(nome, { nevoa = [30, 260], sombra = 14, alvo = [0, 0, 0], softbox = false, mistura = null } = {}) {
    let c = CLIMAS[nome];
    if (mistura && mistura[1] > 0) {
      const [outro, k] = mistura, a = c, b = CLIMAS[outro];
      const cor = (x, y) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
      const num = (x, y) => x + (y - x) * k;
      c = {};
      for (const ch of Object.keys(a)) c[ch] = typeof a[ch] === 'string' ? cor(a[ch], b[ch]) : Array.isArray(a[ch]) ? a[ch].map((v, i) => num(v, b[ch][i])) : num(a[ch], b[ch]);
    }
    uni.topo.value.set(c.topo); uni.meio.value.set(c.meio); uni.horiz.value.set(c.horiz);
    uni.solCor.value.set(c.sol); uni.solDir.value.set(...c.solDir).normalize(); uni.nuvem.value = c.nuvem;
    uni.solVis.value = ['estudio', 'vitrine', 'espaco'].includes(nome) ? 0 : 1;
    const chave = nome + (softbox ? '+sb' : '');
    if (envAtual !== chave) {
      if (!envs[chave]) {
        const s = new THREE.Scene();
        const d2 = domo.clone(); d2.scale.setScalar(0.05); s.add(d2);
        const chao = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: c.hemiS }));
        chao.rotation.x = -Math.PI / 2; chao.position.y = -4; s.add(chao);
        if (softbox) {
          const luz = (w, h, pos, i, cor = '#ffffff') => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(i), side: THREE.DoubleSide }));
            m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
          };
          luz(14, 5, [-12, 14, 10], 3.2); luz(4, 16, [18, 6, 4], 1.8, '#dbeaff'); luz(18, 3, [0, 9, -18], 2.4, '#ffe9d2');
        }
        envs[chave] = pmrem.fromScene(s, 0.02, 0.1, 100).texture;
      }
      scene.environment = envs[chave]; envAtual = chave;
    }
    scene.environmentIntensity = nome === 'estudio' || nome === 'vitrine' ? 0.8 : 0.55;
    sol.color.set(c.sol); sol.intensity = c.solI;
    const dir = new THREE.Vector3(...c.solDir).normalize();
    sol.target.position.set(...alvo); sol.position.copy(sol.target.position).addScaledVector(dir, 60);
    const cam = sol.shadow.camera;
    cam.left = cam.bottom = -sombra; cam.right = cam.top = sombra; cam.near = 5; cam.far = 130; cam.updateProjectionMatrix();
    recorte.position.set(alvo[0] + 14, alvo[1] + 10, alvo[2] - 20); recorte.target.position.set(...alvo);
    hemi.color.set(c.hemiC); hemi.groundColor.set(c.hemiS); hemi.intensity = c.hemiI;
    scene.fog.color.set(c.nevoa); scene.fog.near = nevoa[0]; scene.fog.far = nevoa[1];
    renderer.toneMappingExposure = c.exp;
  }

  const alvoRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, alvoRT);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, W, H);
  ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.0, scale: 1.25, samples: 12, distanceFallOff: 1.0 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  ao.blendIntensity = 0.85;
  // objetos transparentes/partículas não entram na oclusão (senão ganham halo escuro)
  let ocultos = [];
  ao._overrideVisibility = () => {
    ocultos = [];
    scene.traverse((o) => { if (o.visible && (o.isPoints || o.isLine || o.userData.noAO || o.material?.transparent)) { o.visible = false; ocultos.push(o); } });
  };
  ao._restoreVisibility = () => { ocultos.forEach((o) => { o.visible = true; }); };
  composer.addPass(ao);
  const foco = new BokehPass(scene, camera, { focus: 6, aperture: 0.002, maxblur: 0.008 });
  foco.enabled = false;
  composer.addPass(foco);
  const brilho = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.45, 1.15);
  composer.addPass(brilho);
  composer.addPass(new OutputPass());

  function desenhar({ dof = null, aoRaio = 0.35, tempo = 0 } = {}) {
    uni.tempo.value = tempo;
    ao.updateGtaoMaterial({ radius: aoRaio });
    foco.enabled = !!dof;
    if (dof) { foco.uniforms.focus.value = dof.foco; foco.uniforms.aperture.value = dof.abertura; foco.uniforms.maxblur.value = dof.max ?? 0.009; }
    composer.render();
  }
  return { renderer, scene, camera, sol, hemi, clima, desenhar, W, H };
}
