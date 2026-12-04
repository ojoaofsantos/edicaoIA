// Palco: monta o mundo 3D uma vez, desenha qualquer estado de plano e compõe as transições.
import * as THREE from 'three';
import { criarMotor } from './motor.js';
import { criarDrone } from './drone.js';
import { criarMundo, faixa } from './mundo.js';
import { criarSpray, criarNuvem, criarVento, criarGotas3D } from './gotas.js';
import { criarMacro } from './macro.js';
import { PLANOS } from './planos.js';
import { estado, suave } from './anim.js';
import { montarLinha, JANELA } from './linha.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export async function criarPalco(canvas, W, H) {
  const motor = criarMotor(canvas, W, H);
  const { scene, camera } = motor;
  const drone = criarDrone(); scene.add(drone.grupo);
  const mundo = criarMundo(scene);
  const macro = criarMacro(scene);
  const spray = criarSpray({ n: 6000, seed: 2, cor: '#e3f4ff' });
  const bruma = criarSpray({ n: 520, seed: 3, tipo: 'nevoa', cor: '#eef8ff' });
  scene.add(bruma.obj);
  const emis = [criarGotas3D({ n: 800, seed: 6 }), criarGotas3D({ n: 70, seed: 8 })];
  const pluma = criarNuvem({ n: 1100, seed: 12 });
  const nuvens = [criarNuvem({ n: 2200, seed: 31 }), criarNuvem({ n: 2600, seed: 32, tipo: 'gota' }), criarNuvem({ n: 700, seed: 33 }), criarNuvem({ n: 2400, seed: 34, tipo: 'gota' })];
  const vento = criarVento({ n: 16 });
  scene.add(spray.obj, ...emis.map((e) => e.obj), pluma.obj, ...nuvens.map((n) => n.obj), vento.obj);
  const linhas = new Map();
  const piso = new THREE.Mesh(new THREE.CircleGeometry(80, 96), new THREE.MeshStandardMaterial({ color: '#b9c6cf', roughness: 0.82 }));
  piso.rotation.x = -Math.PI / 2; piso.position.y = -0.962; piso.receiveShadow = true; scene.add(piso);

  // p = estado do plano; t = tempo no plano; T = tempo global (partículas e vento contínuos)
  function desenhar(nome, p, t, T = t) {
    const [pos, alvo, fov] = p.cam;
    const emMacro = !!p.macro;
    const emEstudio = !!p.estudio;
    mundo.grupo.visible = !emMacro && !emEstudio; macro.grupo.visible = emMacro; piso.visible = emEstudio;
    motor.clima(emEstudio ? 'vitrine' : p.clima || 'dia', { mistura: p.clima2, nevoa: emMacro ? [60, 200] : p.nevoa || [38, 330], sombra: p.sombra || 6, alvo: emMacro ? [0, 0, 0] : [alvo[0], 0.5, alvo[2]], softbox: emMacro || emEstudio });
    if (emEstudio) { motor.sol.shadow.camera.left = motor.sol.shadow.camera.bottom = -3.4; motor.sol.shadow.camera.right = motor.sol.shadow.camera.top = 3.4; motor.sol.shadow.camera.updateProjectionMatrix(); scene.fog.near = 16; scene.fog.far = 50; }
    if (emMacro) { scene.environmentIntensity = 0.75; macro.atualizar(t, p.macro, p); }

    // drone
    const d = p.drone;
    drone.grupo.visible = !!d && !emMacro;
    let origens = [];
    if (d) {
      const paira = d.parado ? 0 : Math.sin(T * 2.1) * 0.045;
      drone.grupo.position.set(d.pos[0], d.pos[1] + paira, d.pos[2]);
      drone.grupo.rotation.set(d.inclina?.[0] || 0, d.giroY || 0, d.inclina?.[1] || 0);
      drone.grupo.scale.setScalar(d.escala || 1);
      drone.atualizar(T, { giro: d.parado ? 0 : 1 });
      drone.grupo.updateMatrixWorld(true);
      origens = drone.bocais.map((b) => drone.grupo.localToWorld(b.clone()));
    }

    if (!emMacro && !emEstudio) {
      mundo.atualizar(T, {
        vento: p.vento || [0.2, 0], biruta: p.biruta, operador: p.operador, agronomo: p.agronomo, tBoneco: p.t_boneco,
        sopro: d && !d.parado ? { x: d.pos[0], z: d.pos[2], raio: 2.1, forca: d.pos[1] < 5 ? 0.62 : 0 } : null,
      });
    }

    spray.obj.visible = !emMacro && !!p.spray && origens.length > 0;
    bruma.obj.visible = spray.obj.visible;
    if (spray.obj.visible) {
      const { n, cor, vento: v = [0, 0, 0], ...cfg } = p.spray;
      spray.atualizar(T + 3, { origens, vento: v, ...cfg });
      bruma.atualizar(T + 3, { origens, vento: v, ...cfg, tam: cfg.tam * 11, alfa: 0.085 });
    }
    emis.forEach((e, i) => {
      const c = p.emissores?.[i]; e.obj.visible = !!c;
      if (c) e.atualizar(T + 4, { origens: [V(...c.pos)], ...c.cfg });
    });
    pluma.obj.visible = !!p.pluma && !emMacro;
    if (p.pluma) pluma.atualizar(T, p.pluma);
    nuvens.forEach((n) => { n.obj.visible = false; });
    (p.nuvens || []).forEach((c) => {
      const livre = nuvens.find((n, i) => !n.obj.visible && (i % 2 === 1) === (c.tipo === 'gota'));
      livre.obj.visible = true; livre.atualizar(T, c);
    });
    vento.obj.visible = !!p.riscos && !emMacro;
    if (p.riscos) vento.atualizar(t + 0.9, p.riscos);

    linhas.forEach((g) => { g.visible = false; });
    if (p.linhas && !emMacro) {
      if (!linhas.has(nome)) { const g = new THREE.Group(); p.linhas.forEach((l) => g.add(faixa(l.pts, l))); scene.add(g); linhas.set(nome, g); }
      const gl = linhas.get(nome); gl.visible = true;
      p.linhas.forEach((l, i) => gl.children[i].userData.ajustar(l.progresso ?? 1, l.apaga ?? 0, l.pisca ? 0.72 + 0.28 * Math.sin(T * 9) : 1));
    }

    camera.fov = fov;
    camera.position.set(...pos);
    camera.lookAt(...alvo);
    if (p.desce) camera.setViewOffset(W, H, 0, -p.desce * H, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const dof = p.foco ? { foco: p.focoEm ?? camera.position.distanceTo(d ? drone.grupo.position : V(...alvo)), abertura: p.foco[0], max: p.foco[1] } : null;
    motor.desenhar({ dof, aoRaio: emMacro ? 0.2 : 0.32, tempo: T });

    // posição na tela (px) dos pontos que o motion acompanha
    const anc = {};
    camera.updateMatrixWorld();
    for (const [n, a] of Object.entries(p.ancoras || {})) {
      if (!a.ponto && !origens.length) continue;
      const v = a.ponto ? V(...a.ponto) : origens[a.bocal].clone().add(V(...a.delta));
      v.project(camera);
      anc[n] = [Math.round((v.x + 1) / 2 * W), Math.round((1 - v.y) / 2 * H)];
    }
    return anc;
  }

  // pose parada do storyboard
  const render = (nome, t = 0) => desenhar(nome, structuredClone(PLANOS[nome]), t, t);

  // ---------- vídeo: tempo global -> quadro composto ----------
  const novoQuadro = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const [saida, g] = novoQuadro(), [qa, ga] = novoQuadro(), [qb, gb] = novoQuadro();
  let linha = null;
  const iniciar = (palavras) => { linha = montarLinha(palavras); return linha.duracao; };

  // um segmento "continua" usa o mesmo plano e o mesmo relógio do anterior
  function doSegmento(i, T) {
    let base = i; while (linha.segs[base].continua) base--;
    let fim = base; while (linha.segs[fim + 1]?.continua) fim++;
    const s = { ...linha.segs[base], ate: linha.segs[fim].ate };
    const t = Math.max(0, T - s.de);
    return desenhar(s.plano, estado(s, t), t, T);
  }

  function composto(T) {
    const segs = linha.segs;
    let i = segs.findIndex((s) => T < s.ate); if (i < 0) i = segs.length - 1;
    const j = segs.findIndex((s, k) => k > 0 && s.trans && T >= s.de - JANELA.antes && T < s.de + JANELA.depois);
    g.save(); g.clearRect(0, 0, W, H);
    let anc;
    if (j < 0) {
      anc = doSegmento(i, T);
      const cta = segs.find((s) => s.id === 'q19b');
      const f = suave((T - cta.de + 0.05) / 0.4);
      if (f > 0.001) {
        g.filter = `blur(${(f * 15 * W / 1080).toFixed(2)}px) brightness(${1 - f * 0.34}) saturate(${1 - f * 0.12})`;
        g.drawImage(canvas, -34 * f, -60 * f, W + 68 * f, H + 120 * f);
      } else g.drawImage(canvas, 0, 0);
    } else {
      const corte = segs[j].de;
      const x = Math.min(1, Math.max(0, (T - (corte - JANELA.antes)) / (JANELA.antes + JANELA.depois)));
      const e = suave(x);
      doSegmento(j - 1, T); ga.drawImage(canvas, 0, 0);
      anc = doSegmento(j, T); gb.drawImage(canvas, 0, 0);
      const tipo = segs[j].trans;
      const zoom = (img, z, dx = 0, dy = 0) => g.drawImage(img, (W - W * z) / 2 + dx, (H - H * z) / 2 + dy, W * z, H * z);
      if (tipo === 'zoom') {
        if (x < 0.5) { g.filter = `blur(${x * 22}px)`; zoom(qa, 1 + e * 1.1); g.filter = 'none'; g.globalAlpha = suave((x - 0.28) / 0.3); zoom(qb, 1.5 - e * 0.5); }
        else { g.filter = `blur(${(1 - x) * 18}px)`; zoom(qb, 1 + (1 - e) * 0.5); }
      } else if (tipo === 'slide') {
        const q = 1 - Math.pow(1 - e, 1.6);
        g.drawImage(qa, -q * W * 0.4, 0);
        g.fillStyle = `rgba(0,0,0,${0.4 * q})`; g.fillRect(0, 0, W, H);
        g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 50; g.drawImage(qb, (1 - q) * W, 0);
      } else if (tipo === 'push') {
        g.filter = `blur(${Math.sin(x * Math.PI) * 7}px)`;
        zoom(qa, 1 + e * 0.06, 0, -e * H);
        zoom(qb, 1 + (1 - e) * 0.06, 0, (1 - e) * H);
      } else if (tipo === 'flash') {
        const m = JANELA.antes / (JANELA.antes + JANELA.depois);
        zoom(x < m ? qa : qb, 1 + 0.05 * Math.sin(x * Math.PI));
        const a = x < m ? x / m : 1 - (x - m) / (1 - m);
        g.fillStyle = `rgba(255,252,244,${Math.pow(Math.max(0, a), 1.7) * 0.97})`; g.fillRect(0, 0, W, H);
      } else if (tipo === 'comic') {
        // revelação em retícula de quadrinhos: círculos crescem em diagonal, com contorno preto
        g.drawImage(qa, 0, 0);
        const passo = W / 7, pts = [];
        for (let yy = 0, lin = 0; yy <= H + passo; yy += passo * 0.86, lin++) for (let xx = (lin % 2) * passo / 2; xx <= W + passo; xx += passo) {
          const atraso = ((xx / W) + (yy / H)) / 2 * 0.55;
          const r = passo * 0.72 * suave((x - atraso) / 0.45);
          if (r > 0.5) pts.push([xx, yy, r]);
        }
        const caminho = (extra) => { g.beginPath(); for (const [a, b, r] of pts) { g.moveTo(a + r + extra, b); g.arc(a, b, r + extra, 0, Math.PI * 2); } };
        const borda = (1 - suave((x - 0.72) / 0.28)) * 11 * W / 1080;
        if (borda > 0.3) { caminho(borda); g.fillStyle = '#0b0b0b'; g.fill(); caminho(borda * 0.45); g.fillStyle = '#ffc21a'; g.fill(); }
        caminho(0); g.save(); g.clip(); g.drawImage(qb, 0, 0); g.restore();
        if (x > 0.94) g.drawImage(qb, 0, 0);
      }
    }
    g.restore();
    return anc;
  }
  function quadro(T, qualidade = 0.95) { const ancoras = composto(T); return { ancoras, imagem: saida.toDataURL('image/jpeg', qualidade) }; }
  return { render, iniciar, quadro };
}
