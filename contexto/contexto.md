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
| `ferramentas/` | scripts Python + `kit-hyperframes/` (estilo.css, estilo.js) |
| `contexto/` | esta documentação |

## Fluxo (uma skill por etapa)
1. `transcricao` — Whisper local (`small`) → `trabalho/<video>_transcricao.txt/.json`.
2. `plano-de-edicao` — cortes + recursos visuais → `trabalho/plano.json`. **Mostrar e esperar "pode seguir"** antes de criar qualquer coisa.
3. `edicao-no-estilo` — `cortar.py` → `palavras.py` → `novo_projeto.py` → cenas → `hyperframes check/snapshot/render` → `finalizar.py`.
4. `/hyperframes` etc. — contrato técnico da HyperFrames.

## Ambiente (Windows)
- Python: `C:\Users\Joao\AppData\Local\Programs\Python\Python312\python.exe` (o `python` do PATH pode ser o atalho da Store). `PYTHONIOENCODING=utf-8` no Bash.
- FFmpeg 9, Node LTS, Whisper (modelos em `trabalho/modelos-whisper/`), HyperFrames CLI v0.9.67.
- Pouca RAM livre: renders e Whisper em segundo plano, um de cada vez.

## Estado dos trabalhos (até 19/11/2026)
- **IMG_1867 (Comenta DRONE)** — `final/IMG_1867_Comenta_DRONE_v2.mp4` **aprovado por João** (projeto `trabalho/IMG_1867/motion_v3/`, plano v3, 28,86 s). É a edição de referência.
- `IMG_1867_WhatsApp.mp4` — ainda é a v1 antiga (pendente, não pedido).
- **HJOH1897 + DZOT5786** — `plano_HJOH1897_DZOT5786.json` (≈40 s) e `plano_v2.json` (≈48 s, só voz do apresentador); finais em `final/` presentes; plano marcado "proposto, aguardando aprovação".
- `final/amostras/take1..3` — amostras de estilo (claro, noite, apresentador+painel); sem a correção de fonte.

## Marca/estilo no IMG_1867
Look `estudio` adaptado à marca: painéis escuros, acento amarelo `#FFC21A`, verde `#2BE36A` para ganhos.

## Índice
- `decisoes.md` — decisões e correções de João, com data e motivo
- `padroes-de-edicao.md` — regras operacionais de edição (checklist)
- `prompts-base.md` — prompts para iniciar cada etapa
- `referencias.md` — as 14 referências e o que aproveitar
- `armadilhas-tecnicas.md` — erros técnicos já resolvidos
