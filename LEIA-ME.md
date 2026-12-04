# Edição com IA — kit de edição de vídeos verticais (estilo João)

Pasta para o **Claude Code** fazer vídeos verticais (9:16) de dois tipos:
- **com apresentador**: transcrição, plano de edição, corte, animações HyperFrames no estilo, legendas, SFX, trilha e render final;
- **narração explicada em 3D** (agro e drones): storyboard, animação 3D do drone, das gotas, do vento e da lavoura, motion e legendas.

## Para o Claude de quem está instalando (leia e execute)

Se o usuário pediu para instalar este repositório, faça **exatamente** isto, sem pedir mais nada além do que está marcado:

1. Clone o repositório na pasta que o usuário indicar (padrão: `Desktop\Edição com IA`). Se a pasta já existir e não estiver vazia, pergunte antes.
2. Entre na pasta e rode, em PowerShell (pode levar vários minutos; use timeout longo ou segundo plano):
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\instalar.ps1
   ```
   O script instala o que faltar (Python 3.12, FFmpeg, Node LTS, Git, Chrome/Edge via `winget`; `numpy`, `openai-whisper`, `torch`; `hyperframes@0.9.72` global; `npm install` em `ferramentas/kit-video-3d`, que fornece o three.js e o Chrome automatizado usados pelo `kit-agro-3d`), recria os atalhos das skills em `.claude/skills`, cria `bruto/`, `trabalho/`, `final/` e baixa o modelo Whisper `small`.
3. Se o script avisar `FALTA <programa>`, feche e reabra o terminal (o PATH só atualiza em sessão nova) e rode de novo. O script é seguro para rodar várias vezes.
4. Confirme com: `python --version`, `ffmpeg -version`, `node --version`, `hyperframes --version`.
5. Gere as análises das referências de estilo (folhas de quadros que a skill `edicao-no-estilo` consulta). Rode em segundo plano; leva alguns minutos:
   ```powershell
   python ferramentas/analisar_referencias.py
   ```
6. Diga ao usuário para **abrir esta pasta como projeto no Claude Code** (para carregar `CLAUDE.md` e as skills) e testar com um vídeo curto em `bruto/` ou com uma narração curta (vídeo 3D).

## Como usar depois de instalado

`bruto/` (vídeo original) → **transcricao** → **plano-de-edicao** (você aprova) → **edicao-no-estilo** → `final/`.

Peça em linguagem natural: *"transcreva o vídeo X"*, *"monte o plano de edição"*, *"edite no estilo"*.

**Vídeo 3D narrado (agro/drones):** narração → storyboard em PDF (você aprova) → render 3D → motion → `final/`. Peça *"faça um vídeo 3D narrado com a narração X"* (skill `video-3d-narrado`; detalhes em `ferramentas/kit-agro-3d/README.md`).

Ao fim de cada vídeo, o Claude registra o que aprendeu (`contexto/COMO-REGISTRAR.md`). O guia do estilo está em `estilo/ESTILO.md`; preferências novas devem ser registradas lá.

## Atualizar (para quem já instalou)

```powershell
git pull
```

Seus arquivos em `bruto/`, `trabalho/` e `final/` não são tocados. Se o `git pull` trouxer um `package.json` novo em `ferramentas/kit-video-3d`, rode `npm install` nessa pasta; na dúvida, rode `.\instalar.ps1` de novo (ele só instala o que falta).

## O que há aqui

| Pasta | Conteúdo |
|---|---|
| `estilo/` | guia do estilo, referências de motion design, SFX, safe zones |
| `ferramentas/` | scripts Python do fluxo, `kit-hyperframes` (com `amostras/`), **`kit-agro-3d`** (drone e peças 3D de agro, modelo e exemplos), `kit-animacao-3d`, `kit-video-3d` |
| `.claude/skills/` | skills `transcricao`, `plano-de-edicao`, `edicao-no-estilo`, `video-3d-narrado` |
| `.agents/skills/` | skills da HyperFrames (ligadas em `.claude/skills` pelo instalador) |
| `contexto/` | o registro do que se aprende: decisões, armadilhas, projetos e `COMO-REGISTRAR.md` |
| `bruto/` `trabalho/` `final/` | seus vídeos originais, arquivos intermediários e entregas (ficam fora do Git) |

## Requisitos

Windows 10/11, ~30 GB livres, 8 GB de RAM (16 GB ideal), internet na instalação. GPU não é necessária. Conta Claude com Claude Code.

## Observações

- Não há biblioteca de mídia (B-roll) incluída: use seus próprios vídeos.
- `ferramentas/vozes.py` separa apresentador de videomaker pela intensidade da voz; só use se gravar assim.
- Os vídeos em `estilo/Vídeos de referencia motion design/` são referências de terceiros, para estudo.