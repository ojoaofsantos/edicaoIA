---
name: edicao-no-estilo
description: Edita e finaliza os vídeos de João no estilo dele (estilo/ESTILO.md) — corta o bruto conforme o plano aprovado, sincroniza tudo pela fala palavra a palavra e monta letreiros, tipografia cinética, gráficos, listas, tela dividida apresentador+painel, legendas que acendem, transições com SFX e zooms em HyperFrames, até o MP4 final. Use sempre que João pedir para editar, montar, animar, legendar, finalizar ou renderizar um vídeo, aplicar o estilo dele, fazer um take de teste, ou quando um plano de edição já foi aprovado — mesmo que ele não diga "estilo" ou "HyperFrames".
---

# Edição no estilo de João

O estilo está decidido em `estilo/ESTILO.md` e já implementado em peças reutilizáveis. Seu trabalho é **aplicar** essas peças a cada fala, não reinventar o visual a cada vídeo — é isso que faz os vídeos parecerem da mesma pessoa.

## Regras de João que mais falham (leia antes de tudo — ESTILO.md §0 e §0.2)

- **Cor:** o corte tem que sair com a mesma cor do bruto (HLG→SDR do `cortar.py` + etiquetas BT.709). Meça YAVG/SATAVG do `corte.mp4` × MP4 final no mesmo quadro; diferença > 3% = problema de cor no pipeline.
- **Voz do videomaker nunca no vídeo:** antes de cortar, `python ferramentas/vozes.py bruto/<V> --palavras <palavras_bruto.json> --checar <plano>` precisa dar OK em todos os trechos (apresentador = voz mais alta, de lapela; videomaker = voz baixa, de longe, ditando o mesmo texto).
- **Cortes rentes:** sem silêncio além de respiro; `trechos_mantidos` divididos nas pausas internas > 0,15 s.
- **Tipografia cinética em frase inteira** (`Estilo.frase`), e **legenda escondida** enquanto ela aparece — nunca as duas dizendo a mesma coisa.
- **SFX só em transições** (pares: slide left+whoosh, zoom in+swoosh, flash+shutter, push+camera_motion, comic book+paper_bag) e em blur+elemento (whoosh). Texto/número/ícone animado não leva som.
- **Câmera estática por padrão**; zoom lento só onde o plano pedir (`z0≠z1`, suave). Nunca `zoompan`.
- **Legenda com sombra forte.** Quebra de padrão a cada ~2,5 s.

## Antes de editar

1. Leia `estilo/ESTILO.md` inteiro (ritmo, layout, looks, tipografia, movimento, som, vocabulário de cenas, checklist). Consulte `estilo/REFERENCIAS.md` quando precisar de uma ideia de cena específica e abra a folha `trabalho/analise-referencias/<ref>/folha.jpg` para ver (se não existir, gere com `python ferramentas/analisar_referencias.py`).
2. Precisa existir um `trabalho/plano.json` **aprovado por João** (skill `plano-de-edicao`). Sem aprovação explícita, pare e peça. A exceção são takes de teste que ele pediu explicitamente.
3. Leia a skill `/hyperframes` (contrato de render) antes de escrever composições; as amostras em `ferramentas/kit-hyperframes/amostras/take1..3` são exemplos completos e corretos — copie a estrutura delas.

## Passo a passo

```bash
# 1. corte contínuo do bruto (remove os trechos de "cortes" do plano; HDR→SDR; 1080×1920@30)
python ferramentas/cortar.py trabalho/plano.json            # → trabalho/<nome>/corte.mp4 (+ .mapa.json)

# 2. tempo de cada palavra NO VÍDEO CORTADO (base de toda sincronia)
python ferramentas/palavras.py trabalho/<nome>/corte.mp4 --modelo small
#    se tiver o roteiro exato: --texto roteiro.txt (corrige a grafia mantendo os tempos)
#    revise as palavras de baixa confiança e corrija nomes/números no JSON

# 3. projeto HyperFrames com o kit de estilo, sons e palavras
python ferramentas/novo_projeto.py trabalho/<nome>/motion --video trabalho/<nome>/corte.mp4 \
       --palavras trabalho/<nome>/corte_palavras.json --look estudio
```

O `plano.json` tem tempos do **bruto**; use `corte.mp4.mapa.json` para levá-los ao tempo do corte (tempo_corte = corte_inicio + (t_original − original_inicio) do trecho que contém t). Na prática, sincronize pelos tempos das palavras (`Estilo.em("palavra")`), que já estão no tempo do corte.

### 4. Montar as cenas

- **Formato B (João falando)** — siga `ferramentas/kit-hyperframes/amostras/take3`:
  - `compositions/camera.html` com o `<video>` do corte (`data-has-audio="true"`, sem `<audio id="voz">` separado), alternando tela cheia ↔ cartão (`clip-path` + escala/posição do quadro) nos pontos do plano;
  - `compositions/painel.html` com o conteúdo gráfico de cada trecho (um estado por ideia, entrando na palavra);
  - `compositions/legendas.html` com `Estilo.legendas` em cada trecho de layout (`de`/`ate`/`y`).
- **Inserts de motion puro (formato A)** — siga `take1` (claro) e `take2` (noite): uma sub-composição por ideia, em tela cheia por cima da câmera.
- Fontes: o render da HyperFrames só baixa fontes citadas **dentro do HTML** — por isso o `estilo.css` vai embutido no `<style id="estilo-kit">` do index (o `novo_projeto.py` faz isso). Nunca troque por `<link>` para CSS externo; em cenas, escreva o nome literal (`font-family: "Archivo Black"`). Conferir no MP4 final, pois o snapshot não acusa o erro.
- Use **somente** as classes de `assets/estilo.css` e as funções de `assets/estilo.js` (`blurIn`, `slideUp`, `popIn`, `slideIn`, `letras`, `conta`, `traca`, `barras`, `punch`, `zoomLento`, `sai`, `legendas`). Se precisar de um movimento novo, acrescente-o em `ferramentas/kit-hyperframes/assets/estilo.js` (com comentário dizendo quando usar) para que fique disponível nos próximos vídeos.
- Tempos: `Estilo.em("palavra", n)` dá o início da n-ésima ocorrência; dentro de uma cena que começa em S, subtraia S.
- SFX: `<audio>` no `index.html` apontando para `assets/sfx/*.wav`, `data-duration` igual à duração do arquivo (whoosh 0.45, swoosh 0.25, pop 0.12, tick 0.05, impact 0.6, riser 1.2, shutter 0.18), volumes da tabela do ESTILO §8.
- Quadro 0 com rosto ou título; mudança visual a cada ~1–3 s; último texto ≥ 2 s.

### 5. Conferir (não pule — é aqui que a qualidade aparece)

```bash
cd trabalho/<nome>/motion
hyperframes check --json > check.json      # erros = corrigir; avisos = avaliar (zonas seguras, contraste, quadro 0)
hyperframes snapshot --at <tempos das trocas>   # abra o contact-sheet.jpg e OLHE
```

Leia cada contact sheet como um editor exigente: elemento grudado no topo com metade de baixo vazia, legenda presa depois da troca, texto sobreposto, cartão com a imagem encolhida, ponto solto de traço SVG (esconda o traço com `opacity:0` até desenhar) — corrija e tire novo snapshot dos tempos alterados.

### 6. Render e entrega

```bash
hyperframes render -o ../../../final/<nome>.mp4 --fps 30      # rode em segundo plano; demora
cd ../../..
python ferramentas/finalizar.py final/<nome>.mp4 --no-lugar     # −14 LUFS + folha de quadros
```

O render sai com a voz baixa (≈ −21 LUFS); o `finalizar.py` é obrigatório. Abra a folha `trabalho/conferencia/<nome>_quadros.jpg` e compare com os snapshots: fonte trocada, elemento faltando ou fora de hora no render final são erros a corrigir antes de entregar. Entregue o caminho, a duração e o que não pôde ser verificado (ex.: não ouvido no celular).

## Princípios

- Cada elemento representa a palavra que está sendo dita. Se não souber o que desenhar, consulte a tabela "Vocabulário de cenas" do ESTILO.
- Não invente dados; gráfico sem dado real leva `<div class="ilustrativo">ilustrativo</div>`.
- Não use marcas/logos de terceiros nem copie telas das referências.
- Quando João pedir um ajuste de gosto ("mais rápido", "menos cor"), aplique e **registre a preferência** no `estilo/ESTILO.md` (seção certa ou "Decisões em aberto"), para valer nos próximos vídeos.
- Bruto HDR gravado em ambiente interno ou selfie: antes de cortar, rode `cortar.py <plano> --amostra-npl <seg>` e mostre as três opções a João. A padrão estoura nesses casos; normalmente a escolhida é `--npl 1000`.
- Legenda que quebra em 2 linhas: `Estilo.legendas({ ..., maxChars: 21 })`.

## Ao entregar: registrar (obrigatório)

Siga `contexto/COMO-REGISTRAR.md`:
- Registre o vídeo em `contexto/projetos.md`.
- Correções de João vão para `ESTILO.md` e `decisoes.md`; erros técnicos, para `armadilhas-tecnicas.md`.
- Todo script feito dentro de `trabalho/<nome>/` que sirva para outros vídeos vira ferramenta genérica em `ferramentas/` e entra na tabela do `CLAUDE.md`.

Nada fica só na memória ou na pasta do projeto.
