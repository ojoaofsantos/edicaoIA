"""Cria um projeto de vídeo 3D narrado (agro/drone) em trabalho/<nome>/ a partir do kit-agro-3d.

Uso:
  python ferramentas/kit-agro-3d/novo_projeto_3d.py NOME --narracao voz.mp3 [--roteiro roteiro.txt] [--referencia ref.mp4]

O que faz:
  1. Copia modelo/ (3d, audio, storyboard, motion_gerar.mjs) para trabalho/NOME/.
  2. Copia as peças de biblioteca/ (drone, motor, cafezal, ar, lavoura, mundo...) para trabalho/NOME/3d/.
  3. Copia a narração para audio/narracao_original.<ext>, o roteiro para audio/roteiro.txt
     e a referência (se houver) para referencia/original.<ext>.

O modelo é o vídeo "Volume × Gota" completo e funcionando: troque quadro a quadro (planos.js, anim.js,
storyboard/dados.mjs, CUE do motion_gerar.mjs). Passo a passo: ferramentas/kit-agro-3d/README.md.
"""
from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent
RAIZ = KIT.parent.parent

for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("nome", help="pasta do projeto em trabalho/ (sem espaços, ex.: deriva_soja)")
    ap.add_argument("--narracao", help="arquivo de áudio da narração (mp3, wav, m4a)")
    ap.add_argument("--roteiro", help="texto exato da narração (melhora o alinhamento das palavras)")
    ap.add_argument("--referencia", help="vídeo de referência a modelar (fica só em trabalho/, nunca no kit)")
    a = ap.parse_args()
    if " " in a.nome or "/" in a.nome or "\\" in a.nome:
        sys.exit("ERRO: use um nome simples, sem espaços nem barras.")
    dest = RAIZ / "trabalho" / a.nome
    if dest.exists() and any(dest.iterdir()):
        sys.exit(f"ERRO: {dest} já existe e não está vazia.")

    shutil.copytree(KIT / "modelo", dest, dirs_exist_ok=True)
    for f in (KIT / "biblioteca").glob("*.js"):
        shutil.copy2(f, dest / "3d" / f.name)
    for d in ("video3d", "conferencia", "referencia"):
        (dest / d).mkdir(exist_ok=True)
    (dest / "audio" / "roteiro.txt").unlink(missing_ok=True)  # o do modelo é de outro vídeo
    if a.narracao:
        src = Path(a.narracao)
        shutil.copy2(src, dest / "audio" / f"narracao_original{src.suffix.lower()}")
    if a.roteiro:
        shutil.copy2(a.roteiro, dest / "audio" / "roteiro.txt")
    if a.referencia:
        src = Path(a.referencia)
        shutil.copy2(src, dest / "referencia" / f"original{src.suffix.lower()}")

    rel = dest.relative_to(RAIZ).as_posix()
    narr = next(iter(sorted((dest / "audio").glob("narracao_original.*"))), None)
    narr = narr.name if narr else "narracao_original.mp3"
    print(f"Projeto criado: {rel}")
    print(f"""Próximos passos (detalhes no README do kit):
  1. python ferramentas/palavras.py {rel}/audio/{narr} --texto {rel}/audio/roteiro.txt --saida {rel}/audio/palavras_bruto.json
  2. python {rel}/audio/cortar_silencios.py
  3. storyboard: editar 3d/planos.js, 3d/anim.js (SEGMENTOS), storyboard/dados.mjs (QUADROS, INFO)
     node {rel}/3d/render.mjs --escala 0.5   e   node {rel}/storyboard/montar.mjs   → mostrar o PDF e esperar aprovação
  4. node {rel}/3d/video.mjs --workers N
  5. python ferramentas/kit-agro-3d/preparar_motion.py {rel}
  6. hyperframes check / snapshot / render em {rel}/motion  →  finalizar.py""")


if __name__ == "__main__":
    main()
