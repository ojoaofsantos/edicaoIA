# Decisões de João (registro)

Mais recente embaixo de cada bloco. Se algo conflitar com `estilo/ESTILO.md`, ESTILO.md §0 e §0.2 têm prioridade; atualizar os dois juntos.

## Estilo e processo
| Data | Decisão | Por quê / como aplicar |
|---|---|---|
| 18/11/2026 | Recomeço do zero: pasta limpa, ferramentas reinstaladas, skills `transcricao` e `plano-de-edicao` primeiro | base limpa; depois estilo derivado de 14 referências |
| 18/11/2026 | O estilo próprio de João (ESTILO §0) vale mais que o motion design das referências, que é uma camada a mais | não substituir a base dele |
| 18/11/2026 | **Plano sempre mostrado e aprovado** antes de montar qualquer coisa | corte e letreiro são gosto; refazer custa mais que ajustar lista |
| 18/11/2026 | Tudo otimizado para modelos da Anthropic (CLAUDE.md, `.claude/skills`) | preferência de João |
| 18/11/2026 | **Sem logo no final** dos vídeos | — |
| 18/11/2026 | Convite final em **duas versões**: "Comenta <palavra>" (orgânico) e WhatsApp ("clique no botão e me chama no WhatsApp", criativo de anúncio). Mesmo corpo, só o fim muda; a versão WhatsApp João finaliza em outra ferramenta | — |
| 18/11/2026 | Números da oferta: João confirma a base; manter o "até" quando dito | não inventar dados |
| 18/11/2026 | Trilha: **house music** de fundo, ~120–126 BPM, −18 dB da voz com ducking; gerada por `trilha.py` sem licença | preferência de João |
| 18/11/2026 | Entrega a −14 LUFS, pico ≤ −1 dBTP | alvo das plataformas |
| 18/11/2026 | **Edição aprovada de referência:** `final/IMG_1867_Comenta_DRONE_v2.mp4` | na dúvida, imitar: câmera estática + 1 zoom lento, 5 SFX só em transições, lettering de frase inteira nos trechos sem legenda, legenda com sombra forte nos demais |

## Correções sobre a 1ª edição do IMG_1867 (não repetir)
1. **Cor esbranquiçada/estourada** → HLG com branco de referência 203 nits + mobius sem dessaturar; etiquetas BT.709 gravadas no H.264. Medir YAVG/SATAVG bruto convertido × render final no mesmo quadro (diferença > 3% = problema).
2. **SFX demais** → som só nas transições da tabela e no blur+elemento. Texto, número, ícone e lista animados **não** levam som (~1 efeito a cada 5–8 s).
3. **Tipografia cinética ≠ legenda**, nunca juntas; a legenda não repete o lettering.
4. **Lettering em frase inteira**, em pedaços sequenciais (um sai quando o próximo entra), não palavras soltas.
5. **Cortes rentes:** ~0,05 s antes da 1ª sílaba, 0,05–0,10 s depois da última, pausas internas ≈ 0,12 s. Medir com `silencedetect` (−34 dB, 0,14 s) dentro de cada take.
6. **Legenda com sombra forte** (escura e próxima + halo).
7. **Câmera sem tremer:** nunca `zoompan` (arredonda para pixel); estática por padrão, zoom lento por reamostragem (`z0≠z1` no `cortar.py`).

## Decisões técnicas
- Render da HyperFrames ignora `font-family` via `var()`/CSS externo → embutir CSS no index (`<style id="estilo-kit">`) e usar nomes literais. Ver `armadilhas-tecnicas.md`.
- Falas do diretor: identificadas por volume menor (≈45–60 dB vs ≈70–79 dB do apresentador), **confirmadas pelo conteúdo**.
- Duas gravações espelhadas (HJOH1897/DZOT5786): corrigir espelhamento para a camiseta ficar legível.

## Em aberto [confirmar com João]
- Look padrão: `estudio` (escuro, laranja) ou `papel` (claro, quente)?
- Marca própria (logo, cores, fontes) que substitua os acentos do guia?
- Legenda com destaque amarelo ou sem cor de destaque?
- Aprovação dos planos de HJOH1897/DZOT5786 (`plano_HJOH1897_DZOT5786.json`, `plano_v2.json`).
- Refazer versão WhatsApp do IMG_1867 com a v3; refazer amostras com a correção de fonte.

## Vídeos 3D e registros (11–12/2026)
| Data | Decisão | Por quê / como aplicar |
|---|---|---|
| 22/11/2026 | Renders e Whisper usando o máximo de RAM livre (`--workers` ≈ RAM livre MB × 0,85 / 450, até 12) | pedido de João; um render por vez |
| 27/11/2026 | Vídeos 3D com **drone de alta qualidade** modelado por código; não usar os bonecos/formas simples do `kit-video-3d` | os primeiros não tinham ficado bons → `kit-agro-3d/biblioteca/drone.js` |
| 27/11/2026 | Quando João pede, renderizar sem nova aprovação (narração regravada com mudanças) | exceção pedida por ele; registrar na entrega |
| 01/12/2026 | **Storyboard aprovado é contrato**: nada some nem muda sem aviso; conferir quadro a quadro antes do render final | selo sumiu no rota_drone (ESTILO §0.2 item 9) |
| 01/12/2026 | **Sem selo "animação ilustrativa"** em vídeo nem storyboard | pedido de João (ESTILO §12) |
| 01/12/2026 | Modelar referências (espanhol) com a narração de João e **formas novas de mostrar**, não cópia | fluxo_ar_cafe, rota_drone |
| 03/12/2026 | Selfie/interno em HLG: conversão B (npl 1000), sem outra correção de cor | "não modifique as cores, estão muito estouradas" (ESTILO §0.2 item 10) |
| 04/12/2026 | **Nada fica só na memória do Claude ou em `trabalho/`**: tudo registrado em skills, ferramentas e `contexto/` | para ensinar alunos e manter consistência → `contexto/COMO-REGISTRAR.md` |
