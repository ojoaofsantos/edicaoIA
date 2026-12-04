# kit-agro-3d: vídeos 3D narrados de agro e drones

Ferramenta para fazer vídeos verticais (1080×1920, 30 fps) em que **uma narração é explicada por animação 3D**: drone agrícola pulverizando, gotas, vento das hélices, cafezal, soja, talhão com rota e GPS, controle remoto, satélites. Por cima do 3D entram motion, lettering e legendas no estilo de `estilo/ESTILO.md`.

Saíram deste kit (em `final/`): `gota_vento_editado.mp4`, `rota_drone_editado.mp4`, `fluxo_ar_cafe_editado.mp4` e `volume_certo_calda_gota.mp4`.

A skill que conduz o fluxo é **`video-3d-narrado`** (`.claude/skills/video-3d-narrado/SKILL.md`). Este README é a referência técnica.

## Como funciona (3 camadas)

```
narração ──► palavras com tempo ──► 3D (three.js no Chrome, quadro a quadro) ──► base3d.mp4 + ancoras.json
                                         │
storyboard/dados.mjs (aprovado) ─────────┴──► motion_gerar.mjs ──► HyperFrames (motion + legendas + SFX) ──► finalizar.py ──► final/
```

1. **3D**: `3d/cenas.js` monta o palco uma vez. `3d/planos.js` tem a pose de cada quadro do storyboard e `3d/anim.js` anima cada quadro no tempo das palavras. `3d/video.mjs` renderiza todos os quadros num Chrome sem janela e grava `video3d/base3d.mp4`, mais `ancoras.json`, que diz onde cada ponto 3D marcado (o tanque, a gota) aparece na tela em cada quadro.
2. **Motion**: `storyboard/dados.mjs` descreve cada quadro: a fala, o tempo e a camada gráfica (lettering, etiquetas, legenda). A partir dele, `motion_gerar.mjs` gera as composições HyperFrames. As etiquetas seguem os pontos 3D, as legendas acendem palavra a palavra e as palavras-chave vêm do storyboard.
3. **Acabamento**: trilha house (`trilha.py`), loudness −14 LUFS e pico ≤ −1 dBTP (`finalizar.py`).

## Pastas

| Pasta | O que tem |
|---|---|
| `biblioteca/` | **peças 3D reutilizáveis**, uma cópia de cada, na versão mais nova (catálogo abaixo) |
| `modelo/` | esqueleto de projeto. É o vídeo *Volume × Gota* completo e funcionando, com os caminhos genéricos. Troque quadro a quadro |
| `exemplos/` | o código próprio de cada vídeo entregue (`anim.js`, `cenas.js`, `planos.js`, `dados.mjs`, roteiro), só para consulta e para copiar cenas |
| `novo_projeto_3d.py` | cria `trabalho/<nome>/` a partir do modelo + biblioteca |
| `preparar_motion.py` | depois do 3D, monta `motion/` (HyperFrames), copia a base 3D com etiqueta de cor, as âncoras e os SFX, e gera o motion |

**Dependências.** Usa o `three` e o `puppeteer-core` instalados em `ferramentas/kit-video-3d/node_modules` (o `instalar.ps1` roda `npm install` lá) e o `tools/navegador.mjs` desse kit para achar o Chrome ou Edge. Também precisa de Python 3.12, FFmpeg, Node 18+ e HyperFrames.

**Estrutura fixa.** O projeto precisa ficar em `trabalho/<nome>/`, com `ferramentas/` na raiz. Os scripts descobrem os caminhos a partir disso.

## Passo a passo

```powershell
# 0. projeto novo (nome sem espaços)
python ferramentas/kit-agro-3d/novo_projeto_3d.py deriva_soja --narracao bruto/narracao.mp3 --roteiro bruto/roteiro.txt [--referencia bruto/ref.mp4]

# 1. palavras com tempo (o roteiro corrige a grafia; use o arquivo real da narração)
python ferramentas/palavras.py trabalho/deriva_soja/audio/narracao_original.mp3 --texto trabalho/deriva_soja/audio/roteiro.txt --saida trabalho/deriva_soja/audio/palavras_bruto.json

# 2. aperta as pausas (> 0,14 s viram 0,12 s) e leva as palavras para o tempo novo
python trabalho/deriva_soja/audio/cortar_silencios.py         # → narracao_cortada.wav, palavras.json, mapa.json
```

**3. Storyboard (aprovação obrigatória).**
- Um quadro a cada ~2 s de fala, cada um ligado a uma palavra.
- Para cada quadro: em `3d/anim.js` → `SEGMENTOS` (id, início em s, transição opcional `slide|zoom|flash|push|comic|blur`), em `3d/planos.js` → `PLANOS` (câmera, drone, gotas, lavoura…) e em `storyboard/dados.mjs` → `QUADROS` (fala, tempos, `orig`, `novo`, `motion`, `trans`, `ui(A)` com a camada gráfica). Os textos da capa ficam em `INFO`.
- Com referência: extraia quadros dela nos mesmos tempos para `storyboard/original/NN.jpg`. O PDF mostra "referência × nossa versão" lado a lado.

```powershell
node trabalho/deriva_soja/3d/render.mjs --escala 0.5        # poses → storyboard/base/qNN.jpg + ancoras.json
node trabalho/deriva_soja/storyboard/montar.mjs              # → storyboard_deriva_soja.pdf, folhas/, roteiro.md; avisa o que sai da safe zone
```
Mostre o PDF a João e **espere aprovação**. O storyboard aprovado é contrato: tudo o que está nele vai para o vídeo.

**4. Anime e confira antes do render longo.** Em `anim.js` → `estado(id, T, L)`, cada `case` anima o quadro. Use `W(i)` (início da palavra i) para prender os movimentos à fala.
```powershell
node trabalho/deriva_soja/3d/video.mjs --amostras 0.5,5.2,9 --escala 0.5    # quadros soltos em video3d/amostras/
```

**5. Render do 3D** (em segundo plano, um render por vez).
```powershell
node trabalho/deriva_soja/3d/video.mjs --workers 3          # ~4–6 min para 60 s; --blocos 3,4 refaz só esses trechos de 2 s; --retomar continua
```
Workers: cerca de 1 para cada 3 GB de RAM livre. Com pouca RAM, use `--workers 1`.

**6. Motion.** Edite `CUE` em `motion_gerar.mjs`: os tempos de entrada de cada lettering, etiqueta e peça, presos às palavras (`W(i)`).
```powershell
python ferramentas/kit-agro-3d/preparar_motion.py trabalho/deriva_soja [--look noite] [--sem-som q07,q17]
#   um SFX por transição de SEGMENTOS; --sem-som tira os que a seção SOM do storyboard não prevê (≈ 1 a cada 12 s)
cd trabalho/deriva_soja/motion
hyperframes check
hyperframes snapshot --at 1.0,5.5,12.4                     # um tempo dentro de cada quadro: conferir contra o storyboard
hyperframes render --workers N --crf 18 --max-bitrate 14M  # sem limite de bitrate o arquivo passa de 250 MB
```

**7. Acabamento.**
```powershell
python ferramentas/trilha.py --duracao <duração> --saida trabalho/deriva_soja/audio/trilha.wav
python ferramentas/finalizar.py trabalho/deriva_soja/motion/renders/<arquivo>.mp4 --trilha trabalho/deriva_soja/audio/trilha.wav --saida final/deriva_soja.mp4
```
Abra `trabalho/conferencia/deriva_soja_quadros.jpg` e confira quadro a quadro contra o storyboard antes de entregar.

## Catálogo da biblioteca

| Arquivo | Peças | Veio de |
|---|---|---|
| `drone.js` | `criarDrone()`: quadrimotor agrícola sem marca (fuselagem esculpida, tanque com líquido que acende, hélices girando, `bocais` para o spray). `ROTORES`, `RAIO_HELICE` | Gota × Vento |
| `motor.js` | `criarMotor(canvas,W,H)`: céu, sol com sombra suave, oclusão (GTAO), bloom, profundidade de campo. `clima(nome)` com `CLIMAS`: dia, calor, amanhecer, vento, vitrine, espaco, estudio | todos |
| `materiais.js` | `criarMateriais()`, `canvasTex()` (textura desenhada em canvas), `rng(seed)` | todos |
| `gotas.js` | `criarSpray` (spray dos bicos), `criarNuvem` (névoa), `criarVento` (riscos de vento), `criarGotas3D` (gotas de vidro). Cada partícula é função do tempo, então o render é repetível | todos |
| `ar.js` | `criarJato` (cone de ar das hélices), `criarVentilador`, `criarLivro`, `criarPulverizador` (autopropelido com barra e bicos), `seta3d`, `aneis`, `linha3d`, cores `COR` | Fluxo de ar no café |
| `cafe.js` | `criarCafezal(scene)`: pés de café instanciados, mapa de cobertura verde/vermelho, corte raio-X, macro de folha | Fluxo de ar no café |
| `lavoura.js` | `criarLavoura(scene)`: soja em fileiras, plantas "herói" para o raio-X, lavoura alta | Volume × Gota |
| `extras.js` | `criarEsferas` (gotas de vidro), `criarFolha` (close com mapa de cobertura), `criarParcela` (1 hectare que enche), `criarBico` (bico rotativo), `criarTablet` (tela de programação), `criarSol`, `criarNuvem3d`, `criarBase` (base RTK) | Volume × Gota |
| `espaco.js` | `criarEspaco()`: Terra vista do espaço; `satelite()` | Rota do drone → Volume × Gota |
| `mundo.js` | `criarMundo(cena)`: talhão de soja, obstáculos (árvore, postes, cabos), estradas, bordas | Rota do drone |
| `efeitos.js` | borda do talhão, zonas de exclusão, `calcularRota`, varredura, mapa de cobertura, GPS. Tem `linha3d`, `seta3d`, `aneis` e `criarEspaco` próprios: não importe junto com `ar.js`/`espaco.js` sem renomear (`import { criarEspaco as espacoRota }`) | Rota do drone |
| `controle.js` | `criarControle(rota)`: controle remoto sem marca, com mãos e tela viva que mostra a mesma rota do talhão | Rota do drone |
| `macro.js` | `criarMacro(cena)`: folha de soja de perto, gota que se divide em 8, evaporação | Gota × Vento |

Recursos do palco do modelo (`cenas.js`), ligados por chaves em `PLANOS`:
- **Tela dividida** `dividido: ['q07a','q07b']`: dois planos, um em cima do outro.
- **Miniatura** `pip: {plano, x, y, w, h}`.
- **Transições desenhadas no 3D**: `slide`, `zoom`, `flash`, `push`, `comic`. A `blur` fica a cargo do motion.
- **Desfoque final** sob os cartões do convite: `DESFOCA_FIM` em `anim.js`.

Exemplos que valem copiar:
- `exemplos/rota_drone`: GPS, rota, controle.
- `exemplos/fluxo_ar_cafe`: cafezal, jato de ar, raio-X.
- `exemplos/gota_vento`: macro de gota. Usa um `mundo` antigo com os bonecos do `kit-video-3d` (`mundo_legado.js`); para cenário novo, use `biblioteca/mundo.js`.
- `exemplos/volume_gota`: hectare, bico rotativo, tablet, espaço, RTK.

## Regras deste tipo de vídeo

- Sem marca de terceiros (o drone e o controle são genéricos). Sem selo de "animação ilustrativa". Números na tela só os ditos na narração.
- Ao modelar uma referência, a referência é só estudo: fica em `trabalho/<nome>/referencia/` e nunca entra no kit nem no repositório.
- Uma cor = um significado no vídeo inteiro (ex.: verde recebeu calda, vermelho perda, azul ar/calda, amarelo palavra-chave).
- Lettering e legenda nunca ao mesmo tempo. SFX só nas transições (≈ 1 a cada 12 s).
- Antes do render final, cada elemento do storyboard aprovado tem de aparecer num snapshot no seu quadro. Para resolver uma sobreposição, mova o elemento ou adiante a entrada; não esconda nada.

## Problemas já resolvidos

| Sintoma | Solução |
|---|---|
| Imagem 3D mais clara e desbotada no render da HyperFrames | base sem etiqueta de cor: o `preparar_motion.py` grava BT.709 (o `video.mjs` já codifica em BT.709) |
| Pico em −0,1 dBTP depois do `finalizar.py` | o limitador agora está no `finalizar.py` (`--limite 0.85`; se ainda passar, `--limite 0.8`) |
| Render HyperFrames com ~260 MB | `--crf 18 --max-bitrate 14M` |
| Âncora (etiqueta) fora do lugar | marque o ponto em `PLANOS[q].ancoras` ou mude no `estado()`. O `render.mjs` grava `storyboard/base/ancoras.json` e o `video.mjs` grava `video3d/ancoras.json` |
| Render longo interrompido | `node 3d/video.mjs --workers N --retomar` (blocos prontos ficam) |
| Palavra trocada pelo Whisper ("Comenta a drone") | passe `--texto roteiro.txt` no `palavras.py` e confira as palavras-chave em `palavras.json` |
| Close de folha simples demais | ponto fraco conhecido (Fluxo de ar, quadros 15–16): usar `extras.criarFolha` (mapa de cobertura) ou `macro.js` |

## Como o kit cresce

Uma peça nova feita num projeto (por exemplo, `3d/trator.js`) que sirva para outros vídeos é **promovida**:
1. Copie para `biblioteca/` sem nada específico do vídeo (parâmetros em vez de números fixos).
2. Acrescente uma linha ao catálogo acima.
3. Copie o código próprio do projeto para `exemplos/<nome>/` (só `anim.js`, `cenas.js`, `planos.js`, `dados.mjs` e roteiro, nunca vídeo de referência).
4. Registre o vídeo em `contexto/projetos.md`.
