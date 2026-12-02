"""Cria um projeto HyperFrames 9:16 já com o kit de estilo, sons e tempos das palavras.

Uso:
  python ferramentas/novo_projeto.py PASTA_DESTINO [--audio voz.wav] [--video corte.mp4]
                                     [--palavras palavras.json] [--look estudio]

O que faz:
  1. `hyperframes init` em retrato (1080×1920), sem baixar skills.
  2. Copia ferramentas/kit-hyperframes/assets (estilo.css, estilo.js) e estilo/sfx/*.wav para assets/.
  3. Copia a voz/vídeo para assets/ e gera assets/palavras.js (window.PALAVRAS) para sincronizar.
  4. Escreve um index.html base com fundo, legendas e voz, pronto para receber cenas em compositions/.
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
KIT = RAIZ / "ferramentas" / "kit-hyperframes"
SFX = RAIZ / "estilo" / "sfx"

for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def duracao(arq: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arq)],
                       capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


BASE = """<!doctype html>
<html lang="pt-BR" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
{estilo}
    <script src="assets/palavras.js"></script>
    <script src="assets/estilo.js"></script>
  </head>
  <body class="look-{look}">
    <div id="root" data-composition-id="main" data-start="0" data-duration="{dur}" data-width="1080" data-height="1920">
      <div class="fundo"></div>
      <!-- cenas: <div id="c1" data-composition-id="c1" data-composition-src="compositions/c1.html"
                 data-start="0" data-duration="3" data-track-index="1" data-track-kind="graphics"
                 data-width="1080" data-height="1920"></div> -->
{voz}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("destino")
    ap.add_argument("--audio")
    ap.add_argument("--video")
    ap.add_argument("--palavras")
    ap.add_argument("--look", default="estudio", choices=["claro", "noite", "estudio", "papel"])
    a = ap.parse_args()
    dest = Path(a.destino).resolve()
    if dest.exists() and any(dest.iterdir()):
        sys.exit(f"ERRO: {dest} já existe e não está vazia.")
    dest.parent.mkdir(parents=True, exist_ok=True)
    hf = shutil.which("hyperframes")
    cmd = ([hf] if hf else ["npx", "--yes", "hyperframes"]) + [
        "init", dest.name, "--non-interactive", "--skip-skills", "--skip-transcribe", "--resolution", "portrait"]
    subprocess.run(cmd, cwd=dest.parent, check=True, capture_output=True, shell=sys.platform == "win32")

    assets = dest / "assets"
    (assets / "sfx").mkdir(parents=True, exist_ok=True)
    for f in (KIT / "assets").iterdir():
        shutil.copy2(f, assets / f.name)
    for f in SFX.glob("*.wav"):
        shutil.copy2(f, assets / "sfx" / f.name)
    (dest / "compositions").mkdir(exist_ok=True)

    dur, voz = 10.0, ""
    if a.audio:
        src = Path(a.audio)
        shutil.copy2(src, assets / ("voz" + src.suffix))
        dur = round(duracao(src) + 0.4, 2)
        voz = (f'      <audio id="voz" class="clip" src="assets/voz{src.suffix}" data-start="0" '
               f'data-duration="{dur}" data-track-index="9" data-volume="1"></audio>')
    if a.video:
        src = Path(a.video)
        shutil.copy2(src, assets / ("camera" + src.suffix))
        dur = max(dur, round(duracao(src), 2))
    palavras = json.loads(Path(a.palavras).read_text(encoding="utf-8")) if a.palavras else []
    (assets / "palavras.js").write_text("window.PALAVRAS = " + json.dumps(palavras, ensure_ascii=False) + ";\n",
                                        encoding="utf-8")
    # Embutido no HTML: o render da HyperFrames só baixa fontes citadas no próprio HTML (CSS externo é ignorado).
    css = (KIT / "assets" / "estilo.css").read_text(encoding="utf-8")
    estilo = "\n".join([
        "    <!-- estilo.css embutido (fonte: ferramentas/kit-hyperframes/assets/estilo.css) -->",
        '    <style id="estilo-kit">', css, "    </style>"])
    (dest / "index.html").write_text(BASE.format(look=a.look, dur=dur, voz=voz, estilo=estilo), encoding="utf-8")
    print(f"Projeto criado: {dest}  ({dur}s, look-{a.look}, {len(palavras)} palavras)")


if __name__ == "__main__":
    main()
