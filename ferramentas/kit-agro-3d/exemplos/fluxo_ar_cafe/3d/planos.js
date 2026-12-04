// Um estado por quadro do storyboard. [x, y, z] em metros; o pé de café em destaque está em (0,0,0) e tem 2,3 m.
const SOZ = { queda: 0.7, abre: 0.9, tam: 0.05, alfa: 0.85, vida: 3.2, yMin: 2.1, turb: 0.25 };            // gotas sem corrente de ar
const AR = { queda: 5.2, abre: 0.85, tam: 0.05, alfa: 0.85, vida: 0.62, yMin: 0.9, turb: 0.06 };            // gotas dentro da corrente
const JATO = (o = {}) => ({ x: 0, z: 0, y0: 4.5, y1: 1.0, r0: 1.7, r1: 2.2, alfa: 0.95, vel: 2.6, queda: 0.4, riscos: 1, ...o });
const drone = (x, y, z, o = {}) => ({ pos: [x, y, z], giroY: 0, escala: 1, ...o });
const SENTADO = { jato: { x: 0, z: 0, raio: 2.2 } };

export const PLANOS = {
  q01: { cam: [[-4.6, 2.9, 11.0], [0, 3.6, 0], 42], drone: drone(0, 5.2, 0, { giroY: 0.5, escala: 1.15 }), spray: AR, sopro: 0.5, ...SENTADO, nevoa: [40, 260] },
  q02: { cam: [[0, 1.5, 7.6], [0, 1.95, 0], 38], fatia: { z: 0, esp: 0.3 }, drone: drone(0, 4.9, 0, { escala: 0.5 }), spray: { ...AR, yMin: 2.2, tam: 0.03 },
    ancoras: { topo: [0, 2.25, 0], baixo: [0.1, 0.65, 0.3], ponta: [0, 4.0, 0] } },
  q03: { cam: [[-2.6, 3.0, 5.4], [0, 3.35, 0], 42], drone: drone(0, 4.0, 0, { giro: 0, escala: 1 }), vidro: { queda: 0.55, abre: 0.7, raio: 0.05, vida: 3, yMin: 2.0, turb: 0.15 }, ancoras: { gotas: [0, 3.0, 0.1] } },
  q04: { cam: [[0, 1.5, 7.2], [0, 1.95, 0], 38], fatia: { z: 0, esp: 0.3 }, mapa: { cob: [0.02, 0.1, 0.98] }, gotas: 1, ancoras: { topo: [0, 2.2, 0], baixo: [0, 0.8, 0] } },
  q05: { cam: [[-4.6, 3.4, 9.2], [1.6, 3.7, 0], 44], drone: drone(0, 5.0, 0, { giro: 0, giroY: 0.3 }), spray: { ...SOZ, vento: [2.6, 0, 0], arrasto: 1, yMin: 0.4 },
    riscos: { caixa: [[-5, 7], [2.0, 6.5], [-3, 3]], direcao: 0, forca: 0.9, vel: 1.2 } },
  q06: { cam: [[1.9, 4.7, 3.7], [0, 4.55, 0], 34], drone: drone(0, 5.0, 0, { giroY: 0.2, tanque: '#ff2a3a' }), foco: [0.004, 0.009], focoEm: 4.4, ancoras: { tanque: [0, 4.45, 0.1] } },
  q07: { cam: [[-1.6, 3.4, 3.8], [0.9, 5.2, 0.5], 40], drone: drone(0, 5.0, 0), ar: JATO({ y0: 5.15, y1: 1.6, r0: 0.9, r1: 1.6, alfa: 0.9 }), foco: [0.003, 0.007], focoEm: 4.6, ancoras: { helice: [1.18, 5.22, 0.96], helice2: [-1.18, 5.22, 0.96] } },
  q08: { cam: [[8.6, 3.7, 6.4], [0, 3.6, 0], 44], isolado: true, drone: drone(0, 3.7, 0, { giroY: 0.35 }), clima: 'estudio',
    setas: [{ de: [0, 3.2, 0], ate: [0, 1.0, 0], cor: '#ff3045', r: 0.09 }, { de: [1.18, 4.1, 0.96], ate: [1.18, 5.5, 0.96], cor: '#35d6ff', r: 0.07 }, { de: [-1.18, 4.1, 0.96], ate: [-1.18, 5.5, 0.96], cor: '#35d6ff', r: 0.07 }],
    ancoras: { peso: [0.1, 1.9, 0], empuxo: [1.18, 5.6, 0.96] } },
  q09: { cam: [[5.4, 2.0, 7.0], [0, 3.0, 0], 44], isolado: true, drone: drone(0, 5.2, 0, { giroY: 0.35 }), ar: JATO({ y0: 4.95, y1: 0.4, r0: 1.8, r1: 2.4, alfa: 1.15, vel: 3, queda: 0.3 }), sopro: 0.6, ...SENTADO, ancoras: { ar: [1.6, 3.0, 0.6] } },
  q10: { cam: [[6.8, 3.9, 8.2], [0.2, 3.7, 0], 48], isolado: true, vent: { pos: [-2.2, 0, 0], giro: 1 }, ar: JATO({ y0: 6.3, y1: 0.4, r0: 1.9, r1: 2.5, alfa: 0.95, vel: 3 }), sopro: 1, jato: { x: 0, z: 0, raio: 2.4 }, ancoras: { fan: [0, 6.7, 0] } },
  q11: { cam: [[4.4, 3.4, 6.6], [0, 3.4, 0], 38], drone: drone(0, 5.0, 0, { giroY: 0.2 }), ar: JATO({ alfa: 0.55 }), spray: AR, sopro: 0.8, ...SENTADO, alvo: { pos: [0.5, 3.3, 0.4], esc: 0.55 }, ancoras: { gota: [0.5, 3.3, 0.4] } },
  q12: { dividido: ['q12a', 'q12b'], cam: [[0, 3.4, 7.8], [0, 3.4, 0], 40] },
  q12a: { cam: [[0, 3.4, 7.8], [0, 3.4, 0], 40], drone: drone(0, 5.0, 0, { giro: 0 }), vidro: { queda: 0.55, abre: 0.7, raio: 0.05, vida: 3, yMin: 2.0, turb: 0.15 } },
  q12b: { cam: [[0, 3.4, 7.8], [0, 3.4, 0], 40], drone: drone(0, 5.0, 0), ar: JATO({ alfa: 0.7 }), spray: AR, sopro: 0.7, ...SENTADO },
  q13: { cam: [[-2.6, 3.3, 3.8], [0, 2.7, 0], 42], drone: drone(0, 5.6, 0, { giroY: 0.4 }), ar: JATO({ y0: 5.1, y1: 2.0, alfa: 0.8 }), spray: { ...AR, yMin: 1.2 }, sopro: 1, impacto: { x: 0, y: 2.35, z: 0, k: 0.3 }, ...SENTADO },
  q14: { cam: [[0.3, 1.6, 6.6], [0, 1.65, 0], 36], fatia: { z: 0, esp: 0.3 }, ar: JATO({ y0: 4.6, y1: 0.2, r0: 1.3, r1: 1.5, alfa: 0.35, riscos: 0.45 }), spray: { ...AR, yMin: 0.3, alfa: 0.6, tam: 0.035 }, drone: drone(0, 5.2, 0, { escala: 0.45 }), sopro: 0.5, jato: { x: 0, z: 0, raio: 1.6 },
    caminhos: [{ pts: [[0.1, 0, 4.6], [0.12, 0, 3.3], [-0.4, 0, 2.35], [-0.12, 0, 1.75], [0.5, 0, 1.2], [0.22, 0, 0.55]], r: 0.035, cor: '#35d6ff' }], ancoras: { entra: [0, 2.3, 0], fundo: [0.22, 0.55, 0] } },
  q15: { cam: [[40.2, 2.7, 2.6], [40.25, 1.4, 0.05], 38], macro: true, clima: 'vitrine', flip: 0.45, sopro: 1, jato: { x: 40, z: 0, raio: 4 }, livro: { pos: [0.3, -0.42, -1.4], rot: [-0.95, 0.2, 0.08], escala: 0.36 }, nevoa: [18, 120], ancoras: { folha: [40.2, 1.5, 0.3] } },
  q16: { cam: [[40.6, 0.35, 2.3], [40.3, 1.5, 0.1], 44], macro: true, clima: 'vitrine', flip: 1.25, sopro: 0.7, jato: { x: 40, z: 0, raio: 4 }, mapa: { cob: [0.9, 0.9, 0.9], tinge: false }, gotas: 1.6, gotasEsc: 24, nevoa: [18, 120], ancoras: { baixo: [40.3, 1.55, 0.3] } },
  q17: { cam: [[9.4, 3.6, 6.8], [0, 3.6, 0], 42], drone: drone(0, 6.3, 0, { giroY: 0.2 }), ar: JATO({ y0: 5.8, y1: 1.2, alfa: 0.85 }), spray: { ...AR, vida: 0.8 }, sopro: 0.8, ...SENTADO,
    setas: [{ de: [2.3, 2.35, 0], ate: [2.3, 5.9, 0], cor: '#ffc21a', r: 0.06, dupla: true }], ancoras: { cota: [2.4, 4.1, 0] } },
  q18: { cam: [[12.5, 5.2, 9.5], [0, 5.3, 0], 46], drone: drone(0, 9.6, 0, { giroY: 0.2 }), ar: JATO({ y0: 9.1, y1: 1.5, r0: 1.8, r1: 4.0, alfa: 0.4, vel: 2, queda: 2.0, riscos: 0.6 }), sopro: 0.2, ...SENTADO,
    setas: [{ de: [3.4, 2.35, 0], ate: [3.4, 9.2, 0], cor: '#ff3045', r: 0.08, dupla: true }], ancoras: { cota: [3.6, 5.8, 0] } },
  q19: { cam: [[8.4, 5.4, 10.4], [0, 5.4, 0], 46], drone: drone(0, 9.2, 0, { giroY: 0.2 }), ar: JATO({ y0: 8.7, y1: 1.5, r0: 1.8, r1: 4.2, alfa: 0.5, vel: 1.4, queda: 3.4, riscos: 0.4 }), spray: { ...AR, queda: 3, turb: 0.5, vida: 1.4, yMin: 4.2, abre: 1.3, alfa: 0.6 }, sopro: 0.1,
    ancoras: { forca: [2.4, 6.4, 0], fim: [0.6, 3.6, 0] } },
  q20: { dividido: ['q20a', 'q20b'], cam: [[0, 1.4, 5.4], [0, 1.4, 0], 44] },
  q20a: { cam: [[0, 1.4, 5.4], [0, 1.4, 0], 44], fatia: { z: 0, esp: 0.3 }, mapa: { cob: [0.85, 0.9, 0.96] }, gotas: 1 },
  q20b: { cam: [[0, 1.4, 5.4], [0, 1.4, 0], 44], fatia: { z: 0, esp: 0.3 }, mapa: { cob: [0.03, 0.14, 0.96] }, gotas: 1 },
  q21: { cam: [[-4.4, 3.9, 7.6], [0, 3.8, 0], 44], drone: drone(0, 5.3, 0, { giroY: 0.35, escala: 1.15 }), spray: { queda: 1.6, abre: 2.8, tam: 0.055, alfa: 0.9, vida: 1.5, yMin: 0.8, turb: 0.5, arrasto: 1, vento: [0, 0, 0] }, sopro: 0.2, ancoras: { lanca: [0, 4.2, 0], x: [2.2, 3.4, 0] } },
  q22: { cam: [[-5.4, 2.9, 7.8], [0, 3.2, 0], 42], drone: drone(0, 5.1, 0, { giroY: 0.5 }), ar: JATO({ alfa: 1.05, vel: 3 }), spray: AR, sopro: 1, ...SENTADO, ancoras: { fluxo: [1.5, 3.3, 0.2] } },
  q23: { cam: [[5.0, 2.8, 7.2], [0, 3.1, 0], 42], drone: drone(0, 5.1, 0, { giroY: 0.2 }), ar: JATO({ alfa: 0.8 }), spray: AR, sopro: 1, ...SENTADO, pip: { plano: 'q23p', x: 70, y: 945, w: 400, h: 380, dy: 60 }, ancoras: { produto: [-0.5, 3.1, 0.3] } },
  q23p: { cam: [[0, 1.4, 5.0], [0, 1.4, 0], 44], fatia: { z: 0, esp: 0.3 }, mapa: { cob: [0.9, 0.93, 0.96] }, gotas: 1 },
  q24: { cam: [[-13, 4.6, 27], [0, 2.5, 9.5], 44], pulv: { pos: [0, 0, 9.5], giroY: Math.PI / 2, spray: true }, nevoa: [40, 240], ancoras: { tanque: [0, 3.6, 9.5] } },
  q25: { cam: [[0, 4.4, 33], [0, 2.8, 6.5], 42], pulv: { pos: [-3.1, 0, 6.5], giroY: 0.55, spray: true }, drone: drone(2.7, 3.2, 6.5, { giroY: -0.4, tanque: '#35d6ff' }), spray: { ...AR, yMin: 0.4 }, ar: JATO({ x: 2.7, z: 6.5, y0: 2.9, y1: 0.2, r0: 1.5, r1: 2, alfa: 0.6 }), ancoras: { tanqueG: [-3.1, 3.6, 6.5], tanqueP: [2.7, 2.6, 6.5] } },
  q26: { cam: [[-5.2, 3.0, 9.4], [0, 3.8, 0], 42], clima: 'amanhecer', drone: drone(0, 5.2, 0, { giroY: 0.55, escala: 1.1 }), ar: JATO({ alfa: 0.6 }), spray: AR, sopro: 0.8, ...SENTADO, nevoa: [30, 200] },
};
