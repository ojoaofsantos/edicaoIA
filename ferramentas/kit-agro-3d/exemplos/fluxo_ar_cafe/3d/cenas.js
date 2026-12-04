// Palco: monta o mundo uma vez e desenha qualquer plano (pose do storyboard ou instante do vídeo).
import * as THREE from 'three';
import { criarMotor } from './motor.js';
import { criarDrone } from './drone.js';
import { criarSpray, criarVento, criarGotas3D } from './gotas.js';
import { criarCafezal, V, ALTURA } from './cafe.js';
import { criarJato, criarVentilador, criarLivro, criarPulverizador, seta3d, aneis, linha3d, COR } from './ar.js';
import { PLANOS } from './planos.js';
import { montarLinha, estado, suave, JANELA } from './anim.js';

export async function criarPalco(canvas, W, H) {
  const motor = criarMotor(canvas, W, H);
  motor.renderer.localClippingEnabled = true;
  const { scene, camera } = motor;
  const drone = criarDrone(); scene.add(drone.grupo);
  const cafe = criarCafezal(scene);
  const jato = criarJato(); scene.add(jato);
  const vent = criarVentilador(); scene.add(vent);
  const livro = criarLivro(); scene.add(livro);
  const pulv = criarPulverizador(); scene.add(pulv);
  const spray = criarSpray({ n: 5200, seed: 2, cor: '#e8f6ff' }), bruma = criarSpray({ n: 380, seed: 3, tipo: 'nevoa', cor: '#eef8ff' });
  const sprayP = criarSpray({ n: 3200, seed: 6, cor: '#e8f6ff' });
  const vento = criarVento({ n: 20 });
  const vidro = criarGotas3D({ n: 70, seed: 8 });
  scene.add(spray.obj, bruma.obj, sprayP.obj, vento.obj, vidro.obj);
  const setasPool = Array.from({ length: 4 }, () => { const s = seta3d('#fff', 0.07); s.visible = false; scene.add(s); return s; });
  const anel = aneis(COR.ar, [1, 1.7, 2.4], 0.05); anel.visible = false; scene.add(anel);
  const anelAlvo = aneis('#ffffff', [0.55], 0.03); anelAlvo.visible = false; scene.add(anelAlvo);
  const caminhos = [];
  const cam3 = (p) => { const l = linha3d(p.pts, { r: p.r ?? 0.025, cor: p.cor ?? COR.ar, alfa: 0.95, tracejado: p.tracejado ?? 0 }); l.visible = false; scene.add(l); return l; };

  function naCamera(obj, pos, rot, esc = 1) {
    camera.updateMatrixWorld();
    obj.position.copy(V(...pos).applyMatrix4(camera.matrixWorld));
    obj.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
    obj.scale.setScalar(esc); obj.updateMatrixWorld(true);
  }

  function desenhar(p, T) {
    const [pos, alvo, fov] = p.cam;
    const lab = !!(p.fatia || p.isolado);
    motor.clima(p.clima || (lab ? 'estudio' : 'dia'), { nevoa: p.nevoa || (lab ? [60, 200] : [50, 320]), sombra: p.sombra || 9, alvo: [alvo[0], 0.5, alvo[2]], softbox: lab });
    motor.sol.castShadow = !p.fatia;
    camera.fov = fov; camera.position.set(...pos); camera.lookAt(...alvo); camera.updateProjectionMatrix(); camera.updateMatrixWorld();

    cafe.ajustar(p, T);

    // drone
    const d = p.drone; drone.grupo.visible = !!d;
    let origens = [];
    if (d) {
      drone.grupo.position.set(...d.pos); drone.grupo.rotation.set(d.inclina?.[0] || 0, d.giroY || 0, d.inclina?.[1] || 0); drone.grupo.scale.setScalar(d.escala || 1);
      drone.atualizar(T, { giro: d.giro ?? 1 }); drone.grupo.updateMatrixWorld(true);
      origens = drone.bocais.map((b) => drone.grupo.localToWorld(b.clone()));
      const liq = drone.materiais.liquido; liq.emissive.set(d.tanque || '#0a4a5c'); liq.emissiveIntensity = d.tanque ? 1.6 : 0.35;
    }
    // jato de ar
    jato.visible = !!p.ar; if (p.ar) jato.userData.ajustar(p.ar, T);
    // gotas
    spray.obj.visible = bruma.obj.visible = !!p.spray && origens.length > 0;
    if (spray.obj.visible) { const c = { ...p.spray, origens }; spray.atualizar(T + 3, c); bruma.atualizar(T + 3, { ...c, tam: c.tam * 9, alfa: 0.1 * c.alfa }); }
    vidro.obj.visible = !!p.vidro && origens.length > 0; if (vidro.obj.visible) vidro.atualizar(T + 2, { ...p.vidro, origens });
    vento.obj.visible = !!p.riscos; if (p.riscos) vento.atualizar(p.riscos.tempo ?? 1.2, p.riscos);
    // ventilador, livro, pulverizador
    vent.visible = !!p.vent; if (p.vent) { vent.position.set(...p.vent.pos); vent.rotation.y = p.vent.giroY || 0; vent.scale.setScalar(p.vent.escala || 1); vent.userData.ajustar(T, p.vent.giro ?? 1); }
    livro.visible = !!p.livro; if (p.livro) { naCamera(livro, p.livro.pos, p.livro.rot, p.livro.escala ?? 1); livro.userData.ajustar(T, p.livro.ritmo ?? 1); }
    pulv.visible = !!p.pulv; sprayP.obj.visible = false;
    if (p.pulv) {
      pulv.position.set(...p.pulv.pos); pulv.rotation.y = p.pulv.giroY || 0; pulv.scale.setScalar(p.pulv.escala || 1); pulv.updateMatrixWorld(true);
      if (p.pulv.spray) { sprayP.obj.visible = true; sprayP.atualizar(T + 1, { origens: pulv.userData.bicos.map((b) => pulv.localToWorld(b.clone())), queda: 3.2, abre: 0.2, tam: 0.06, alfa: 0.55, vida: 1, yMin: 0.2, turb: 0.15, vento: [0, 0, -0.5] }); }
    }
    // setas de força / cotas
    setasPool.forEach((s, i) => {
      const o = p.setas?.[i]; s.visible = !!o; if (!o) return;
      s.traverse((m) => { if (m.material) m.material.color.set(o.cor); });
      s.userData.ligar(o.de, o.ate, !!o.dupla);
      s.scale.set(1, 1, 1);
    });
    anel.visible = !!p.impacto; if (p.impacto) { const { x, y, z, k = 0, esc = 1 } = p.impacto; anel.position.set(x, y, z); anel.children.forEach((c, i) => { const f = (k * 1.3 + i * 0.18) % 1; c.scale.setScalar((0.3 + f * 1.1) * esc); c.material.opacity = (1 - f) * 0.9; }); }
    anelAlvo.visible = !!p.alvo; if (p.alvo) { anelAlvo.position.set(...p.alvo.pos); anelAlvo.quaternion.copy(camera.quaternion); anelAlvo.rotateX(Math.PI / 2); anelAlvo.scale.setScalar(p.alvo.esc || 1); }
    (p.caminhos || []).forEach((c, i) => { if (!caminhos[i]) caminhos[i] = cam3(c); });
    caminhos.forEach((l, i) => { const c = p.caminhos?.[i]; l.visible = !!c; if (c) l.userData.ajustar(c.prog ?? 1, { opacidade: c.alfa ?? 0.95, cor: c.cor }); });

    motor.desenhar({ dof: p.foco ? { foco: p.focoEm ?? camera.position.distanceTo(V(...(d ? d.pos : alvo))), abertura: p.foco[0], max: p.foco[1] } : null, aoRaio: 0.3, tempo: T });

    const anc = {}; camera.updateMatrixWorld();
    for (const [n, a] of Object.entries(p.ancoras || {})) {
      const v = V(...a).project(camera);
      anc[n] = [Math.round((v.x + 1) / 2 * W), Math.round((1 - v.y) / 2 * H)];
    }
    return anc;
  }

  // ---------- composição: planos, tela dividida (cima/baixo), miniatura e transições ----------
  const novo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const [saida, g] = novo(), [qa, ga] = novo(), [qb, gb] = novo();
  const E = W / 1080;
  let linha = null;
  const iniciar = (palavras) => { linha = montarLinha(palavras); return linha.duracao; };
  const peqCv = document.createElement('canvas'), peqG = peqCv.getContext('2d');
  // desenha o plano `id` (ou a pose parada do storyboard, se não houver linha do tempo) em ctx
  function plano(id, T, ctx) {
    const est = (n) => (linha ? estado(n, T, linha) : structuredClone(PLANOS[n]));
    const base = PLANOS[id];
    let anc = {};
    if (base.dividido) {
      base.dividido.forEach((n, k) => { desenhar(est(n), T); ctx.drawImage(canvas, 0, 480 * E, W, 960 * E, 0, k * 960 * E, W, 960 * E); });
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 957 * E, W, 6 * E);
      return anc;
    }
    if (base.pip) {
      const pw = Math.round(base.pip.w * E), ph = Math.round(base.pip.h * E);
      desenhar(est(base.pip.plano), T);
      peqCv.width = pw; peqCv.height = ph;
      const fh = W * ph / pw, fy = (H - fh) / 2 + (base.pip.dy || 0) * E;
      peqG.drawImage(canvas, 0, fy, W, fh, 0, 0, pw, ph);
    }
    anc = desenhar(est(id), T);
    ctx.drawImage(canvas, 0, 0);
    if (base.pip) {
      const pw = base.pip.w * E, ph = base.pip.h * E, px = base.pip.x * E, py = base.pip.y * E, f = base.pip.alfa ?? 1;
      ctx.save(); ctx.globalAlpha = f;
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 40 * E; ctx.shadowOffsetY = 14 * E;
      ctx.fillStyle = '#10161b'; ctx.beginPath(); ctx.roundRect(px - 12 * E, py - 12 * E, pw + 24 * E, ph + 24 * E, 26 * E); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#5a6772'; ctx.lineWidth = 3 * E; ctx.stroke();
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 14 * E); ctx.clip(); ctx.drawImage(peqCv, px, py);
      ctx.restore();
    }
    return anc;
  }
  const clamp = THREE.MathUtils.clamp;
  function composto(T) {
    const segs = linha.segs;
    let i = segs.findIndex((s) => T < s.ate); if (i < 0) i = segs.length - 1;
    const j = segs.findIndex((s, k) => k > 0 && s.trans && s.trans !== 'blur' && T >= s.de - JANELA.antes && T < s.de + JANELA.depois);
    g.save(); g.clearRect(0, 0, W, H);
    let anc;
    if (j < 0) {
      anc = plano(segs[i].id, T, ga);
      const cta = linha.S.q26, f = suave((T - cta.de + 0.05) / 0.45);
      if (f > 0.001) {
        g.filter = `blur(${(f * 16 * E).toFixed(2)}px) brightness(${1 - f * 0.36}) saturate(${1 - f * 0.12})`;
        g.drawImage(qa, -34 * f * E, -60 * f * E, W + 68 * f * E, H + 120 * f * E);
      } else g.drawImage(qa, 0, 0);
    } else {
      const corte = segs[j].de;
      const x = clamp((T - (corte - JANELA.antes)) / (JANELA.antes + JANELA.depois), 0, 1), e = suave(x);
      plano(segs[j - 1].id, T, ga); anc = plano(segs[j].id, T, gb);
      const tipo = segs[j].trans;
      const zoom = (img, z, cx = 540, cy = 960, dy = 0) => g.drawImage(img, cx * E * (1 - z), cy * E * (1 - z) + dy, W * z, H * z);
      if (tipo === 'zoom') {
        if (x < 0.5) { g.filter = `blur(${x * 22 * E}px)`; zoom(qa, 1 + e * 1.1); g.filter = 'none'; g.globalAlpha = suave((x - 0.28) / 0.3); zoom(qb, 1.5 - e * 0.5); }
        else { g.filter = `blur(${(1 - x) * 18 * E}px)`; zoom(qb, 1 + (1 - e) * 0.5); }
      } else if (tipo === 'push') {
        g.filter = `blur(${Math.sin(x * Math.PI) * 7 * E}px)`;
        zoom(qa, 1 + e * 0.06, 540, 960, e * H); zoom(qb, 1 + (1 - e) * 0.06, 540, 960, -(1 - e) * H);
      } else if (tipo === 'slide') {
        g.filter = `blur(${Math.sin(x * Math.PI) * 6 * E}px)`;
        g.drawImage(qa, -e * W, 0); g.drawImage(qb, (1 - e) * W, 0);
      } else if (tipo === 'flash') {
        const m = JANELA.antes / (JANELA.antes + JANELA.depois);
        zoom(x < m ? qa : qb, 1 + 0.05 * Math.sin(x * Math.PI));
        const a = x < m ? x / m : 1 - (x - m) / (1 - m);
        g.fillStyle = `rgba(255,252,244,${Math.pow(Math.max(0, a), 1.7) * 0.97})`; g.fillRect(0, 0, W, H);
      } else if (tipo === 'comic') {
        // Comic Book: o quadro novo entra como um painel inclinado, com borda branca e pontos de retícula
        g.drawImage(qa, 0, 0);
        g.save();
        const cx = (1 - e) * W * 1.25, in_ = 0.22 * H;
        g.beginPath(); g.moveTo(cx - W * 1.3, 0); g.lineTo(cx + 0.12 * W, 0); g.lineTo(cx - 0.1 * W, H); g.lineTo(cx - W * 1.3, H); g.closePath();
        g.clip(); g.drawImage(qb, 0, 0); g.restore();
        g.save(); g.strokeStyle = '#fff'; g.lineWidth = 16 * E; g.lineJoin = 'miter';
        g.beginPath(); g.moveTo(cx + 0.12 * W, 0); g.lineTo(cx - 0.1 * W, H); g.stroke();
        g.fillStyle = 'rgba(0,0,0,.38)';
        for (let yy = 0; yy < H; yy += 34 * E) for (let xx = 0; xx < 150 * E; xx += 34 * E) { const px = cx + 0.12 * W - (yy / H) * 0.22 * W + xx + 22 * E; const r = (1 - xx / (150 * E)) * 9 * E; g.beginPath(); g.arc(px, yy, r, 0, Math.PI * 2); g.fill(); }
        g.restore();
      }
    }
    g.restore();
    return anc;
  }
  function quadro(T, qualidade = 0.95) { const ancoras = composto(T); return { ancoras, imagem: saida.toDataURL('image/jpeg', qualidade) }; }
  // pose parada do storyboard
  function pose(nome, T = 1.3) {
    g.clearRect(0, 0, W, H);
    const anc = plano(nome, T, g);
    return { anc, url: saida.toDataURL('image/jpeg', 0.94) };
  }
  return { quadro, pose, iniciar, saida };
}
