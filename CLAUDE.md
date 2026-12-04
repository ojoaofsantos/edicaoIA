# Edição com IA — instruções do projeto

> Instalação em outro computador: veja LEIA-ME.md e rode instalar.ps1.

Pasta de edição de vídeos verticais de João, feita para o Claude Code. Responda em português.

## Pastas

- `bruto/` — vídeos originais (somente leitura: nunca altere ou apague).
- `estilo/` — **o estilo de João**: `ESTILO.md` (guia mestre, leia antes de planejar/editar), `REFERENCIAS.md` (catálogo das referências), `Vídeos de referencia motion design/`, `sfx/` (efeitos sonoros).
- `trabalho/` — tudo intermediário: transcrições, `plano.json`, `<video>/corte.mp4`, projetos HyperFrames (`<video>/motion/`), análises, `amostras/`.
- `final/` — somente vídeos entregues.
- `ferramentas/` — scripts Python do fluxo (ver abaixo), `kit-hyperframes/` (estilo.css + estilo.js + `amostras/`), `kit-agro-3d/` (vídeos 3D narrados) e `kit-video-3d/` (fornece three/puppeteer ao 3D).
- `contexto/` — **o registro do que se aprende**: `projetos.md` (vídeos entregues, como refazer), `decisoes.md`, `armadilhas-tecnicas.md`, `COMO-REGISTRAR.md`.

## Fluxo A — vídeo com apresentador (cada etapa tem uma skill)

1. **`transcricao`** — fala → texto com tempos (`trabalho/<video>_transcricao.txt`).
2. **`plano-de-edicao`** — cortes + recursos visuais → `trabalho/plano.json`. **Mostrar e esperar aprovação explícita** antes de criar qualquer coisa.
3. **`edicao-no-estilo`** — corte, sincronia por palavra, cenas HyperFrames no estilo, conferência visual, render → `final/`.
4. `/hyperframes` e afins (instaladas em `.agents/skills`, ligadas em `.claude/skills`) — contrato técnico da HyperFrames.

## Fluxo B — narração explicada em animação 3D (agro, drones)

Skill **`video-3d-narrado`** + `ferramentas/kit-agro-3d/README.md`. Narração → palavras → storyboard em PDF (**aprovação explícita**) → render 3D → motion HyperFrames → `finalizar.py`. Peças 3D prontas (drone, gotas, ar, cafezal, soja, talhão/rota, controle, espaço) em `kit-agro-3d/biblioteca/`.

## Ferramentas (`python ferramentas/<script>.py --help`)

| Script | Faz |
|---|---|
| `analisar_referencias.py` | folhas de quadros, ritmo de cortes, paleta e loudness das referências → `trabalho/analise-referencias/` |
| `palavras.py` | tempo de cada palavra (Whisper, pt) em JSON; `--texto` alinha a um roteiro conhecido |
| `cortar.py` | monta o `corte.mp4` do plano: `trechos_mantidos` (ou `cortes`), `camera` (aberto/médio/close recortados do 4K, zoom lento), `--versao X` troca o último trecho por `trecho_X`; HDR→SDR (`--npl 1000` para selfie/interno; `--amostra-npl SEG` compara as opções) |
| `segmentar_falas.py` | bruto longo com takes repetidos → falas isoladas e transcritas (`falas.json`), com tempos confiáveis e volume de cada fala |
| `vozes.py` | separa apresentador (voz alta, lapela) de videomaker (voz baixa, dita o roteiro); `--checar plano.json` barra trechos com a voz do videomaker — rodar antes de todo corte |
| `novo_projeto.py` | cria projeto HyperFrames 9:16 com o kit de estilo, SFX, vídeo/voz e palavras |
| `finalizar.py` | `--trilha x.wav` mixa a música 18 dB abaixo da voz com ducking; loudness −14 LUFS / −1 dBTP (limitador de pico embutido, `--limite`); folha de quadros em `trabalho/conferencia/` — rodar em todo render |
| `kit-agro-3d/novo_projeto_3d.py` · `preparar_motion.py` | cria projeto 3D narrado em `trabalho/<nome>/`; depois do 3D, monta o motion HyperFrames (base com etiqueta BT.709, âncoras, SFX, `motion_gerar.mjs`) |
| `trilha.py` | gera trilha house original (sem licença) do tamanho exato do vídeo — `--duracao 28.9` |
| `sfx.py` | (re)gera a biblioteca `estilo/sfx/` de efeitos sintetizados sem licença |

## Biblioteca de mídia

Não há biblioteca de mídia neste kit. Para B-roll e imagens, use só o material do usuário (`bruto/` ou o que ele indicar) e pergunte quando faltar. Não procure `biblioteca-midia`.

## Ambiente (Windows)

- Python 3.12 (`python`; se abrir a Microsoft Store, desative o alias em Configurações → Aplicativos → Aliases de execução, ou use o caminho completo). Defina `PYTHONIOENCODING=utf-8` ao rodar pelo Bash.
- FFmpeg 9, Node LTS, Whisper (modelos em `trabalho/modelos-whisper/`, use `small`; `tiny` só para teste), HyperFrames CLI global (`hyperframes`).
- Renders e Whisper em CPU são lentos: rode em segundo plano e um de cada vez, **usando o máximo de RAM disponível**: `hyperframes render --workers N` com N ≈ RAM livre (MB) × 0,85 / 450, até 12.
- Vídeos de **perguntas e respostas**: a voz de quem pergunta (outra pessoa, fora de quadro) fica no vídeo — exceção à regra do videomaker; iguale o volume e mostre a pergunta na tela.

## Regras

- **A voz do videomaker NUNCA aparece no vídeo final.** Ele dita as frases e o apresentador repete; diferencie pelo volume (apresentador sempre mais alto) com `ferramentas/vozes.py` e corte toda fala dele.

- Nunca edite, mova ou apague arquivos de `bruto/` e das referências.
- Não invente dados; números só se ditos e verificáveis.
- Sempre conferir o resultado renderizado (snapshot/contact sheet), não só o código.
- Preferências novas de João → registrar em `estilo/ESTILO.md`.
- **Nada fica só na memória do Claude nem dentro de `trabalho/<projeto>/`.** Ao fim de cada vídeo, siga `contexto/COMO-REGISTRAR.md`: registre o vídeo em `contexto/projetos.md`, as decisões e os erros, e promova para `ferramentas/` (script genérico ou peça da biblioteca) o que servir para outros vídeos. Skill e guia nunca apontam para `trabalho/` como modelo.
