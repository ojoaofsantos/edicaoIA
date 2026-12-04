// Pose base de cada plano (clima, câmera, drone, vento, gotas e marcações).
import { TALHAO } from './mundo.js';

const BORDA = TALHAO.x1 + 0.35;

// spray padrão do drone (gota fina/média)
const LEQUE = { queda: 1.35, abre: 0.62, tam: 0.034, alfa: 0.72, vida: 1.7, yMin: 0.42, turb: 0.1, cor: null };

export const PLANOS = {
  m1_34: { estudio: true, cam: [[3.9, 1.65, 5.25], [0, -0.18, 0], 34], drone: { pos: [0, 0, 0], giroY: 0 } },
  m2_frente: { estudio: true, cam: [[0, 0.35, 7.6], [0, -0.22, 0], 30], drone: { pos: [0, 0, 0], giroY: 0, parado: true } },
  m3_detalhe: { estudio: true, cam: [[1.7, 0.75, 2.45], [0.1, -0.14, 0.12], 38], drone: { pos: [0, 0, 0], giroY: 0, parado: true } },
  m4_topo: { estudio: true, cam: [[-3.5, 5.2, -4.1], [0, -0.2, 0], 32], drone: { pos: [0, 0, 0], giroY: 0 } },
  q01_gancho: { cam: [[4.1, 1.75, 9.4], [0, 2.0, -0.6], 40], desce: 0.07, drone: { pos: [0, 2.75, -0.4], giroY: 0.28, inclina: [0.05, 0.03] }, spray: LEQUE, vento: [0.15, 0], foco: [0.0009, 0.007], sombra: 12 },
  q02_vento: { clima: 'vento', cam: [[-2.4, 2.5, 11.5], [1.2, 1.9, -1], 40], desce: 0.05, drone: { pos: [-0.2, 2.8, -0.6], giroY: 0.75 }, spray: { ...LEQUE, vento: [0.9, 0, 0], n: 1 }, vento: [0.9, 0], riscos: { caixa: [[-4.5, 2.5], [0.9, 4.6], [-1.5, 2.5]], forca: 0.85 }, sombra: 12 },
  q03_divide: { macro: 'divide', cam: [[0, 0.15, 10.8], [0, -0.05, 0], 34], desce: 0.1, foco: [0.0022, 0.012], focoEm: 10.8 },
  q04_leve: { cam: [[-1.0, 2.0, 13.2], [0.7, 2.05, -1], 39], drone: { pos: [-0.15, 3.35, -0.8], giroY: 0.55 }, spray: { ...LEQUE, vento: [0.55, 0.12, 0], queda: 0.38, vida: 4.2, abre: 1.1, tam: 0.034, turb: 0.35, yMin: 0.6 }, vento: [0.35, 0], riscos: { caixa: [[-3, 4], [1.2, 3.0], [0, 2]], forca: 0.45 }, sombra: 13 },
  q05_deriva: { cam: [[-3.5, 12.5, 13.5], [9.8, 0.4, -4.5], 44], drone: { pos: [5.4, 3.3, -3.2], giroY: 1.15 }, spray: { ...LEQUE, vento: [1.7, 0, -0.1], queda: 0.75, vida: 3.2, abre: 0.9, tam: 0.065, turb: 0.3 }, vento: [0.8, 0], pluma: { centro: [12.2, 1.5, -3.6], dim: [11, 1.7, 3.6], afunila: 0.35, tam: 0.9, alfa: 0.14 }, linhas: [{ pts: [[BORDA, -40], [BORDA, 14]], cor: '#ffc21a', larg: 0.2 }], riscos: { caixa: [[2, 12], [2.0, 4.4], [-6, 2]], forca: 0.7 }, sombra: 20 },
  q06_evapora: { macro: 'evapora', clima: 'calor', cam: [[0, 0.35, 10.6], [0, 0.0, 0], 34], desce: 0.11, foco: [0.0022, 0.012], focoEm: 10.4 },
  q07_cima: { cam: [[6.0, 25, 9.5], [10.2, 0, -4.5], 44], drone: { pos: [6.6, 3.4, -4], giroY: 1.35 }, spray: { ...LEQUE, vento: [2.0, 0, 0], queda: 0.65, vida: 3.6, abre: 1.0, tam: 0.095, turb: 0.35 }, vento: [0.8, 0], pluma: { centro: [14.5, 1.6, -3.8], dim: [17, 2, 5.5], afunila: 0.22, tam: 1.3, alfa: 0.15 }, linhas: [{ pts: [[BORDA, -40], [BORDA, 14]], cor: '#ff3b45', larg: 0.28 }], sombra: 28 },
  q08_queda: { cam: [[0, 1.75, 7.6], [0, 1.8, 0], 38], emissores: [
    { pos: [0.05, 3.3, 0], cfg: { vento: [-0.17, 0.03, 0], queda: 0.52, vida: 3.8, abre: 0.3, raio: 0.014, turb: 0.2, yMin: 0.62 } },
    { pos: [0.92, 3.3, 0], cfg: { vento: [-0.012, 0, 0], queda: 1.75, vida: 1.55, abre: 0.17, raio: 0.052, turb: 0.01, yMin: 0.55 } }], vento: [-0.3, 0], foco: [0.002, 0.009], sombra: 8 },
  q09_cobre: { macro: 'cobre', cam: [[0, 0.2, 12.0], [0, -0.1, 0], 34], desce: 0.07, foco: [0.001, 0.008], focoEm: 11.8 },
  q10_perfeita: { cam: [[3.2, 1.15, 9.6], [0, 4.15, -2], 44], drone: { pos: [-0.15, 2.0, -1.4], giroY: 0.35 }, spray: LEQUE, vento: [0.2, 0], sombra: 12 },
  q11_certa: { cam: [[-5.2, 1.5, 9.0], [0.2, 4.3, -2], 44], drone: { pos: [0.2, 1.95, -1.6], giroY: -0.45 }, spray: LEQUE, vento: [0.1, 0], sombra: 12 },
  q11b_agronomo: { cam: [[16.4, 2.3, 9.6], [10.9, 1.75, 0.4], 38], desce: 0.05, drone: { pos: [10.0, 0.975, -3.4], giroY: 0.5, parado: true }, operador: { pos: [10.3, 0, 1.7], giro: 0.9 }, agronomo: { pos: [11.9, 0, 0.7], giro: 0.45 }, biruta: { pos: [12.4, 0, -4.6], forca: 0.4, direcao: 190 }, vento: [-0.15, 0], sombra: 12 },
  q12_olhe: { cam: [[16.6, 2.5, 9.4], [10.9, 1.95, -0.6], 40], desce: 0.06, drone: { pos: [10.0, 0.975, -3.0], giroY: 0.5, parado: true }, operador: { pos: [11.2, 0, 1.6], giro: 0.75 }, biruta: { pos: [12.35, 0, -1.2], forca: 0.45, direcao: 190 }, vento: [-0.15, 0], sombra: 12 },
  q13_forte: { clima: 'vento', cam: [[14.8, 1.55, 8.2], [10.9, 2.55, -1], 40], drone: { pos: [11.0, 0.975, -5.0], giroY: 0.5, parado: true }, operador: { pos: [11.35, 0, 1.9], giro: 0.8 }, biruta: { pos: [11.9, 0, -0.6], forca: 1, direcao: 192 }, vento: [-1.2, 0], riscos: { caixa: [[8, 13], [1.2, 5], [-2, 3]], forca: 0.95, direcao: 180 }, sombra: 12 },
  q14_rota: { cam: [[-0.8, 38, 15.5], [-0.8, 0, -5.5], 44], drone: { pos: [-1.2, 3.0, -2.2], giroY: 2.0, escala: 1.9 }, vento: [0.3, -0.5], biruta: { pos: [10.4, 0, -9], forca: 0.9, direcao: 60 },
    linhas: [
      { pts: [[-9, 4], [4, 4], [4, 1], [-9, 1], [-9, -2], [4, -2]], cor: '#ffffff', larg: 0.22, tracejado: 0.5 },
      { pts: [[-1.2, -2.2], [5, -5.2], [-7.6, -11.4], [-6.2, -14.2], [6.4, -8], [7.8, -10.8], [-4.6, -17]], cor: '#2be36a', larg: 0.36 }], sombra: 24 },
  q15_inversao: { clima: 'amanhecer', nevoa: [40, 300], cam: [[-6.5, 3.3, 14], [6.5, 1.7, -8], 44], drone: { pos: [1.4, 3.5, -4.5], giroY: 1.0 }, vento: [0.02, 0], nuvens: [
    { centro: [7, 1.65, -7], dim: [34, 0.75, 20], n: 2200, tam: 1.15, alfa: 0.12, deriva: [0.22, 0, 0] },
    { centro: [7, 1.7, -7], dim: [30, 0.7, 18], n: 2600, tam: 0.07, alfa: 0.85, tipo: 'gota', deriva: [0.22, 0, 0] }], sombra: 24 },
  q15b_longe: { clima: 'amanhecer', nevoa: [45, 320], cam: [[2.0, 4.6, 17], [14, 1.5, -5], 44], vento: [0.05, 0], nuvens: [
    { centro: [10, 1.75, -3], dim: [26, 0.85, 14], n: 2200, tam: 1.15, alfa: 0.13, deriva: [0.9, 0, 0] },
    { centro: [10, 1.8, -3], dim: [22, 0.8, 13], n: 2600, tam: 0.085, alfa: 0.9, tipo: 'gota', deriva: [1.2, 0, 0] }], sombra: 30 },
  q16_voa: { cam: [[5.2, 2.5, 9.5], [10.9, 1.75, -3], 42], drone: { pos: [9.5, 2.95, -2.8], giroY: 0.95 }, spray: { ...LEQUE, vento: [1.8, 0.04, 0], queda: 0.55, vida: 3.2, abre: 0.75, tam: 0.042, turb: 0.35 }, vento: [0.9, 0], linhas: [{ pts: [[BORDA, -40], [BORDA, 14]], cor: '#ff3b45', larg: 0.14 }], riscos: { caixa: [[5, 13], [1.0, 3.8], [-3, 2]], forca: 0.7 }, foco: [0.0008, 0.006], sombra: 14 },
  q17_vizinho: { cam: [[13.5, 8.5, 25], [29.5, 1.0, -0.5], 44], drone: { pos: [8.2, 3.4, -1], giroY: 1.0 }, spray: { ...LEQUE, vento: [2.1, 0.03, 0], queda: 0.5, vida: 3.6, abre: 1, tam: 0.08 }, vento: [0.85, 0], nuvens: [
    { centro: [24, 2.3, -0.5], dim: [26, 2.2, 13], n: 700, tam: 1.3, alfa: 0.13, deriva: [0.6, 0, 0], afunila: 0.45 },
    { centro: [24, 2.2, -0.5], dim: [26, 2.4, 13], n: 2400, tam: 0.13, alfa: 0.85, tipo: 'gota', deriva: [0.9, 0, 0], afunila: 0.45 }], sombra: 30 },
  q18_vinte: { cam: [[-8.5, 19.5, 3.5], [17.5, 0, -1.8], 46], drone: { pos: [4.6, 3.0, 1.2], giroY: 1.55 }, spray: { ...LEQUE, tam: 0.075 }, vento: [0.1, 0], linhas: [
    { pts: [[BORDA, -26], [BORDA, 14]], cor: '#ffc21a', larg: 0.26, y: 0.7 },
    { pts: [[BORDA + 20, -26], [BORDA + 20, 14]], cor: '#ff3b45', larg: 0.18, tracejado: 0.7, y: 0.25 },
    { pts: [[BORDA, -1.5], [BORDA + 20, -1.5]], cor: '#ffffff', larg: 0.2, y: 0.7 },
    { pts: [[BORDA, -2.6], [BORDA, -0.4]], cor: '#ffffff', larg: 0.2, y: 0.7 },
    { pts: [[BORDA + 20, -2.6], [BORDA + 20, -0.4]], cor: '#ffffff', larg: 0.2, y: 0.7 }], sombra: 30 },
  q19_final: { cam: [[-9.5, 8.2, 17.5], [1.6, 3.3, -9], 44], drone: { pos: [-0.4, 3.4, 1.2], giroY: -0.35 }, spray: { ...LEQUE, tam: 0.05 }, vento: [0.2, 0], sombra: 24 },
};

