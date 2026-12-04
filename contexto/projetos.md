# Projetos entregues (registro)

Um bloco por vídeo: o que é, onde está, como refazer e o que reaproveitar. O mais recente fica em cima.
**Todo vídeo entregue entra aqui no mesmo dia.** Este é o registro oficial: a memória do Claude é só um atalho e não substitui esta página.

Os projetos em `trabalho/` são de João e não vão para o kit nem para o repositório. O que serve para outros vídeos é **promovido** para `ferramentas/` (ver `contexto/COMO-REGISTRAR.md`).

---

## Vídeos 3D narrados (kit-agro-3d)

Ferramenta: `ferramentas/kit-agro-3d/` (README + skill `video-3d-narrado`). O código próprio de cada um destes vídeos está copiado em `ferramentas/kit-agro-3d/exemplos/`.

### Volume certo de calda e tamanho de gota — 03/12/2026
- **Entrega:** `final/volume_certo_calda_gota.mp4` (65,8 s, −14,2 LUFS, −1,2 dBTP) + `.srt`. Projeto: `trabalho/volume_gota/`.
- 31 quadros do storyboard aprovado em `storyboard/dados.mjs`. O 3D renderiza em ~4 min com `--workers 3` (~9 q/s).
- Ganhou o **`motion_gerar.mjs`**: gera o motion e as legendas direto de `dados.mjs` (etiquetas seguem âncoras 3D, legenda por palavra, palavras-chave dos `<b class="am">`). Hoje está no `modelo/` do kit.
- Mudanças sem aprovação prévia: o início do q02 (1,5 → 0,9 s) e do q04 (5,9 → 5,5 s), para casar com as palavras "150" e "faria". A palavra final "drone" veio do Whisper ("Comenta a drone") e não foi confirmada com João.
- **Reaproveitável:** é o `modelo/` do kit. Peças: hectare que enche (`criarParcela`), bico rotativo, tablet de programação, Terra + satélites + base RTK, gota que se parte em 8.

### Por que o produto chega nas folhas de baixo (fluxo de ar no cafezal) — 02/12/2026
- **Entrega:** `final/fluxo_ar_cafe_editado.mp4` (67,2 s, −14 LUFS, −1,3 dBTP). Projeto: `trabalho/modelo_es2/`.
- Modelado a partir de um vídeo em espanhol (drone pulverizando café, "o segredo está nas hélices"), com a narração de João (ElevenLabs). João pediu formas novas de mostrar o conteúdo além do original. Aprovou o storyboard de 26 quadros.
- Como refazer: `audio/cortar_silencios.py` (a partir de `palavras.py --texto audio/roteiro.txt`) → `3d/anim.js` → `node 3d/video.mjs --workers 2` (~6 min) → base e âncoras no motion → `hyperframes render --workers 5 --crf 18 --max-bitrate 14M` (~10 min) → `finalizar.py --trilha`.
- **Reaproveitável:** `biblioteca/cafe.js` (cafezal, mapa de cobertura verde/vermelho, raio-X, macro de folha) e `biblioteca/ar.js` (jato de ar, ventilador, livro, pulverizador autopropelido).
- A frase do trator ("toneladas de água") é afirmação da narração de João; no vídeo aparece sem números. Ponto fraco: os closes de folha (quadros 15 e 16) ficaram simples. Retorno de João ainda não recebido.

### Como o drone sabe por onde passar (rota) — 01/12/2026
- **Entrega:** `final/rota_drone_editado.mp4` (36,4 s). Projeto: `trabalho/rota_drone/`.
- Modelado a partir de um vídeo em espanhol, com a narração de João, 3D mais explicativo, motion e legendas. Storyboard de 20 quadros aprovado e entregue no mesmo dia.
- **Lição (virou regra):** o selo "animação ilustrativa" dos quadros 8 e 9 do storyboard sumiu do vídeo por um `display:none` e só foi notado depois do render. João pediu para entregar como estava. Daí vieram as regras "storyboard aprovado é contrato" (ESTILO §0.2 item 9) e "sem selo de animação ilustrativa" (ESTILO §12).
- **Reaproveitável:** `biblioteca/controle.js` (controle com tela viva), `biblioteca/efeitos.js` (GPS visto do espaço, rota, mapa de aplicação), `biblioteca/mundo.js` (talhão com obstáculos). `storyboard/montar.mjs` nasceu aqui.

### Gota × Vento — 27/11/2026
- **Entrega:** `final/gota_vento_editado.mp4` (55 s). Projeto: `trabalho/gota_vento/`.
- Modelado a partir de uma referência em espanhol, com o estilo próprio e um **drone 3D de alta qualidade**. Os modelos anteriores, feitos com as formas simples do `kit-video-3d`, não tinham ficado bons. João gravou a narração com mudanças e pediu para renderizar sem nova aprovação, usando o máximo de RAM. Retorno ainda não recebido.
- **Reaproveitável:** `biblioteca/drone.js` (o drone de todos os vídeos 3D) e `biblioteca/macro.js`. O `mundo.js` deste vídeo ainda usava os bonecos do `kit-video-3d` (`exemplos/gota_vento/3d/mundo_legado.js`).

### Narração downwash — 23/11/2026 · Apto Q14 — 25/11/2026
- **Entregas:** `final/narracao_downwash_editado.mp4` (projeto `trabalho/narracao3d/`, plano `plano_narracao3d.json`) e `final/apto_q14.mp4` (projeto `trabalho/aptoQ14/`, plano `plano_aptoQ14.json`). As duas narrações foram feitas no ElevenLabs.
- São da fase anterior ao drone de alta qualidade (`kit-video-3d` e b-roll). Sem notas detalhadas: para refazer, comece pelo plano e pelos scripts da pasta (`cortar_silencios.py`, `montar_fundo.py`).

---

## Vídeos com apresentador (fluxo transcrição → plano → edição no estilo)

### IMG_2406 — tráfego pago — 04/12/2026
- **Entrega:** `final/IMG_2406.mp4`. Projeto: `trabalho/IMG_2406/`.
- Bruto de 8 min com muitos takes repetidos: segmentação por atividade de voz e transcrição de cada fala separada, porque o Whisper sobre o bruto inteiro erra nas repetições. Resultado: 19 tomadas finais, 31 trechos.
- O método virou **`ferramentas/segmentar_falas.py`**.
- Selfie HDR interno: conversão B (`cortar.py --npl 1000`).
- A legenda ganhou `maxChars` em `Estilo.legendas` (evita quebra em 2 linhas), já levada ao `kit-hyperframes`.
- Scripts do projeto, para consulta: `segmentar.py`, `gerar_plano.py`, `gerar_tempos.py`, `montar_plano.py`.

### IMG_2382 (+2383) — marketing, tráfego pago — 03/12/2026
- **Entrega:** `final/IMG_2382_editado.mp4`. Planos `plano_IMG_2382*.json`. Também saiu `final/Checklist_Campanhas_Trafego_Pago.pdf` (material do convite).
- **Lição:** a conversão HDR padrão (npl 203) estourou no ambiente interno. João pediu "não modifique as cores, estão muito estouradas" e escolheu a conversão B (npl 1000). Hoje é `cortar.py --npl 1000` / `--amostra-npl` (ESTILO §0.2 item 10).

### TikTok Shop (IMG_2340–2350) — 29/11 e 03/12/2026
- **Entregas:** `final/tiktok-shop-v2/` (29/11) e `final/tiktok-shop/` (03/12). Planos `plano_tt_23NN.json`. Transcrições literal e corrigida em `trabalho/tiktok-shop/`. Sem notas detalhadas.

### 1122, 1124 — 23–24/11/2026 · BQKL7222 — 20/11/2026 · IMG_2107–2116 — 20/11/2026
- **Entregas:** `final/1122_editado.mp4`, `1124_editado.mp4`, `BQKL7222_editado(_v2).mp4` e `IMG_2107…2116_editado.mp4`. Planos `plano_1122.json`, `plano_1124.json` e `plano_BQKL7222(_v1).json`. Sem notas detalhadas.

### IMG_1867 — "Comenta DRONE" — 18–19/11/2026 (**edição de referência aprovada**)
- **Entrega:** `final/IMG_1867_Comenta_DRONE_v2.mp4` (28,86 s). Projeto `trabalho/IMG_1867/motion_v3/`, plano v3.
- Na dúvida sobre gosto, imite esta edição: câmera estática com um zoom lento, 5 SFX só nas transições, lettering de frase inteira em pedaços, legenda com sombra forte.
- Pendente (não pedido): a versão WhatsApp ainda é a v1 antiga.

### HJOH1897 + DZOT5786 — 11/2026
- Planos `plano_HJOH1897_DZOT5786.json` (≈40 s) e `plano_v2.json` (≈48 s, só a voz do apresentador). Gravações espelhadas (camiseta), corrigidas no corte. Marcado como "proposto, aguardando aprovação".
