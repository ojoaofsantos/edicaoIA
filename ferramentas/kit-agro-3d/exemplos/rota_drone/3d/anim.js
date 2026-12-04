// Linha do tempo e animação de cada plano, presos às palavras da narração (audio/palavras.json).
// estado(id, T, linha) devolve o estado do palco no instante global T.
import * as THREE from 'three';
import { PLANOS } from './planos.js';
import { ARVORE, REDE, BORDA } from './mundo.js';

const { clamp, lerp } = THREE.MathUtils;
export const suave = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const sai = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const entra = (T, de, dur = 0.4) => suave((T - de) / dur);
const meio = (x) => { const t = clamp(x, 0, 1); return 0.35 * t + 0.65 * suave(t); };
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const cam = (a, b, k) => [mix3(a[0], b[0], k), mix3(a[1], b[1], k), lerp(a[2], b[2], k)];
// interpola por quadros-chave [[t, v], ...] com suavização em cada trecho
const chaves = (T, k, f = suave) => {
  if (T <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (T <= k[i][0]) return lerp(k[i - 1][1], k[i][1], f((T - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return k[k.length - 1][1];
};

// id, primeira palavra, transição de entrada
export const SEGMENTOS = [
  ['q01', 0], ['q02', 8, 'zoom'], ['q03', 15, 'tela'], ['q04', 19], ['q05', 24], ['q06', 28, 'push'], ['q07', 34], ['q08', 40], ['q09', 47],
  ['q10', 54, 'zoomout'], ['q11', 59, 'mergulho'], ['q12', 65], ['q13', 69], ['q14', 73, 'flash'], ['q15', 78], ['q16', 82], ['q17', 89], ['q18', 93], ['q19', 100], ['q20', 107],
];
export const SOBRA = 2.45;
export const JANELA = { antes: 0.15, depois: 0.2 };

export function montarLinha(palavras) {
  const fim = +(palavras[palavras.length - 1].end + SOBRA).toFixed(3);
  const segs = SEGMENTOS.map(([id, w, trans], i) => ({ id, w, trans, de: i ? +(palavras[w].start - 0.08).toFixed(3) : 0 }));
  segs.forEach((s, i) => { s.ate = i < segs.length - 1 ? segs[i + 1].de : fim; });
  const S = Object.fromEntries(segs.map((s) => [s.id, s]));
  return { segs, S, duracao: fim, W: (i) => palavras[i].start };
}

// caminho do desvio (quadros 12 e 13)
export const DESVIO = [[-4.8, 2], [-4.75, -0.5], [-4.2, -2.6], [-2.9, -4.7], [-1.35, -7.2], [-1.9, -8.6], [-3.6, -9.8], [-4.7, -10.8], [-4.8, -11.5], [-4.8, -14.2]];
const curvaDesvio = new THREE.CatmullRomCurve3(DESVIO.map(([x, z]) => new THREE.Vector3(x, 1.05, z)), false, 'centripetal');

export function estado(id, T, L, rota) {
  const { S, W } = L;
  const s = S[id], t = T - s.de, d = s.ate - s.de;
  const p = structuredClone(PLANOS[id]);
  const bob = (f = 2.1, a = 0.05) => Math.sin(T * f) * a;
  const uRota = (z, i) => { const q = rota.passadas[i]; let melhor = q.de; for (let k = q.de; k <= q.ate; k++) if (Math.abs(rota.pts[k][1] - z) < Math.abs(rota.pts[melhor][1] - z)) melhor = k; return rota.comp[melhor] / rota.total; };

  switch (id) {
    case 'q01': {
      p.cam = cam([[-3.0, 12.9, 24.4], [-3.3, 1.0, -6], 40], PLANOS.q01.cam, meio(t / d));
      p.drone.pos = [-4.3, 3.4 + bob(), lerp(5.6, 4.1, meio(t / d))];
      p.duvidas = [0, 1, 2].map((i) => sai((T - (0.1 + i * 0.28)) / 1.15));
      p.ancoras = { c1: { caminho: 0, f: 0.5 }, c2: { caminho: 1, f: 0.62 }, c3: { caminho: 2, f: 0.55 } };
      break;
    }
    case 'q02': {
      const toques = [W(9) - 0.08, W(12) - 0.02, W(14) - 0.05, W(14) + 0.4];
      const f = chaves(T, [[toques[0] - 0.001, 0], [toques[0], 1], [toques[1], 2], [toques[2], 3], [toques[3], 4]], (x) => suave(x));
      const uv = [[185.4, 213.4], [185.4, 612.9], [804.4, 612.9], [1059.2, 531]];
      const i = clamp(Math.floor(f) - 1, 0, 2), k = clamp(f - 1 - i, 0, 1);
      const alvo = f < 1 ? uv[0] : [lerp(uv[i][0], uv[i + 1][0], k), lerp(uv[i][1], uv[i + 1][1], k)];
      const chega = 1 - sai((T - (s.de + 0.15)) / Math.max(0.2, toques[0] - s.de - 0.15));
      const alto = f < 1 ? chega : Math.sin(Math.PI * clamp(f - Math.floor(f), 0, 1)) * 0.22;
      const sobe = sai((T - s.de + 0.1) / 0.5);
      p.cam = cam(PLANOS.q02.cam, [[-2.8, 4.5, 15.2], [-0.9, 1.2, -6], 36], meio(t / d));
      p.controle.pos = [-0.012, lerp(-0.75, -0.2, sobe), -2.55];
      p.controle.tela = { modo: 'marcar', pinos: f, toque: { tipo: 'dedo', uv: alvo, alto }, onda: toques.reduce((m, tt) => (T >= tt && T - tt < 0.45 ? (T - tt) / 0.45 : m), null) };
      p.borda = { progresso: Math.max(0, f - 1) / 5, altura: 1, pinos: Math.floor(f + 0.001) };
      p.ancoras = { dedo: { tela: alvo } };
      break;
    }
    case 'q03': {
      p.cam = cam([[-14, 13.5, 19], [-3, 0, -10], 40], PLANOS.q03.cam, sai(t / d));
      p.borda = { progresso: lerp(0.62, 1, suave((T - s.de) / (W(18) - s.de + 0.15))), altura: sai((t - 0.05) / 0.7), pinos: 5, salto: t };
      p.drone.pos = [-8.4, 4.4 + bob(), lerp(2.6, 1.2, t / d)];
      p.pip = { x: 570, y: 352, w: 440, alfa: entra(T, s.de + 0.25, 0.25), tela: { modo: 'marcar', pinos: 5 } };
      p.ancoras = { borda: [-11, 1.4, -7] };
      break;
    }
    case 'q04': {
      const passa = W(23) - s.de;
      p.cam = cam(PLANOS.q03.cam, PLANOS.q04.cam, meio(t / d));
      p.varredura = 8 - 26 * clamp((t - 0.05) / (passa - 0.05), 0, 2.1);
      p.borda = { progresso: 1, altura: lerp(1, 0.45, suave(t / d)) };
      p.zonas = { arvore: sai((T - W(23) + 0.12) / 0.5), rede: 0, cabos: 0 };
      p.drone.pos = [lerp(-8.4, -6.6, suave(t / d)), 4.9 + bob(), 1.1];
      p.drone.escala = lerp(2, 1.8, t / d);
      p.ancoras = { arvore: [ARVORE.x, 5.8, ARVORE.z] };
      break;
    }
    case 'q05': {
      p.cam = cam([[6.4, 6.2, 13.5], [7.2, 3.0, -18], 50], [[4.9, 4.8, 6.8], [7.7, 3.25, -18], 50], meio(t / d));
      p.zonas = { arvore: sai((T - W(24) + 0.1) / 0.4), rede: sai((T - W(25) + 0.1) / 0.4), cabos: entra(T, W(27) - 0.12, 0.25) };
      p.ancoras = { arvore: [ARVORE.x, 6.0, ARVORE.z], poste: [REDE.x, 4.0, -18.5], cabo: [REDE.x - 0.75, 4.7, -25.7] };
      break;
    }
    case 'q06': case 'q07': {
      const t0 = S.q06.de, tf = S.q07.ate;
      const u = meio((T - W(32) + 0.1) / (W(39) + 0.25 - W(32) + 0.1));
      const chega = sai((T - t0) / 0.9);
      p.cam = cam([[0.5, 92, 53], [0.4, 0, -19], 39], [[0.5, 76, 43.6], [0.4, 0, -16], 39], chega);
      if (T > t0 + 0.9) p.cam = cam([[0.5, 76, 43.6], [0.4, 0, -16], 39], [[0.5, 71, 40.5], [0.4, 0, -15.6], 39], (T - t0 - 0.9) / (tf - t0 - 0.9));
      p.zonas = { arvore: 0.8, rede: 0.55, cabos: 1 };
      p.borda = { progresso: 1, altura: 0.35 };
      p.varredura = T < W(33) ? lerp(7, -47, (T - t0 - 0.05) / (W(33) - t0 - 0.05)) : undefined;
      const pulso = (de) => Math.max(0, Math.min(entra(T, de, 0.18), 1 - entra(T, de + 0.38, 0.25)));
      const q = rota.em(u);
      p.rota = { progresso: u, candidatas: T < W(33) + 0.4 ? [pulso(t0 + 0.12), pulso(t0 + 0.5), pulso(t0 + 0.88)] : null, setas: entra(T, W(36), 0.35), inicio: entra(T, W(32) - 0.1, 0.2), fim: entra(T, W(39) + 0.2, 0.2) };
      p.drone = { pos: [q.x, 4 + bob(), q.z], escala: 2.4, giroY: 0 };
      p.ancoras = { inicio: [-9.6, 1.1, 2.6], fim: [9.6, 1.1, rota.pts[rota.pts.length - 1][1]], desvio: [1.15, 1.0, ARVORE.z + 0.2], p1: [-9.6, 1.0, -11], p2: [-7.2, 1.0, -24], p3: [-4.8, 1.0, -11] };
      break;
    }
    case 'q08': case 'q09': {
      const t0 = S.q08.de, tf = S.q09.ate;
      const junta = suave((T - W(47) - 0.1) / (W(51) + 0.35 - W(47) - 0.1));
      const esp = lerp(3.3, 2.4, junta);
      const x0 = -9.6, x1 = x0 + esp, x2 = x0 + 2 * esp, z = lerp(-1.0, -8.6, (T - t0) / (tf - t0));
      p.cam = cam([[-4.6, 14.4, 18.4], [-6.1, 0.3, -6.3], 42], [[-5.0, 12.8, 15.8], [-6.0, 0.3, -6.5], 41], meio((T - t0) / (tf - t0)));
      p.cobertura = { faixas: [[x0, -34], [x1, -34], [x2, z]], falha: entra(T, W(41) - 0.1, 0.35) * (1 - entra(T, W(51) + 0.2, 0.3)), brilho: 0.74 };
      p.drone = { pos: [x2, 3.1 + bob(), z], escala: 1.35, giroY: 0 };
      p.spray = { ...PLANOS.q09.spray };
      const larga = T > W(51) + 0.15;
      const ve = larga ? entra(T, W(52) - 0.1, 0.25) : entra(T, W(44) - 0.1, 0.3) * clamp((esp - 2.45) / 0.15, 0, 1);
      p.cota = ve > 0.02 ? (larga
        ? { de: [x1 - 1.2, 1.15, 1.2], ate: [x1 - 1.2 + 2.4 * ve, 1.15, 1.2], cor: '#ffffff' }
        : { de: [x0 + 1.2, 1.15, 1.2], ate: [x0 + 1.2 + Math.max(0.12, (esp - 2.4) * ve), 1.15, 1.2], cor: '#ff3045' }) : null;
      p.ancoras = { falha: [(x0 + x1) / 2, 0.8, -5.5], cota: [larga ? x1 : x0 + esp / 2, 1.2, 1.2], ok: [(x0 + x1) / 2, 0.8, -5.5] };
      break;
    }
    case 'q10': {
      const k = sai((t + 0.08) / 1.05);
      const c = cam([[0.5, 0.9, 10.2], [0.14, -0.26, 5.46], 40], PLANOS.q10.cam, k);
      const a = Math.sin((t - 0.6) * 0.5) * 0.045;
      c[0] = [c[0][0] * Math.cos(a) + c[0][2] * Math.sin(a), c[0][1], -c[0][0] * Math.sin(a) + c[0][2] * Math.cos(a)];
      p.cam = c;
      p.espaco = { circulos: [0, 1, 2, 3].map((i) => suave((T - (s.de + 0.2 + i * 0.2)) / 0.55)), fase: T };
      p.ancoras = { ponto: 'ponto', s1: 's1' };
      break;
    }
    case 'q11': {
      const z = lerp(-3.2, -11.6, t / d), u = uRota(z, 2);
      p.cam = cam([[-6.6, 13.6, 13.6], [-4.2, 1.2, -6], 40], [[-8.9, 9.0, 7.0], [-3.9, 1.7, -10], 40], meio(t / d));
      p.drone = { pos: [-4.8, 3.6 + bob(), z], escala: 1.35, giroY: 0, inclina: [-0.08, 0] };
      p.rota = { progresso: u }; p.cobertura = { progresso: u, brilho: 0.4 };
      p.posicao = { x: -4.8, z, feixes: 1, pulso: T };
      p.spray = { queda: 1.8, abre: 0.85, tam: 0.035, alfa: 0.5 };
      p.pip = { x: 590, y: 340, w: 420, alfa: entra(T, s.de + 0.3, 0.25), tela: { modo: 'voo', progresso: u, botoes: false } };
      p.ancoras = { drone: [-4.8, 4.1, z], chao: [-3.0, 0.8, z] };
      break;
    }
    case 'q12': case 'q13': {
      const t0 = S.q12.de, tf = S.q13.ate;
      const idx = chaves(T, [[t0, 0.35], [W(66), 1.15], [W(68) + 0.3, 4], [W(69) + 0.05, 4.3], [W(72) + 0.2, 8], [tf, 9]], (x) => 0.5 * x + 0.5 * suave(x));
      const u = idx / 9, q = curvaDesvio.getPoint(u);
      const volta = entra(T, W(72) - 0.02, 0.28);
      const forca = Math.min(entra(T, W(66) - 0.15, 0.3), 1 - entra(T, W(70), W(72) - W(70)));
      p.cam = cam(PLANOS.q12.cam, PLANOS.q13.cam, suave((T - W(69) + 0.15) / (tf - W(69) + 0.15)));
      p.drone = { pos: [q.x, 2.9 + bob(3.1, 0.04), q.z], escala: 1.35, giroY: chaves(T, [[W(66), 0], [W(68), 0.22], [W(72) + 0.2, 0]]),
        inclina: [-0.06, chaves(T, [[t0, 0], [W(66) + 0.12, -0.14], [W(68) + 0.2, 0.28], [W(71), 0.3], [W(72) + 0.25, -0.03]])] };
      p.vento = [lerp(0.2, 1.6, forca), 0];
      p.riscos = forca > 0.02 ? { caixa: [[-8, -0.5], [2.2, 4.4], [-10, -4.5]], forca, vel: 1.2, tempo: T } : null;
      p.rota = { unica: 2, cor: '#' + new THREE.Color('#ffffff').lerp(new THREE.Color('#2be36a'), volta).getHexString() };
      p.desvio = { u };
      const dx = q.x + 4.8, ve = Math.min(entra(T, W(67), 0.25), clamp((dx - 0.5) / 0.6, 0, 1));
      p.erro = ve > 0.05 ? { de: [q.x - 0.15, 1.2, q.z], ate: [q.x - 0.15 - (dx - 0.1) * ve, 1.2, q.z] } : null;
      p.spray = volta > 0.02 ? { queda: 1.8, abre: 0.9, tam: 0.035, alfa: 0.6 * volta } : null;
      p.posicao = volta > 0.02 ? { x: q.x, z: q.z, cor: '#2be36a', escala: volta } : null;
      p.ancoras = { erro: [(q.x - 4.8) / 2, 1.2, q.z], vento: [q.x + 0.6, 4.1, q.z], plano: [-4.8, 1.1, q.z + 2.6], drone: [q.x, 3.5, q.z] };
      break;
    }
    case 'q14': {
      const x = lerp(-3.7, -1.5, meio(t / d));
      p.cam = cam([[-0.2, 2.75, 18.4], [-2.05, 2.44, 8], 40], [[-0.85, 2.5, 16.4], [-2.12, 2.36, 8], 40], meio(t / d));
      p.drone = { pos: [x, 3.5 + bob(2.4, 0.06), 3.0], escala: 1.25, giroY: 0.35, inclina: [-0.05, -0.07] };
      p.piloto = { ...PLANOS.q14.piloto, cabeca: Math.atan2(-(x + 1.72), 9.8), tempo: T };
      p.ancoras = { piloto: [-1.72, 1.9, 12.8] };
      break;
    }
    case 'q15': case 'q16': {
      const t0 = S.q15.de, bate = W(84) + 0.02;
      const parou = T >= bate;
      const anda = (x) => Math.min(x, bate);
      const prog = lerp(0.40, 0.475, (anda(T) - t0) / (bate - t0));
      const x = lerp(-1.1, 0.35, (anda(T) - t0) / (bate - t0));
      const sobe = sai((T - t0) / 0.45), perto = suave((T - W(82) + 0.05) / 0.55);
      p.cam = PLANOS.q15.cam;
      p.controle.pos = [lerp(0, -0.02, perto), lerp(lerp(-0.95, -0.255, sobe), -0.215, perto), lerp(-2.72, -2.45, perto)];
      p.controle.rot = [lerp(-0.17, -0.14, perto), 0.05 * perto, 0.02 * perto];
      const alto = T < bate ? 1 - suave((T - W(83) + 0.12) / (bate - W(83) + 0.12)) : 0.3 * suave((T - bate - 0.35) / 0.4);
      p.controle.tela = { modo: parou ? 'pausado' : 'voo', progresso: prog, onda: parou && T - bate < 0.5 ? (T - bate) / 0.5 : null, toque: T > W(83) - 0.12 ? { tipo: 'polegar', uv: [1085, 732], alto } : null };
      const y = 4.1 + (parou ? Math.sin(bate * 2.1) * 0.05 : bob());
      p.drone = { pos: [x, y, -3], escala: 1.2, giroY: 0, inclina: [parou ? 0 : -0.06, parou ? 0 : -0.04] };
      const alfa = 0.7 * (1 - entra(T, bate, 0.3));
      p.spray = alfa > 0.01 ? { queda: 1.8, abre: 0.8, tam: 0.05, alfa, tempo: T } : null;
      p.pausa = parou ? { x, y, z: -3, k: sai((T - bate) / 0.35) } : null;
      p.foco = [lerp(0.008, 0.006, perto), 0.009]; p.focoEm = lerp(2.72, 2.45, perto);
      p.ancoras = { drone: [x, y, -3], icone: { icone: prog }, botao: { tela: [1080, 730] } };
      break;
    }
    case 'q17': {
      const u = lerp(0.79, 1, meio((T - s.de) / (W(90) + 0.62 - s.de)));
      const q = rota.em(u);
      p.cam = cam([[0.5, 73, 42], [0.4, 0, -15.8], 39], [[0.5, 70, 40], [0.4, 0, -15.6], 39], t / d);
      p.zonas = { arvore: 0.55, rede: 0.4, cabos: 1 };
      p.rota = { progresso: u }; p.cobertura = { progresso: u, brilho: 0.76 };
      p.drone = { pos: [q.x, 4 + bob(), q.z], escala: 2.4, giroY: 0 };
      p.ancoras = { mapa: [4, 0.8, -8] };
      break;
    }
    case 'q18': {
      const vai = suave((t - 0.02) / 0.68), sobe = sai((t - 0.15) / 0.6);
      const voa = suave((T - (s.de + 0.55)) / (W(95) + 0.55 - s.de - 0.55)), chegou = W(95) + 0.5;
      p.cam = cam([[0.5, 70, 40], [0.4, 0, -15.6], 39], PLANOS.q18.cam, vai);
      p.zonas = vai < 0.5 ? { arvore: 0.55 * (1 - vai * 2), rede: 0.4 * (1 - vai * 2), cabos: 1 - vai * 2 } : null;
      p.borda = { progresso: 1, altura: 0.25 }; p.cobertura = { progresso: 1, brilho: lerp(0.76, 0.55, vai) };
      p.drone = vai < 0.35 ? { pos: [9.6, 4, rota.pts[rota.pts.length - 1][1]], escala: 2.4 } : null;
      p.controle.pos = [0, lerp(-1.35, -0.4, sobe), -2.85];
      p.controle.tela = T >= chegou ? { modo: 'salvo', progresso: 1, cartao: sai((T - chegou) / 0.3) } : { modo: 'voo', progresso: 1, botoes: false };
      const some = entra(T, chegou - 0.08, 0.22);
      p.folha = t > 0.3 && some < 0.99 ? {
        pos: mix3([0.02, 0.36, -2.35], [0, -0.37, -2.8], voa), rot: mix3([-0.78, 0.16, -0.08], [-0.3, 0, 0], voa),
        escala: lerp(0.72, 0.5, voa) * sai((t - 0.3) / 0.35), alfa: 1 - some } : null;
      p.foco = vai > 0.6 ? [0.006 * (vai - 0.6) / 0.4, 0.009] : null;
      p.ancoras = { folha: { cam: p.folha ? p.folha.pos : [0, -0.37, -2.8] } };
      break;
    }
    case 'q19': case 'q20': {
      const t0 = S.q19.de, tf = S.q20.ate, k = (T - t0) / (tf - t0);
      p.cam = cam(PLANOS.q19.cam, [[-11.6, 10.4, 23.5], [-2, 2.9, -10], 40], meio(k));
      p.drone = { pos: [lerp(-4.4, -2.6, k), 4.2 + bob() + k * 0.7, lerp(1, -9, meio(k))], giroY: -0.55, inclina: [-0.08, 0.02], escala: 1.5 };
      p.cobertura = { progresso: 1, brilho: 0.4 }; p.borda = { progresso: 1, altura: 0.25 }; p.spray = { queda: 1.8, abre: 0.85, tam: 0.04, alfa: 0.65 };
      break;
    }
  }
  return p;
}
