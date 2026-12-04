# Estilo de edição — guia mestre

> Leia este arquivo antes de planejar ou editar qualquer vídeo. Ele foi montado a partir dos 14 vídeos de `estilo/Vídeos de referencia motion design/` (catálogo detalhado em [`REFERENCIAS.md`](REFERENCIAS.md)). As peças prontas que aplicam este guia estão em `ferramentas/kit-hyperframes/` (`estilo.css` = tokens e peças; `estilo.js` = movimentos). Amostras aprovadas/para aprovação: `final/amostras/`.
>
> **Estado:** versão 2 (18/11/2026) — incorpora o estilo de edição de João (seção 0) e as correções dele sobre a 1ª edição do IMG_1867 (seção 0.2). **As seções 0 e 0.2 têm prioridade sobre o resto do guia.** O motion design das referências é uma camada a mais sobre a base dele, não um substituto.

## 0. Base de edição de João (regras dele)

- **Quebra de padrão a cada ~2,5 s.** O vídeo não pode seguir o mesmo padrão do início ao fim.
- **Cortes:** momentos em silêncio · erros na fala · vícios e preenchimentos ("ééé…", "hmm…") · falas do diretor de gravação (pista: volume mais baixo que o do apresentador; confirmar pelo conteúdo).
- **Transições:** **corte seco na maior parte do tempo.** Transições só em momentos certos, sempre nestas combinações:

  | Transição | Som (`estilo/sfx/`) |
  |---|---|
  | Slide left | `whoosh` |
  | Zoom in | `swoosh` |
  | Flash | `shutter` |
  | Push | `camera_motion` |
  | Comic Book | `paper_bag` |

- **Movimentos de câmera** (um por take, escolhido de propósito): câmera estática bruta (padrão) · auto reframe (fechado seguindo o rosto) · zoom in lento ao longo de todo o take · zoom out lento ao longo de todo o take · close leve no rosto.
- **Tipografia cinética:** as falas mais importantes, marcantes ou interessantes surgem na tela sincronizadas à fala, com animações de entrada e variações de fonte, cor, efeito e tamanho — um lettering. É diferente da legenda.
- **B-roll:** a voz continua e um vídeo ilustra/mostra/explica/referencia o que é dito; zoom in/out opcional.
- **Tela dividida:** dividida ao meio — apresentador embaixo, em cima vídeo, animação, imagem ou 3D que ilustra a fala.
- **Blur com elemento gráfico:** quando a fala cita um objeto, pessoa ou coisa material, o fundo recebe blur e o item entra com **slide up + `whoosh`**.

### 0.2 Correções de João (1ª edição do IMG_1867) — não repetir

1. **Cor:** a edição saiu esbranquiçada e estourada. Causas encontradas: (a) conversão HDR→SDR errada (npl 165 + exposição −1,45 + `desat=0.8`, que tirava a cor); (b) `corte.mp4` sem etiqueta de cor → o Chrome do render clareou +9% e tirou 27% da saturação. Correção no `cortar.py`: HLG com branco de referência 203 nits + mobius sem dessaturar, e etiquetas BT.709 gravadas no H.264. **Sempre medir** (YAVG/SATAVG) bruto convertido × render final no mesmo quadro.
2. **SFX demais.** Som só nas transições da tabela acima e no "blur com elemento gráfico" (whoosh). **Animações de texto, números, ícones e listas não levam som.** Referência: ~1 efeito a cada 5–8 s, nunca em toda entrada.
3. **Tipografia cinética ≠ legenda, nunca as duas ao mesmo tempo.** No trecho em que há tipografia cinética, a legenda some — e a legenda nunca repete o que o lettering está mostrando.
4. **Tipografia cinética em frase inteira.** Ela cobre a frase toda que foi escolhida, partida em pedaços que se sucedem (um sai enquanto o próximo entra), não só palavras soltas. Ex.: "Você que é produtor / no DF / vai plantar / pelo menos / 50 hectares / nessa safra".
5. **Cortes rentes à fala.** Nenhum silêncio além de respiros naturais: ~0,05 s antes da primeira sílaba, ~0,05–0,10 s depois da última, pausas internas reduzidas a ~0,12 s. Medir com `silencedetect` (−34 dB, 0,14 s) dentro de cada take — não só entre takes.
6. **Legenda com sombra forte** para leitura (sombra escura e próxima + halo).
7. **Nada de câmera "tremendo".** O `zoompan` do FFmpeg arredonda posição para pixel inteiro e trepida — não usar. Câmera estática por padrão; zoom lento só em momentos escolhidos (no `cortar.py`, `z0≠z1` faz zoom suave por reamostragem).
8. **A voz do videomaker NUNCA entra no vídeo** (correção de João, BQKL7222, 20/11/2026). Nas gravações o videomaker dita o roteiro frase a frase e o apresentador repete — as duas falas têm o MESMO texto, então o conteúdo não basta para separar. Critério: **volume**. O apresentador usa microfone de lapela e é SEMPRE a voz mais alta (≈ −8 a −15 dBFS); o videomaker é captado de longe e sai bem mais baixo (≈ −30 a −45 dBFS). Rode `python ferramentas/vozes.py bruto/<V> --palavras <palavras_bruto.json>` para rotular cada frase/palavra e, antes de cortar, `--checar trabalho/plano_<V>.json` — nenhum trecho mantido pode ter palavra marcada como VIDEOMAKER. Na dúvida entre duas tomadas iguais, a mais alta é a do apresentador. Também corte TODA fala do videomaker (direção, 'tá', 'aponta para ele', 'não precisa dessa parte').
9. **Storyboard aprovado = contrato** (correção de João, rota do drone, 01/12/2026). No vídeo "Como o drone sabe por onde passar", o selo "animação ilustrativa" estava nos quadros 8 e 9 do storyboard aprovado e ficou fora do vídeo (escondido com `display:none` num ajuste de posição), percebido só depois do render final; textos de etiquetas e uma transição também mudaram sem aviso. Regra para os próximos:
   - Antes do render final, conferir **quadro a quadro** contra o storyboard: cada texto, etiqueta, selo, gráfico, transição e efeito sonoro presente, com o mesmo texto, visível num snapshot dentro do tempo do quadro. Montar a lista a partir do arquivo de dados do storyboard, não de memória.
   - **Nunca esconder ou apagar** um elemento aprovado para resolver sobreposição, tempo curto ou aviso do `hyperframes check`: mover, redimensionar ou antecipar a entrada.
   - Se algo precisar mudar mesmo assim, **avisar João antes do render final**, com o motivo.

10. **Cor do selfie interno em HLG estourou com `npl=203`** (correção de João, IMG_2382, 03/12/2026): em ambiente interno claro, a conversão padrão do `cortar.py` deixou parede quase branca e pele rosada (YAVG 156). João escolheu a conversão **B: `zscale=t=linear:npl=1000` + mobius 0,3 `desat=0`** (YAVG 117, parede cinza-bege, pele neutra). Para vídeos gravados em ambiente interno/selfie, comparar quadros A (203) × B (1000) × C (hable) antes de cortar e **não aplicar nenhuma correção de cor além da conversão**. O `cortar.py` usa 203 por padrão (bom para drone/céu aberto). Para comparar, rode `cortar.py <plano> --amostra-npl <seg>`, que gera A, B e C em `trabalho/conferencia/`. Para cortar com a B, use `--npl 1000` ou `"npl": 1000` no plano.

11. **Cabeça inteira na tela dividida** (João, IMG_2382, 03/12/2026): no cartão do apresentador o cabelo estava cortado. Regra: o cartão mostra a **cabeça inteira** (cabelo e queixo dentro do cartão) e a legenda fica abaixo do queixo. Geometria que funcionou (selfie 1080×1920, olhos ≈ (580,800), cabelo y≈360, queixo y≈1090): cartão `inset(800px 100px 50px 100px)` (x 100–980, y 800–1870), escala 0,83, olhos em y=1180 do quadro; painel acima em y 268–768; legenda y=1425. Conferir por snapshot em todos os trechos de tela dividida antes de renderizar.
12. **Tipografia cinética centralizada e menor** (João, 03/12/2026): blocos de letreiro sempre **centralizados em x=540** (`.blk { left:0; width:1080px }`, texto centralizado). Para não invadir a safe zone, **reduzir o tamanho da fonte**, nunca deslocar o bloco: nenhuma linha acima de ~690 px de largura abaixo de y 860 (medir com Chrome/puppeteer, não a olho).
13. **Menos SFX** (João, 03/12/2026): no máximo ~1 SFX a cada 12 s (vídeo de 54 s → 4). Só nas transições mais marcantes (blur+elemento, flash, zoom in, push); cortes secos e slide ficam sem som.

## 1. A ideia em uma frase

Vídeo vertical em que **cada frase falada vira uma imagem**: a fala manda no corte, e a tela muda de forma significativa a cada 1–3 s com tipografia de contraste, objetos/ícones e mini-interfaces que explicam a ideia — nunca enfeite solto.

## 2. Dois formatos (escolha um por vídeo, ou alterne por trecho)

| | **A · Motion puro** | **B · Apresentador + painel** |
|---|---|---|
| O que é | Só gráficos e tipografia cinética sobre a narração | A pessoa falando para a câmera, com painel gráfico e legenda palavra a palavra |
| Quando | Narração em off, explicações abstratas, aberturas | Vídeos gravados por João (padrão para conteúdo próprio) |
| Refs | 2726, 2731, 2734, 2751, 2759, 2767, 2773, 2785, 2793 | **4791, 2520, 7048** (centrais), 2779, 2789 |
| Amostra | Take 1 (claro), Take 2 (noite) | Take 3 |

No formato B, os trechos de motion puro (A) entram como **inserts** de 1–3 s em tela cheia para quebrar o padrão (como 2789 e 2779 fazem).

## 3. Ritmo

- **Mudança visual significativa a cada ~1–3 s** (nas refs de motion, o quadro muda a cada ~1,1 s; nas de apresentador, o painel troca a cada 2–4 s e a legenda a cada 0,4–1 s). Mudança = entra/sai elemento, troca de composição, punch-in, troca de layout. Não é efeito aleatório: toda mudança acompanha uma palavra.
- **Sincronia por palavra:** os elementos entram *na sílaba tônica* da palavra que representam (tempo vindo de `ferramentas/palavras.py`). Antecipar 0,03–0,10 s parece mais natural que atrasar.
- **Respiro:** depois de uma sequência densa, segure 0,8–1,5 s numa composição simples. Último texto do vídeo fica ≥ 2 s.
- **Quadro 0 nunca vazio:** o primeiro quadro é a miniatura — rosto, título ou palavra-gancho já na tela.
- **Cortes rentes:** nenhum silêncio além de respiros naturais (regras em 0.2 §5); retomadas, vícios e falas do diretor saem.
- **Quebra de padrão ~2,5 s** (regra de João): alterne câmera (aberto/médio/close), layout (tela cheia/dividida/B-roll), modo de texto (tipografia cinética ↔ legenda).

## 4. Composição 9:16 (1080×1920)

- **Safe zone do Instagram Reels (regra de João, 24/11/2026 — vale a partir do 1124; imagem em [`safe-zone-instagram-reels.png`](safe-zone-instagram-reels.png)).** Todo texto, gráfico, legenda e o rosto do apresentador ficam dentro de:

  | Faixa | y | x | Fica fora por causa de |
  |---|---|---|---|
  | Alta | 250 → 860 | 70 → 1025 | topo 250 px: "Reels" e câmera; direita 55 px |
  | Baixa | 860 → 1500 | 70 → 887 | direita 193 px: curtir/comentar/enviar/áudio |
  | — | > 1500 | — | 420 px de baixo: @perfil, legenda do post, música |

  - Elemento centralizado na faixa baixa tem eixo em **x = 478** (não 540). Legenda fica na faixa baixa: caixa x 70–887.
  - Fora da safe zone só entra o que pode ser coberto sem perda: fundo, vídeo (corpo, cenário), brilhos, grade.
  - Conferência: sobrepor `safe-zone-instagram-reels.png` aos snapshots (ou o retângulo `.safe-guia` do kit) antes do render.
- **Safe zone do TikTok (regra de João, 27/11/2026 — vale para vídeos de TikTok / TikTok Shop, no lugar da do Reels; imagem em [`safe-zone-tiktok.png`](safe-zone-tiktok.png), desenhada em 540×960).** Headlines, textos e gráficos ficam dentro de (valores já em 1080×1920):

  | Faixa | y | x | Fica fora por causa de |
  |---|---|---|---|
  | Alta | 252 → 360 | 120 → 960 | topo 252 px: "Following / For You" |
  | Baixa | 360 → 1280 | 120 → 840 | direita 240 px: perfil/curtir/comentar/enviar |
  | — | > 1280 | — | 640 px de baixo: card do produto, botão, menu |

  - Headline no topo centralizada em x = 540: a linha que desce de y 360 tem no máximo 600 px de largura (x 240–840); a linha de cima pode ir até 840 px.
  - Conferência: desenhar o contorno da safe zone sobre quadros do vídeo inteiro antes do render.
- **Uma ideia dominante por tela**, centralizada no eixo vertical; peso visual entre 25% e 70% da altura (evite tudo grudado no topo).
- **Formato B — tela dividida (padrão das refs 4791/2520), ajustada à safe zone:**
  - Painel gráfico: conteúdo em y 250–840, x 70–1025 (título do passo em y≈270–380).
  - Cartão da câmera: x 44, y 880, 992×990, cantos 40 px; **rosto na metade de cima do cartão (y ≈ 950–1300)** — o que passa de 1500 é corpo/cenário.
  - Legenda: em tela cheia y≈1250–1400; na tela dividida, sobre o cartão em y≈1380; sempre na caixa x 70–887.
  - Transição tela cheia ↔ cartão: 0,45–0,55 s `power4.inOut` (o vídeo encolhe para o cartão), no início de um novo assunto.
  - Variante 50/50 sem cantos (ref 7048) para listas de passos com fundo papel.
- **Profundidade:** sombra suave nos cartões, brilho radial colorido no escuro, grade sutil no fundo (72 px, opacidade 4–7%).

## 5. Visuais (paletas) — `body class="look-…"`

| Look | Fundo | Texto | Acento | Uso | Refs |
|---|---|---|---|---|---|
| `claro` | #ECEBE8 + grade | #151515 / #66666B | roxo #6B1FE0 | explicação leve, listas, dados | 2726, 2785, 2767 |
| `noite` | #07070A + brilho radial | #F4F4F6 | **por significado**: verde #2BE36A (bom/ganho), vermelho #FF2E3A (ruim/perda), violeta #8B3DFF (neutro) | contraste antes/depois, impacto | 2751, 2759, 2779, 2789 |
| `estudio` | #0D0D0F | #F2F2F2 | laranja #FF5A1F (rótulos "Passo N") | formato B padrão | 4791, 2520 |
| `papel` | #EBE4D6 quadriculado | #1C1A17 | terracota #D8542C | tutoriais passo a passo | 7048 |

Regras: um look por vídeo (pode trocar só em virada narrativa, como claro → escuro em 2767). Cor de acento **significa algo** — não pinte por pintar. Amarelo #FFC21A só para a palavra mais importante da legenda. Contraste mínimo 3:1 (o `hyperframes check` mede).

## 6. Tipografia

Fontes embutidas na HyperFrames (renderizam sem instalar nada):

| Papel | Fonte | Exemplo das refs |
|---|---|---|
| Informação, títulos de passo, legendas | **Inter** 600–800 | 4791, 2520 |
| Contraste editorial (palavra suave) | **Playfair Display itálico** 400/700 | "*research shows* that", "*Visual* metaphors" (2726, 2785) |
| Palavra-impacto | **Archivo Black** | "BRANDING", "HARMFULL" (2759) |
| Número enorme / manchete condensada | **League Gothic** | "Problem Solving" (2726), "37million+" (2734) |
| HUD, rótulos técnicos, contadores | **Space Mono** | 2779, timeline do Take 2 |

- **Mistura assinatura:** palavra comum em serifa itálica + palavra-chave em sans pesada, com tamanhos bem diferentes (ex.: *editar* / **UM VÍDEO** / *inteiro*).
- **Tamanhos (px a 1080 de largura):** número 240–420 · impacto 150–210 · título 88–104 · apoio 72 · legenda 66 · rótulo 34 · nota mínima 26.
- Máximo ~5 palavras por linha de destaque; corte palavras, não diminua a fonte.
- **Legenda (formato B):** Inter 800, 66 px, 2–3 palavras por grupo; palavra ainda não dita em branco 40%, palavra dita em branco 100% (efeito "acender", refs 4791/2520); **sombra forte** (escura e próxima + halo — exigência de João); destaque amarelo em 1 palavra-chave por frase, no máximo.
- **Tipografia cinética (lettering):** frase inteira em pedaços sequenciais (`Estilo.frase`), cada pedaço com tamanho/fonte/cor próprios; a palavra-chave do pedaço ganha Archivo Black/League Gothic e cor de acento. **Enquanto ela está na tela, a legenda fica escondida.**

## 7. Movimento (implementado em `estilo.js`)

| Movimento | Função | Duração / curva | Quando |
|---|---|---|---|
| Desfoque → nítido | `Estilo.blurIn` | 0,3–0,4 s `power3.out`, blur 18 px, sobe 28 px | palavras soltas, rótulos (padrão) |
| Sobe da máscara | `Estilo.slideUp` | 0,5 s `expo.out`, stagger 0,06–0,12 | títulos, manchetes |
| Estouro | `Estilo.popIn` | 0,45 s `back.out(2.2)` | ícones, pílulas, check, números curtos |
| Desliza | `Estilo.slideIn` | 0,55 s `power4.out` | cartões, listas, painéis |
| Letra a letra | `Estilo.letras` | 0,035 s por letra | palavra-conceito ("conversando", "Really important") |
| Contador | `Estilo.conta` | 0,45–0,9 s `power2.out` | números falados |
| Traço | `Estilo.traca` | 0,7–0,9 s `power2.inOut` | gráficos de linha, rotas, check, sublinhado |
| Barras | `Estilo.barras` | 0,6 s `back.out(1.4)` | comparações, progressão |
| Punch-in | `Estilo.punch` | 0,18 s, 1,10–1,14× | ênfase no rosto (formato B) |
| Zoom lento | `Estilo.zoomLento` | trecho inteiro, 1 → 1,03–1,06 | só em momentos escolhidos (nunca como padrão) |
| Frase em pedaços | `Estilo.frase` | cada pedaço entra na 1ª palavra e sai quando o próximo entra | tipografia cinética de frase inteira |
| Blur + elemento | (cena) | fundo blur 18 px em 0,3 s; item slide up 0,5 s + `whoosh` | fala cita objeto/coisa material |
| Saída | `Estilo.sai` | 0,22 s `power2.in` com blur | antes de trocar o conteúdo |

- Tudo entra por um motivo e **sai** antes do próximo assunto (refs nunca acumulam lixo na tela).
- Objetos flutuam/respiram de leve (`flutua`) enquanto estão parados.
- Evite: transições de pacote genéricas, giros 3D gratuitos, tremidas constantes.

## 8. Transições e som

Corte seco é o padrão. Transições especiais somente em virada de assunto, sempre com o som do par definido por João (seção 0). **Som só em transição e em "blur com elemento"** — a tabela abaixo é o catálogo de sons, não uma lista de onde usar (`estilo/sfx/`, gerados por `ferramentas/sfx.py`):

| Transição | Som | Volume sugerido |
|---|---|---|
| Slide lateral / cartão entrando | `whoosh` | 0,35–0,45 |
| Zoom / punch-in / troca rápida | `swoosh` | 0,30–0,40 |
| Flash branco (0,25 s) | `shutter` | 0,50–0,55 |
| Ícone/número/check estourando | `pop` | 0,35–0,45 |
| Item de lista / clique de cursor | `tick` | 0,35–0,50 |
| Palavra pesada / virada de contraste | `impact` | 0,30–0,40 |
| Tensão antes de revelar | `riser` | 0,20–0,25 |
| Push (empurrar câmera) | `camera_motion` | 0,35–0,45 |
| Comic Book | `paper_bag` | 0,40–0,50 |

- Efeito sonoro sempre **abaixo da voz** e sincronizado com o movimento (± 1 quadro).
- Trilha musical: **house music** de fundo (preferência de João, 18/11/2026), ~120–126 BPM, −18 a −22 dB abaixo da voz, com ducking quando ele fala. Gerada por `ferramentas/trilha.py` quando não houver faixa licenciada.
- Entrega: voz a −14 LUFS integrados, pico ≤ −1 dBTP (as refs medem entre −10 e −20 LUFS; −14 é o alvo das plataformas).

## 9. Vocabulário de cenas (o que desenhar para cada tipo de fala)

| A fala é… | Cena | Refs |
|---|---|---|
| Pergunta / gancho | pílula "Você sabia?" ou palavra gigante no quadro 0 | 2726, 2759 |
| Número / dado | número enorme com contador + rótulo serifado; brilho no número | 2726, 2734, 2520 |
| Lista / passos | itens em caixas tracejadas entrando a cada palavra; "Passo N" laranja + título | 2726, 4791, 7048 |
| Antes × depois / problema × solução | mesma composição, cor troca (vermelho → verde), flash entre os dois | 2759, 2767 |
| Crescimento / evolução | curva ou barras sendo desenhadas, ponto na ponta; marcar "ilustrativo" se não for dado real | 2726, 2759, 2785 |
| Processo digital | mini-interface: chat, timeline, janela, celular translúcido, cursor clicando | 2731, 2734, 4791, 2773 |
| Ideia abstrata | objeto-metáfora (lâmpada, alvo, quebra-cabeça, corrente, peça de xadrez) | 2726, 2785, 2789 |
| Chamada para ação | caixa de comentário com a palavra a comentar digitando | 4791, 2520 |
| Prova / notícia | recorte de matéria/print real, com fonte visível | 2731, 2773 |

**Não inventar dados.** Números só se forem ditos e verificáveis; gráfico ilustrativo leva a etiqueta "ilustrativo" (como 2520 faz com "conteúdo ilustrativo").

## 10. Fluxo de trabalho (resumo — detalhes nas skills)

1. `transcricao` → texto com tempos. 2. `plano-de-edicao` → `trabalho/plano.json` + aprovação de João.
3. Corte do bruto (FFmpeg) seguindo o plano aprovado.
4. `python ferramentas/palavras.py corte.mp4` → tempo de cada palavra.
5. `python ferramentas/novo_projeto.py trabalho/<video>/motion --video corte.mp4 --palavras …json --look estudio`.
6. Cenas em `compositions/` usando `estilo.css` + `estilo.js` (skill `edicao-no-estilo`).
7. `hyperframes check` → `hyperframes snapshot` (olhar os quadros) → `hyperframes render` → `python ferramentas/finalizar.py final/<video>.mp4 --no-lugar` (−14 LUFS + folha de conferência).

## 11. Checklist antes de entregar

- [ ] **Antes do render final:** todo elemento do storyboard aprovado aparece num snapshot no seu quadro, com o mesmo texto; mudanças avisadas a João antes (§0.2 item 9).
- [ ] Quadro 0 tem rosto/título; nada importante fora da safe zone do Reels (§4: y 250–1500; x 70–1025 até y 860, x 70–887 abaixo).
- [ ] Toda entrada de elemento coincide com sua palavra (± 0,1 s).
- [ ] Nenhum silêncio além de respiro; nenhum trecho com legenda **e** tipografia cinética juntas.
- [ ] Cor do render final igual à do bruto convertido (medir YAVG/SATAVG no mesmo quadro); nada esbranquiçado.
- [ ] SFX só em transições/blur+elemento; câmera sem trepidação.
- [ ] Nenhuma tela parada > 3 s sem mudança (exceto respiro intencional).
- [ ] Legenda não cobre o rosto e não disputa espaço com título.
- [ ] Contraste ≥ 3:1; texto ≥ 28 px.
- [ ] Dados verificados ou marcados "ilustrativo".
- [ ] SFX abaixo da voz; voz a −14 LUFS; sem cliques nos cortes.
- [ ] Último texto ≥ 2 s; vídeo termina sem tela preta.

## 12. Decisões de João

- **Sem logo no final** dos vídeos (18/11/2026).
- **Sem selo "animação ilustrativa"** (01/12/2026): não colocar em nenhum vídeo nem storyboard, mesmo que a referência tenha. A regra de não inventar dados (§9) continua valendo.
- **Convite final em duas versões** quando houver: "Comenta <palavra>" para orgânico e versão WhatsApp ("clique no botão e me chama no WhatsApp") para criativo de anúncio — mesmo corpo, só o fim muda; a versão WhatsApp é finalizada por João em outra ferramenta.
- Alegações de números da oferta: João confirma a base; manter o "até" quando dito.
- **Edição aprovada de referência (18/11/2026):** `final/IMG_1867_Comenta_DRONE_v2.mp4` (projeto `trabalho/IMG_1867/motion_v3/`). Na dúvida, imite as escolhas dela: câmera estática com um único zoom lento, 5 SFX só nas transições, lettering de frase inteira em pedaços nos trechos sem legenda, legenda com sombra forte nos demais.

## 13. Decisões em aberto **[a confirmar com João]**

- Look padrão para os vídeos dele: `estudio` (escuro, laranja) ou `papel` (claro, quente)?
- Tem marca própria (logo, cores, fontes) que deve substituir os acentos acima?
- Legenda com destaque amarelo ou sem cor de destaque?
