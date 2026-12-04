// Palco: monta o mundo uma vez, desenha o estado de qualquer instante e compõe as transições.
import * as THREE from 'three';
import { criarMotor } from './motor.js';
import { criarDrone } from './drone.js';
import { criarSpray, criarVento } from './gotas.js';
import { criarMundo, V } from './mundo.js';
import * as FX from './efeitos.js';
import { criarControle, TW, TH, P as naMapa } from './controle.js';
import { PLANOS } from './planos.js';
import { montarLinha, estado, suave, DESVIO, JANELA } from './anim.js';

const { clamp } = THREE.MathUtils;

export async function criarPalco(canvas, W, H) {
  const motor = criarMotor(canvas, W, H);
  const { scene, camera } = motor;
  const E_ = W / 1080;
  await document.fonts.ready;
  const drone = criarDrone(); scene.add(drone.grupo);
  const mundo = criarMundo(scene);
  const rota = FX.calcularRota();
  const borda = FX.criarBorda(), zonas = FX.criarZonas(mundo.rede.curvas), varredura = FX.criarVarredura(), cobertura = FX.criarCobertura(rota), espaco = FX.criarEspaco();
  const linhaRota = FX.linha3d(rota.pts, { y: 1.0, r: 0.14 });
  // direções testadas pelo cálculo da rota
  const candidatas = [[0.5, 6], [-0.62, 6], [Math.PI / 2, 8]].map(([ang, n]) => {
    const g = new THREE.Group(), c = Math.cos(ang), s = Math.sin(ang);
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 3.6, pts = [];
      for (let u = -30; u <= 30; u += 0.5) { const x = o * c + u * s, z = -19 + u * c - o * s; if (x > -10.6 && x < 10.6 && z > -42 && z < 3.4) pts.push([x, z]); }
      if (pts.length > 2) g.add(FX.linha3d(pts, { y: 0.95, r: 0.07, cor: '#35d6ff', alfa: 0.85, tracejado: 0.7 }));
    }
    scene.add(g); return g;
  });
  // gancho: três caminhos possíveis à frente do drone
  const caminhos = [
    [[[-4.4, 2.6], [-7.4, -3], [-10, -10], [-7.5, -19], [-10, -28]], '#ffc21a'],
    [[[-4.4, 2.6], [-4.4, -4], [-2.8, -9], [-3.6, -17], [-0.5, -26]], '#ffffff'],
    [[[-4.4, 2.6], [-1.8, -0.5], [1.4, -2], [4.5, -7], [9.5, -9]], '#35d6ff'],
  ].map(([pts, cor]) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], 1.05, p[1]))); const l = FX.linha3d(c.getPoints(80).map((p) => [p.x, p.z]), { y: 1.05, r: 0.085, cor, alfa: 0.98, tracejado: 0.55 }); scene.add(l); return l; });
  const setas = rota.passadas.map((p) => {
    const z = p.ida ? -14 : -26, a = FX.seta3d('#ffffff', 0.12);
    a.userData.ligar([p.x, 1.05, z + (p.ida ? 1 : -1)], [p.x, 1.05, z - (p.ida ? 1 : -1)]); scene.add(a);
    return { a, z, i: p.de, ok: Math.abs(p.x - 3.6) > 2 };
  });
  const marco = (x, z, cor) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), new THREE.MeshBasicMaterial({ color: cor, toneMapped: false })); m.position.y = 1.1; const a = FX.aneis(cor, [0.95]); a.position.y = 1.0; g.add(m, a); g.position.set(x, 0, z); scene.add(g); return g; };
  const mInicio = marco(-9.6, 2.6, '#2be36a'), mFim = marco(9.6, rota.pts[rota.pts.length - 1][1], '#ffc21a');
  const reta = FX.linha3d([[-4.8, 3], [-4.8, -34]], { y: 1.0, r: 0.11 }); scene.add(reta);
  const curva = new THREE.CatmullRomCurve3(DESVIO.map(([x, z]) => V(x, 1.05, z)), false, 'centripetal');
  const ptsDesvio = Array.from({ length: 181 }, (_, i) => curva.getPoint(i / 180));
  const compDesvio = [0]; ptsDesvio.forEach((q, i) => { if (i) compDesvio.push(compDesvio[i - 1] + q.distanceTo(ptsDesvio[i - 1])); });
  const rastro = FX.linha3d(ptsDesvio.map((q) => [q.x, q.z]), { y: 1.07, r: 0.09, cor: '#ffc21a' }); scene.add(rastro);
  const spray = criarSpray({ n: 6000, seed: 2, cor: '#e3f4ff' }), bruma = criarSpray({ n: 520, seed: 3, tipo: 'nevoa', cor: '#eef8ff' });
  const vento = criarVento({ n: 20 });
  const cota = FX.seta3d('#ffffff', 0.085), cotaLinhas = [FX.seta3d('#ffffff', 0.02), FX.seta3d('#ffffff', 0.02)];
  const erro = FX.seta3d('#ff3045', 0.11);
  const posicao = new THREE.Group(); const anelPos = FX.aneis('#35d6ff', [0.9, 1.7, 2.6]); posicao.add(anelPos);
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), new THREE.MeshBasicMaterial({ color: '#35d6ff', transparent: true, opacity: 0.9, toneMapped: false })); haste.userData.noAO = true; posicao.add(haste);
  const feixes = new THREE.Group(), pulsos = [];
  for (const [dx, dz] of [[-16, -10], [13, -18], [-3, -26], [17, 6]]) {
    const dir = V(dx, 24, dz), L = dir.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, L, 8), new THREE.MeshBasicMaterial({ color: '#35d6ff', transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false }));
    m.position.copy(dir).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); m.userData.noAO = true; feixes.add(m);
    for (let k = 0; k < 7; k++) { const a = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 6, 32), m.material); a.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()); a.userData.noAO = true; feixes.add(a); pulsos.push({ a, dir, k }); }
  }
  posicao.add(feixes);
  const aneisPausa = new THREE.Group(), aPausa = FX.aneis('#ffc21a', [1.35, 1.75]); aPausa.rotation.x = -Math.PI / 2; aneisPausa.add(aPausa);
  const controle = criarControle(rota); scene.add(controle.grupo);
  // "folha" do mapa que voa para dentro do controle
  const folha = new THREE.Group();
  const folhaTex = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 1180, height: 640 })); folhaTex.colorSpace = THREE.SRGBColorSpace;
  const camadas = [];
  for (let i = 3; i >= 0; i--) {
    const alfa = i ? 0.22 - i * 0.04 : 1;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9 * 640 / 1180), new THREE.MeshBasicMaterial({ map: folhaTex, transparent: true, opacity: alfa, toneMapped: false, depthWrite: false }));
    m.position.set(0, i * 0.075, -i * 0.09); m.scale.setScalar(1 + i * 0.12); m.userData.noAO = true; m.renderOrder = 20 - i; folha.add(m); camadas.push([m, alfa]);
  }
  const aroFolha = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.9, 0.9 * 640 / 1180)), new THREE.LineBasicMaterial({ color: '#2be36a', transparent: true })); aroFolha.renderOrder = 21; folha.add(aroFolha);
  controle.ajustar({ modo: 'voo', progresso: 1, botoes: false });
  folhaTex.image.getContext('2d').drawImage(controle.tela, 50, 105, 1180, 640, 0, 0, 1180, 640); folhaTex.needsUpdate = true;
  scene.add(borda, zonas, varredura, cobertura.obj, espaco.grupo, spray.obj, bruma.obj, vento.obj, linhaRota, cota, ...cotaLinhas, erro, posicao, aneisPausa, folha);

  function naCamera(obj, pos, rot) {
    camera.updateMatrixWorld();
    obj.position.copy(V(...pos).applyMatrix4(camera.matrixWorld));
    obj.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
    obj.updateMatrixWorld(true);
  }

  // p = estado do instante; T = tempo global
  function desenhar(p, T) {
    const [pos, alvo, fov] = p.cam;
    const E = !!p.espaco;
    mundo.grupo.visible = !E; espaco.grupo.visible = E;
    if (E) {
      motor.clima('espaco', { nevoa: [400, 900], sombra: 10, alvo: [0, 0, 0] }); motor.sol.castShadow = false;
      espaco.atualizar(p.espaco);
    } else {
      motor.clima(p.clima || 'dia', { nevoa: p.nevoa || [50, 320], sombra: p.sombra || 8, alvo: [alvo[0], 0.5, alvo[2]] }); motor.sol.castShadow = true;
    }
    camera.fov = fov; camera.position.set(...pos); camera.lookAt(...alvo); camera.updateProjectionMatrix(); camera.updateMatrixWorld();

    const d = E ? null : p.drone === 'rota' ? (() => { const q = rota.em(p.rota.progresso); return { pos: [q.x, 4, q.z], escala: 2.4 }; })() : p.drone;
    drone.grupo.visible = !!d;
    let origens = [];
    if (d) {
      drone.grupo.position.set(...d.pos); drone.grupo.rotation.set(d.inclina?.[0] || 0, d.giroY || 0, d.inclina?.[1] || 0); drone.grupo.scale.setScalar(d.escala || 1);
      drone.atualizar(T, { giro: 1 }); drone.grupo.updateMatrixWorld(true);
      origens = drone.bocais.map((b) => drone.grupo.localToWorld(b.clone()));
    }
    if (!E) mundo.atualizar(T, { vento: p.vento || [0.2, 0], piloto: p.piloto, sopro: d && d.pos[1] < 5 ? { x: d.pos[0], z: d.pos[2], raio: 2.4 * (d.escala || 1) * 0.8, forca: 0.6 } : null });

    spray.obj.visible = bruma.obj.visible = !!p.spray && origens.length > 0;
    if (spray.obj.visible) { const c = { ...p.spray, origens }; spray.atualizar(T + 3, c); bruma.atualizar(T + 3, { ...c, tam: c.tam * 11, alfa: 0.12 * c.alfa }); }
    vento.obj.visible = !!p.riscos; if (p.riscos) vento.atualizar(p.riscos.tempo ?? 1.2, p.riscos);

    borda.visible = !!p.borda && !E; if (borda.visible) borda.userData.ajustar(p.borda);
    zonas.visible = !!p.zonas && !E; if (zonas.visible) zonas.userData.ajustar(p.zonas);
    varredura.visible = p.varredura !== undefined && !E; if (varredura.visible) varredura.position.z = p.varredura;
    cobertura.obj.visible = !!p.cobertura && !E; if (cobertura.obj.visible) cobertura.atualizar(p.cobertura);

    linhaRota.visible = !!p.rota && !p.rota.unica && !E; if (linhaRota.visible) linhaRota.userData.ajustar(p.rota.progresso);
    candidatas.forEach((g, i) => { const k = p.rota?.candidatas?.[i] || 0; g.visible = k > 0.02; g.children.forEach((l) => l.userData.ajustar(1, { opacidade: 0.85 * k })); });
    const compSeta = (i) => rota.comp[i] / rota.total;
    setas.forEach((s) => { const k = p.rota?.setas || 0; s.a.visible = s.ok && k > 0.02 && (p.rota.progresso ?? 1) > compSeta(s.i) + 0.05; });
    mInicio.visible = (p.rota?.inicio || 0) > 0.02; mInicio.scale.set(1, p.rota?.inicio || 1, 1); mFim.visible = (p.rota?.fim || 0) > 0.02; mFim.scale.set(1, p.rota?.fim || 1, 1);
    caminhos.forEach((c, i) => { const k = Array.isArray(p.duvidas) ? p.duvidas[i] : p.duvidas ? 1 : 0; c.visible = k > 0.005; if (c.visible) c.userData.ajustar(k); });
    reta.visible = !!p.rota?.unica; if (reta.visible) reta.userData.ajustar(1, { cor: p.rota.cor || '#ffffff' });
    rastro.visible = !!p.desvio;
    if (rastro.visible) { const i = clamp(p.desvio.u * 180, 0, 180), a = Math.floor(i), b = Math.min(180, a + 1); rastro.userData.ajustar((compDesvio[a] + (compDesvio[b] - compDesvio[a]) * (i - a)) / compDesvio[180]); }
    erro.visible = !!p.erro; if (p.erro) erro.userData.ligar(p.erro.de, p.erro.ate, true);
    cota.visible = !!p.cota; cotaLinhas.forEach((l) => { l.visible = !!p.cota; });
    if (p.cota) {
      cota.traverse((o) => { if (o.material) o.material.color.set(p.cota.cor); });
      cota.userData.ligar(p.cota.de, p.cota.ate, true);
      [p.cota.de, p.cota.ate].forEach(([x, y, z], i) => cotaLinhas[i].userData.ligar([x, y, z - 5.7], [x, y, z + 0.45]));
    }
    posicao.visible = !!p.posicao && !!d;
    if (posicao.visible) {
      const { x, z, cor = '#35d6ff', pulso, escala = 1 } = p.posicao;
      posicao.position.set(x, 0, z); anelPos.position.y = 0.85; anelPos.traverse((o) => o.material?.color.set(cor));
      anelPos.children.forEach((a, i) => a.scale.setScalar(escala * (pulso ? 1 + 0.07 * Math.sin(pulso * 6 - i * 1.4) : 1)));
      haste.material.color.set(cor); const alt = Math.max(0.1, d.pos[1] - 1.1 * (d.escala || 1) - 0.75); haste.scale.y = alt; haste.position.y = 0.85 + alt / 2;
      feixes.visible = !!p.posicao.feixes; feixes.position.y = d.pos[1] + 0.35;
      // anéis descem pelos feixes até o drone
      pulsos.forEach(({ a, dir, k }) => { const u = 1 - (((pulso || 0) * 0.55 + k / 7) % 1); a.position.copy(dir).multiplyScalar(u * 0.66 + 0.04); a.scale.setScalar(0.18 + u * 0.34); });
    }
    aneisPausa.visible = !!p.pausa;
    if (p.pausa) { aneisPausa.position.set(p.pausa.x, p.pausa.y - 0.2, p.pausa.z); aneisPausa.quaternion.copy(camera.quaternion); aneisPausa.scale.setScalar(0.5 + 0.5 * (p.pausa.k ?? 1) + Math.sin(T * 7) * 0.015); }

    controle.grupo.visible = !!p.controle;
    if (p.controle) { controle.ajustar(p.controle.tela); naCamera(controle.grupo, p.controle.pos, p.controle.rot); }
    folha.visible = !!p.folha;
    if (p.folha) {
      const k = p.folha.alfa ?? 1; camadas.forEach(([m, a]) => { m.material.opacity = a * k; }); aroFolha.material.opacity = k;
      naCamera(folha, p.folha.pos, p.folha.rot); folha.scale.setScalar(Math.max(0.001, p.folha.escala));
    }

    motor.desenhar({ dof: p.foco ? { foco: p.focoEm ?? camera.position.distanceTo(drone.grupo.position), abertura: p.foco[0], max: p.foco[1] } : null, aoRaio: 0.32, tempo: T });

    // pontos (px, em 1080×1920) que o motion acompanha
    const anc = {};
    camera.updateMatrixWorld();
    for (const [n, a] of Object.entries(p.ancoras || {})) {
      let v;
      if (a === 'ponto') v = espaco.ponto.clone();
      else if (typeof a === 'string') v = espaco.sats[Number(a.slice(1))].clone();
      else if (Array.isArray(a)) v = V(...a);
      else if (a.tela) v = controle.grupo.localToWorld(controle.naTela(...a.tela));
      else if (a.icone !== undefined) { const q = rota.em(a.icone); v = controle.grupo.localToWorld(controle.naTela(...naMapa(q.x, q.z))); }
      else if (a.caminho !== undefined) v = caminhos[a.caminho].userData.ponta(a.f);
      else v = V(...a.cam).applyMatrix4(camera.matrixWorld);
      v.project(camera);
      anc[n] = [Math.round((v.x + 1) / 2 * 1080), Math.round((1 - v.y) / 2 * 1920)];
    }
    return anc;
  }

  // ---------- imagem final: 3D + miniatura do controle + transições ----------
  const novo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const [saida, g] = novo(), [qa, ga] = novo(), [qb, gb] = novo();

  function miniatura(ctx, pip) {
    if (!pip || pip.alfa <= 0.01) return;
    controle.ajustar(pip.tela);
    const k = 0.82 + 0.18 * pip.alfa, w = pip.w * E_, h = w * TH / TW, m = 12 * E_;
    ctx.save(); ctx.globalAlpha = pip.alfa;
    ctx.translate(pip.x * E_ + w / 2, pip.y * E_ + h / 2); ctx.scale(k, k);
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 44 * E_; ctx.shadowOffsetY = 16 * E_;
    ctx.fillStyle = '#10161b'; ctx.beginPath(); ctx.roundRect(-w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m, 26 * E_); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#5a6772'; ctx.lineWidth = 3 * E_; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 14 * E_); ctx.clip(); ctx.drawImage(controle.tela, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  let linha = null;
  const iniciar = (palavras) => { linha = montarLinha(palavras); return linha.duracao; };
  function plano(i, T, ctx) {
    const p = estado(linha.segs[i].id, T, linha, rota);
    const anc = desenhar(p, T);
    ctx.drawImage(canvas, 0, 0);
    miniatura(ctx, p.pip);
    return anc;
  }

  function composto(T) {
    const segs = linha.segs;
    let i = segs.findIndex((s) => T < s.ate); if (i < 0) i = segs.length - 1;
    const j = segs.findIndex((s, k) => k > 0 && s.trans && T >= s.de - JANELA.antes && T < s.de + JANELA.depois);
    g.save(); g.clearRect(0, 0, W, H);
    let anc;
    if (j < 0) {
      anc = plano(i, T, ga);
      const cta = linha.S.q19, f = suave((T - cta.de + 0.05) / 0.45);
      if (f > 0.001) {
        g.filter = `blur(${(f * 16 * E_).toFixed(2)}px) brightness(${1 - f * 0.36}) saturate(${1 - f * 0.12})`;
        g.drawImage(qa, -34 * f * E_, -60 * f * E_, W + 68 * f * E_, H + 120 * f * E_);
      } else g.drawImage(qa, 0, 0);
    } else {
      const corte = segs[j].de;
      const x = clamp((T - (corte - JANELA.antes)) / (JANELA.antes + JANELA.depois), 0, 1), e = suave(x);
      plano(j - 1, T, ga); anc = plano(j, T, gb);
      const tipo = segs[j].trans;
      const zoom = (img, z, cx = 540, cy = 960, dy = 0) => g.drawImage(img, cx * E_ * (1 - z), cy * E_ * (1 - z) + dy, W * z, H * z);
      if (tipo === 'zoom') {
        if (x < 0.5) { g.filter = `blur(${x * 22 * E_}px)`; zoom(qa, 1 + e * 1.1); g.filter = 'none'; g.globalAlpha = suave((x - 0.28) / 0.3); zoom(qb, 1.5 - e * 0.5); }
        else { g.filter = `blur(${(1 - x) * 18 * E_}px)`; zoom(qb, 1 + (1 - e) * 0.5); }
      } else if (tipo === 'tela') {
        // a câmera atravessa a tela do controle e sai no talhão
        g.filter = `blur(${x * 10 * E_}px)`; zoom(qa, 1 + e * e * 2.2, 540, 1150); g.filter = 'none';
        g.globalAlpha = suave((x - 0.25) / 0.55); zoom(qb, 1.22 - e * 0.22, 540, 1150);
      } else if (tipo === 'push') {
        g.filter = `blur(${Math.sin(x * Math.PI) * 7 * E_}px)`;
        zoom(qa, 1 + e * 0.06, 540, 960, e * H); zoom(qb, 1 + (1 - e) * 0.06, 540, 960, -(1 - e) * H);
      } else if (tipo === 'zoomout') {
        zoom(qb, 1.4 - e * 0.4);
        g.globalAlpha = 1 - suave((x - 0.1) / 0.65); g.filter = `blur(${x * 14 * E_}px)`; zoom(qa, 1 - e * 0.62, 557, 1187);
      } else if (tipo === 'mergulho') {
        g.filter = `blur(${x * 12 * E_}px)`; zoom(qa, 1 + e * e * 2.6, 557, 1187); g.filter = 'none';
        g.globalAlpha = suave((x - 0.28) / 0.55); zoom(qb, 1.35 - e * 0.35);
      } else if (tipo === 'flash') {
        const m = JANELA.antes / (JANELA.antes + JANELA.depois);
        zoom(x < m ? qa : qb, 1 + 0.05 * Math.sin(x * Math.PI));
        const a = x < m ? x / m : 1 - (x - m) / (1 - m);
        g.fillStyle = `rgba(255,252,244,${Math.pow(Math.max(0, a), 1.7) * 0.97})`; g.fillRect(0, 0, W, H);
      }
    }
    g.restore();
    return anc;
  }
  function quadro(T, qualidade = 0.95) { const ancoras = composto(T); return { ancoras, imagem: saida.toDataURL('image/jpeg', qualidade) }; }
  // pose parada do storyboard
  const render = (nome, t = 1.3) => desenhar(structuredClone(PLANOS[nome]), t);
  const exportarTela = (o) => { controle.ajustar(o); return controle.tela.toDataURL('image/png'); };
  return { render, iniciar, quadro, exportarTela };
}
