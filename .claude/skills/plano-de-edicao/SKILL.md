---
name: plano-de-edicao
description: Lê a transcrição do vídeo (trabalho/) e o guia estilo/ESTILO.md, entende o assunto e monta o plano de edição - cortes de pausas longas, repetições e retomadas, e onde entram letreiros, gráficos, listas e zooms, com início, fim e descrição - salvo em trabalho/plano.json. Use sempre que o usuário pedir plano de edição, sugestão de cortes, "o que cortar", "onde colocar letreiro/zoom/gráfico" ou quiser planejar um vídeo já transcrito. Sempre mostra o plano e espera aprovação antes de criar qualquer coisa.
---

# Plano de edição

Propõe o que cortar e o que acrescentar, e só isso. O plano é uma conversa com o usuário: nada é montado, renderizado ou desenhado antes de ele aprovar. Isso existe porque corte e letreiro são decisões de gosto, e refazer uma edição pronta custa muito mais do que ajustar uma lista.

## Antes de começar

1. Confirme que existem `trabalho/<nome>_transcricao.txt` (e `.json`). Se faltar, use a skill `transcricao` primeiro.
2. Leia `estilo/ESTILO.md`. Se não existir, avise o usuário e peça o guia; não invente preferências de estilo (ritmo, cores, fontes). Leia também qualquer outro `.md` em `estilo/` que o ESTILO.md cite.
3. Se houver mais de um vídeo e não estiver claro qual, pergunte. Se já existir `trabalho/plano.json` de outro vídeo, não sobrescreva sem confirmar.

## Como analisar

- **Assunto e estrutura:** descubra do que o vídeo trata e qual é o fio da fala (gancho, desenvolvimento, fechamento/chamada para ação). Os cortes devem preservar esse fio.
- **O que sugerir cortar:** pausas longas, repetições, retomadas (quando a pessoa recomeça a frase, mantenha a última tomada completa e correta), erros, vícios ("é", "hum"), conversa de bastidor e falas de direção.
- **Voz do videomaker — NUNCA no vídeo (ESTILO.md §0.2 item 8).** O videomaker dita cada frase e o apresentador repete o mesmo texto, então o conteúdo não separa as duas. O apresentador está com microfone de lapela e é SEMPRE a voz mais alta; a do videomaker é captada de longe e sai bem mais baixa. Antes de escolher tomadas, rode:

  ```bash
  python ferramentas/palavras.py bruto/NOME --saida trabalho/NOME/palavras_bruto.json
  python ferramentas/vozes.py bruto/NOME --palavras trabalho/NOME/palavras_bruto.json
  ```

  **Bruto longo com a mesma frase repetida muitas vezes** (gravação de anúncio, tráfego pago): o Whisper sobre o bruto inteiro erra os tempos. Rode primeiro `python ferramentas/segmentar_falas.py bruto/NOME --prompt "termos do vídeo"`: ele transcreve cada fala isolada em `trabalho/NOME/falas.json`, com o volume de cada uma. Escolha a última tomada boa de cada frase a partir dali.

  Escolha tomadas só entre as frases marcadas APRESENTADOR e, depois de salvar o plano, confirme com `--checar trabalho/plano_NOME.json` (tem de sair tudo OK). Toda fala do videomaker (ditado, direção, "tá", "aponta pra ele") entra nos cortes.
- **Base de João (ESTILO.md §0):** quebra de padrão a cada ~2,5 s; corte seco predominante; transições só nos pares dele; para cada frase decida **um** modo de texto — tipografia cinética (frase inteira, sem legenda) **ou** legenda (com B-roll/tela dividida/blur+elemento/câmera). Marque no plano qual é qual.
- **Cortes rentes (§0.2):** além de cortar entre tomadas, liste as pausas internas de cada tomada (`pausas.py --min 0.15`) e corte-as deixando ~0,12 s.
- **Tempos reais:** os tempos do Whisper são aproximados. Para cada corte, meça as pausas de verdade:

  ```bash
  python .claude/skills/plano-de-edicao/scripts/pausas.py NOME_DO_VIDEO
  ```

  Posicione o corte dentro da pausa, deixando uma folga curta (cerca de 0,1 a 0,2 s) antes da próxima sílaba, para nunca cortar o começo ou o fim de uma palavra. Se uma frase tiver dúvida real, ouça o trecho com `ffmpeg` ou marque como incerteza.
- **Fim do vídeo (e de cada trecho):** o Whisper marca o fim das palavras **cedo** — cortar em `end` da última palavra (mesmo com +0,12 s) come a última sílaba. Termine o último trecho no início do silêncio real depois da fala (`silencedetect`) + ~0,15 s, e dê pelo menos ~0,16 s de folga após o `end` de palavras antes de cada corte. Confira no render: o RMS dos últimos 100 ms deve estar abaixo de ~−40 dB; se estiver alto, a fala foi cortada.
- **B-roll e imagens:** quando um recurso pedir take/foto, use apenas o material do usuário (`bruto/` ou o que ele indicar) e cite o caminho na descrição do elemento. Não invente modelo de drone nem material que não exista.
- **Onde entram recursos visuais:** letreiros para termos e frases-chave, gráficos para números e comparações, listas para enumerações faladas, zooms para ênfase ou para quebrar a monotonia de plano estático. Só proponha o que serve à fala; sem recurso é melhor que recurso decorativo. Siga o ritmo e as regras do ESTILO.md. Se a fala citar números, use só os que foram ditos e sinalize os que precisam de confirmação.
- **Use o vocabulário do estilo:** escolha cada recurso pela tabela "Vocabulário de cenas" do `ESTILO.md` (§9) e diga na descrição qual look (`claro`, `noite`, `estudio`, `papel`), qual layout (tela cheia / tela dividida com painel / insert de motion) e qual movimento e SFX (§7–8) — assim a etapa `edicao-no-estilo` executa sem reinterpretar. Cite a referência que inspira a cena (ex.: "como 4791 ~16 s"). Verifique o ritmo: alguma mudança visual a cada ~1–3 s, sem encher de efeito.

## Formato de `trabalho/plano.json`

UTF-8, JSON válido. Tempos em segundos, referentes ao vídeo original.

```json
{
  "video": "bruto/NOME.MOV",
  "transcricao": "trabalho/NOME_transcricao.txt",
  "unidade_tempo": "segundos",
  "incertezas": ["pontos a confirmar com o usuário"],
  "cortes": [
    {"inicio": 12.4, "fim": 14.1, "descricao": "Pausa longa antes do gancho"}
  ],
  "elementos_visuais": [
    {"inicio": 20.0, "fim": 22.5, "tipo": "letreiro", "descricao": "Texto 'ATÉ 60%' em destaque quando ele diz o número"}
  ]
}
```

- `cortes`: cada item tem `inicio`, `fim`, `descricao` (o que sai e por quê). Sem sobreposição.
- `elementos_visuais`: cada item tem `inicio`, `fim`, `tipo` e `descricao` (texto exato, dados, look, layout, movimento, SFX, referência). Tipos principais: `letreiro`, `grafico`, `lista`, `zoom`; também aceitos: `numero`, `tela_dividida`, `transicao`, `broll`, `cta`, `legenda`, `interface`, `objeto`.
- Campos extras úteis são bem-vindos (`incertezas`, `motivo`), mas os acima são obrigatórios.

Depois de salvar, valide:

```bash
python .claude/skills/plano-de-edicao/scripts/validar_plano.py
```

## Mostrar e esperar aprovação

Apresente o plano em português simples, em duas listas com tempos (`00:12.4 → 00:14.1`): o que será cortado e o que será acrescentado, mais as incertezas. Termine perguntando se aprova ou quer mudar algo. **Não crie letreiros, gráficos, montagem nem vídeo antes de um "pode seguir" claro.** Criar a transcrição e o `plano.json` para apresentar o plano é permitido. Depois da aprovação, aplique os ajustes pedidos e atualize o `plano.json`.
