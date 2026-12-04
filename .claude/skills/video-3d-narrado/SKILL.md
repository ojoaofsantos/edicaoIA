---
name: video-3d-narrado
description: Faz vídeos verticais em que uma narração é explicada por animação 3D de agro e drones (drone pulverizador, gotas, vento das hélices, cafezal, soja, talhão com rota/GPS, controle, satélite/RTK), com motion, lettering e legendas no estilo de João — do roteiro/narração ao storyboard aprovado, render 3D, motion HyperFrames e MP4 final. Use sempre que João pedir um vídeo "3D", "animado", "explicativo", "modelar este vídeo de referência", "animar esta narração", vídeo sobre pulverização/drone/gota/deriva/calda/downwash/rota, ou quiser refazer/ajustar gota_vento, rota_drone, fluxo_ar_cafe ou volume_gota — mesmo que ele não diga "3D".
---

# Vídeo 3D narrado (kit-agro-3d)

A ferramenta é `ferramentas/kit-agro-3d/`. **Leia o `README.md` dela inteiro antes de começar**: ele tem os comandos, o catálogo de peças 3D e os problemas já resolvidos. Esta skill diz a ordem das etapas, onde pedir aprovação e o que conferir.

Leia também `estilo/ESTILO.md` (cores com significado, lettering × legenda, SFX, zonas seguras) e `contexto/projetos.md`, que tem os vídeos 3D já entregues e o que reaproveitar de cada um.

## Etapas

1. **Entrada.** Uma narração (gravada por João ou feita no ElevenLabs) e o roteiro exato, ou um vídeo de referência para "modelar" com a narração de João. Sem narração, peça. Não invente texto narrado.
2. **Projeto.** `python ferramentas/kit-agro-3d/novo_projeto_3d.py <nome> --narracao ... --roteiro ... [--referencia ...]`. Use um nome curto, sem espaços.
3. **Palavras e pausas.** Rode `palavras.py --texto` e depois `audio/cortar_silencios.py`. Confira as palavras-chave e os números em `audio/palavras.json`: o Whisper troca palavras (ex.: "Comenta a drone").
4. **Storyboard (aprovação obrigatória).** Um quadro a cada ~2 s, cada um preso a uma palavra.
   - Com referência: mantenha a sequência didática dela, mas mostre de um jeito melhor (o PDF compara "referência × nossa versão").
   - Comece pelas peças da biblioteca e pelos `exemplos/` antes de modelar algo novo.
   - Gere as poses (`3d/render.mjs`) e o PDF (`storyboard/montar.mjs`). Olhe as folhas: safe zone, etiqueta no lugar, cor com significado.
   - Mostre o PDF a João e **espere o "pode seguir"**.
5. **Animação.** `anim.js` (`estado`, por quadro, preso a `W(i)`). Antes do render completo, gere amostras com `video.mjs --amostras` e olhe.
6. **Render 3D** em segundo plano: `video.mjs --workers N`, um render por vez. Use cerca de 1 worker para cada 3 GB de RAM livre; com pouca RAM, 1.
7. **Motion.** Edite `CUE` em `motion_gerar.mjs` e rode `preparar_motion.py`. Depois, `hyperframes check` e `snapshot --at` com um tempo dentro de cada quadro.
8. **Conferência contra o storyboard (contrato).** Monte a lista a partir de `storyboard/dados.mjs`, não de memória: cada texto, etiqueta, transição e SFX precisa estar visível no seu quadro, com o mesmo texto.
   - Para resolver uma sobreposição, mova o elemento ou adiante a entrada. Não esconda nada com `display:none` ou `opacity:0`.
   - Qualquer mudança em relação ao aprovado é avisada a João **antes** do render final.
9. **Render final e entrega.** `hyperframes render --crf 18 --max-bitrate 14M`, depois `trilha.py --duracao`, depois `finalizar.py --trilha ... --saida final/<nome>.mp4`. O limitador de pico já vem ligado. Abra a folha de quadros e informe a duração, o LUFS, o pico e o que não deu para verificar.
10. **Registro (não pule).**
    - Acrescente o vídeo a `contexto/projetos.md`: o que é, onde está, como refazer e o que ficou reaproveitável.
    - Toda peça 3D nova que sirva para outros vídeos é **promovida** para `ferramentas/kit-agro-3d/biblioteca/` e entra no catálogo do README. O código próprio do vídeo vai para `exemplos/<nome>/`.
    - Erros técnicos novos vão para `contexto/armadilhas-tecnicas.md`. Preferências de João vão para `estilo/ESTILO.md` e `contexto/decisoes.md`.

## Regras

- Sem marca de terceiros e sem selo de "animação ilustrativa". Números na tela só os ditos na narração.
- Vídeo de referência é estudo: fica em `trabalho/<nome>/referencia/` e nunca vai para o kit, `exemplos/` ou o repositório.
- Lettering e legenda nunca juntos. SFX só nas transições marcadas em `SEGMENTOS`.
- Não edite `biblioteca/` dentro de um projeto ativo sem copiar a mudança de volta. O projeto usa cópias das peças: melhorias feitas no projeto só chegam ao kit pela promoção (etapa 10).
