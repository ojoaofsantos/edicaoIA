// Linha do tempo e animação de cada plano, presos às palavras da narração (audio/palavras.json).
// estado(id, T, linha) devolve o estado do palco no instante global T.
import * as THREE from 'three';
import { PLANOS } from './planos.js';

const { clamp, lerp } = THREE.MathUtils;
export const suave = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const sai = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const entra = (T, de, dur = 0.4) => suave((T - de) / dur);
const meio = (x) => { const t = clamp(x, 0, 1); return 0.35 * t + 0.65 * suave(t); };
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const cam = (a, b, k) => [mix3(a[0], b[0], k), mix3(a[1], b[1], k), lerp(a[2], b[2], k)];
// gira a câmera em torno do alvo (rad) e aproxima/afasta (esc)
const orbita = (c, ang, esc = 1) => { const [p, a, f] = c, dx = p[0] - a[0], dz = p[2] - a[2], co = Math.cos(ang), si = Math.sin(ang); return [[a[0] + (dx * co - dz * si) * esc, a[1] + (p[1] - a[1]) * esc, a[2] + (dx * si + dz * co) * esc], a, f]; };

// id, primeira palavra, transição de entrada
export const SEGMENTOS = [
  ['q01', 0], ['q02', 9], ['q03', 21, 'zoom'], ['q04', 27], ['q05', 33], ['q06', 38, 'flash'], ['q07', 44], ['q08', 47], ['q09', 52, 'push'], ['q10', 62],
  ['q11', 72], ['q12', 81, 'slide'], ['q13', 90], ['q14', 96, 'zoom'], ['q15', 108], ['q16', 118], ['q17', 127, 'flash'], ['q18', 135], ['q19', 141], ['q20', 148],
  ['q21', 160, 'comic'], ['q22', 170], ['q23', 177], ['q24', 184, 'slide'], ['q25', 192], ['q26', 197, 'blur'],
];
export const SOBRA = 2.4;
export const JANELA = { antes: 0.15, depois: 0.2 };
const PAI = { q12a: 'q12', q12b: 'q12', q20a: 'q20', q20b: 'q20', q23p: 'q23' };

export function montarLinha(palavras) {
  const fim = +(palavras[palavras.length - 1].end + SOBRA).toFixed(3);
  const segs = SEGMENTOS.map(([id, w, trans], i) => ({ id, w, trans, de: i ? +(palavras[w].start - 0.08).toFixed(3) : 0 }));
  segs.forEach((s, i) => { s.ate = i < segs.length - 1 ? segs[i + 1].de : fim; });
  const S = Object.fromEntries(segs.map((s) => [s.id, s]));
  return { segs, S, duracao: fim, W: (i) => palavras[i].start };
}

export function estado(id, T, L) {
  const { S, W } = L;
  const s = S[PAI[id] || id], t = T - s.de, d = s.ate - s.de, k = meio(t / d);
  const p = structuredClone(PLANOS[id]);
  const bob = (f = 2.1, a = 0.045) => Math.sin(T * f) * a;
  const dr = (x, y, z, o = {}) => ({ pos: [x, y, z], giroY: 0, escala: 1, ...o });
  // por padrão, cada plano ganha uma aproximação lenta e uma volta pequena da câmera
  if (p.cam) p.cam = orbita(p.cam, 0.05 * k, 1 - 0.05 * k);
  if (p.drone && !p.drone.parado) p.drone.pos = [p.drone.pos[0], p.drone.pos[1] + bob(), p.drone.pos[2]];

  switch (id) {
    case 'q01': {
      p.cam = cam([[-5.6, 1.1, 14.0], [0, 4.4, 0], 42], PLANOS.q01.cam, meio(t / d));
      p.sopro = 0.35 + 0.3 * entra(T, 0.2, 1);
      break;
    }
    case 'q02': {
      p.cam = cam([[0, 2.1, 8.0], [0, 2.1, 0], 38], [[0, 1.55, 7.2], [0, 1.9, 0], 38], meio(t / d));
      p.sopro = 0;
      break;
    }
    case 'q03': {
      p.drone.giro = T < W(23) ? 1 : 0;                         // as hélices desligam em "soltasse"
      p.vidro.raio = 0.05 * entra(T, W(25) - 0.15, 0.35);
      p.cam = cam([[-4.2, 3.4, 7.6], [0, 3.5, 0], 44], PLANOS.q03.cam, meio(t / d));
      break;
    }
    case 'q04': {
      const a = entra(T, s.de + 0.05, 0.5), topo = entra(T, s.de + 0.1, 0.8);
      p.mapa = { cob: [0.02 * a, 0.1 * a, 0.98 * topo], alfa: a };
      p.gotas = 0.2 + 0.8 * topo;
      p.cam = cam([[0, 1.9, 8], [0, 1.95, 0], 38], PLANOS.q04.cam, meio(t / d));
      break;
    }
    case 'q05': {
      p.drone.giro = 0; p.drone.giroY = 0.3 + 0.3 * k;
      const v = entra(T, W(34) - 0.25, 0.9);
      p.spray.vento = [3.0 * v, 0, 0.25 * v];
      p.riscos.forca = 0.9 * entra(T, W(33), 0.5);
      p.cam = cam([[-3.8, 3.0, 8.4], [0.6, 3.7, 0], 44], [[-5.4, 3.5, 9.8], [2.4, 3.8, 0], 44], meio(t / d));
      break;
    }
    case 'q06': {
      p.drone.tanque = T > W(43) - 0.2 ? '#ff2a3a' : null;
      p.cam = cam([[3.2, 4.9, 5.4], [0, 4.55, 0], 36], PLANOS.q06.cam, meio(t / d));
      break;
    }
    case 'q07': {
      p.ar.alfa = 0.95 * entra(T, W(45) + 0.1, 0.4);
      p.cam = cam([[-1.4, 2.4, 3.2], [0.8, 4.4, 0.4], 42], PLANOS.q07.cam, meio(t / d));
      break;
    }
    case 'q08': {
      const kp = entra(T, W(51) - 0.05, 0.5), ke = entra(T, W(48) - 0.05, 0.5);
      const flecha = (de, ate, c) => ({ de, ate: de.map((v, i) => lerp(v, ate[i], c)), r: 0.08 });
      p.setas = [
        { ...p.setas[0], ate: [0, lerp(3.2, 1.0, kp), 0], r: 0.09 },
        { ...p.setas[1], ate: [1.18, lerp(4.1, 5.5, ke), 0.96] },
        { ...p.setas[2], ate: [-1.18, lerp(4.1, 5.5, ke), 0.96] },
      ];
      p.setas.forEach((a, i) => { a.visivel = i === 0 ? kp > 0.01 : ke > 0.01; });
      p.setas = p.setas.filter((a) => a.visivel);
      p.cam = orbita(PLANOS.q08.cam, lerp(-0.3, 0.3, meio(t / d)));
      p.ancoras = { peso: [0.1, 1.9, 0], empuxo: [1.18, 5.6, 0.96] };
      break;
    }
    case 'q09': {
      p.ar.alfa = 1.15 * entra(T, W(53) + 0.1, 0.5);
      p.ar.riscos = entra(T, W(53) + 0.1, 0.5);
      p.sopro = 0.6 * entra(T, W(56), 0.8);
      p.cam = cam([[4.4, 5.6, 6.2], [0, 4.2, 0], 44], PLANOS.q09.cam, meio(t / d));
      break;
    }
    case 'q10': {
      const m = entra(T, W(65) - 0.2, 0.6);
      const esc = Math.max(0.001, m);
      p.drone = dr(0, 5.2 + 0.5 * m, 0, { giroY: 0.35 + m, escala: Math.max(0.001, 1 - m) });
      p.vent = { pos: [-2.2 * esc, 0, 0], giro: 1, escala: esc };
      p.ar.y0 = lerp(4.95, 6.3, m); p.ar.alfa = 0.95;
      p.sopro = 0.6 + 0.4 * m;
      p.cam = cam([[5.2, 3.6, 6.2], [0.2, 3.5, 0], 44], PLANOS.q10.cam, meio(t / d));
      break;
    }
    case 'q11': {
      p.spray.alfa = 0.85 * entra(T, W(74), 0.5);
      p.ar.alfa = 0.55;
      p.alvo = { pos: [0.5, lerp(4.4, 2.7, clamp((T - W(75)) / (W(79) - W(75)), 0, 1)), 0.4], esc: 0.55 };
      p.ancoras = { gota: [0.5, lerp(4.4, 2.7, clamp((T - W(75)) / (W(79) - W(75)), 0, 1)), 0.4] };
      break;
    }
    case 'q12': break;
    case 'q12a': {
      p.vidro.raio = 0.05; break;
    }
    case 'q12b': break;
    case 'q13': {
      p.impacto = { x: 0, y: 2.35, z: 0, k: (T * 0.9) % 1 };
      p.sopro = 1.0 * entra(T, W(93) - 0.2, 0.4);
      p.cam = cam([[-3.2, 3.8, 5.4], [0, 3.0, 0], 44], PLANOS.q13.cam, meio(t / d));
      break;
    }
    case 'q14': {
      p.cam = cam([[0.3, 3.4, 6.8], [0, 2.8, 0], 36], [[0.3, 1.2, 6.0], [0, 1.2, 0], 36], meio(t / d));
      p.caminhos[0].prog = clamp((T - W(97)) / (W(105) + 0.3 - W(97)), 0, 1);
      p.sopro = 0.5;
      break;
    }
    case 'q15': {
      p.flip = 0.45 + 0.18 * Math.sin(T * 3.2);
      p.livro.ritmo = 1.6;
      p.cam = cam([[40.9, 3.5, 3.3], [40.35, 1.4, 0.1], 40], PLANOS.q15.cam, meio(t / d));
      break;
    }
    case 'q16': {
      p.flip = lerp(0.4, 1.25, entra(T, W(118) - 0.1, 0.7));
      p.gotas = 1.6 * entra(T, W(120), 0.8);
      p.cam = cam([[40.9, 0.15, 2.7], [40.3, 1.45, 0.1], 44], PLANOS.q16.cam, meio(t / d));
      p.sopro = 0.6;
      break;
    }
    case 'q17': {
      const y = lerp(5.2, 6.3, meio(t / d));
      p.drone.pos = [0, y + bob(), 0];
      p.setas[0].ate = [2.3, y - 0.4, 0];
      p.ar.y0 = y - 0.5;
      p.ancoras = { cota: [2.4, (2.35 + y - 0.4) / 2, 0] };
      break;
    }
    case 'q18': {
      const u = meio(clamp((T - W(137)) / (W(140) + 0.2 - W(137)), 0, 1)), y = lerp(6.3, 9.6, u);
      const verm = entra(T, W(139), 0.3);
      p.drone.pos = [0, y + bob(), 0];
      p.setas[0].ate = [3.4, y - 0.4, 0]; p.setas[0].cor = verm > 0.5 ? '#ff3045' : '#ffc21a';
      p.ar.y0 = y - 0.5; p.ar.r1 = lerp(2.2, 4.0, u); p.ar.alfa = lerp(0.85, 0.4, u); p.ar.queda = lerp(0.4, 2.0, u); p.ar.riscos = lerp(1, 0.6, u);
      p.sopro = lerp(0.8, 0.2, u);
      p.cam = cam([[9.4, 3.8, 7.0], [0, 3.8, 0], 44], PLANOS.q18.cam, u);
      p.ancoras = { cota: [3.6, (2.35 + y - 0.4) / 2, 0] };
      break;
    }
    case 'q19': {
      const f = meio(t / d);
      p.ar.alfa = lerp(0.5, 0.22, f); p.ar.riscos = lerp(0.4, 0.1, f); p.sopro = 0.1;
      p.spray.alfa = lerp(0.6, 0.25, f);
      break;
    }
    case 'q20a': {
      const c = entra(T, W(149), 0.9);
      p.mapa = { cob: [0.85 * c, 0.9 * c, 0.96 * c], alfa: c }; p.gotas = c; break;
    }
    case 'q20b': {
      const c = entra(T, W(149), 0.9), topo = entra(T, W(150), 0.9);
      p.mapa = { cob: [0.03 * c, 0.14 * c, 0.96 * topo], alfa: c }; p.gotas = c; break;
    }
    case 'q21': {
      p.spray.abre = lerp(1.6, 2.8, entra(T, W(165), 0.8));
      p.cam = cam([[-3.6, 3.5, 8.4], [0, 3.8, 0], 44], PLANOS.q21.cam, meio(t / d));
      break;
    }
    case 'q22': {
      p.cam = orbita(PLANOS.q22.cam, lerp(-0.12, 0.2, meio(t / d)));
      break;
    }
    case 'q23': {
      p.cam = orbita(PLANOS.q23.cam, lerp(-0.3, -0.05, meio(t / d)));
      break;
    }
    case 'q23p': {
      const c = entra(T, W(178), 1.4);
      p.mapa = { cob: [0.9 * c, 0.93 * c, 0.96 * c], alfa: c }; p.gotas = c; break;
    }
    case 'q24': {
      p.pulv.pos = [lerp(-6, 5.5, k), 0, 9.5];
      p.ancoras = { tanque: [p.pulv.pos[0] - 1.4, 3.6, 9.5] };
      break;
    }
    case 'q25': {
      const e = sai((T - s.de) / 0.9);
      p.drone.pos = [lerp(9.5, 2.7, e), 3.2 + bob(), 6.5];
      p.ar.x = lerp(9.5, 2.7, e);
      p.pulv.pos = [lerp(-3.1 - 1.0, -3.1 + 0.4, k), 0, 6.5];
      p.ancoras = { tanqueG: [p.pulv.pos[0] - 0.73, 3.6, 6.5 - 1.19], tanqueP: [p.drone.pos[0], 2.6, 6.5] };
      break;
    }
    case 'q26': {
      p.cam = orbita(PLANOS.q26.cam, lerp(-0.12, 0.18, meio(t / d)));
      break;
    }
    default: break;
  }
  return p;
}
