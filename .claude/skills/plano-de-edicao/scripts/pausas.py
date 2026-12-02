"""Lista as pausas reais (silêncios) do áudio de um vídeo de bruto/, com FFmpeg.

Uso:  python .claude/skills/plano-de-edicao/scripts/pausas.py NOME_DO_VIDEO [--min 0.6] [--db -35]
Imprime linhas "inicio -> fim (duração)" em segundos, para conferir os limites de corte.
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--min", type=float, default=0.6, help="duração mínima da pausa, em s")
    ap.add_argument("--db", type=float, default=-35, help="nível abaixo do qual é silêncio")
    ap.add_argument("--projeto", default=".")
    a = ap.parse_args()
    raiz = Path(a.projeto).resolve()
    p = Path(a.video)
    if not p.is_file():
        achados = [f for f in (raiz / "bruto").glob("*") if a.video in (f.name, f.stem)]
        if len(achados) != 1:
            sys.exit(f"ERRO: '{a.video}' não encontrado em bruto/.")
        p = achados[0]
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(p), "-vn", "-af",
                        f"highpass=f=80,silencedetect=noise={a.db}dB:d={a.min}", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        sys.exit("ERRO no FFmpeg:\n" + r.stderr[-800:])
    ini = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", r.stderr)]
    fim = re.findall(r"silence_end: ([\d.]+) \| silence_duration: ([\d.]+)", r.stderr)
    for i, s in enumerate(ini):
        if i < len(fim):
            print(f"{max(s, 0):8.2f} -> {float(fim[i][0]):8.2f}  ({float(fim[i][1]):.2f}s)")
        else:
            print(f"{max(s, 0):8.2f} -> (até o fim)")
    print(f"{len(ini)} pausas >= {a.min}s com limiar {a.db} dB")


if __name__ == "__main__":
    main()
