# Contexto do projeto — Edição com IA

> Resumo para retomar o trabalho sem reexplicar. Fonte de verdade do estilo: `estilo/ESTILO.md`. Índice desta pasta no fim.

## O que é
Pasta de edição de vídeos verticais (9:16, 1080×1920, 30 fps) de João, operada pelo Claude Code. Fala → transcrição → plano aprovado → corte + cenas HyperFrames → render → `final/`. Responder sempre em português.

## Pastas
| Pasta | Papel |
|---|---|
| `bruto/` | originais, **somente leitura** |
| `estilo/` | `ESTILO.md` (guia mestre), `REFERENCIAS.md`, vídeos de referência, `sfx/` |
| `trabalho/` | intermediários: transcrições, `plano*.json`, `<video>/corte.mp4`, projetos `motion/`, análises, conferência |
| `final/` | só entregas (+ `amostras/`) |
| `ferramentas/` | scripts Python, `kit-hyperframes/` (estilo.css, estilo.js, `amostras/take1..3`), `kit-agro-3d/` (vídeos 3D narrados), `kit-video-3d/` (dependências three/puppeteer) |
| `contexto/` | esta documentação: o registro de tudo o que se aprende (ver `COMO-REGISTRAR.md`) |

## Fluxo A — vídeo com apresentador (uma skill por etapa)
1. `transcricao` — Whisper local (`small`) → `trabalho/<video>_transcricao.txt/.json`.
2. `plano-de-edicao` — cortes + recursos visuais → `trabalho/plano.json`. **Mostrar e esperar "pode seguir"** antes de criar qualquer coisa.
3. `edicao-no-estilo` — `cortar.py` → `palavras.py` → `novo_projeto.py` → cenas → `hyperframes check/snapshot/render` → `finalizar.py`.
4. `/hyperframes` etc. — contrato técnico da HyperFrames.

## Fluxo B — narração explicada em 3D (agro/drones)
Skill `video-3d-narrado` + `ferramentas/kit-agro-3d/README.md`: `novo_projeto_3d.py` → `palavras.py --texto` → `cortar_silencios.py` → storyboard (PDF) **aprovado** → `3d/video.mjs` → `preparar_motion.py` → HyperFrames → `finalizar.py`.

## Ambiente (Windows)
- Python 3.12 (se `python` abrir a Microsoft Store, desative o alias ou use o caminho completo). `PYTHONIOENCODING=utf-8` no Bash.
- FFmpeg 9, Node LTS, Whisper (modelos em `trabalho/modelos-whisper/`), HyperFrames CLI 0.9.72.
- Renders e Whisper em segundo plano, um de cada vez, com o máximo de RAM livre (decisão de 22/11/2026).

## Estado dos trabalhos
Vídeos entregues, como refazer cada um e o que reaproveitar: `projetos.md`. Edição de referência aprovada: `final/IMG_1867_Comenta_DRONE_v2.mp4`.

## Marca/estilo no IMG_1867
Look `estudio` adaptado à marca: painéis escuros, acento amarelo `#FFC21A`, verde `#2BE36A` para ganhos.

## Índice
- `COMO-REGISTRAR.md` — **onde registrar cada aprendizado** (nada fica só na memória ou em `trabalho/`)
- `projetos.md` — vídeos entregues: como refazer e o que reaproveitar
- `decisoes.md` — decisões e correções de João, com data e motivo
- `padroes-de-edicao.md` — regras operacionais de edição (checklist)
- `prompts-base.md` — prompts para iniciar cada etapa
- `referencias.md` — as 14 referências e o que aproveitar
- `armadilhas-tecnicas.md` — erros técnicos já resolvidos
