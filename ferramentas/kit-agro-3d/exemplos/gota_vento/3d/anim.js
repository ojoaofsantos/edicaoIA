// Animação de cada plano: a partir da pose do storyboard (PLANOS), devolve o estado no instante t do plano.
// k(w) = tempo (no plano) da palavra de índice w da narração.
import * as THREE from 'three';
import { PLANOS } from './planos.js';

const { clamp, lerp } = THREE.MathUtils;
export const suave = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
export const entra = (t, de, dur = 0.5) => suave((t - de) / dur);
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const cam = (a, b, k, fov) => [mix3(a[0], b[0], k), mix3(a[1], b[1], k), fov ?? lerp(a[2], b[2] ?? a[2], k)];
const linear = (t, d) => clamp(t / d, 0, 1);
const meio = (t, d) => { const x = clamp(t / d, 0, 1); return 0.35 * x + 0.65 * suave(x); };   // movimento de câmera com inércia

export function estado(seg, t) {
  const p = structuredClone(PLANOS[seg.plano]);
  const d = seg.ate - seg.de;
  const k = (w) => seg.p[w] ?? 0;
  const u = meio(t, d), l = linear(t, d);

  switch (seg.plano) {
    case 'q01_gancho': {
      p.cam = cam([[4.9, 1.6, 11.2], [0, 2.05, -0.6], 40], [[3.5, 1.85, 8.7], [0, 2.0, -0.6], 40], u);
      p.drone.pos[0] = lerp(-0.35, 0.05, suave(l));
      const q = (t * 0.9) % 1;
      p.ancoras = { gota: { bocal: 0, delta: [0.12, -0.75 - q * 0.45, 0.1] } };
      break;
    }
    case 'q02_vento': {
      const v = entra(t, k(17) - 0.35, 0.8);
      p.clima = 'dia'; p.clima2 = ['vento', v];
      p.cam = cam([[-3.4, 2.4, 12.0], [1.0, 1.95, -1], 40], [[-1.5, 2.6, 11.0], [1.35, 1.9, -1], 40], u);
      p.spray.vento = [lerp(0.08, 1.05, v), 0, 0];
      p.vento = [lerp(0.15, 1.1, v), 0];
      p.riscos.forca = lerp(0.05, 0.95, v);
      p.drone.inclina = [0, -0.06 * v];
      break;
    }
    case 'q03_divide': {
      p.cam = cam([[0, 0.15, 11.6], [0, -0.05, 0], 34], [[0, 0.15, 10.5], [0, -0.05, 0], 34], u);
      p.focoEm = p.cam[0][2];
      // 1 gota; "metade" -> 2; "mesma" -> 4; "oito" -> 8
      p.divide = { chega: entra(t, 0, 0.7), a: entra(t, k(25), 0.45), b: entra(t, k(29), 0.45), c: entra(t, k(32), 0.5) };
      p.ancoras = { grande: { ponto: [0, 1.45, 0] } };
      break;
    }
    case 'q04_leve': {
      p.cam = cam([[-1.3, 1.85, 13.6], [0.7, 2.0, -1], 39], [[-0.3, 2.35, 12.4], [0.9, 2.15, -1], 39], u);
      p.drone.pos[0] = lerp(-0.5, 0.15, l);
      p.ancoras = { gota: { ponto: [lerp(1.35, 1.8, l), lerp(2.25, 2.05, l), -0.6] } };
      break;
    }
    case 'q05_deriva': {
      const v = entra(t, k(46) - 0.25, 0.9);
      p.cam = cam([[0.4, 8.6, 11.0], [9.0, 1.0, -4], 44], PLANOS.q05_deriva.cam, suave(l));
      p.spray.vento = [lerp(0.5, 1.8, v), 0, -0.1];
      p.pluma.alfa = 0.16 * v;
      p.drone.pos[0] = lerp(4.9, 5.9, l);
      p.ancoras = { limite: { ponto: [9.35, 0.7, -1.2] }, fora: { ponto: [lerp(11.5, 13.2, v), 1.5, -3.8] } };
      break;
    }
    case 'q06_evapora': {
      p.cam = cam([[0, 0.35, 11.2], [0, 0.0, 0], 34], [[0, 0.35, 10.2], [0, 0.0, 0], 34], u);
      p.focoEm = p.cam[0][2] - 0.2;
      p.evapora = { t, some: k(57), fim: d };
      break;
    }
    case 'q07_cima': {
      p.cam = cam([[7.2, 21, 8.0], [10.4, 0, -4.3], 44], [[5.4, 28, 10.6], [10.2, 0, -4.7], 44], suave(l));
      p.spray.vento = [lerp(1.5, 2.3, l), 0, 0];
      p.pluma.alfa = lerp(0.1, 0.19, l);
      p.pluma.dim = [lerp(13, 19, l), 2, 5.5];
      p.drone.pos[0] = lerp(6.0, 7.0, l);
      p.linhas[0].pisca = true;
      break;
    }
    case 'q08_queda': {
      p.cam = cam([[0, 1.7, 8.0], [0, 1.8, 0], 38], [[0, 1.85, 7.3], [0, 1.75, 0], 38], u);
      p.ancoras = { fina: { ponto: [-0.35, 2.55, 0] }, grossa: { ponto: [0.9, 2.55, 0] } };
      break;
    }
    case 'q09_cobre': {
      p.cam = cam([[0, 0.2, 12.7], [0, -0.1, 0], 34], [[0, 0.2, 11.5], [0, -0.1, 0], 34], u);
      p.focoEm = p.cam[0][2] - 0.2;
      p.cobre = { fina: entra(t, 0, 0.9), grossa: entra(t, k(78) - 0.45, 0.8) };
      break;
    }
    case 'q10_perfeita': {
      p.cam = cam([[2.4, 1.05, 8.8], [0, 4.0, -2], 44], [[4.0, 1.25, 10.4], [0, 4.2, -2], 44], u);
      p.drone.pos[0] = lerp(-0.8, 0.5, l);
      p.drone.inclina = [0.03, -0.05];
      break;
    }
    case 'q11_certa': {
      // órbita em volta do drone
      const a = lerp(-0.62, 0.34, meio(t, d)), r = 10.4;
      p.cam = [[Math.sin(a) * r, 1.5, -1.6 + Math.cos(a) * r], [0, 4.3, -1.8], 44];
      p.drone.giroY = 0.1;
      break;
    }
    case 'q11b_agronomo': {
      p.cam = cam([[16.4, 2.3, 9.6], [10.9, 1.75, 0.4], 38], [[15.0, 2.2, 8.2], [10.9, 1.8, 0.6], 38], u);
      p.t_boneco = t;
      break;
    }
    case 'q12_olhe': {
      p.cam = cam([[17.4, 2.6, 10.4], [11.0, 1.95, -0.6], 40], [[15.9, 2.45, 8.7], [11.1, 2.05, -0.7], 40], u);
      p.biruta.forca = 0.42 + 0.1 * Math.sin(t * 3);
      p.ancoras = { biruta: { ponto: [11.75, 3.25, -1.1] } };
      break;
    }
    case 'q13_forte': {
      const v = entra(t, 0, 0.55);
      p.clima = 'dia'; p.clima2 = ['vento', v];
      p.cam = cam([[15.2, 1.65, 8.8], [10.9, 2.5, -1], 40], [[14.4, 1.5, 7.9], [10.9, 2.6, -1], 40], u);
      p.biruta.forca = lerp(0.5, 1, v);
      p.vento = [lerp(-0.3, -1.35, v), 0];
      p.riscos.forca = v;
      break;
    }
    case 'q14_rota': {
      const muda = entra(t, k(116), 0.9), nova = clamp((t - k(119) + 0.1) / Math.max(0.6, d - k(119) - 0.1), 0, 1);
      p.cam = cam([[-0.8, 40, 17], [-0.8, 0, -5.5], 44], [[-0.8, 36, 13.5], [-0.8, 0, -5.8], 44], u);
      p.biruta.direcao = lerp(190, 60, muda);
      p.vento = [lerp(-0.5, 0.35, muda), lerp(0, -0.55, muda)];
      p.linhas[0].apaga = entra(t, k(119), 0.7);
      p.linhas[1].progresso = nova;
      // drone segue a ponta da rota nova
      const pts = p.linhas[1].pts, comp = [];
      let tot = 0;
      for (let i = 0; i < pts.length - 1; i++) { comp.push(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])); tot += comp[i]; }
      let s = nova * tot * 0.82, i = 0;
      while (i < comp.length - 1 && s > comp[i]) { s -= comp[i]; i++; }
      const f = clamp(s / comp[i], 0, 1);
      p.drone.pos = [lerp(pts[i][0], pts[i + 1][0], f), 3.0, lerp(pts[i][1], pts[i + 1][1], f)];
      p.drone.giroY = Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      break;
    }
    case 'q15_inversao': {
      const v = entra(t, 0.2, 2.2);
      p.cam = cam([[-7.8, 2.7, 15.8], [6.5, 1.75, -8], 44], [[-5.6, 3.6, 13.0], [6.5, 1.7, -8], 44], u);
      p.nuvens[0].alfa *= lerp(0.45, 1, v); p.nuvens[1].alfa *= lerp(0.45, 1, v);
      p.drone.pos[0] = lerp(0.6, 2.4, l);
      break;
    }
    case 'q15b_longe': {
      const v = suave(l);
      p.cam = cam([[2.0, 4.6, 17], [14, 1.5, -5], 44], [[11.0, 7.0, 22], [28, 1.2, -4], 44], suave((t - k(139)) / Math.max(1, d - k(139)) * 0.85 + l * 0.15));
      p.nuvens.forEach((n) => { n.centro[0] = lerp(10, 25, v); });
      p.ancoras = { suspensa: { ponto: [lerp(11, 20, v), 2.0, -2] } };
      break;
    }
    case 'q16_voa': {
      const v = entra(t, 0, 1.4);
      p.cam = cam([[4.4, 2.35, 10.2], [10.6, 1.85, -3], 42], [[6.6, 2.7, 9.0], [13.0, 1.6, -3.5], 42], u);
      p.spray.vento = [lerp(1.0, 2.2, v), 0.04, 0];
      p.drone.pos[0] = lerp(8.9, 11.4, l);
      p.linhas[0].pisca = true;
      p.ancoras = { nuvem: { ponto: [lerp(12.2, 15.5, l), 1.9, -3] } };
      break;
    }
    case 'q17_vizinho': {
      const v = suave(l);
      p.cam = cam([[11.0, 10.0, 28.5], [28.5, 1.0, -0.5], 44], [[16.0, 7.6, 22.5], [30.2, 1.0, -0.3], 44], u);
      p.nuvens.forEach((n) => { n.centro[0] = lerp(17, 27, v); });
      p.ancoras = { casa: { ponto: [31.0, 3.6, -7.2] }, agua: { ponto: [29.6, 0.2, 6.0] } };
      break;
    }
    case 'q19_final': {
      // "quer aplicar do jeito certo?" -> pulverização reta, câmera subindo em volta; o convite desfoca o fundo
      const x = t / 7;
      const a = lerp(0.52, -0.3, suave(x)), r = lerp(10.6, 12.4, suave(x));
      p.cam = [[Math.sin(a) * r - 0.4, lerp(1.7, 4.2, suave(x)), 1.2 + Math.cos(a) * r], [-0.4, lerp(2.5, 2.9, x), 0.6], 42];
      p.drone.giroY = -0.1;
      break;
    }
    default: break;
  }
  return p;
}
