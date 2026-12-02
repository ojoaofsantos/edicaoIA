"""Analisa vídeos de referência para montar/atualizar o guia de estilo.

Para cada vídeo da pasta de referências gera, em trabalho/analise-referencias/<id>/:
  folha.jpg     grade de quadros com o tempo impresso (para revisão visual)
  cortes.json   tempos de mudança de cena detectados + estatísticas de ritmo
  paleta.json   cores dominantes (amostradas de quadros espaçados)
E um resumo geral em trabalho/analise-referencias/resumo.json.

Uso:
  python ferramentas/analisar_referencias.py                 # todos
  python ferramentas/analisar_referencias.py --so 2726 2731  # só os que terminam com esses sufixos
  python ferramentas/analisar_referencias.py --limiar 0.25   # sensibilidade dos cortes
"""
from __future__ import annotations

import argparse
import json
import re
import statistics
import subprocess
import sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
REFS = RAIZ / "estilo" / "Vídeos de referencia motion design"
SAIDA = RAIZ / "trabalho" / "analise-referencias"

for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def rodar(cmd: list) -> subprocess.CompletedProcess:
    return subprocess.run([str(c) for c in cmd], capture_output=True, text=True,
                          encoding="utf-8", errors="replace")


def sonda(v: Path) -> dict:
    r = rodar(["ffprobe", "-v", "error", "-show_entries",
               "stream=codec_type,width,height,r_frame_rate:format=duration", "-of", "json", v])
    d = json.loads(r.stdout)
    vid = next(s for s in d["streams"] if s["codec_type"] == "video")
    n, _, den = vid["r_frame_rate"].partition("/")
    return {"largura": vid["width"], "altura": vid["height"],
            "fps": round(float(n) / float(den or 1), 3), "duracao": float(d["format"]["duration"]),
            "tem_audio": any(s["codec_type"] == "audio" for s in d["streams"])}


def cortes(v: Path, limiar: float) -> list[float]:
    r = rodar(["ffmpeg", "-nostdin", "-hide_banner", "-i", v, "-an", "-vf",
               f"scale=180:-2,select='gt(scene\\,{limiar})',showinfo", "-f", "null", "-"])
    return [round(float(t), 2) for t in re.findall(r"pts_time:([\d.]+)", r.stderr)]


def folha(v: Path, dur: float, destino: Path, n: int) -> None:
    """Grade de n quadros espaçados (4 colunas), com tempo impresso via drawbox-free label."""
    colunas = 4
    linhas = -(-n // colunas)
    passo = dur / n
    # drawtext precisa de fontfile no Windows (sem fontconfig); usa Arial do sistema.
    fonte = "C\\:/Windows/Fonts/arialbd.ttf"
    vf = (f"fps=1/{passo:.4f}:start_time={passo / 2:.3f},scale=270:-2,"
          f"drawtext=fontfile='{fonte}':text='%{{pts\\:hms}}':x=4:y=4:fontsize=18:"
          f"fontcolor=yellow:box=1:boxcolor=black@0.7,tile={colunas}x{linhas}:padding=3:color=black")
    r = rodar(["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y", "-i", v,
               "-frames:v", 1, "-vf", vf, "-q:v", 4, destino])
    if r.returncode:
        raise RuntimeError(r.stderr[-600:])


def paleta(v: Path, dur: float, k: int = 8) -> list[dict]:
    """Cores dominantes: amostra 12 quadros em 32x56, quantiza em passos de 32 e conta."""
    vf = f"fps=12/{dur:.3f},scale=32:56:flags=area,format=rgb24"
    r = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(v), "-vf", vf,
                        "-f", "rawvideo", "-"], capture_output=True)
    px = r.stdout
    c = Counter()
    for i in range(0, len(px) - 2, 3):
        c[(px[i] // 32 * 32 + 16, px[i + 1] // 32 * 32 + 16, px[i + 2] // 32 * 32 + 16)] += 1
    total = sum(c.values()) or 1
    return [{"hex": "#%02X%02X%02X" % rgb, "pct": round(100 * q / total, 1)}
            for rgb, q in c.most_common(k)]


def audio(v: Path) -> dict:
    r = rodar(["ffmpeg", "-nostdin", "-hide_banner", "-i", v, "-vn", "-af", "ebur128", "-f", "null", "-"])
    m = re.search(r"I:\s+(-?[\d.]+) LUFS", r.stderr[r.stderr.rfind("Summary"):])
    return {"lufs": float(m.group(1)) if m else None}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--so", nargs="*", help="sufixos dos arquivos a analisar")
    ap.add_argument("--limiar", type=float, default=0.30)
    a = ap.parse_args()
    videos = sorted(REFS.glob("*.mp4"))
    if a.so:
        videos = [v for v in videos if any(v.stem.endswith(s) for s in a.so)]
    SAIDA.mkdir(parents=True, exist_ok=True)
    resumo = {}
    for v in videos:
        rid = v.stem[-4:]
        pasta = SAIDA / rid
        pasta.mkdir(exist_ok=True)
        info = sonda(v)
        cs = cortes(v, a.limiar)
        planos = [b - a_ for a_, b in zip([0.0] + cs, cs + [info["duracao"]]) if b - a_ > 0.05]
        info["cortes"] = cs
        info["n_planos"] = len(planos)
        info["plano_medio_s"] = round(statistics.mean(planos), 2) if planos else None
        info["plano_mediano_s"] = round(statistics.median(planos), 2) if planos else None
        n = 16 if info["duracao"] <= 25 else (24 if info["duracao"] <= 50 else 32)
        folha(v, info["duracao"], pasta / "folha.jpg", n)
        info["paleta"] = paleta(v, info["duracao"])
        info.update(audio(v))
        info["arquivo"] = v.name
        (pasta / "cortes.json").write_text(json.dumps(info, ensure_ascii=False, indent=2), encoding="utf-8")
        resumo[rid] = {k: info[k] for k in ("arquivo", "largura", "altura", "fps", "duracao", "n_planos",
                                             "plano_medio_s", "plano_mediano_s", "lufs")}
        resumo[rid]["paleta_top3"] = [p["hex"] for p in info["paleta"][:3]]
        print(f"{rid}: {info['duracao']:.1f}s, {len(planos)} planos, "
              f"média {info['plano_medio_s']}s, {info['lufs']} LUFS")
    (SAIDA / "resumo.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Resumo:", SAIDA / "resumo.json")


if __name__ == "__main__":
    main()
