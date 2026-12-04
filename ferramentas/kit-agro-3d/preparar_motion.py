"""Monta a camada de motion (HyperFrames) de um projeto 3D narrado, depois do render do 3D.

Uso:
  python ferramentas/kit-agro-3d/preparar_motion.py trabalho/NOME [--look noite]

Precisa de: video3d/base3d.mp4 e video3d/ancoras.json (de 3d/video.mjs), audio/narracao_cortada.wav e
audio/palavras.json (de audio/cortar_silencios.py), storyboard/dados.mjs e motion_gerar.mjs.

O que faz:
  1. Cria motion/ com ferramentas/novo_projeto.py (estilo embutido, SFX, voz, palavras), se ainda não existir.
  2. Copia a base 3D para motion/assets/base3d.mp4 com etiquetas BT.709 (sem reencodar) — sem etiqueta o
     Chrome do render clareia e dessatura a imagem.
  3. Converte video3d/ancoras.json em motion/assets/ancoras.js (posição na tela de cada ponto 3D, quadro a quadro).
  4. Reescreve motion/index.html: base 3D < motion < legendas, voz, e um SFX por transição marcada em
     SEGMENTOS (anim.js): blur→whoosh, flash→shutter, push→camera_motion, zoom→swoosh, slide→whoosh, comic→paper_bag.
  5. Roda motion_gerar.mjs (gera compositions/motion.html e legendas.html a partir do storyboard).
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent.parent
for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding="utf-8")
    except Exception:
        pass

# transição → (efeito, adiantamento em s, duração máx., volume) — valores usados nos vídeos entregues
SFX = {
    "blur": ("whoosh", 0.06, 0.45, 0.40),
    "slide": ("whoosh", 0.06, 0.45, 0.40),
    "flash": ("shutter", 0.02, 0.18, 0.50),
    "push": ("camera_motion", 0.10, 0.70, 0.38),
    "zoom": ("swoosh", 0.04, 0.25, 0.36),
    "comic": ("paper_bag", 0.05, 0.50, 0.40),
}


def dur(arq: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arq)],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def segmentos(anim: Path):
    src = anim.read_text(encoding="utf-8")
    i = src.index("export const SEGMENTOS = ")
    bloco = src[i: src.index("];", i)]
    return [(m[0], float(m[1]), m[2] or None)
            for m in re.findall(r"\[\s*'([\w-]+)'\s*,\s*([\d.]+)\s*(?:,\s*'(\w+)')?\s*\]", bloco)]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("projeto")
    ap.add_argument("--look", default="noite", choices=["claro", "noite", "estudio", "papel"])
    ap.add_argument("--sem-som", default="", help="quadros com transição mas SEM efeito sonoro, ex.: q07,q17 "
                    "(siga a seção SOM do storyboard aprovado: ≈ 1 efeito a cada 12 s)")
    a = ap.parse_args()
    sem_som = {x.strip() for x in a.sem_som.split(",") if x.strip()}
    P = Path(a.projeto).resolve()
    base, anc = P / "video3d" / "base3d.mp4", P / "video3d" / "ancoras.json"
    voz, pal = P / "audio" / "narracao_cortada.wav", P / "audio" / "palavras.json"
    for f in (base, anc, voz, pal, P / "3d" / "anim.js", P / "motion_gerar.mjs"):
        if not f.exists():
            sys.exit(f"ERRO: falta {f.relative_to(P)}")
    M = P / "motion"
    if not M.exists():
        subprocess.run([sys.executable, str(RAIZ / "ferramentas" / "novo_projeto.py"), str(M),
                        "--audio", str(voz), "--palavras", str(pal), "--look", a.look], check=True)
    else:  # voz e palavras podem ter mudado
        shutil.copy2(voz, M / "assets" / "voz.wav")
        (M / "assets" / "palavras.js").write_text(
            "window.PALAVRAS = " + pal.read_text(encoding="utf-8").replace("\n", "") + ";\n", encoding="utf-8")

    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(base), "-c", "copy",
                    "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
                    "-movflags", "+faststart", str(M / "assets" / "base3d.mp4")], check=True)
    (M / "assets" / "ancoras.js").write_text("window.ANCORAS = " + anc.read_text(encoding="utf-8").strip() + ";\n",
                                             encoding="utf-8")

    D, Dv = round(dur(M / "assets" / "base3d.mp4"), 3), round(dur(voz), 2)
    fx = []
    for sid, de, trans in segmentos(P / "3d" / "anim.js"):
        if trans in SFX and sid not in sem_som:
            nome, adianta, dmax, vol = SFX[trans]
            arq = M / "assets" / "sfx" / f"{nome}.wav"
            d = round(min(dmax, dur(arq)), 2)
            fx.append(f'      <audio id="fx-{sid}" class="clip" src="assets/sfx/{nome}.wav" data-start="{max(0, de - adianta):.2f}" '
                      f'data-duration="{d}" data-track-index="8" data-volume="{vol}"></audio>')
    corpo = f"""    <div id="root" data-composition-id="main" data-start="0" data-duration="{D}" data-width="1080" data-height="1920">
      <!-- Camadas: 3D (../3d) < motion < legendas. Storyboard aprovado: ../storyboard/dados.mjs. GERADO por preparar_motion.py -->
      <video id="base" class="clip" src="assets/base3d.mp4" data-start="0" data-duration="{D}" data-track-index="0" muted playsinline
        style="position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover;z-index:0"></video>
      <div id="motion" class="clip" data-composition-id="motion" data-composition-src="compositions/motion.html" data-start="0" data-duration="{D}"
        data-track-index="4" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:4"></div>
      <div id="legendas" class="clip" data-composition-id="legendas" data-composition-src="compositions/legendas.html" data-start="0" data-duration="{D}"
        data-track-index="5" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index:5"></div>
      <audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-duration="{Dv}" data-track-index="9" data-volume="1"></audio>
      <!-- SFX só nas transições marcadas em SEGMENTOS (anim.js) -->
{chr(10).join(fx)}
    </div>"""
    html = (M / "index.html").read_text(encoding="utf-8")
    if 'src="assets/ancoras.js"' not in html:
        html = html.replace('<script src="assets/estilo.js"></script>',
                            '<script src="assets/ancoras.js"></script>\n    <script src="assets/estilo.js"></script>')
    html = re.sub(r'<body class="look-\w+">', f'<body class="look-{a.look}">', html)
    html = re.sub(r'    <div id="root".*?\n    </div>\n(?=    <script>)', corpo.replace("\\", "\\\\") + "\n", html, flags=re.S)
    (M / "index.html").write_text(html, encoding="utf-8")
    (M / "compositions").mkdir(exist_ok=True)
    subprocess.run(["node", str(P / "motion_gerar.mjs")], check=True, cwd=P)
    print(f"motion pronto: {M.relative_to(RAIZ).as_posix()} · {D} s · {len(fx)} SFX")
    print("Agora: hyperframes check → snapshot nos tempos dos quadros (conferir contra o storyboard) → render → finalizar.py")


if __name__ == "__main__":
    main()
