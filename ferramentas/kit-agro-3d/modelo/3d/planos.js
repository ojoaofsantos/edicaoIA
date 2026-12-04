// Um estado por quadro do storyboard. [x, y, z] em metros. Lavoura em destaque (corte raio-X) em x=0, z=0.
const AR = { queda: 5.0, abre: 0.8, tam: 0.045, alfa: 0.85, vida: 0.62, yMin: 0.5, turb: 0.06 };        // gotas dentro da corrente de ar
const FINA = { queda: 0.55, abre: 0.9, tam: 0.03, alfa: 0.8, vida: 3.0, yMin: 0.3, turb: 0.3 };         // gotas finas, soltas
const JATO = (o = {}) => ({ x: 0, z: 0, y0: 4.5, y1: 0.8, r0: 1.7, r1: 2.2, alfa: 0.95, vel: 2.6, queda: 0.4, riscos: 1, ...o });
const drone = (x, y, z, o = {}) => ({ pos: [x, y, z], giroY: 0, escala: 1, ...o });
const SENTADO = { jato: { x: 0, z: 0, raio: 2.2 } };
const LAB = { isolado: true, mundo: 'nenhum', clima: 'estudio', piso: { y: 0 }, nevoa: [60, 200] };
const D = (u, v, r, sy) => ({ u, v, r, sy });                                                              // gota na folha

export const PLANOS = {
  // 1 · um trator joga
  q01: { cam: [[-10.5, 3.6, 14.5], [-0.7, 2.3, -0.8], 46], pulv: { pos: [0, 0, 0], giroY: 0.62, spray: true }, nevoa: [40, 260] },
  // 2 · 150 litros de calda por hectare (parcela de 1 ha, toda coberta)
  q02: { ...LAB, piso: { y: -0.72 }, cam: [[5.4, 21, 29], [-1.1, 0.2, 0.5], 40], parcelas: [{ pos: [0, 0, 0], fill: 1, n: 6, cor: '#35d6ff', as: 0.5, af: 0.46 }],
    pulv: { pos: [-2.4, 0, 4.6], giroY: Math.PI / 2, escala: 0.55, spray: false }, ancoras: { ha: [0, 0.4, 0], tanque: [-2.4, 2.4, 4.6] } },
  // 3 · um drone de 50 litros — drone e trator na mesma escala
  q03: { ...LAB, cam: [[-10.5, 4.6, 20], [-0.4, 2.0, 0], 46], pulv: { pos: [-3.4, 0, -0.5], giroY: 1.1 }, drone: drone(3.4, 2.7, 1.2, { giroY: -0.5, tanque: '#35d6ff' }), ancoras: { tanqueP: [3.4, 2.1, 1.2], tanqueG: [-3.4, 3.7, -0.5] } },
  // 4 · faria só 1 terço de hectare por tanque
  q04: { ...LAB, piso: { y: -0.72 }, cam: [[5.4, 21, 29], [-1.1, 0.2, 0.5], 40], parcelas: [{ pos: [0, 0, 0], fill: 1 / 3, n: 6, cor: '#2be36a', as: 0.36, af: 0.5, sem: '#05080a' }], drone: drone(-2, 1.9, 6.0, { giroY: -1.1, escala: 0.55, tanque: '#35d6ff' }), spray: { ...AR, yMin: 0.05, queda: 2.6, vida: 0.7, abre: 0.25 }, ar: JATO({ x: -2, z: 6, y0: 1.7, y1: 0.05, r0: 0.5, r1: 0.9, alfa: 0.7 }), ancoras: { cheio: [-2, 0.4, 1.5], vazio: [2.4, 0.4, -2.5] } },
  // 5 · então você corta a água — drone com tanque e pulverização mais rala
  q05: { cam: [[-4.2, 2.4, 6.0], [0, 3.2, 0], 40], drone: drone(0, 3.8, 0, { giroY: 0.55, tanque: '#35d6ff' }), spray: { ...AR, queda: 2.4, vida: 1.3, alfa: 0.55, tam: 0.03, yMin: 0.3 }, sopro: 0.35, nevoa: [40, 260], ancoras: { tanque: [0, 3.5, 0] } },
  // 6 · de 10 a 30 litros por hectare — um tanque cobre mais de um talhão
  q06: { ...LAB, piso: { y: -0.72 }, cam: [[8, 29, 45], [0, 0, -9], 40], parcelas: [{ pos: [0, 0, 6], fill: 1, n: 6, cor: '#2be36a', as: 0.4, af: 0.5 }, { pos: [0, 0, -7], fill: 1, n: 6, cor: '#2be36a', as: 0.4, af: 0.5 }, { pos: [0, 0, -20], fill: 0.55, n: 6, cor: '#2be36a', as: 0.34, af: 0.5, sem: '#05080a' }],
    drone: drone(-2.2, 1.7, -17, { giroY: 0.4, escala: 0.55, tanque: '#35d6ff' }), spray: { ...AR, queda: 2.4, vida: 0.7, alfa: 0.55, yMin: 0.05, abre: 0.25 } },
  // 7 · menos água é menos gota na folha (tela dividida: muita água × pouca água)
  q07: { dividido: ['q07a', 'q07b'], cam: [[0, 6.2, 0.01], [0, 0, 0], 36] },
  q07a: { ...LAB, cam: [[0, 6.3, 0.01], [0, 0, 0], 36], folha: { pos: [0, 0.3, 0], esc: 0.64, rot: [0, Math.PI / 2, 0], mapa: false, cobre: 1, gotas: [D(0.18, -0.3, 0.1), D(0.3, 0.45, 0.09), D(0.26, 0.05, 0.08), D(0.42, -0.5, 0.1), D(0.48, 0.3, 0.09), D(0.55, -0.1, 0.1), D(0.62, 0.5, 0.08), D(0.7, -0.35, 0.09), D(0.78, 0.15, 0.1), D(0.4, 0.0, 0.07), D(0.9, 0.0, 0.07), D(0.66, 0.1, 0.07), D(0.35, -0.2, 0.06), D(0.82, -0.5, 0.07)] } },
  q07b: { ...LAB, cam: [[0, 6.3, 0.01], [0, 0, 0], 36], folha: { pos: [0, 0.3, 0], esc: 0.64, rot: [0, Math.PI / 2, 0], mapa: false, cobre: 1, gotas: [D(0.34, -0.35, 0.22), D(0.62, 0.3, 0.2), D(0.8, -0.3, 0.2)] } },
  // 8 · sobra folha sem nada — mapa de cobertura: verde recebeu, vermelho ficou sem calda
  q08: { ...LAB, cam: [[0, 7.4, 1.6], [0, 0, 0], 40], folha: { pos: [0, 0.3, 0], esc: 1.2, rot: [0, 0, 0], mapa: true, cobre: 2.3, gotas: [D(0.3, -0.3, 0.22), D(0.55, 0.4, 0.2), D(0.78, -0.15, 0.2)] }, ancoras: { vazio: [0, 0, -1.4], gota: [0, 0, 1.4] } },
  // 9 · então você diminui a gota — uma gota grande encolhe
  q09: { ...LAB, cam: [[1.9, 1.5, 3.6], [0, 0.35, 0], 38], folha: { pos: [0, 0.2, 0], esc: 0.9, rot: [0, 0.4, 0], gotas: [D(0.4, 0, 0.42, 0.78)] }, esferas: [{ p: [0.95, 0.5, 0.8], r: 0.2, sy: 0.9 }], ancoras: { gota: [0, 0.8, 0.1] } },
  // 10 · gota com metade do tamanho — diâmetro D × D/2
  q10: { ...LAB, cam: [[0, 2.8, 13.6], [0, 0.9, 0], 38], esferas: [{ p: [-1.2, 1.1, 0], r: 1.0 }, { p: [1.6, 0.6, 0], r: 0.5 }],
    setas: [{ de: [-2.2, 1.1, 1.05], ate: [-0.2, 1.1, 1.05], cor: '#ffc21a', r: 0.05, dupla: true }, { de: [1.1, 0.6, 0.6], ate: [2.1, 0.6, 0.6], cor: '#ffc21a', r: 0.05, dupla: true }], ancoras: { D: [-1.2, 2.5, 0], metade: [1.6, 1.5, 0] } },
  // 11 · oito gotas no lugar de uma, com a mesma água (1 gota grande = 8 pequenas no mesmo cubo)
  q11: { ...LAB, cam: [[4.2, 6.6, 12.4], [0, 3.3, 0], 40], cubos: [{ pos: [0, 4.0, 0], esc: 1 }, { pos: [0, 0.9, 0], esc: 1 }],
    esferas: [{ p: [0, 4.0, 0], r: 1.0 }, ...[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => ({ p: [x * 0.5, 0.9 + y * 0.5, z * 0.5], r: 0.5 }))))], ancoras: { uma: [0, 5.4, 0], oito: [0, 2.3, 0] } },
  // 12 · bico rotativo (fundo desfocado, elemento sobe)
  q12: { cam: [[1.9, 2.3, 3.7], [0, 2.9, 0], 36], bico: { pos: [0, 2.9, 0], esc: 1, giro: 1, gotas: 0.35, t: 1.2 }, drone: drone(-1.2, 3.4, -9, { giroY: 0.7, escala: 1.5 }), foco: [0.004, 0.012], focoEm: 4.3, nevoa: [40, 260], ancoras: { bico: [0, 2.7, 0] } },
  // 13 · um disco que gira rápido
  q13: { ...LAB, cam: [[1.3, 1.9, 2.5], [0, 0.35, 0], 36], bico: { pos: [0, 0.8, 0], esc: 1.2, giro: 1, gotas: 0.25, t: 1.6 }, ancoras: { disco: [0.7, 0.7, 0] } },
  // 14 · quebra a calda em gotas finas
  q14: { ...LAB, cam: [[2.4, 0.55, 3.8], [0, 0.4, 0], 38], bico: { pos: [0, 1.3, 0], esc: 1.2, giro: 1, gotas: 1, t: 2.1, tubo: true, tamGota: 0.055 }, ancoras: { gotas: [1.9, 0.5, 0.6] } },
  // 15 · mas gota fina é leve — corrida: grossa cai rápido, fina devagar
  q15: { ...LAB, cam: [[0, 2.9, 8.2], [0, 2.7, 0], 38], esferas: [{ p: [-0.75, 1.9, 0], r: 0.3 }, { p: [0.75, 3.1, 0], r: 0.1 }],
    setas: [{ de: [-0.75, 3.9, 0], ate: [-0.75, 2.3, 0], cor: '#ffffff', r: 0.035 }, { de: [0.75, 4.7, 0], ate: [0.75, 3.5, 0], cor: '#ffffff', r: 0.035 }], ancoras: { grossa: [-0.75, 1.4, 0], fina: [0.75, 2.2, 0] } },
  // 16 · cai devagar e o vento leva
  q16: { cam: [[-4.6, 3.4, 9.2], [1.6, 3.4, 0], 44], drone: drone(0, 5.0, 0, { giroY: 0.3 }), spray: { ...FINA, vento: [2.8, 0, 0], arrasto: 1, yMin: 0.4 }, riscos: { caixa: [[-5, 7], [1.8, 6.0], [-3, 3]], direcao: 0, forca: 0.9, vel: 1.2 }, nevoa: [40, 260], ancoras: { vento: [3.4, 3.6, 0] } },
  // 17 · então entra o vento das próprias hélices
  q17: { cam: [[-1.6, 3.4, 3.8], [0.9, 5.2, 0.5], 40], drone: drone(0, 5.0, 0), ar: JATO({ y0: 5.15, y1: 1.6, r0: 0.9, r1: 1.6, alfa: 0.9 }), foco: [0.003, 0.007], focoEm: 4.6, ancoras: { helice: [1.18, 5.22, 0.96] } },
  // 18 · empurra as gotas pra baixo, pra dentro da lavoura (raio-X)
  q18: { cam: [[0.2, 1.05, 4.5], [0, 1.2, 0], 42], fatia: { z: 0, esp: 0.3, x: 1.15 }, drone: drone(0, 3.2, 0, { escala: 0.5 }), ar: JATO({ y0: 3.0, y1: 0.1, r0: 0.7, r1: 1.2, alfa: 0.55, riscos: 0.7 }), spray: { ...AR, yMin: 0.15, tam: 0.03 }, ...{ jato: { x: 0, z: 0, raio: 1.5 } }, sopro: 0.6, ancoras: { gotas: [0.3, 1.8, 0], fundo: [0, 0.2, 0] } },
  // 19 · garantindo que toda a planta seja coberta (mapa de cobertura todo verde)
  q19: { cam: [[0.2, 1.0, 4.3], [0, 1.1, 0], 42], fatia: { z: 0, esp: 0.3, x: 1.15 }, mapa: { cob: [0.95, 0.96, 0.98] }, gotas: 1, ancoras: { topo: [0, 1.2, 0], base: [0, 0.2, 0] } },
  // 20 · efeito downwash — fluxo para baixo visto de fora
  q20: { ...LAB, cam: [[5.4, 2.0, 7.0], [0, 3.0, 0], 44], drone: drone(0, 5.2, 0, { giroY: 0.35 }), ar: JATO({ y0: 4.95, y1: 0.2, r0: 1.8, r1: 2.4, alfa: 1.1, vel: 3, queda: 0.3 }), setas: [{ de: [1.0, 4.4, 1.1], ate: [1.0, 1.5, 1.1], cor: '#35d6ff', r: 0.05 }, { de: [-1.1, 4.4, 0.8], ate: [-1.1, 1.5, 0.8], cor: '#35d6ff', r: 0.05 }], ancoras: { ar: [1.8, 3.0, 0.6] } },
  // 21 · mas ele tem limite — o ar não chega ao fundo de uma lavoura alta
  q21: { cam: [[0.2, 2.6, 7.2], [0, 2.7, 0], 46], fatia: { z: 0, esp: 0.3, x: 1.5, alta: true }, mapa: { cob: [0.02, 0.2, 0.95] }, gotas: 1, drone: drone(0, 5.6, 0, { escala: 0.55 }), ar: JATO({ y0: 5.4, y1: 1.6, r0: 0.8, r1: 1.4, alfa: 0.55, queda: 2.2, riscos: 0.4 }), sopro: 0.3, ancoras: { limite: [2.2, 1.6, 0] } },
  // 22 · no calor e no ar seco a gota fina evapora antes de chegar
  q22: { clima: 'calor', cam: [[-4.4, 2.8, 7.4], [0.3, 3.0, 0], 42], drone: drone(0, 5.0, 0, { giroY: 0.4 }), spray: { ...FINA, queda: 1.5, vida: 1.1, yMin: 0.4, alfa: 0.85 }, esferas: [{ p: [1.3, 3.8, 0.8], r: 0.1 }, { p: [1.0, 2.9, 1.0], r: 0.065 }, { p: [1.4, 2.1, 0.6], r: 0.03 }, { p: [0.7, 1.5, 1.2], r: 0.012 }], sol: { pos: [4.4, 6.6, -4], esc: 0.9 }, nevoa: [40, 260], ancoras: { evapora: [1.3, 2.6, 1] } },
  // 23 · lavoura alta e fechada
  q23: { alta: true, cam: [[-6.2, 4.6, 9.8], [0, 2.2, 0], 44], drone: drone(0, 6.3, 0, { giroY: 0.3 }), spray: { ...AR, vida: 0.9, alfa: 0.6, yMin: 1.8, queda: 3 }, sopro: 0.5, jato: { x: 0, z: 0, raio: 2.2 }, nevoa: [40, 260], ancoras: { alta: [0, 2.5, 0] } },
  // 24 · precisa mais calda pra chegar embaixo (tela dividida: pouca × mais calda)
  q24: { dividido: ['q24a', 'q24b'], cam: [[0.2, 1.3, 6.8], [0, 1.3, 0], 46] },
  q24a: { cam: [[0.2, 1.4, 5.4], [0, 1.3, 0], 46], fatia: { z: 0, esp: 0.3, x: 1.6, alta: true }, mapa: { cob: [0.95, 0.2, 0.02] }, gotas: 1 },
  q24b: { cam: [[0.2, 1.4, 5.4], [0, 1.3, 0], 46], fatia: { z: 0, esp: 0.3, x: 1.6, alta: true }, mapa: { cob: [0.95, 0.95, 0.92] }, gotas: 1 },
  // 25 · o piloto precisa saber programar o drone — tablet na frente, drone ao fundo
  q25: { cam: [[-3.2, 3.4, 10.5], [0, 4.0, 0], 40], drone: drone(0.4, 4.8, 0, { giroY: 0.5 }), tablet: { pos: [-0.05, -0.3, -3.5], rot: [-0.42, 0.14, 0.05], esc: 0.33, ui: { titulo: 'Programar aplicação', itens: [{ nome: 'Cultura', v: 0.7 }, { nome: 'Terreno', v: 0.45 }, { nome: 'Clima', v: 0.6 }] } }, foco: [0.0025, 0.006], focoEm: 3.4, nevoa: [30, 220], ancoras: { tela: [540, 1180] } },
  // 26 · para sua cultura, terreno e condições climáticas — três blocos
  q26: { ...LAB, piso: { y: -0.72 }, cam: [[0, 25, 27], [0, 0.3, -1.8], 42],
    parcelas: [{ pos: [0, 0, 8.2], esc: 0.5, cobertura: false }, { pos: [0, 0, 0.9], esc: 0.5, cobertura: false, relevo: 1 }, { pos: [0, 0, -6.4], esc: 0.5, cobertura: false }],
    sol: { pos: [-1.2, 2.6, -6.4], esc: 0.5 }, nuvens: [{ pos: [1.4, 2.2, -6.0], esc: 0.9 }], ancoras: { cultura: [0, 0.4, 8.2], terreno: [0, 0.8, 0.9], clima: [0, 1.5, -6.4] } },
  // 27 · além de usar tecnologias de ponta — sobe até o espaço
  q27: { cam: [[0, 3.4, 27], [0, 1.2, 0], 40], espaco: { circulos: [1, 1, 1, 1], fase: 0.4 } },
  // 28 · como o RTK — base fixa em terra corrige o sinal dos satélites
  q28: { cam: [[-7.5, 3.6, 12.5], [0, 5.2, 0], 50], base: { pos: [3.0, 0, 0.6], esc: 2.0 }, drone: drone(-2.0, 3.4, 0.6, { giroY: 0.4, escala: 0.9 }), sats: [{ pos: [-5, 11.4, -2], esc: 0.5, mira: [0, 0, 0] }, { pos: [4.5, 12.4, -3], esc: 0.5, mira: [0, 0, 0] }, { pos: [-0.5, 9.4, -6], esc: 0.45, mira: [0, 0, 0] }],
    caminhos: [{ pts: [[-5, -2, 11.0], [3.0, 0.6, 5.6]], r: 0.03, cor: '#35d6ff', tracejado: 0.35 }, { pts: [[4.5, -3, 12.0], [3.0, 0.6, 5.6]], r: 0.03, cor: '#35d6ff', tracejado: 0.35 }, { pts: [[-5, -2, 11.0], [-2.0, 0.6, 3.4]], r: 0.03, cor: '#35d6ff', tracejado: 0.35 }, { pts: [[3.0, 0.6, 5.6], [-2.0, 0.6, 3.4]], r: 0.045, cor: '#2be36a', tracejado: 0.3 }], nevoa: [50, 300], ancoras: { base: [3.6, 1.6, 0], drone: [-2.2, 3.4, 0] } },
  // 29 · aumenta a precisão do voo — passadas tortas (sem RTK) × alinhadas (com RTK)
  q29: { ...LAB, piso: { y: -0.72 }, cam: [[6.4, 21, 29], [-0.9, 0, 0.5], 40], parcelas: [{ pos: [0, 0, 0], cobertura: false }], drone: drone(4.4, 1.4, -3.8, { giroY: -1.0, escala: 0.5 }),
    caminhos: [{ pts: [[-5.4, 5, 0.9], [-5.1, -5, 0.9], [-4.1, -5, 0.9], [-3.7, 5, 0.9], [-2.4, 5, 0.9], [-2.5, -5, 0.9], [-1.0, -5, 0.9], [-0.7, 5, 0.9]], r: 0.06, cor: '#ff3045' }, { pts: [[1.2, 5, 0.9], [1.2, -5, 0.9], [2.5, -5, 0.9], [2.5, 5, 0.9], [3.8, 5, 0.9], [3.8, -5, 0.9], [5.1, -5, 0.9], [5.1, 5, 0.9]], r: 0.06, cor: '#2be36a' }], ancoras: { sem: [-3, 0, 0], com: [3.2, 0, 0] } },
  // 30 · eu fiz um material (fundo desfocado + cartão)
  q30: { clima: 'amanhecer', cam: [[-5.2, 3.0, 9.4], [0, 3.8, 0], 42], drone: drone(0, 5.2, 0, { giroY: 0.55, escala: 1.1 }), ar: JATO({ alfa: 0.5 }), spray: AR, sopro: 0.7, ...SENTADO, nevoa: [30, 200] },
  // 31 · quer receber? comenta drone (mesmo fundo, mais desfocado)
  q31: { clima: 'amanhecer', cam: [[-5.6, 2.8, 9.8], [0, 3.8, 0], 42], drone: drone(0, 5.2, 0, { giroY: 0.7, escala: 1.1 }), ar: JATO({ alfa: 0.5 }), spray: AR, sopro: 0.7, ...SENTADO, nevoa: [30, 200] },
};
