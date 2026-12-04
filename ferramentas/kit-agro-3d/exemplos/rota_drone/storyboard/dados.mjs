// Conteúdo dos 20 quadros: fala, tempo, o que o original faz, o que muda, motion e a camada gráfica.
// As posições estão em px do quadro 1080×1920; A = pontos 3D projetados (base/ancoras.json).

// ---------- peças de motion ----------
const ETAPAS = ['Mapear', 'Planejar', 'Voar', 'Acompanhar', 'Registrar'];
const trilho = (n) => `<div class="trilho">${ETAPAS.map((e, i) => (i + 1 === n ? `<div class="passo on"><b>${n}</b>${e}</div>` : `<div class="passo ${i + 1 < n ? 'feito' : ''}"><b>${i + 1 < n ? '✓' : i + 1}</b></div>`)).join('')}</div>`;
const legenda = (palavras, top = 1345) => `<div class="legenda" style="top:${top}px">${palavras}</div>`;
const letra = (html, top, extra = '') => `<div class="letra" style="top:${top}px;${extra}">${html}</div>`;
const pilula = (x, y, texto, cls = '', alvo = null) => `${alvo ? `<svg class="traco"><line x1="${x}" y1="${y}" x2="${alvo[0]}" y2="${alvo[1]}"/><circle cx="${alvo[0]}" cy="${alvo[1]}" r="12"/></svg>` : ''}<div class="pilula ${cls}" style="left:${x}px;top:${y}px">${texto}</div>`;
const duvida = (x, y, cor) => `<div class="duvida" style="left:${x}px;top:${y}px;border-color:${cor};color:${cor}">?</div>`;
const veu = (alt = 820, forte = false) => `<div class="veu${forte ? ' forte' : ''}" style="height:${alt}px"></div>`;
const tag = (y = 1462) => `<div class="tag" style="top:${y}px">ANIMAÇÃO ILUSTRATIVA</div>`;
const tela = (arq, x, y, w, rotulo) => `<div class="pip" style="left:${x}px;top:${y}px;width:${w}px"><span>${rotulo}</span><img src="base/${arq}.png"></div>`;
const numero = (x, y, n) => `<div class="passada" style="left:${x}px;top:${y}px">${n}</div>`;
const comentario = (y, texto) => `<div class="comentario" style="top:${y}px"><i></i><span>${texto}<u></u></span><em>➤</em></div>`;

export const QUADROS = [
  { id: 'q01', de: 0, ate: 2.15, fala: 'Como um drone sabe por onde deve passar?',
    orig: 'Drone parado sobre plantas em forma de bola; etiqueta pequena “¿Por dónde?”. A dúvida não aparece na imagem.',
    novo: 'Drone detalhado pulverizando soja; três caminhos possíveis se abrem à frente dele, cada um com um “?”. Câmera desce e avança.',
    motion: 'LETTERING de pergunta já no quadro 0. Caminhos se desenham em “por onde”.', trans: 'Abertura, sem som',
    ui: () => `${veu(760)}${letra('<p class="serif">como um drone sabe</p><p class="peso" style="font-size:112px"><span class="am">POR ONDE</span><br>PASSAR?</p>', 286)}${duvida(190, 650, '#ffc21a')}${duvida(690, 640, '#ffffff')}${duvida(820, 1040, '#35d6ff')}${tag()}` },

  { id: 'q02', de: 2.15, ate: 4.19, fala: 'Primeiro, marca-se a borda do talhão',
    orig: 'Vista de cima parada; a borda surge direto no chão. O controle citado não aparece.',
    novo: 'Controle em primeiro plano, mão toca os cantos no mapa. Cada toque desenha um trecho da borda; o talhão real, desfocado ao fundo, acende junto.',
    motion: 'Legenda que acende. Anel de toque a cada ponto. Etapa 1 · Mapear.', trans: 'Zoom in + swoosh (mergulho no controle)',
    ui: (A) => `${trilho(1)}${veu(700)}${legenda('marca-se a <b class="am">borda</b>', 480)}${pilula(640, 720, 'toque a toque', 'am', A.dedo)}` },

  { id: 'q03', de: 4.19, ate: 5.30, fala: 'no mapa do controle.',
    orig: 'Mesma vista de cima; o retângulo amarelo fecha e surge “Borde del lote”.',
    novo: 'A câmera atravessa a tela: no talhão real sobem os pinos e uma cerca de luz fecha a borda. Miniatura da tela mostra que é o mesmo mapa.',
    motion: 'Legenda. Miniatura do controle sincronizada. Pinos estouram um a um.', trans: 'Continuação (a tela vira o campo), sem som',
    ui: () => `${trilho(1)}${tela('tela_marcar', 570, 352, 440, 'no controle')}${pilula(330, 880, 'borda do talhão', 'am', [170, 1160])}${legenda('mapa do <b class="am">controle.</b>', 1410)}` },

  { id: 'q04', de: 5.30, ate: 7.06, fala: 'Também se marcam os obstáculos.',
    orig: 'Segue a mesma vista de cima, imóvel.',
    novo: 'Uma faixa de luz atravessa o talhão e revela os pontos marcados: a árvore no meio da área ganha o primeiro volume vermelho.',
    motion: 'Legenda com “obstáculos” em amarelo. Câmera gira e desce.', trans: 'Corte seco',
    ui: (A) => `${trilho(1)}${veu(520)}${pilula(300, 400, '⚠ obstáculo marcado', 'verm', A.arvore)}${legenda('os <b class="am">obstáculos.</b>', 1380)}` },

  { id: 'q05', de: 7.06, ate: 8.99, fala: 'Árvores, postes e cabos.',
    orig: 'Postes e cabos quase invisíveis vistos de cima; só duas etiquetas pequenas.',
    novo: 'Câmera baixa, na altura do drone: árvore, poste e cabos aparecem de verdade. Cada área de exclusão sobe em 3D na sua palavra; os cabos acendem em vermelho.',
    motion: 'Três etiquetas, uma por palavra. Legenda.', trans: 'Corte seco',
    ui: (A) => `${trilho(1)}${pilula(270, 560, 'árvore', 'verm', [A.arvore[0], A.arvore[1] + 20])}${pilula(820, 600, 'cabos', 'verm', [900, 800])}${pilula(690, 1235, 'poste', 'verm', [955, 1080])}${legenda('postes e <b class="am">cabos.</b>', 1390)}` },

  { id: 'q06', de: 8.99, ate: 10.83, fala: 'Com isso, o drone calcula sozinho',
    orig: 'Linhas brancas se desenham direto; não se vê cálculo e os obstáculos não influenciam.',
    novo: 'Vista de cima em perspectiva: o drone varre a área, testa direções (linhas azuis), descarta e fixa as passadas dentro da borda.',
    motion: 'LETTERING “o drone calcula / SOZINHO”. Etapa 2 · Planejar.', trans: 'Push + camera_motion (sobe para a vista de cima)',
    ui: () => `${trilho(2)}${veu(700, true)}${letra('<p class="serif">o drone calcula</p><p class="peso" style="font-size:132px;color:#ffc21a">SOZINHO</p>', 360)}` },

  { id: 'q07', de: 10.83, ate: 12.54, fala: 'as passadas de ponta a ponta.',
    orig: 'Zigue-zague reto, sem nada para contornar.',
    novo: 'A rota se desenha do ponto verde ao amarelo, contorna a árvore marcada e respeita a rede. Setas de sentido e passadas numeradas.',
    motion: 'Legenda. Números 1, 2, 3… estouram no ritmo; “início” e “fim”.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(520)}${legenda('ponta a <b class="am">ponta.</b>', 360)}${numero(A.p1[0], A.p1[1], 1)}${numero(A.p2[0], A.p2[1], 2)}${numero(A.p3[0], A.p3[1], 3)}${pilula(360, 1470, 'início', 'verde', A.inicio)}${pilula(850, 520, 'fim', 'am', A.fim)}${pilula(700, 1280, 'desvia da árvore', '', A.desvio)}` },

  { id: 'q08', de: 12.54, ate: 14.60, fala: 'A largura de cada passada é ajustada',
    orig: 'Mancha vermelha cobre o talhão todo; a largura da passada não é medida.',
    novo: 'Câmera atrás do drone. Com passadas afastadas demais sobram faixas vermelhas; a cota 3D mede o vão entre uma faixa e outra.',
    motion: 'Cota animada + etiqueta. Legenda. Selo ilustrativo.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(620)}${legenda('A <b class="am">largura</b> <span>de</span>', 360)}${pilula(300, 860, '✕ faixa falhando', 'verm', [250, 1060])}${pilula(560, 1420, 'vão entre passadas', '', [250, A.cota[1]])}${tag()}` },

  { id: 'q09', de: 14.60, ate: 16.77, fala: 'para que não fiquem faixas sem aplicação.',
    orig: 'Tudo vira verde de uma vez; a etiqueta da largura só entra no fim.',
    novo: 'As passadas deslizam e se aproximam até encostar: o vermelho some faixa a faixa e a cota passa a mostrar a largura certa.',
    motion: 'Mesma composição do quadro 8 (antes × depois). ✓ verde na palavra “aplicação”.', trans: 'Contínuo: a própria faixa se move',
    ui: (A) => `${trilho(2)}${veu(620)}${legenda('sem <b class="am">aplicação.</b>', 360)}${pilula(330, 860, '✓ sem falhas', 'verde', [270, 1040])}${pilula(590, 1420, 'largura ajustada', '', [330, A.cota[1]])}${tag()}` },

  { id: 'q10', de: 16.77, ate: 18.33, fala: 'No ar, o GPS informa',
    orig: 'Satélites enormes logo acima da lavoura, ligados por bolinhas verdes.',
    novo: 'A câmera sai do drone até o espaço: planeta, quatro satélites e os sinais. Os quatro círculos de distância se cruzam num único ponto: o drone.',
    motion: 'LETTERING “no ar, o / GPS / informa”. Etapa 3 · Voar.', trans: 'Zoom out + swoosh (do campo ao espaço)',
    ui: (A) => `${trilho(3)}${pilula(560, 640, 'satélites', 'gps', [A.s1[0] - 40, A.s1[1] + 30])}${pilula(750, 1010, 'seu drone', '', A.ponto)}${veu(0)}${letra('<p class="serif">no ar, o</p><p class="peso" style="font-size:160px;color:#35d6ff;line-height:.95">GPS</p>', 1226, 'left:70px;width:817px')}` },

  { id: 'q11', de: 18.33, ate: 20.07, fala: 'onde ele está a todo momento.',
    orig: 'Mesmo enquadramento por quase 4 s; não mostra “onde ele está”.',
    novo: 'Mergulho de volta ao drone em voo: anel de posição no solo acompanha o deslocamento, sinais chegam de cima e o mapa ao vivo anda junto.',
    motion: 'Legenda. Etiqueta de posição presa ao drone; miniatura do mapa em movimento.', trans: 'Contínuo (mergulho), sem novo som',
    ui: (A) => `${trilho(3)}${tela('tela_voo', 590, 340, 420, 'posição ao vivo')}${pilula(700, 1200, '◉ ele está aqui', 'gps', A.chao)}${legenda('a todo <b class="am">momento.</b>', 1380)}` },

  { id: 'q12', de: 20.07, ate: 21.31, fala: 'Se sair do trajeto,',
    orig: 'Linha e drone; o vento é quase invisível e o erro não é medido.',
    novo: 'Uma rajada empurra o drone. O rastro amarelo mostra a saída e uma seta vermelha 3D mede o erro até a linha planejada.',
    motion: 'Legenda. Etiquetas “trajeto planejado”, “vento” e “desvio”.', trans: 'Corte seco',
    ui: (A) => `${trilho(3)}${veu(520)}${legenda('sair do <b class="am">trajeto,</b>', 360)}${pilula(800, 640, 'vento ➜', '', [700, 800])}${pilula(190, 800, 'planejado', '', [330, 870])}${pilula(420, 1300, '↔ desvio', 'verm', [A.erro[0], A.erro[1] + 20])}` },

  { id: 'q13', de: 21.31, ate: 22.44, fala: 'ele se corrige sozinho.',
    orig: 'Rastro amarelo fino e etiqueta “Se corrige solo”.',
    novo: 'O drone se inclina contra o vento, faz a curva de volta e a linha vira verde quando ele reencaixa no trajeto.',
    motion: 'Legenda. ✓ estoura ao encaixar.', trans: 'Contínuo',
    ui: (A) => `${trilho(3)}${veu(520)}${legenda('se corrige <b class="am">sozinho.</b>', 360)}${pilula(780, 780, '✓ de volta à rota', 'verde', A.drone)}` },

  { id: 'q14', de: 22.44, ate: 24.00, fala: 'Mas o piloto não larga.',
    orig: 'Boneco simples de costas num canto; o drone aparece cortado.',
    novo: 'Virada: o piloto, de costas e com o controle nas mãos, acompanha o drone com o olhar. Foco nele, câmera aproxima.',
    motion: 'LETTERING “mas o piloto / NÃO LARGA”. Etapa 4 · Acompanhar.', trans: 'Flash + shutter',
    ui: (A) => `${trilho(4)}${veu(640, true)}${letra('<p class="serif">mas o piloto</p><p class="peso" style="font-size:126px"><span class="am">NÃO LARGA</span></p>', 332)}${pilula(700, 1250, 'piloto', '', [A.piloto[0] + 60, A.piloto[1] + 30])}` },

  { id: 'q15', de: 24.00, ate: 25.70, fala: 'Acompanha tudo pelo controle',
    orig: 'O controle é um bloco escondido; a tela nunca aparece.',
    novo: 'Ponto de vista do piloto: a tela mostra o mesmo talhão, com borda, área aplicada e o drone andando igual ao que voa ao fundo.',
    motion: 'Linha tracejada liga o drone real ao ícone na tela. Legenda.', trans: 'Corte seco',
    ui: () => `${trilho(4)}${veu(520)}${legenda('pelo <b class="am">controle</b>', 360)}<svg class="traco liga"><path d="M 690 800 C 560 880, 400 960, 345 1195"/><circle cx="690" cy="800" r="14"/><circle cx="345" cy="1195" r="30" class="oco"/></svg>${pilula(330, 760, 'o mesmo voo, ao vivo', 'verde')}` },

  { id: 'q16', de: 25.70, ate: 27.28, fala: 'e pode frear o drone quando quiser.',
    orig: '“Frear” não é mostrado: o drone continua voando.',
    novo: 'O polegar toca em pausar, a tela muda para PAUSADO e o drone para no ar: o spray corta e o movimento congela em hover.',
    motion: 'Legenda com “frear” em destaque. Onda no botão e anéis no drone.', trans: 'Corte seco (clique visual)',
    ui: (A) => `${trilho(4)}${veu(520)}${legenda('pode <b class="am">frear</b> <span>o drone</span>', 360)}${pilula(290, 760, '❚❚ parado no ar', 'am', [A.drone[0] - 130, A.drone[1] + 90])}<svg class="traco onda"><circle cx="${A.botao[0]}" cy="${A.botao[1] + 25}" r="62"/><circle cx="${A.botao[0]}" cy="${A.botao[1] + 25}" r="104" opacity=".5"/></svg>` },

  { id: 'q17', de: 27.28, ate: 28.53, fala: 'Ao terminar, o controle',
    orig: 'Vista de cima com a área verde preenchendo.',
    novo: 'Volta à vista de cima: a última passada pinta o resto do talhão, com o desvio da árvore preservado.',
    motion: 'Legenda. Barra “aplicação” completa (sem números). Etapa 5 · Registrar.', trans: 'Corte seco',
    ui: () => `${trilho(5)}${veu(520)}${legenda('Ao <b class="am">terminar,</b>', 360)}<div class="barra" style="top:1405px"><span>aplicação</span><i><s></s></i><b>✓</b></div>` },

  { id: 'q18', de: 28.53, ate: 30.10, fala: 'guarda o mapa do que foi feito.',
    orig: '“O controle guarda” não aparece: só a etiqueta “Mapa guardado”.',
    novo: 'O mapa pintado se descola do campo como uma folha 3D, voa para dentro do controle e vira o cartão “Mapa salvo ✓”.',
    motion: 'Legenda. Rastro do mapa em voo e check na tela.', trans: 'Contínuo, sem som',
    ui: (A) => `${trilho(5)}${veu(560)}${legenda('guarda o <b class="am">mapa</b>', 360)}<svg class="traco liga"><path d="M ${A.folha[0] + 300} ${A.folha[1] - 40} C 930 880, 840 960, 700 1030"/><path d="M 700 1030 l 62 -6 M 700 1030 l 32 -54"/></svg>` },

  { id: 'q19', de: 30.10, ate: 31.30, fala: 'O que você quer que eu explique?',
    orig: 'Cartão final com a marca deles, parado por cerca de 6 s.',
    novo: 'O drone segue voando sobre o talhão pronto; o fundo desfoca e a caixa de comentário sobe.',
    motion: 'LETTERING da pergunta + caixa de comentário (slide up).', trans: 'Blur + elemento + whoosh',
    ui: () => `<div class="desfoque"></div>${letra('<p class="serif">o que você quer</p><p class="peso" style="font-size:104px">QUE EU<br><span class="verde-t">EXPLIQUE?</span></p>', 520, 'left:70px;width:817px')}${comentario(1120, '')}` },

  { id: 'q20', de: 31.30, ate: 36.20, fala: 'Peça nos comentários e mande para alguém que trabalha no campo.',
    orig: 'Mesmo cartão parado, com o convite em texto pequeno.',
    novo: 'A dúvida é digitada, o botão de enviar pulsa e um avião de papel leva o vídeo até “alguém do campo”. Segura 2 s no fim, sem logo.',
    motion: 'LETTERING em dois pedaços, digitação e envio. Sem legenda.', trans: 'Contínuo',
    ui: () => `<div class="desfoque"></div>${letra('<p class="serif">peça nos comentários</p>', 330, 'left:70px;width:940px')}${comentario(470, 'explica como…')}${letra('<p class="serif">e mande para alguém que</p><p class="peso" style="font-size:96px">TRABALHA<br><span class="am">NO CAMPO</span></p>', 760, 'left:70px;width:817px')}<div class="envio" style="top:1215px"><div class="avatar"><svg viewBox="0 0 100 100"><path d="M18 42h64l-8-8c-4-14-12-20-24-20s-20 6-24 20z"/><circle cx="50" cy="56" r="17"/><path d="M20 96c3-18 15-24 30-24s27 6 30 24z"/></svg></div><svg class="rota" viewBox="0 0 330 90"><path d="M320 62 C 230 4, 110 4, 14 56"/></svg><div class="aviao"><svg viewBox="0 0 100 100"><path d="M8 48 92 10 66 90 48 60z"/></svg></div></div>` },
];
