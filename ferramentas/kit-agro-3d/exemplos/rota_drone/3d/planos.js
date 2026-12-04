// Um estado por quadro do storyboard: câmera, drone e camadas ligadas. [x, y, z] em metros.
import { ARVORE, REDE, BORDA } from './mundo.js';

const topo = { cam: [[0.5, 76, 43.6], [0.4, 0, -16], 39], nevoa: [150, 420], sombra: 40 };
const drone = (x, y, z, o = {}) => ({ pos: [x, y, z], giroY: 0, escala: 1, ...o });

export const PLANOS = {
  q01: { cam: [[-4.2, 10.4, 19.5], [-3.6, 1.6, -5], 40], clima: 'dia', sombra: 9, nevoa: [45, 240],
    drone: drone(-4.3, 3.4, 4.4, { giroY: -0.25, inclina: [-0.1, 0.03], escala: 1.35 }), spray: { queda: 1.7, abre: 0.7, tam: 0.035, alfa: 0.75 },
    duvidas: 1, foco: [0.0006, 0.005], ancoras: { drone: [-4.3, 3.6, 4.4], c1: [-10, 1.1, -12], c2: [-2.6, 1.1, -17], c3: [5.5, 1.1, -7] } },

  q02: { cam: [[-3, 4.6, 16], [-1, 1.2, -6], 36], controle: { pos: [-0.012, -0.2, -2.55], rot: [-0.15, 0, 0], tela: { modo: 'marcar', pinos: 4, dedoEm: [1059, 531] } },
    borda: { progresso: 0.62, pinos: 4 }, foco: [0.01, 0.011], focoEm: 2.55, sombra: 12,
    ancoras: { dedo: { tela: [1059, 531] } } },

  q03: { cam: [[-26, 27, 28], [0, 0, -17], 40], borda: { progresso: 1 }, sombra: 34, nevoa: [90, 330],
    drone: drone(-8.4, 4.4, 2, { giroY: -0.6, escala: 2 }),
    ancoras: { pino: [BORDA[1][0], 2.8, BORDA[1][1]], pino2: [BORDA[0][0], 2.8, BORDA[0][1]] } },

  q04: { cam: [[-19, 17, 20], [1.5, 0, -17], 40], borda: { progresso: 1, altura: 0.45 }, varredura: -19, zonas: { arvore: 1, rede: 0 }, sombra: 30, nevoa: [90, 330],
    drone: drone(-7, 5.2, 1, { giroY: -0.5, escala: 1.8 }), ancoras: { arvore: [ARVORE.x, 6, ARVORE.z], rede: [REDE.x, 5.5, -26] } },

  q05: { cam: [[5.2, 5.0, 8.5], [7.6, 3.2, -18], 50], borda: { progresso: 1, altura: 0.25 }, zonas: { arvore: 1, rede: 1 }, sombra: 24, nevoa: [60, 280],
    ancoras: { arvore: [ARVORE.x, 6.1, ARVORE.z], poste: [REDE.x, 5.4, -18.5], cabo: [REDE.x - 0.75, 4.72, -11.2] } },

  q06: { ...topo, borda: { progresso: 1, altura: 0.35 }, zonas: { arvore: 0.8, rede: 0.55 }, rota: { progresso: 0.46, candidatas: 1 }, varredura: -17,
    drone: drone(-9.6, 4, 3.4, { escala: 2.4 }), ancoras: { drone: [-9.6, 4.5, 3.4] } },

  q07: { ...topo, borda: { progresso: 1, altura: 0.35 }, zonas: { arvore: 0.8, rede: 0.55 }, rota: { progresso: 1, setas: 1 },
    drone: drone(9.6, 4, -33, { escala: 2.4 }), ancoras: { inicio: [-9.6, 0.9, 2.6], fim: [9.6, 0.9, -33], desvio: [1.2, 0.9, -20], p1: [-9.6, 0.9, -12], p2: [-7.2, 0.9, -25], p3: [-4.8, 0.9, -12] } },

  q08: { cam: [[-2.4, 12.6, 15.2], [-3.4, 0.3, -6.5], 40], borda: { progresso: 1, altura: 0.2 }, cobertura: { progresso: 0.34, largura: 1.55, falha: true, brilho: 0.74 }, sombra: 16,
    drone: drone(-2.4, 3.1, -4.5, { escala: 1.35 }), spray: { queda: 1.8, abre: 0.7, tam: 0.04, alfa: 0.7 },
    cota: { de: [-6.45, 1.15, 1.2], ate: [-4.9, 1.15, 1.2], cor: '#ff3045' }, ancoras: { falha: [-8.4, 0.8, -5.5], cota: [-5.7, 1.2, 1.2] } },

  q09: { cam: [[-2.4, 12.6, 15.2], [-3.4, 0.3, -6.5], 40], borda: { progresso: 1, altura: 0.2 }, cobertura: { progresso: 0.34, largura: 2.52, brilho: 0.7 }, sombra: 16,
    drone: drone(-4.8, 3.1, -4.5, { escala: 1.35 }), spray: { queda: 1.8, abre: 0.95, tam: 0.04, alfa: 0.7 },
    cota: { de: [-6.0, 1.15, 1.2], ate: [-3.6, 1.15, 1.2], cor: '#ffffff' }, ancoras: { ok: [-7.2, 0.8, -5.5], cota: [-4.8, 1.2, 1.2] } },

  q10: { cam: [[0, 3.4, 27], [0, 1.2, 0], 40], espaco: true, ancoras: { ponto: 'ponto', s0: 's0', s1: 's1' } },

  q11: { cam: [[-8.6, 9.2, 9.5], [-3.9, 1.7, -8], 40], borda: { progresso: 1, altura: 0.2 }, rota: { progresso: 0.2 }, cobertura: { progresso: 0.2, brilho: 0.4 }, sombra: 14,
    drone: drone(-4.8, 3.6, -7, { escala: 1.35 }), posicao: { x: -4.8, z: -7, feixes: 1 }, ancoras: { drone: [-4.8, 4.1, -7], chao: [-3.0, 0.8, -7] } },

  q12: { cam: [[-0.5, 11.2, 9.8], [-2.0, 0.9, -9], 38], borda: { progresso: 1, altura: 0.2 }, rota: { progresso: 1, unica: 2 }, sombra: 16,
    drone: drone(-1.35, 2.9, -7.2, { giroY: 0.22, inclina: [-0.05, 0.3], escala: 1.35 }), vento: [1.6, 0], riscos: { caixa: [[-8, -0.5], [2.2, 4.4], [-10, -4.5]], forca: 1, vel: 1.2 },
    desvio: [[-4.8, 2], [-4.75, -0.5], [-4.2, -2.6], [-2.9, -4.7], [-1.8, -6.2], [-1.35, -7.2]], erro: { de: [-1.5, 1.2, -7.2], ate: [-4.7, 1.2, -7.2] },
    ancoras: { erro: [-3.1, 1.2, -7.2], vento: [-8, 3.2, -8] } },

  q13: { cam: [[-3.4, 11.2, 9.8], [-4.4, 0.9, -11], 38], borda: { progresso: 1, altura: 0.2 }, rota: { progresso: 1, unica: 2, cor: '#2be36a' }, sombra: 16,
    drone: drone(-4.8, 2.9, -11.5, { inclina: [-0.07, -0.04], escala: 1.35 }), spray: { queda: 1.8, abre: 0.9, tam: 0.035, alfa: 0.6 },
    desvio: [[-4.8, 2], [-4.75, -0.5], [-4.2, -2.6], [-2.9, -4.7], [-1.35, -7.2], [-1.9, -8.6], [-3.6, -9.8], [-4.7, -10.8], [-4.8, -11.5]],
    posicao: { x: -4.8, z: -11.5, cor: '#2be36a' }, ancoras: { drone: [-4.8, 3.6, -11.5] } },

  q14: { cam: [[-0.7, 2.55, 17.0], [-2.1, 2.38, 8], 40], piloto: { pos: [-1.72, 0, 12.8], giro: 0.14 }, sombra: 9, nevoa: [45, 260],
    drone: drone(-2.4, 3.5, 3.0, { giroY: 0.35, escala: 1.25 }), spray: { queda: 1.7, abre: 0.8, tam: 0.035, alfa: 0.65 }, foco: [0.00045, 0.0045], focoEm: 6.5,
    ancoras: { piloto: [-1.72, 1.95, 12.8], drone: [-2.4, 4.0, 3.0], controle: [-1.76, 1.18, 12.45] } },

  q15: { cam: [[-3, 4.6, 16], [-1, 1.4, -6], 36], controle: { pos: [0, -0.255, -2.72], rot: [-0.17, 0, 0], tela: { modo: 'voo', progresso: 0.47 } },
    drone: drone(0.2, 4.1, -3, { escala: 1.2 }), spray: { queda: 1.8, abre: 0.8, tam: 0.05, alfa: 0.7 }, foco: [0.008, 0.01], focoEm: 2.72, sombra: 12,
    ancoras: { drone: { tela: [640, 400] } } },

  q16: { cam: [[-3, 4.6, 16], [-1, 1.4, -6], 36], controle: { pos: [-0.02, -0.215, -2.45], rot: [-0.14, 0.05, 0.02], tela: { modo: 'pausado', progresso: 0.47, polegarEm: [1085, 732] } },
    drone: drone(0.2, 4.1, -3, { escala: 1.2, parado: true }), pausa: { x: 0.2, y: 4.1, z: -3 }, foco: [0.006, 0.008], focoEm: 2.45, sombra: 12,
    ancoras: { botao: { tela: [1080, 690] }, drone: [0.2, 4.2, -3] } },

  q17: { ...topo, borda: { progresso: 1, altura: 0.3 }, rota: { progresso: 0.86 }, cobertura: { progresso: 0.86, brilho: 0.76 },
    drone: 'rota', ancoras: { mapa: [4, 0.8, -8] } },

  q18: { cam: [[-3, 9, 18], [-1, 0.5, -8], 36], controle: { pos: [0, -0.4, -2.85], rot: [-0.3, 0, 0], tela: { modo: 'salvo', progresso: 1 } },
    folha: { pos: [0.02, 0.2, -2.55], rot: [-0.62, 0.1, -0.05], escala: 0.62 }, borda: { progresso: 1, altura: 0.2 }, cobertura: { progresso: 1, brilho: 0.6 }, foco: [0.006, 0.009], focoEm: 2.7, sombra: 14,
    ancoras: { folha: { cam: [0.02, 0.2, -2.55] } } },

  q19: { cam: [[-15, 8.5, 20], [-2, 2.2, -10], 40], borda: { progresso: 1, altura: 0.25 }, cobertura: { progresso: 1, brilho: 0.4 }, sombra: 18,
    drone: drone(-4.4, 4.2, 1, { giroY: -0.55, inclina: [-0.08, 0.02], escala: 1.5 }), spray: { queda: 1.8, abre: 0.85, tam: 0.04, alfa: 0.65 }, ancoras: {} },

  q20: { cam: [[-13, 9.6, 22], [-2, 2.6, -10], 40], borda: { progresso: 1, altura: 0.25 }, cobertura: { progresso: 1, brilho: 0.4 }, sombra: 18,
    drone: drone(-3.6, 4.6, -4, { giroY: -0.5, inclina: [-0.08, 0.02], escala: 1.5 }), spray: { queda: 1.8, abre: 0.85, tam: 0.04, alfa: 0.65 }, ancoras: {} },
};
