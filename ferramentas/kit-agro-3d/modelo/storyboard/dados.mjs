// Conteúdo dos 31 quadros: fala, tempo (com pausas apertadas), o que o original faz, o que muda, motion e a camada gráfica.
// Posições em px do quadro 1080×1920; A = pontos 3D projetados (base/ancoras.json).

// ---------- peças de motion ----------
const CAPS = ['Volume', 'Gota', 'Vento', 'Limite', 'Voo'];
const trilho = (n) => `<div class="trilho">${CAPS.map((e, i) => (i + 1 === n ? `<div class="passo on"><b>${n}</b>${e}</div>` : `<div class="passo ${i + 1 < n ? 'feito' : ''}"><b>${i + 1 < n ? '✓' : i + 1}</b></div>`)).join('')}</div>`;
const legenda = (palavras, top = 1345, cls = '') => `<div class="legenda ${cls}" style="top:${top}px">${palavras}</div>`;
const letra = (html, top, extra = '') => `<div class="letra" style="top:${top}px;${extra}">${html}</div>`;
const pilula = (x, y, texto, cls = '', alvo = null) => `${alvo ? `<svg class="traco"><line x1="${x}" y1="${y}" x2="${alvo[0]}" y2="${alvo[1]}"/><circle cx="${alvo[0]}" cy="${alvo[1]}" r="12"/></svg>` : ''}<div class="pilula ${cls}" style="left:${x}px;top:${y}px">${texto}</div>`;
const veu = (alt = 820, forte = false) => `<div class="veu${forte ? ' forte' : ''}" style="height:${alt}px"></div>`;
const tag = (texto, y = 1440) => `<div class="tag" style="top:${y}px">${texto}</div>`;
const medidor = (y, texto, pct, cor) => `<div class="medidor" style="top:${y}px"><span>${texto}</span><i><s style="width:${pct}%;background:${cor}"></s></i></div>`;
const camadas = (x, y, ativas) => `<div class="camadas" style="left:${x}px;top:${y}px">${['topo', 'meio', 'base'].map((n, i) => `<div class="${ativas[i] ? 'on' : ''}"><i></i>${n}</div>`).join('')}</div>`;
const A_ = (A, n, d = [540, 960]) => (A && A[n]) || d;
// escala de litros por hectare: 150 → faixa 10 a 30
const escalaHa = (y) => `<div class="escalaha" style="top:${y}px"><div class="trilha"><div class="faixa"></div><b class="m150">150</b><b class="mfaixa">10–30</b></div><div class="un"><span>L / ha</span><span class="seta">⟶</span></div></div>`;
const giro = (x, y, r = 120) => `<svg class="giro" style="left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px" viewBox="0 0 100 100"><path d="M50 8 A42 42 0 1 1 12 66" /><path class="ponta" d="M2 56 L14 70 L26 58"/></svg>`;
const material = (y) => `<div class="material" style="top:${y}px"><div class="capa"><b>MATERIAL</b><span>passo a passo</span></div><ul>${['Volume por hectare', 'Tamanho da gota', 'Bico rotativo', 'Downwash e limites', 'Programação do voo', 'RTK'].map((t) => `<li><i>✓</i>${t}</li>`).join('')}</ul></div>`;
const comentario = (y, palavra) => `<div class="comentario" style="top:${y}px"><i></i><span>${palavra}<u></u></span><em>➤</em></div>`;
const envio = (y) => `<div class="envio" style="top:${y}px"><div class="avatar"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.6-4.6 4-7 8.5-7s7.9 2.4 8.5 7z"/></svg></div><svg class="rota" viewBox="0 0 330 90"><path d="M0 70 C 90 -10, 230 -10, 320 40"/></svg><div class="aviao"><svg viewBox="0 0 24 24"><path d="M2 12 22 3l-4 18-6-5-3 4v-6z"/></svg></div></div>`;
const pe = (html, size) => `<p class="peso" style="font-size:${size}px">${html}</p>`;


// ---------- capa do storyboard (lida por montar.mjs) ----------
export const INFO = {
  titulo: 'Volume certo de calda e tamanho de gota',
  resumo: '≈ 66 s (narração 69,1 s → 63,8 s com pausas apertadas, + 2 s no fim)',
  comp: [ // [momento, como a referência mostra, nossa versão]
    ['Trator × drone', 'Cada um aparece sozinho, só com etiquetas de litros', 'Os dois lado a lado, na mesma escala: o tanque do drone é pequeno perto do do trator'],
    ['Gota pela metade = 8 gotas', 'Folha com gotinhas e a conta só no texto', 'Cubo: 1 gota se parte em 8 que cabem exatamente no mesmo volume'],
    ['Vento das hélices / downwash', 'Triângulos azuis descendo', 'Cone de ar com fios de corrente + raio-X da lavoura com a gota atravessando as folhas'],
  ],
  mantido: 'Mantido da referência: a sequência didática. Marca, logo e textos deles não entram. Números na tela só os ditos na narração.',
  cores: [['#ffc21a', 'Amarelo: palavra-chave e medidas'], ['#ff3045', 'Vermelho: não chegou, falha e perda'], ['#ffffff', 'Branco/vidro: gotas'], ['#2be36a', 'Verde: recebeu calda, cobertura'], ['#35d6ff', 'Azul: ar, calda e sinal']],
  texto: ['<b>Capítulos no topo:</b> Volume → Gota → Vento → Limite → Voo.', '<b>Legenda</b> palavra a palavra, 2 a 3 palavras por vez, uma em amarelo, sombra forte.', '<b>Lettering</b> nos momentos-chave, nunca junto com a legenda.'],
  som: ['Narração com pausas apertadas, mais 2 s no fim. −14 LUFS.', 'House original ao fundo, com ducking.', 'SFX só nas transições (≈ 1 a cada 12 s).'],
};

export const QUADROS = [
  { id: 'q01', de: 0, ate: 1.5, fala: 'Um trator joga', og: 1,
    orig: 'Trator vermelho de blocos, de frente, com a etiqueta “TRATOR: 150 L/ha”.',
    novo: 'Pulverizador autopropelido 3D de verdade andando na lavoura de soja: tanque transparente cheio de calda, barra de bicos atrás, câmera baixa.',
    motion: 'LETTERING “um trator joga” já no quadro 0. Sem legenda enquanto o lettering está na tela.', trans: 'Abertura, sem som',
    ui: () => `${veu(700)}${letra('<p class="serif">um</p>' + pe('<span class="am">TRATOR</span> joga', 128), 300)}` },

  { id: 'q02', de: 1.5, ate: 3.25, fala: '150 litros de calda por hectare.', og: 2,
    orig: 'O trator só cresce na tela; o “hectare” é só texto, nunca aparece como área.',
    novo: 'NOVO — o hectare vira um bloco de lavoura (diorama): o trator passa e o bloco inteiro se enche de azul (calda). O tanque marca o volume.',
    motion: 'LETTERING com contador “150” e “litros de calda por hectare”. Etiqueta “1 hectare” presa ao bloco. Sem legenda.', trans: 'Corte seco',
    ui: (A) => `${veu(700)}${letra(pe('<span class="am">150</span>', 250) + '<p class="serif" style="margin-top:6px">litros de calda por hectare</p>', 320)}${pilula(...A_(A, 'ha', [570, 940]).map((v, i) => (i ? v + 60 : v)), '1 hectare', 'am')}` },

  { id: 'q03', de: 3.25, ate: 5.9, fala: 'Nesse volume, um drone de 50 litros', og: 3,
    orig: 'Drone de blocos com etiqueta “DRONE DE 50 L”; trator e drone nunca aparecem juntos, então o tamanho dos tanques não se compara.',
    novo: 'NOVO — o drone 3D entra ao lado do trator, na mesma escala: o tanque do drone é pequeno perto do tanque do trator.',
    motion: 'Legenda com “50 litros” em amarelo. Etiquetas “tanque do trator” (vermelho) e “tanque do drone · 50 L” (azul).', trans: 'Corte seco',
    ui: (A) => `${trilho(1)}${veu(480)}${pilula(300, 1120, 'tanque do trator', 'verm', A_(A, 'tanqueG', [93, 772]))}${pilula(620, 1215, 'tanque do drone · 50 L', 'gps', A_(A, 'tanqueP', [885, 942]))}${legenda('um drone de <b class="am">50 litros</b>', 1345)}` },

  { id: 'q04', de: 5.9, ate: 7.98, fala: 'faria só 1 terço de hectare por tanque.', og: 4,
    orig: 'Close do tanque do drone esvaziando; o “1/3 de hectare” é só uma etiqueta em cima.',
    novo: 'NOVO — o mesmo bloco de 1 hectare: o drone passa duas fileiras e a calda acaba; só um terço do bloco fica verde, o resto escuro.',
    motion: 'LETTERING “só 1 terço de hectare por tanque” (⅓ em número grande). Etiquetas “coberto” (verde) e “sem calda” (vermelho) no bloco. Sem legenda.', trans: 'Corte seco',
    ui: (A) => `${veu(700)}${letra('<p class="serif">faria só</p>' + pe('<span class="am">⅓</span>', 190) + '<p class="serif" style="margin-top:2px">de hectare por tanque</p>', 270)}${pilula(230, 1210, 'coberto', 'verde', A_(A, 'cheio', [457, 981]))}${pilula(760, 1190, 'sem calda', 'verm', A_(A, 'vazio', [827, 861]))}` },

  { id: 'q05', de: 7.98, ate: 9.5, fala: 'Então você corta a água', og: 5,
    orig: 'O drone passa sobre a lavoura; a mudança de volume só aparece no texto “10 a 30 L/ha”.',
    novo: 'Close do drone com o tanque azul e uma chuva de calda bem mais rala, e uma escala de litros por hectare que despenca de 150 até a faixa verde.',
    motion: 'Legenda com “água” em amarelo. Escala “L / ha” com marcador caindo de 150 para a faixa de 10 a 30 (anima na palavra “corta”).', trans: 'Corte seco',
    ui: () => `${trilho(1)}${veu(480)}${escalaHa(440)}${legenda('você corta a <b class="am">água</b>', 1345)}` },

  { id: 'q06', de: 9.5, ate: 12.28, fala: 'e passa a usar de 10 a 30 litros por hectare.', og: 6,
    orig: 'Drone com etiqueta verde “DRONE: 10 a 30 L/ha ✓”, sem mostrar o que muda na área.',
    novo: 'NOVO — três blocos de lavoura em sequência: com a mesma carga, o drone cobre dois blocos inteiros e já está no terceiro.',
    motion: 'LETTERING “de 10 a 30 litros por hectare” (números grandes). Etiqueta verde “um tanque, mais área”. Sem legenda.', trans: 'Corte seco',
    ui: () => `${veu(700)}${letra('<p class="serif">de</p>' + pe('<span class="am">10 a 30</span>', 178) + '<p class="serif" style="margin-top:4px">litros por hectare</p>', 280)}${pilula(520, 1180, 'um tanque, mais área', 'verde')}` },

  { id: 'q07', de: 12.28, ate: 14.66, fala: 'Mas menos água é menos gota na folha.', og: 7,
    orig: 'Folha verde lisa em 2D; a perda de gotas aparece só nas palavras “menos” e “é menos”.',
    novo: 'NOVO — tela dividida com duas folhas de verdade vistas de cima: em cima, muita água e muitas gotas; embaixo, pouca água e poucas gotas.',
    motion: 'Legenda com “gota” em amarelo. Etiquetas “muita água · muitas gotas” (verde) e “pouca água · poucas gotas” (vermelho).', trans: 'Slide left (a tela divide), sem som',
    ui: () => `${trilho(2)}${veu(400)}${pilula(430, 410, 'muita água · muitas gotas', 'verde')}${pilula(430, 1340, 'pouca água · poucas gotas', 'verm')}${legenda('menos água é menos <b class="am">gota</b> na folha', 880, 'faixa')}` },

  { id: 'q08', de: 14.66, ate: 16.06, fala: 'Sobra folha sem nada.', og: 8,
    orig: 'Folha com três gotas grandes e a etiqueta “POUCA GOTA = FALHA”.',
    novo: 'NOVO — mapa de cobertura sobre a folha: o que recebeu calda acende em verde e o resto fica vermelho. A falha aparece como área.',
    motion: 'Legenda com “sem nada” em amarelo. Etiquetas “recebeu calda” (verde) e “sem nada” (vermelho) presas à folha.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(480)}${pilula(780, 530, 'sem nada', 'verm', A_(A, 'vazio', [540, 501]))}${pilula(300, 1180, 'recebeu calda', 'verde', A_(A, 'gota', [540, 1456]))}${legenda('sobra folha <b class="am">sem nada</b>', 1345)}${tag('MAPA DE COBERTURA', 1440)}` },

  { id: 'q09', de: 16.06, ate: 17.53, fala: 'Então você diminui a gota.', og: 9,
    orig: 'Uma gota grande no topo da folha com a palavra “diminui”.',
    novo: 'Close baixo: uma gota grande de vidro na folha; ela encolhe e outra menor nasce ao lado, com o brilho de gota de verdade.',
    motion: 'Legenda com “diminui” em amarelo. Etiqueta “gota grande” presa à gota.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(480)}${pilula(760, 560, 'gota grande', 'gps', A_(A, 'gota', [508, 677]))}${legenda('você <b class="am">diminui</b> a gota', 1345)}` },

  { id: 'q10', de: 17.53, ate: 19.31, fala: 'Gota com metade do tamanho.', og: 10,
    orig: 'Folha com uma gota média e a etiqueta “METADE DO TAMANHO = 8× GOTAS”.',
    novo: 'NOVO — duas gotas de vidro lado a lado com cotas amarelas: o diâmetro da maior e o da menor, que mede exatamente a metade.',
    motion: 'Legenda com “metade” em amarelo. Etiquetas “diâmetro” e “½ do diâmetro” presas às cotas.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(480)}${pilula(300, 470, 'diâmetro', 'am', A_(A, 'D', [292, 633]))}${pilula(700, 1130, '½ do diâmetro', 'am', A_(A, 'metade', [867, 839]))}${legenda('com <b class="am">metade</b> do tamanho', 1345)}` },

  { id: 'q11', de: 19.31, ate: 22.01, fala: 'Oito gotas no lugar de uma, com a mesma água.', og: 11,
    orig: 'Folha com oito gotinhas espalhadas e a etiqueta “mesma água”; a conta (1 → 8) não aparece.',
    novo: 'NOVO — a prova em 3D: uma gota grande dentro de um cubo se parte em oito gotas pequenas que cabem exatamente no mesmo cubo. Mesmo volume de água.',
    motion: 'LETTERING “8 gotas no lugar de 1”. Etiquetas “1 gota” e “8 gotas” nos cubos e “mesma água =” entre eles. Sem legenda.', trans: 'Corte seco',
    ui: (A) => `${veu(700)}${letra(pe('<span class="am">8</span> gotas', 140) + '<p class="serif" style="margin-top:2px">no lugar de uma</p>', 280)}${pilula(790, 600, '1 gota', 'am', A_(A, 'uma', [540, 360]))}${pilula(640, 1130, '8 gotas · mesma água', 'verde', A_(A, 'oito', [540, 979]))}` },

  { id: 'q12', de: 22.01, ate: 24.75, fala: 'Em muitos drones, quem faz isso é o bico rotativo.', og: 12,
    orig: 'Bico em blocos pretos com disco laranja; sem contexto de onde ele fica no drone.',
    novo: 'Blur + elemento: o fundo (drone em voo) desfoca e o bico rotativo real sobe até o centro, com o disco de dentes e o motor.',
    motion: 'LETTERING “quem faz isso é o BICO ROTATIVO”. Etiqueta “bico rotativo” presa ao bico. Sem legenda.', trans: 'Blur + elemento + whoosh',
    ui: (A) => `${veu(760)}${letra('<p class="serif">quem faz isso é o</p>' + pe('<span class="am">BICO</span><br>ROTATIVO', 124), 286)}${pilula(720, 1330, 'bico rotativo', 'am', A_(A, 'bico', [540, 1100]))}` },

  { id: 'q13', de: 24.75, ate: 26.4, fala: 'Um disco que gira rápido', og: 13,
    orig: 'O disco laranja gira devagar e o texto “disco girando” fica pequeno.',
    novo: 'Close do disco giratório com 40 dentes, em rotação rápida (borrão nos dentes) e a seta de giro desenhada em volta.',
    motion: 'Legenda com “rápido” em amarelo. Etiqueta “disco giratório” e seta circular amarela.', trans: 'Corte seco',
    ui: () => `${trilho(2)}${veu(480)}${giro(520, 800, 190)}${pilula(520, 1130, 'disco giratório', 'am')}${legenda('um disco que gira <b class="am">rápido</b>', 1345)}` },

  { id: 'q14', de: 26.4, ate: 28.33, fala: 'e quebra a calda em gotas finas,', og: 14,
    orig: 'Disco e pontinhos azuis soltos; não se vê a calda chegando nem se quebrando.',
    novo: 'NOVO — câmera baixa: um fio de calda cai no centro do disco e, pela borda, o disco lança um anel de gotas finas em câmera lenta.',
    motion: 'Legenda com “finas” em amarelo. Etiquetas “calda entra” e “gotas finas”.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(480)}${pilula(320, 620, 'calda entra', 'gps')}${pilula(720, 1150, 'gotas finas', 'am', [Math.min(A_(A, 'gotas', [880, 700])[0], 880), A_(A, 'gotas', [880, 700])[1]])}${legenda('quebra a calda em gotas <b class="am">finas</b>', 1345)}` },

  { id: 'q15', de: 28.33, ate: 29.83, fala: 'mas gota fina é leve,', og: 15,
    orig: 'Drone de lado com setas vermelhas de vento; a leveza da gota não é mostrada.',
    novo: 'NOVO — corrida de queda: uma gota grossa e uma gota fina soltas da mesma altura; a grossa chega embaixo, a fina ainda está no alto.',
    motion: 'Legenda com “leve” em amarelo. Etiquetas “gota grossa · cai rápido” e “gota fina · cai devagar”.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(480)}${pilula(340, 1050, 'gota grossa · cai rápido', 'verm', A_(A, 'grossa', [135, 1703]))}${pilula(700, 700, 'gota fina · cai devagar', 'verde', A_(A, 'fina', [947, 1130]))}${legenda('gota fina é <b class="am">leve</b>', 1345)}` },

  { id: 'q16', de: 29.83, ate: 31.48, fala: 'cai devagar e o vento leva.', og: 16,
    orig: 'Setas vermelhas gigantes de vento passam pela tela; a gota some sem destino.',
    novo: 'Rajada com fitas de ar atravessando o quadro: a nuvem de gotas finas sai do alvo em diagonal e passa da borda da lavoura.',
    motion: 'Legenda com “vento” em amarelo. Etiqueta vermelha “o vento leva” na nuvem que escapa.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(480)}${pilula(790, 700, 'o vento leva', 'verm', A_(A, 'vento', [833, 921]))}${legenda('cai devagar e o <b class="am">vento</b> leva', 1345)}` },

  { id: 'q17', de: 31.48, ate: 33.8, fala: 'Então entra o vento das próprias hélices,', og: 17,
    orig: 'Drone com um retângulo azul translúcido e a etiqueta “vento das hélices”.',
    novo: 'Câmera baixa sobe até as hélices girando, o disco desfocado; um jato de ar azul, com fios de corrente, desce de cada hélice.',
    motion: 'LETTERING “o vento das próprias HÉLICES”. Etiqueta “hélice” presa à hélice. Sem legenda.', trans: 'Zoom in + swoosh',
    ui: (A) => `${veu(760)}${letra('<p class="serif">o vento das próprias</p>' + pe('<span class="am">HÉLICES</span>', 132), 286)}${pilula(800, 1090, 'hélice', 'gps', A_(A, 'helice', [844, 901]))}` },

  { id: 'q18', de: 33.8, ate: 36.73, fala: 'ele empurra as gotas pra baixo, pra dentro da lavoura,', og: 18,
    orig: 'Triângulos azuis descem sobre gotas soltas; não se vê o que existe dentro da lavoura.',
    novo: 'NOVO — raio-X da lavoura: uma fatia fina de soja cortada ao meio; o cone de ar leva as gotas para baixo e elas atravessam as folhas.',
    motion: 'Legenda com “pra baixo” em amarelo. Etiquetas “o ar leva as gotas” e “dentro da lavoura”. Selo RAIO-X.', trans: 'Corte seco',
    ui: (A) => `${trilho(3)}${veu(480)}${pilula(760, 560, 'o ar leva as gotas', 'gps', A_(A, 'gotas', [706, 766]))}${pilula(300, 1150, 'dentro da lavoura', 'verde')}${legenda('empurra as gotas <b class="am">pra baixo</b>, pra dentro da lavoura', 1230)}${tag('RAIO-X', 1440)}` },

  { id: 'q19', de: 36.73, ate: 38.86, fala: 'garantindo que toda a planta seja coberta.', og: null,
    orig: 'Não existe no original: essa frase só está na sua narração.',
    novo: 'NOVO — o mesmo raio-X vira mapa de cobertura: a planta inteira acende em verde, do topo à base, com as gotas pousadas nas folhas.',
    motion: 'Legenda com “toda” em amarelo. Medidor de camadas (topo · meio · base) que vai acendendo. Selo MAPA DE COBERTURA.', trans: 'Contínuo (a mesma fatia muda de cor)',
    ui: () => `${trilho(3)}${veu(480)}${camadas(120, 880, [1, 1, 1])}${legenda('garantindo que <b class="am">toda</b> a planta seja coberta', 1290)}${tag('MAPA DE COBERTURA', 1440)}` },

  { id: 'q20', de: 38.86, ate: 40.72, fala: 'Esse é o efeito downwash,', og: 20,
    orig: 'Etiqueta verde “DOWNWASH ✓” sobre o drone; a palavra aparece, o fluxo não ganha forma.',
    novo: 'Plano herói em câmera baixa: o cone de ar volumétrico com fios de corrente e setas azuis para baixo, o drone a pleno giro.',
    motion: 'LETTERING “o efeito DOWNWASH”. Etiqueta “fluxo para baixo” presa ao cone. Sem legenda.', trans: 'Corte seco',
    ui: (A) => `${veu(760)}${letra('<p class="serif">esse é o efeito</p>' + pe('<span class="am">DOWNWASH</span>', 112), 286)}${pilula(690, 1150, 'fluxo para baixo', 'gps', A_(A, 'ar', [883, 903]))}` },

  { id: 'q21', de: 40.72, ate: 41.77, fala: 'mas ele tem limite.', og: 21,
    orig: 'Etiqueta laranja “MAS TEM LIMITE” sobre o mesmo drone.',
    novo: 'NOVO — corte na lavoura alta e fechada: o ar desce, perde força e termina acima do fundo; folhas de baixo ficam vermelhas, com uma linha tracejada marcando o limite.',
    motion: 'LETTERING “mas tem LIMITE”. Etiqueta “o ar não chega aqui” na linha do limite. Sem legenda.', trans: 'Flash + shutter',
    ui: (A) => `${veu(700)}${letra('<p class="serif">mas ele tem</p>' + pe('<span class="am">LIMITE</span>', 160), 286)}${pilula(660, 1230, 'o ar não chega aqui', 'verm', [Math.min(A_(A, 'limite', [1238, 1309])[0], 880), A_(A, 'limite', [1238, 1309])[1]])}` },

  { id: 'q22', de: 41.77, ate: 45.14, fala: 'No calor e no ar seco, a gota fina evapora antes de chegar', og: 22,
    orig: 'Sol amarelo grande no topo e a etiqueta “evapora”; as gotas somem sem mostrar o encolhimento.',
    novo: 'NOVO — céu quente com sol: a nuvem de gotas finas some pelo caminho; quatro gotas de vidro encolhem no ar até desaparecer antes de tocar a lavoura.',
    motion: 'Legenda com “seco” e “evapora” em amarelo. Etiquetas “calor”, “ar seco” e “evapora”.', trans: 'Corte seco',
    ui: (A) => `${trilho(4)}${veu(480)}${pilula(250, 620, 'calor', 'am')}${pilula(760, 470, 'ar seco', 'am')}${pilula(770, 1000, 'evapora', 'verm', A_(A, 'evapora', [948, 1076]))}${legenda('no calor e no ar <b class="am">seco</b>, a gota fina <b class="am">evapora</b> antes de chegar', 1230)}` },

  { id: 'q23', de: 45.14, ate: 46.38, fala: 'e lavoura alta e fechada', og: 23,
    orig: 'Lavoura densa em escuro, com a etiqueta “não chega embaixo”.',
    novo: 'Lavoura alta e fechada de verdade, as folhas encostando umas nas outras; o drone pulveriza de cima e a calda fica no topo.',
    motion: 'Legenda com “alta e fechada” em amarelo. Etiqueta “alta e fechada” presa à copa.', trans: 'Corte seco',
    ui: (A) => `${trilho(4)}${veu(480)}${pilula(760, 700, 'alta e fechada', 'am', A_(A, 'alta', [540, 901]))}${legenda('e lavoura <b class="am">alta e fechada</b>', 1345)}` },

  { id: 'q24', de: 46.38, ate: 48.42, fala: 'precisa mais calda pra chegar embaixo.', og: 24,
    orig: 'A calda cai até embaixo sem comparação com o caso de pouca calda.',
    novo: 'NOVO — tela dividida no raio-X da lavoura alta: em cima, pouca calda e as folhas de baixo ficam vermelhas; embaixo, mais calda e tudo fica verde.',
    motion: 'Legenda com “mais calda” em amarelo. Etiquetas “pouca calda ✕ não chega embaixo” e “mais calda ✓ chega embaixo”.', trans: 'Corte seco',
    ui: () => `${trilho(4)}${veu(400)}${pilula(430, 560, 'pouca calda ✕ não chega embaixo', 'verm')}${pilula(430, 1340, 'mais calda ✓ chega embaixo', 'verde')}${legenda('precisa <b class="am">mais calda</b> pra chegar embaixo', 880, 'faixa')}` },

  { id: 'q25', de: 48.42, ate: 51.9, fala: 'É por isso que o piloto precisa saber programar o drone da forma certa', og: null,
    orig: 'Não existe no original: o vídeo dele termina em “siga a bula”.',
    novo: 'NOVO — o piloto: um tablet de programação em primeiro plano, com três ajustes sendo regulados; ao fundo, o drone em voo desfocado.',
    motion: 'LETTERING “o piloto precisa saber PROGRAMAR”. A tela do tablet mostra três controles (cultura, terreno, clima) que se movem. Sem legenda.', trans: 'Push + camera_motion',
    ui: () => `${veu(700)}${letra('<p class="serif">o piloto precisa saber</p>' + pe('<span class="am">PROGRAMAR</span>', 112), 286)}` },

  { id: 'q26', de: 51.9, ate: 55.11, fala: 'para sua cultura, terreno e condições climáticas,', og: null,
    orig: 'Não existe no original.',
    novo: 'NOVO — três blocos de diorama em fila: lavoura em fileiras, terreno com relevo e curvas de nível, e um bloco com sol e nuvem.',
    motion: 'LETTERING “sua cultura · seu terreno · suas condições climáticas” em pedaços, cada um acende no bloco certo. Sem legenda.', trans: 'Corte seco',
    ui: (A) => `${veu(700)}${letra('<p class="serif">para sua</p>' + pe('<span class="am">CULTURA</span>', 100) + '<p class="serif" style="margin-top:4px">terreno e condições climáticas</p>', 286)}${pilula(760, 1390, 'cultura', 'verde', A_(A, 'cultura', [540, 1370]))}${pilula(760, 1030, 'terreno', 'verde', A_(A, 'terreno', [540, 939]))}${pilula(760, 690, 'clima', 'verde', A_(A, 'clima', [540, 600]))}` },

  { id: 'q27', de: 55.11, ate: 57.05, fala: 'além de usar tecnologias de ponta', og: null,
    orig: 'Não existe no original.',
    novo: 'NOVO — a câmera sobe da lavoura até o espaço: a Terra com satélites e feixes de sinal.',
    motion: 'Legenda com “ponta” em amarelo. Etiqueta “satélites” presa a um satélite.', trans: 'Zoom in + swoosh',
    ui: () => `${trilho(5)}${veu(480)}${pilula(760, 560, 'satélites', 'gps', [740, 330])}${legenda('tecnologias de <b class="am">ponta</b>', 1345)}` },

  { id: 'q28', de: 57.05, ate: 57.89, fala: 'como o RTK,', og: null,
    orig: 'Não existe no original.',
    novo: 'NOVO — uma base fixa no chão recebe o sinal dos satélites e manda a correção ao drone (linha verde).',
    motion: 'LETTERING “como o RTK”. Etiquetas “satélite”, “base RTK” e “drone” presas aos objetos. Sem legenda.', trans: 'Corte seco',
    ui: (A) => `${veu(700)}${letra('<p class="serif">como o</p>' + pe('<span class="am">RTK</span>', 220), 270)}${pilula(760, 1160, 'base RTK', 'verde', A_(A, 'base', [934, 1443]))}${pilula(300, 1020, 'drone', 'gps', A_(A, 'drone', [249, 1217]))}` },

  { id: 'q29', de: 57.89, ate: 59.29, fala: 'que aumenta a precisão do voo.', og: null,
    orig: 'Não existe no original.',
    novo: 'NOVO — o mesmo talhão visto de cima: à esquerda, passadas tortas e desiguais; à direita, passadas retas e alinhadas.',
    motion: 'Legenda com “precisão” em amarelo. Etiquetas “sem RTK” (vermelho) e “com RTK” (verde).', trans: 'Corte seco',
    ui: (A) => `${trilho(5)}${veu(480)}${pilula(240, 600, 'sem RTK', 'verm', A_(A, 'sem', [262, 897]))}${pilula(760, 640, 'com RTK', 'verde', A_(A, 'com', [690, 961]))}${legenda('aumenta a <b class="am">precisão</b> do voo', 1345)}` },

  { id: 'q30', de: 59.29, ate: 61.57, fala: 'Eu fiz um material que te ensina a fazer tudo isso.', og: null,
    orig: 'Não existe no original: ele pede só “siga a bula”.',
    novo: 'Blur + elemento: o fundo desfoca e sobe o cartão do material, com a lista do que foi mostrado no vídeo ganhando um ✓ a cada item.',
    motion: 'LETTERING “eu fiz um MATERIAL”. Cartão com seis itens (volume, gota, bico rotativo, downwash, programação, RTK) com ✓ em sequência. Sem legenda.', trans: 'Corte seco',
    ui: () => `<div class="desfoque"></div>${letra('<p class="serif">eu fiz um</p>' + pe('<span class="am">MATERIAL</span>', 118), 286)}${material(700)}` },

  { id: 'q31', de: 61.57, ate: 65.9, fala: 'Quer receber? Comenta drone que eu te mando.', og: 31,
    orig: 'Original: “comenta aí, você aplica com 10 ou com 20 litros” e o cartão do perfil dele parado.',
    novo: 'O mesmo fundo, mais desfocado: pergunta, caixa de comentário digitando “drone” e um avião de papel que leva o material até quem comentou. Segura 2 s no fim, sem logo.',
    motion: 'LETTERING “Quer receber?” e depois “comenta DRONE”. Caixa de comentário digitando; avião de papel. Sem legenda.', trans: 'Blur + elemento + whoosh',
    ui: () => `<div class="desfoque"></div>${letra('<p class="serif">quer receber?</p>' + pe('<span class="am">COMENTA</span>', 124), 300)}${comentario(1000, 'drone')}${envio(1230)}` },
];
