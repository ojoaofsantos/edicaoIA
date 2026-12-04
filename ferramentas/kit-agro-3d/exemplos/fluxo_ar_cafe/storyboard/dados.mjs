// Conteúdo dos 26 quadros: fala, tempo, o que o original faz, o que muda, motion e a camada gráfica.
// Posições em px do quadro 1080×1920; A = pontos 3D projetados (base/ancoras.json).

// ---------- peças de motion ----------
const CAPS = ['Pergunta', 'Ar', 'Planta', 'Altura', 'Resumo'];
const trilho = (n) => `<div class="trilho">${CAPS.map((e, i) => (i + 1 === n ? `<div class="passo on"><b>${n}</b>${e}</div>` : `<div class="passo ${i + 1 < n ? 'feito' : ''}"><b>${i + 1 < n ? '✓' : i + 1}</b></div>`)).join('')}</div>`;
const legenda = (palavras, top = 1345) => `<div class="legenda" style="top:${top}px">${palavras}</div>`;
const letra = (html, top, extra = '') => `<div class="letra" style="top:${top}px;${extra}">${html}</div>`;
const pilula = (x, y, texto, cls = '', alvo = null) => `${alvo ? `<svg class="traco"><line x1="${x}" y1="${y}" x2="${alvo[0]}" y2="${alvo[1]}"/><circle cx="${alvo[0]}" cy="${alvo[1]}" r="12"/></svg>` : ''}<div class="pilula ${cls}" style="left:${x}px;top:${y}px">${texto}</div>`;
const duvida = (x, y, cor, t = '?') => `<div class="duvida" style="left:${x}px;top:${y}px;border-color:${cor};color:${cor}">${t}</div>`;
const veu = (alt = 820, forte = false) => `<div class="veu${forte ? ' forte' : ''}" style="height:${alt}px"></div>`;
const tag = (texto, y = 1440) => `<div class="tag" style="top:${y}px">${texto}</div>`;
const medidor = (y, texto, pct, cor) => `<div class="medidor" style="top:${y}px"><span>${texto}</span><i><s style="width:${pct}%;background:${cor}"></s></i></div>`;
const camadas = (x, y, ativas) => `<div class="camadas" style="left:${x}px;top:${y}px">${[['topo', 'ok'], ['meio', 'ok'], ['base', 'ok']].map(([n], i) => `<div class="${ativas[i] ? 'on' : ''}"><i></i>${n}</div>`).join('')}</div>`;
const envio = (y) => `<div class="envio" style="top:${y}px"><div class="avatar"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.6-4.6 4-7 8.5-7s7.9 2.4 8.5 7z"/></svg></div><svg class="rota" viewBox="0 0 330 90"><path d="M0 70 C 90 -10, 230 -10, 320 40"/></svg><div class="aviao"><svg viewBox="0 0 24 24"><path d="M2 12 22 3l-4 18-6-5-3 4v-6z"/></svg></div></div>`;
const A_ = (A, n, d = [540, 960]) => (A && A[n]) || d;

export const QUADROS = [
  { id: 'q01', de: 0, ate: 2.6, fala: 'Por que um drone pulveriza de cima da planta',
    orig: 'Drone ilustrado em 2D, de frente e parado, sobre uma colina desenhada; a pergunta só aparece escrita na legenda.',
    novo: 'Drone 3D detalhado pulverizando um cafezal de verdade: folhas com frente e verso, frutos vermelhos, sombra suave. Câmera baixa que sobe devagar.',
    motion: 'LETTERING da pergunta já no quadro 0, em pedaços. Sem legenda enquanto o lettering está na tela.', trans: 'Abertura, sem som',
    ui: () => `${veu(760)}${letra('<p class="serif">por que um drone</p><p class="peso" style="font-size:112px"><span class="am">PULVERIZA</span><br>DE CIMA?</p>', 286)}` },

  { id: 'q02', de: 2.6, ate: 5.8, fala: 'e mesmo assim o produto chega até as folhas de baixo?',
    orig: 'Arbusto cônico em 2D; as “folhas de baixo” só existem na frase, nada mostra o que fica embaixo.',
    novo: 'NOVO — raio-X: uma fatia fina do pé de café, cortada ao meio, sobre solo em camadas. As gotas descem do drone e param no topo; embaixo, um “?”.',
    motion: 'Legenda que acende. Etiqueta “folhas de cima” e ponto de dúvida em “folhas de baixo”. Etiqueta RAIO-X.', trans: 'Corte seco',
    ui: (A) => `${trilho(1)}${veu(520)}${pilula(790, 640, 'folhas de cima', '', A_(A, 'topo'))}${duvida(A_(A, 'baixo')[0] + 180, A_(A, 'baixo')[1] - 80, '#ff3045')}${legenda('até as <b class="am">folhas de baixo?</b>', 1345)}${tag('RAIO-X · CORTE DA PLANTA', 1440)}` },

  { id: 'q03', de: 6.1, ate: 8.5, fala: 'Se você soltasse essas gotas sozinhas,',
    orig: 'Gotas brancas pequenas flutuando sobre fundo azul, sem drone e sem contexto.',
    novo: 'NOVO — experimento: as hélices desligam e as gotas viram esferas de vidro que boiam e descem devagar, soltas, em câmera lenta.',
    motion: 'Legenda com “sozinhas” em amarelo. Etiqueta vermelha “hélices desligadas” e selo EXPERIMENTO · SEM FLUXO DE AR.', trans: 'Zoom in + swoosh',
    ui: (A) => `${trilho(1)}${veu(500)}${pilula(300, 520, 'hélices desligadas', 'verm')}${legenda('essas gotas <b class="am">sozinhas</b>', 1345)}${tag('EXPERIMENTO · SEM FLUXO DE AR', 1440)}` },

  { id: 'q04', de: 8.5, ate: 9.6, fala: 'ficariam nas folhas de cima',
    orig: 'Os pontos pousam e formam uma mancha brilhante no topo da copa; não há comparação com a base.',
    novo: 'Mesmo raio-X em MAPA DE COBERTURA: o topo acende em verde, o meio e a base ficam vermelhos. Gotas pousadas sobre as folhas de cima.',
    motion: 'Legenda. Etiqueta verde “recebeu” no topo, vermelha “não chegou” embaixo e selo MAPA DE COBERTURA.', trans: 'Contínuo (a mesma fatia muda de cor)',
    ui: (A) => `${trilho(1)}${veu(500)}${pilula(760, 880, 'recebeu', 'verde', A_(A, 'topo'))}${pilula(700, 1260, 'não chegou', 'verm', A_(A, 'baixo'))}${legenda('<b class="am">folhas de cima</b>', 1345)}${tag('MAPA DE COBERTURA', 1440)}` },

  { id: 'q05', de: 9.6, ate: 11.5, fala: 'ou seriam levadas pelo vento.',
    orig: 'Setas finas de vento e a gota some; não se vê para onde ela vai.',
    novo: 'Rajada de vento com fitas de ar atravessando o quadro: as gotas, sem corrente própria, saem em diagonal e deixam o alvo.',
    motion: 'Legenda com “vento” em amarelo. Etiqueta “fora do alvo” na nuvem que escapa.', trans: 'Corte seco',
    ui: () => `${trilho(1)}${veu(520)}${pilula(800, 760, 'fora do alvo', 'verm')}${legenda('levadas pelo <b class="am">vento</b>', 1345)}` },

  { id: 'q06', de: 11.7, ate: 13.0, fala: 'O segredo não está no tanque,',
    orig: 'Close do drone 2D com o tanque piscando em branco.',
    novo: 'Close do tanque real do drone com a calda; o líquido pisca em vermelho e um ✕ aparece sobre ele. Fundo desfocado.',
    motion: 'LETTERING “o segredo NÃO ESTÁ NO TANQUE” + ✕ vermelho. Sem legenda.', trans: 'Flash + shutter',
    ui: (A) => `${veu(760)}${letra('<p class="serif">o segredo</p><p class="peso" style="font-size:100px">NÃO ESTÁ<br>NO <span class="am">TANQUE</span></p>', 286)}${pilula(...A_(A, 'tanque'), '✕', 'verm')}` },

  { id: 'q07', de: 13.0, ate: 14.9, fala: 'está nas hélices.',
    orig: 'Drone de frente com as hélices em disco e a palavra “hélices”; o ar não aparece.',
    novo: 'Câmera baixa sobe até as hélices girando, com o disco desfocado; um jato de ar azul começa a descer de cada hélice.',
    motion: 'LETTERING “está nas HÉLICES”. Etiqueta “hélice” e anéis azuis em volta das hélices (sem som).', trans: 'Corte seco',
    ui: (A) => `${veu(760)}${letra('<p class="serif">está nas</p><p class="peso" style="font-size:156px"><span class="am">HÉLICES</span></p>', 286)}${pilula(...A_(A, 'helice', [800, 900]).map((v, i) => (i ? v + 260 : Math.min(v, 760))), 'hélice', 'gps', A_(A, 'helice', [800, 900]))}` },

  { id: 'q08', de: 14.96, ate: 17.2, fala: 'Para sustentar um drone carregado,',
    orig: 'Hélices e linhas brancas verticais; o peso da carga e a força para cima não aparecem.',
    novo: 'NOVO — diagrama de forças em 3D sobre fundo de estúdio: seta vermelha para baixo (peso da carga) e setas azuis para cima, uma em cada hélice.',
    motion: 'Legenda. Etiquetas “peso da carga” e “empuxo das hélices” presas às setas. Capítulo 2 · Ar.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${pilula(...A_(A, 'peso').map((v, i) => (i ? v : 260)), 'peso da carga', 'verm', A_(A, 'peso'))}${pilula(...A_(A, 'empuxo').map((v, i) => (i ? v + 160 : 300)), 'empuxo das hélices', 'gps', A_(A, 'empuxo'))}${legenda('sustentar um <b class="am">drone carregado</b>', 1345)}` },

  { id: 'q09', de: 17.2, ate: 19.9, fala: 'as hélices empurram uma enorme quantidade de ar pra baixo.',
    orig: 'Linhas brancas finas descendo; não dá para sentir quantidade nem velocidade.',
    novo: 'NOVO — o ar ganha corpo: um cone azul volumétrico, com fios de corrente descendo rápido, sai das hélices e atravessa a copa. Folhas já balançam dentro dele.',
    motion: 'Legenda com “ar” em amarelo. Etiqueta “fluxo de ar” presa ao cone.', trans: 'Push + camera_motion',
    ui: (A) => `${trilho(2)}${pilula(840, 760, 'fluxo de ar', 'gps', A_(A, 'ar', [828, 908]))}${legenda('empurram <b class="am">ar</b> pra baixo', 1345)}` },

  { id: 'q10', de: 19.9, ate: 23.4, fala: 'Esse fluxo funciona como um ventilador gigante apontado pra planta.',
    orig: 'Ventilador de coluna 2D ao lado da planta, parado; só a comparação, sem ligação com o drone.',
    novo: 'NOVO — metamorfose: o drone se desmonta num ventilador de coluna gigante, com grade e pás girando, apontado para a planta; o mesmo cone de ar continua por baixo e as folhas balançam.',
    motion: 'LETTERING “funciona como um VENTILADOR GIGANTE”. Sem legenda.', trans: 'Contínuo (o drone vira ventilador)',
    ui: () => `${veu(780)}${letra('<p class="serif">funciona como um</p><p class="peso" style="font-size:112px">VENTILADOR<br><span class="am">GIGANTE</span></p>', 286)}` },

  { id: 'q11', de: 23.5, ate: 26.0, fala: 'E as gotas viajam dentro desse fluxo de ar.',
    orig: 'Gotas pequenas caindo soltas entre as linhas; não fica claro que viajam com o ar.',
    novo: 'As gotas aparecem DENTRO do cone azul, como passageiros numa esteira de ar. Um anel branco acompanha uma gota e ela atravessa o cone até a copa.',
    motion: 'Legenda com “dentro” em amarelo. Anel seguindo uma gota e etiqueta “uma gota”.', trans: 'Corte seco',
    ui: (A) => `${trilho(2)}${veu(520)}${pilula(780, 760, 'uma gota', '', A_(A, 'gota', [614, 998]))}${legenda('as gotas viajam <b class="am">dentro</b>', 1345)}` },

  { id: 'q12', de: 26.1, ate: 29.5, fala: 'Elas não caem sozinhas, são conduzidas pelo próprio ar.',
    orig: 'Gotas descem em câmera lenta; nunca há o “antes” sem ar para comparar.',
    novo: 'NOVO — tela dividida: em cima, sem ar, as gotas boiam; embaixo, com ar, são empurradas em linha reta até a copa. A mesma altura e as mesmas gotas.',
    motion: 'Etiquetas “SEM AR · cai sozinha” (vermelho) e “COM AR · conduzida” (verde). Legenda embaixo.', trans: 'Slide left + whoosh (a tela divide)',
    ui: () => `${pilula(330, 330, 'SEM AR · cai sozinha', 'verm')}${pilula(330, 1010, 'COM AR · conduzida', 'verde')}${legenda('são <b class="am">conduzidas</b> pelo ar', 1420)}` },

  { id: 'q13', de: 29.5, ate: 31.9, fala: 'Quando esse fluxo atinge a planta,',
    orig: 'Colunas brancas batem na copa e um anel 2D aparece no topo; as folhas não reagem.',
    novo: 'Câmera baixa na altura da copa: o jato bate no topo, anéis de impacto se abrem e as folhas se dobram para fora, balançando.',
    motion: 'Legenda com “atinge” em amarelo. Etiqueta “impacto” no anel.', trans: 'Contínuo, sem som',
    ui: () => `${trilho(3)}${veu(480)}${pilula(780, 900, 'impacto', 'gps', [560, 1000])}${legenda('o fluxo <b class="am">atinge</b> a planta', 1345)}` },

  { id: 'q14', de: 31.9, ate: 35.2, fala: 'ele penetra entre os galhos e abre caminho para dentro da vegetação.',
    orig: 'A imagem sobe pela copa com riscas brancas; sem corte, não dá para ver o caminho nem a profundidade.',
    novo: 'NOVO — mergulho no raio-X: um fio de ar azul desce entre os galhos, desvia das folhas e chega ao fundo. As gotas seguem o mesmo caminho.',
    motion: 'Medidor de profundidade (topo · meio · base) que vai acendendo. Etiquetas “entra” e “chega ao fundo”.', trans: 'Zoom in + swoosh (mergulho no corte)',
    ui: (A) => `${trilho(3)}${camadas(100, 520, [1, 1, 1])}${pilula(780, 900, 'entra', 'gps', A_(A, 'entra'))}${pilula(690, 1260, 'chega ao fundo', 'verde', A_(A, 'fundo'))}${legenda('abre <b class="am">caminho</b> para dentro', 1340)}` },

  { id: 'q15', de: 35.3, ate: 37.6, fala: 'As folhas se movimentam como as páginas de um livro,',
    orig: 'Close de um galho com pontinhos brilhantes; as folhas quase não se mexem.',
    novo: 'NOVO — macro de um galho com folhas grandes que sobem e descem; ao lado, um livro 3D folheia em sincronia com elas.',
    motion: 'Legenda com “livro” em amarelo. Etiqueta “páginas de um livro” ligada ao livro.', trans: 'Corte seco',
    ui: () => `${trilho(3)}${veu(480)}${pilula(560, 1180, 'páginas de um livro', 'am', [830, 1560])}${legenda('como as páginas de um <b class="am">livro</b>', 1345)}` },

  { id: 'q16', de: 37.6, ate: 40.7, fala: 'permitindo que atinjam também a parte de baixo delas.',
    orig: 'Uma folha vira e mostra o verso mais claro, mas sem gotas visíveis embaixo.',
    novo: 'A folha se levanta e a câmera, por baixo, mostra o verso (verde-claro) recebendo gotas brilhantes. Face de cima e verso aparecem marcadas.',
    motion: 'Legenda com “baixo” em amarelo. Etiquetas “face de cima” e “verso ✓”.', trans: 'Corte seco',
    ui: (A) => `${trilho(3)}${veu(480)}${pilula(300, 640, 'face de cima', '')}${pilula(780, 960, 'verso ✓', 'verde', A_(A, 'baixo', [540, 1100]))}${legenda('a parte de <b class="am">baixo</b>', 1345)}` },

  { id: 'q17', de: 40.7, ate: 43.3, fala: 'Por isso, a altura de voo faz diferença.',
    orig: 'Só o texto “a altura importa” com o drone pequeno lá em cima.',
    novo: 'Vista lateral aberta: o drone com uma cota 3D amarela, de dois lados, entre o drone e o topo da planta.',
    motion: 'LETTERING “a altura de voo FAZ DIFERENÇA”. Etiqueta “altura de voo” presa à cota. Capítulo 4 · Altura.', trans: 'Flash + shutter',
    ui: (A) => `${trilho(4)}${veu(560)}${letra('<p class="serif">a altura de voo</p><p class="peso" style="font-size:98px">FAZ <span class="am">DIFERENÇA</span></p>', 330)}${pilula(720, 790, 'altura de voo', 'am', A_(A, 'cota', [904, 830]))}` },

  { id: 'q18', de: 43.4, ate: 46.0, fala: 'Se o drone voar muito alto,',
    orig: 'Drone alto e pequeno, gotas em pó no ar; nada indica a altura.',
    novo: 'O drone sobe: a cota 3D se alonga e fica vermelha, o cone de ar se abre e perde brilho.',
    motion: 'Legenda com “muito alto” em amarelo. Etiqueta vermelha “muito alto”.', trans: 'Corte seco',
    ui: (A) => `${trilho(4)}${pilula(...A_(A, 'cota', [1098, 850]).map((v, i) => (i ? v + 200 : 760)), 'muito alto', 'verm', A_(A, 'cota', [1098, 850]))}${legenda('voar <b class="am">muito alto</b>', 1345)}` },

  { id: 'q19', de: 46.0, ate: 47.9, fala: 'o fluxo de ar chega mais fraco',
    orig: 'As gotas se espalham antes da copa; o enfraquecimento só é falado.',
    novo: 'NOVO — o cone enfraquece com a distância: fios mais raros e opacos, gotas que se perdem antes de chegar na planta. Medidor de força do ar caindo.',
    motion: 'Medidor “força do ar” descendo de cheio a quase vazio. Legenda.', trans: 'Contínuo, sem som',
    ui: () => `${trilho(4)}${medidor(300, 'força do ar', 24, '#ff3045')}${legenda('chega <b class="am">mais fraco</b>', 1345)}` },

  { id: 'q20', de: 47.9, ate: 50.2, fala: 'e o produto tende a ficar concentrado na parte superior da planta.',
    orig: 'Mancha brilhante só no topo da copa, sem o contraste com o voo baixo.',
    novo: 'NOVO — dois raios-X lado a lado: voo baixo, a planta toda coberta em verde; voo alto, só o topo verde e o resto vermelho.',
    motion: 'Etiquetas “VOO BAIXO ✓” e “VOO ALTO ✕”. Legenda com “parte superior” em amarelo.', trans: 'Contínuo (as duas fatias aparecem juntas)',
    ui: () => `${pilula(330, 330, 'VOO BAIXO ✓', 'verde')}${pilula(330, 1010, 'VOO ALTO ✕', 'verm')}${legenda('fica na <b class="am">parte superior</b>', 1420)}` },

  { id: 'q21', de: 50.2, ate: 53.8, fala: 'Ou seja, o drone não pulveriza simplesmente lançando o produto.',
    orig: 'Drone com tanque cheio e riscas verticais; a ideia de “lançar” só é falada.',
    novo: 'NOVO — o jeito errado: as gotas saem espalhadas em arcos, sem corrente de ar, e se perdem pelos lados. Um ✕ vermelho marca a ideia.',
    motion: 'Legenda com “lançando” em amarelo. Etiqueta vermelha “✕ só lançar”.', trans: 'Comic Book + paper_bag',
    ui: (A) => `${trilho(5)}${veu(500)}${pilula(720, 780, '✕ só lançar', 'verm')}${legenda('não é só <b class="am">lançando</b> o produto', 1345)}` },

  { id: 'q22', de: 53.9, ate: 56.0, fala: 'Ele pulveriza gerando um fluxo de ar',
    orig: 'Riscos verticais e gotas no meio da copa; o fluxo não é destacado.',
    novo: 'Plano herói em órbita lenta: drone, cone de ar com fios de corrente, gotas dentro e folhas balançando, tudo no mesmo quadro.',
    motion: 'Legenda com “fluxo de ar” em amarelo. Etiqueta “fluxo de ar” presa ao cone.', trans: 'Corte seco',
    ui: (A) => `${trilho(5)}${veu(480)}${pilula(800, 760, 'fluxo de ar', 'gps', A_(A, 'fluxo', [870, 940]))}${legenda('gerando um <b class="am">fluxo de ar</b>', 1345)}` },

  { id: 'q23', de: 56.0, ate: 58.1, fala: 'que transporta o produto até a vegetação.',
    orig: 'Copa verde com brilho; não há leitura de cobertura por camadas.',
    novo: 'NOVO — miniatura do raio-X no canto, agora toda verde, em sincronia com o voo: o produto chegou do topo à base.',
    motion: 'Miniatura do raio-X com a etiqueta verde “corte da planta ✓”. Legenda com “transporta” em amarelo.', trans: 'Corte seco',
    ui: () => `${trilho(5)}${veu(480)}${pilula(285, 890, 'corte da planta ✓', 'verde')}${legenda('<b class="am">transporta</b> o produto', 1345)}` },

  { id: 'q24', de: 58.1, ate: 61.0, fala: 'Um trator autopropelido precisaria gastar toneladas de água',
    orig: 'Não existe no original: essa frase só está na sua narração.',
    novo: 'NOVO — pulverizador autopropelido 3D passando no cafezal, com tanque enorme cheio e a barra de bicos jogando calda. Nenhum número na tela.',
    motion: 'Legenda com “autopropelido” em amarelo. Etiqueta “tanque grande” presa ao tanque.', trans: 'Slide left + whoosh',
    ui: (A) => `${trilho(5)}${veu(480)}${pilula(...A_(A, 'tanque', [290, 628]).map((v, i) => (i ? v + 260 : Math.max(380, v))), 'tanque grande', 'verm', A_(A, 'tanque', [290, 628]))}${legenda('trator <b class="am">autopropelido</b>', 1345)}` },

  { id: 'q25', de: 61.0, ate: 63.7, fala: 'para conseguir uma cobertura semelhante.',
    orig: 'Não existe no original.',
    novo: 'NOVO — o drone entra ao lado do autopropelido, na mesma escala: o tanque do drone é pequeno perto do tanque dele, e os dois cobrem a planta.',
    motion: 'Etiquetas “tanque do trator” (vermelho) e “tanque do drone” (verde). Legenda com “semelhante” em amarelo.', trans: 'Contínuo, sem som',
    ui: (A) => `${trilho(5)}${veu(480)}${pilula(...A_(A, 'tanqueG', [247, 885]).map((v, i) => (i ? v - 170 : Math.max(330, v))), 'tanque do trator', 'verm', A_(A, 'tanqueG', [247, 885]))}${pilula(690, 1170, 'tanque do drone', 'verde', A_(A, 'tanqueP', [794, 979]))}${legenda('cobertura <b class="am">semelhante</b>', 1345)}` },

  { id: 'q26', de: 63.8, ate: 69.2, fala: 'Envie este vídeo para aquele amigo que está pensando em comprar um drone agrícola.',
    orig: 'Drone grande de frente e, em seguida, o cartão da marca parado por cerca de 6 s; o convite fica só em texto pequeno.',
    novo: 'O drone segue voando sobre o cafezal ao entardecer; o fundo desfoca e sobe o convite. Segura 2 s no fim, sem logo.',
    motion: 'LETTERING do convite em dois pedaços. Um avião de papel leva o vídeo ao “amigo”. Sem legenda.', trans: 'Blur + elemento + whoosh',
    ui: () => `<div class="desfoque"></div>${letra('<p class="serif">envie este vídeo para aquele</p><p class="peso" style="font-size:112px"><span class="am">AMIGO</span></p><p class="serif" style="margin-top:20px">que pensa em comprar um</p><p class="peso" style="font-size:92px">DRONE AGRÍCOLA</p>', 300)}${envio(1130)}` },
];
