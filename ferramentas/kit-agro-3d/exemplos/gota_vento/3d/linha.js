// Linha do tempo do vídeo: quais planos entram em que palavra da narração (índices de audio/palavras.json).
// Usada pelo render 3D (navegador) e pela montagem do motion (Node).
export const SEGMENTOS = [
  // id, primeira palavra, transição de entrada
  { id: 'q01', plano: 'q01_gancho', w: 0 },
  { id: 'q02', plano: 'q02_vento', w: 10 },
  { id: 'q03', plano: 'q03_divide', w: 19, trans: 'zoom' },
  { id: 'q04', plano: 'q04_leve', w: 36 },
  { id: 'q05', plano: 'q05_deriva', w: 44 },
  { id: 'q06', plano: 'q06_evapora', w: 51 },
  { id: 'q07', plano: 'q07_cima', w: 63, trans: 'push' },
  { id: 'q08', plano: 'q08_queda', w: 67, trans: 'slide' },
  { id: 'q09', plano: 'q09_cobre', w: 76 },
  { id: 'q10', plano: 'q10_perfeita', w: 80, trans: 'push' },
  { id: 'q11', plano: 'q11_certa', w: 86 },
  { id: 'q11b', plano: 'q11b_agronomo', w: 98 },
  { id: 'q12', plano: 'q12_olhe', w: 107, trans: 'flash' },
  { id: 'q13', plano: 'q13_forte', w: 113 },
  { id: 'q14', plano: 'q14_rota', w: 116 },
  { id: 'q15', plano: 'q15_inversao', w: 122, trans: 'comic' },
  { id: 'q15b', plano: 'q15b_longe', w: 131 },
  { id: 'q16', plano: 'q16_voa', w: 143 },
  { id: 'q17', plano: 'q17_vizinho', w: 156 },
  { id: 'q19', plano: 'q19_final', w: 164 },
  { id: 'q19b', plano: 'q19_final', w: 172, continua: true },
];
export const SOBRA = 1.8;                    // respiro depois da última palavra
export const JANELA = { antes: 0.15, depois: 0.2 };   // duração das transições em torno do corte

export function montarLinha(palavras) {
  const fim = palavras[palavras.length - 1].end + SOBRA;
  const segs = SEGMENTOS.map((s, i) => ({ ...s, de: i ? Math.max(0, +(palavras[s.w].start - 0.08).toFixed(3)) : 0 }));
  segs.forEach((s, i) => {
    s.ate = i < segs.length - 1 ? segs[i + 1].de : +fim.toFixed(3);
    const ultima = i < segs.length - 1 ? SEGMENTOS[i + 1].w : palavras.length;
    // tempos (relativos ao início do plano) de cada palavra do trecho, por índice global
    s.p = {};
    for (let k = s.w; k < ultima; k++) s.p[k] = +(palavras[k].start - s.de).toFixed(3);
  });
  return { segs, duracao: +fim.toFixed(3) };
}
