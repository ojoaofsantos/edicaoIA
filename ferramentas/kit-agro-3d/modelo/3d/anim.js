// Linha do tempo e animação de cada plano, presos às palavras da narração (audio/palavras.json).
// estado(id, T, linha) devolve o estado do palco no instante global T. 31 quadros do storyboard aprovado.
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

// id, início (s, relógio com pausas apertadas = storyboard aprovado), transição de entrada
export const SEGMENTOS = [
  ['q01', 0], ['q02', 0.9], ['q03', 3.25], ['q04', 5.5], ['q05', 7.98], ['q06', 9.5], ['q07', 12.28, 'slide'], ['q08', 14.66], ['q09', 16.06], ['q10', 17.53],
  ['q11', 19.31], ['q12', 22.01, 'blur'], ['q13', 24.75], ['q14', 26.4], ['q15', 28.33], ['q16', 29.83], ['q17', 31.48, 'zoom'], ['q18', 33.8], ['q19', 36.73], ['q20', 38.86],
  ['q21', 40.72, 'flash'], ['q22', 41.77], ['q23', 45.14], ['q24', 46.38], ['q25', 48.42, 'push'], ['q26', 51.9], ['q27', 55.11, 'zoom'], ['q28', 57.05], ['q29', 57.89], ['q30', 59.29],
  ['q31', 61.57, 'blur'],
];
export const SOBRA = 2.0;                       // segundos de imagem depois da última palavra
export const DESFOCA_FIM = ['q30', 'q31'];      // quadros em que o 3D desfoca sob os cartões finais ([] = nunca)
export const JANELA = { antes: 0.15, depois: 0.2 };
const PAI = { q07a: 'q07', q07b: 'q07', q24a: 'q24', q24b: 'q24' };

export function montarLinha(palavras) {
  const fim = +(palavras[palavras.length - 1].end + SOBRA).toFixed(3);
  const segs = SEGMENTOS.map(([id, de, trans]) => ({ id, de, trans }));
  segs.forEach((s, i) => { s.ate = i < segs.length - 1 ? segs[i + 1].de : fim; });
  const S = Object.fromEntries(segs.map((s) => [s.id, s]));
  return { segs, S, duracao: fim, W: (i) => palavras[i].start };
}

export function estado(id, T, L) {
  const { S, W } = L;
  const s = S[PAI[id] || id], t = T - s.de, d = s.ate - s.de, k = meio(t / d);
  const p = structuredClone(PLANOS[id]);
  const bob = (f = 2.1, a = 0.045) => Math.sin(T * f) * a;
  // por padrão, cada plano ganha uma aproximação lenta e uma volta pequena da câmera
  if (p.cam) p.cam = orbita(p.cam, 0.05 * k, 1 - 0.05 * k);
  if (p.drone && !p.drone.parado) p.drone.pos = [p.drone.pos[0], p.drone.pos[1] + bob(), p.drone.pos[2]];
  const gotasAte = (lista, de, dur) => lista.slice(0, Math.ceil(lista.length * entra(T, de, dur) - 1e-6));

  switch (id) {
    case 'q01': {                                   // pulverizador andando na soja
      p.cam = cam([[-8.4, 1.5, 17.5], [-0.2, 2.1, -0.8], 44], PLANOS.q01.cam, meio(t / d));
      { const g = 0.62, u = lerp(-1.3, 1.3, t / d); p.pulv.pos = [Math.sin(g) * u, 0, Math.cos(g) * u]; }
      break;
    }
    case 'q02': {                                   // o hectare se enche de calda
      p.parcelas[0].fill = meio(clamp((T - s.de - 0.15) / (d - 0.4), 0, 1));
      p.pulv.pos = [lerp(-3.6, -1.0, k), 0, 4.6];
      p.cam = cam([[2.6, 17, 25], [-1.1, 0.2, 0.5], 40], PLANOS.q02.cam, meio(t / d));
      break;
    }
    case 'q03': {                                   // drone entra ao lado do trator
      const e = sai((T - s.de) / 0.9);
      p.drone.pos = [lerp(9.5, 3.4, e), 2.7 + bob(), lerp(5, 1.2, e)];
      p.cam = cam([[-9.4, 4.0, 18.5], [-0.4, 2.0, 0], 46], PLANOS.q03.cam, meio(t / d));
      break;
    }
    case 'q04': {                                   // o drone cobre só um terço e a calda acaba
      const u = clamp((T - s.de - 0.05) / (d - 0.35), 0, 1), f = (1 / 3) * meio(u), lin = f * 6, row = Math.min(1, Math.floor(lin)), al = lin - row;
      const x = -5 + 2 * row, z = row % 2 === 0 ? 6 - 12 * al : -6 + 12 * al;
      p.parcelas[0].fill = f;
      p.drone.pos = [x, 1.9 + bob(), z]; p.drone.giroY = -1.1;
      p.ar.x = x; p.ar.z = z;
      p.spray.alfa = 0.7 * (1 - entra(T, s.ate - 0.35, 0.3));
      p.ancoras = { cheio: [-5, 0.4, 0], vazio: [3, 0.4, 0] };
      break;
    }
    case 'q05': {                                   // corta a água: pulverização mais rala
      p.cam = cam([[-5.2, 2.6, 7.4], [0, 3.2, 0], 44], PLANOS.q05.cam, meio(t / d));
      p.spray.alfa = lerp(0.95, 0.5, entra(T, W(26) - 0.1, 0.6));
      break;
    }
    case 'q06': {                                   // um tanque cobre mais de um talhão
      const u = meio(clamp((T - s.de) / (d - 0.2), 0, 1)), prog = u * 2.55;
      p.parcelas.forEach((q, i) => { q.fill = clamp(prog - i, 0, i === 2 ? 0.55 : 1); });
      p.drone.pos = [-2.2 + Math.sin(T * 1.1) * 0.5, 1.7 + bob(), lerp(11, -19, u)];
      p.spray.alfa = 0.55;
      break;
    }
    case 'q07a': {                                  // muita água: muitas gotas
      p.folha.gotas = gotasAte(PLANOS.q07a.folha.gotas, s.de + 0.15, 1.4);
      break;
    }
    case 'q07b': {                                  // pouca água: poucas gotas
      p.folha.gotas = gotasAte(PLANOS.q07b.folha.gotas, s.de + 0.5, 0.7);
      break;
    }
    case 'q08': {                                   // mapa de cobertura sobre a folha
      p.folha.cobre = lerp(0.5, 2.3, entra(T, W(48) + 0.1, 0.9));
      p.folha.gotas = gotasAte(PLANOS.q08.folha.gotas, s.de, 0.5);
      p.cam = cam([[0, 9.4, 2.2], [0, 0, 0], 42], PLANOS.q08.cam, meio(t / d));
      break;
    }
    case 'q09': {                                   // a gota grande encolhe e nasce uma menor
      const m = entra(T, W(54), 0.7);
      p.folha.gotas[0].r = lerp(0.42, 0.3, m);
      p.esferas[0].r = Math.max(0.001, 0.2 * entra(T, W(54) + 0.15, 0.6));
      p.ancoras = { gota: [0, 0.5, 0.1] };
      break;
    }
    case 'q10': {                                   // a menor mede metade do diâmetro
      const a = entra(T, s.de + 0.1, 0.4), m = entra(T, W(59) - 0.2, 0.5);
      p.esferas[0].r = Math.max(0.001, 1.0 * a); p.esferas[1].r = Math.max(0.001, 0.5 * m);
      p.setas.forEach((x, i) => { const c = i ? m : entra(T, s.de + 0.35, 0.4); x.ate = x.de.map((v, j) => lerp(v, x.ate[j], c)); });
      p.setas = p.setas.filter((x, i) => (i ? m : entra(T, s.de + 0.35, 0.4)) > 0.03);
      break;
    }
    case 'q11': {                                   // 1 gota grande = 8 gotas pequenas, mesma água
      const u = entra(T, s.de + 0.35, 1.0);
      for (let i = 1; i <= 8; i++) {
        const e = p.esferas[i], fim = PLANOS.q11.esferas[i];
        e.p = [lerp(0, fim.p[0], u), lerp(4.0, fim.p[1], u), lerp(0, fim.p[2], u)]; e.r = Math.max(0.001, lerp(0.05, 0.5, u));
      }
      p.esferas[0].r = Math.max(0.001, entra(T, s.de, 0.3));
      p.cubos[1].esc = Math.max(0.001, entra(T, s.de + 0.25, 0.4));
      break;
    }
    case 'q12': {                                   // blur + elemento: o bico sobe até o centro
      const u = sai((T - s.de) / 0.9);
      p.bico.pos = [0, lerp(1.6, 2.9, u), 0]; p.bico.esc = lerp(0.55, 1, u); p.bico.t = T;
      p.bico.gotas = 0.45 * entra(T, s.de + 0.5, 0.6);
      p.cam = cam([[2.4, 2.9, 4.4], [0, 2.8, 0], 40], PLANOS.q12.cam, meio(t / d));
      break;
    }
    case 'q13': {                                   // disco gira rápido
      p.bico.t = T; p.bico.giro = 1.0;
      p.cam = cam([[1.7, 2.3, 3.0], [0, 0.4, 0], 38], PLANOS.q13.cam, meio(t / d));
      break;
    }
    case 'q14': {                                   // fio de calda entra e o disco lança gotas finas
      p.bico.t = T * 0.55; p.bico.gotas = entra(T, W(88) - 0.15, 0.5);
      p.cam = cam([[2.8, 0.5, 4.4], [0, 0.45, 0], 38], PLANOS.q14.cam, meio(t / d));
      break;
    }
    case 'q15': {                                   // corrida: a grossa chega embaixo, a fina ainda está no alto
      const g = PLANOS.q15.esferas, u = clamp((T - s.de - 0.05) / (d - 0.2), 0, 1), q = u * u;
      const yG = lerp(4.9, g[0].p[1], q), yF = lerp(4.9, g[1].p[1], meio(u));
      p.esferas[0].p = [g[0].p[0], yG, 0]; p.esferas[1].p = [g[1].p[0], yF, 0];
      p.setas = [{ de: [g[0].p[0], yG + 1.3, 0], ate: [g[0].p[0], yG + 0.42, 0], cor: '#ffffff', r: 0.035 }, { de: [g[1].p[0], yF + 0.7, 0], ate: [g[1].p[0], yF + 0.2, 0], cor: '#ffffff', r: 0.035 }];
      p.ancoras = { grossa: [g[0].p[0], yG - 0.5, 0], fina: [g[1].p[0], yF - 0.8, 0] };
      break;
    }
    case 'q16': {                                   // o vento leva a nuvem fina
      const v = entra(T, s.de, 0.9);
      p.spray.vento = [3.4 * v, 0, 0.3 * v]; p.riscos.forca = 0.9 * v;
      p.cam = cam([[-5.6, 3.6, 10.0], [1.2, 3.4, 0], 46], PLANOS.q16.cam, meio(t / d));
      break;
    }
    case 'q17': {                                   // câmera sobe até as hélices
      p.cam = cam([[-1.2, 1.6, 4.2], [0.8, 3.4, 0.5], 44], PLANOS.q17.cam, meio(t / d));
      p.ar.alfa = 0.9 * entra(T, s.de + 0.35, 0.6);
      break;
    }
    case 'q18': {                                   // o cone de ar leva as gotas para dentro da lavoura
      p.ar.alfa = 0.55 * entra(T, s.de + 0.1, 0.5);
      p.spray.alfa = 0.85 * entra(T, W(113) - 0.1, 0.5);
      p.cam = cam([[0.2, 1.5, 5.2], [0, 1.6, 0], 44], PLANOS.q18.cam, meio(t / d));
      break;
    }
    case 'q19': {                                   // acende em verde do topo à base
      const a = entra(T, s.de + 0.1, 0.7), b = entra(T, s.de + 0.55, 0.7), c = entra(T, s.de + 1.0, 0.7);
      p.mapa = { cob: [0.2 + 0.75 * a, 0.2 + 0.76 * b, 0.2 + 0.78 * c] };
      p.cam = cam([[0.2, 1.4, 4.9], [0, 1.2, 0], 44], PLANOS.q19.cam, meio(t / d));
      break;
    }
    case 'q20': {                                   // downwash visto de fora
      const v = entra(T, s.de, 0.5);
      p.ar.alfa = 1.1 * v; p.setas.forEach((x, i) => { const c = entra(T, s.de + 0.25 + i * 0.12, 0.5); x.ate = x.de.map((q, j) => lerp(q, x.ate[j], c)); });
      p.cam = orbita(PLANOS.q20.cam, lerp(-0.2, 0.15, meio(t / d)));
      break;
    }
    case 'q21': {                                   // o ar perde força e para antes do fundo
      p.ar.alfa = 0.55 * entra(T, s.de, 0.4);
      const a = entra(T, s.de + 0.1, 0.4), c = entra(T, s.de + 0.35, 0.5);
      p.mapa = { cob: [0.02 * a, 0.2 * c, 0.95 * a] };
      break;
    }
    case 'q22': {                                   // as gotas finas evaporam: nuvem some, esferas encolhem
      const u = clamp((T - s.de) / (d - 0.2), 0, 1);
      p.spray.alfa = lerp(0.9, 0.22, meio(u));
      p.esferas.forEach((e, i) => {
        const ini = i * 0.1, v = clamp((u - ini) / 0.6, 0, 1), fim = PLANOS.q22.esferas[i];
        e.p = [fim.p[0], lerp(fim.p[1] + 1.2, fim.p[1] - 0.5, v), fim.p[2]]; e.r = Math.max(0.001, fim.r * (1 - 0.95 * suave((v - 0.2) / 0.8)) * entra(T, s.de + 0.1 + ini, 0.3));
      });
      p.cam = orbita(PLANOS.q22.cam, lerp(-0.1, 0.14, meio(t / d)));
      break;
    }
    case 'q23': {                                   // lavoura alta e fechada
      p.cam = orbita(PLANOS.q23.cam, lerp(-0.3, -0.05, meio(t / d)));
      p.spray.alfa = 0.6 * entra(T, s.de, 0.4);
      break;
    }
    case 'q24a': case 'q24b': {                     // pouca × mais calda: o mapa acende
      const f = PLANOS[id].mapa.cob, a = entra(T, s.de + 0.1, 0.6), b = entra(T, s.de + 0.35, 0.6), c = entra(T, s.de + 0.6, 0.6);
      p.mapa = { cob: [f[0] * a, f[1] * b, f[2] * c] };
      break;
    }
    case 'q25': {                                   // tablet de programação com ajustes vivos
      const itens = PLANOS.q25.tablet.ui.itens, w = [1.3, 1.9, 2.5];
      p.tablet.ui = { ...p.tablet.ui, itens: itens.map((it, i) => ({ ...it, v: clamp(it.v + 0.22 * Math.sin(T * w[i] + i * 1.7) * entra(T, s.de + 0.3, 0.6), 0.08, 0.96) })) };
      p.tablet.pos = [-0.05, -0.3 + 0.03 * Math.sin(T * 1.2), -3.5];
      p.cam = cam([[-4.2, 3.6, 11.6], [0, 4.0, 0], 42], PLANOS.q25.cam, meio(t / d));
      break;
    }
    case 'q26': {                                   // cultura, terreno e clima nascem um a um
      const cues = [W(177), W(179) - 0.1, W(181) - 0.05];
      p.parcelas.forEach((q, i) => { q.esc = Math.max(0.001, 0.5 * sai((T - cues[i]) / 0.5)); });
      const c3 = sai((T - cues[2]) / 0.5);
      p.sol.esc = Math.max(0.001, 0.5 * c3); p.nuvens[0].esc = Math.max(0.001, 0.9 * c3);
      p.cam = orbita(PLANOS.q26.cam, lerp(-0.1, 0.1, meio(t / d)));
      break;
    }
    case 'q27': {                                   // sobe da lavoura até o espaço
      p.cam = cam([[0, 2.4, 14], [0, 1.2, 0], 42], PLANOS.q27.cam, meio(t / d));
      p.espaco = { ...p.espaco, fase: 0.4 + T * 0.18 };
      break;
    }
    case 'q28': {                                   // o RTK corrige: linhas se desenham
      p.caminhos.forEach((c, i) => { c.prog = clamp(sai((T - s.de - 0.05 - i * 0.12) / 0.55), 0, 1); });
      p.cam = orbita(PLANOS.q28.cam, lerp(-0.08, 0.08, meio(t / d)));
      break;
    }
    case 'q29': {                                   // passadas tortas × alinhadas
      p.caminhos.forEach((c) => { c.prog = clamp(meio((T - s.de - 0.1) / (d - 0.35)), 0, 1); });
      const u = clamp(meio((T - s.de - 0.1) / (d - 0.35)), 0, 1);
      p.drone.pos = [1.2 + 1.3 * Math.floor(u * 4), 1.4 + bob(), lerp(5, -5, (u * 4) % 1)];
      break;
    }
    default: break;
  }
  return p;
}
