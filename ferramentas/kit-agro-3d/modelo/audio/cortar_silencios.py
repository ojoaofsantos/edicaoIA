"""Pausas da narração > 0,14 s viram ~0,12 s; leva as palavras ao tempo novo e corrige a grafia."""
import json, re, subprocess, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
OUT = Path(__file__).parent
SRC = next(iter(sorted(OUT.glob("narracao_original.*"))), None)
if SRC is None:
    sys.exit("coloque a narração em audio/narracao_original.<mp3|wav|m4a>")
PAUSA = 0.12
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(SRC)],
                           capture_output=True, text=True).stdout)
log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(SRC), "-af", "silencedetect=noise=-34dB:d=0.14", "-f", "null", "-"],
                     capture_output=True, text=True, errors="replace").stderr
sil = list(zip([float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)],
               [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]))
keep, t = [], 0.0
for s, e in sil:
    if e >= dur - 0.02:
        keep.append((t, min(dur, s + 0.10))); t = None; break
    keep.append((t, s + PAUSA / 2)); t = e - PAUSA / 2
if t is not None:
    keep.append((t, dur))
filtros, rot = [], []
for i, (a, b) in enumerate(keep):
    d = b - a
    filtros.append(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st={d-0.004:.4f}:d=0.004[a{i}]")
    rot.append(f"[a{i}]")
fc = ";".join(filtros) + ";" + "".join(rot) + f"concat=n={len(keep)}:v=0:a=1[out]"
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(SRC), "-filter_complex", fc, "-map", "[out]",
                "-ar", "48000", "-ac", "2", str(OUT / "narracao_cortada.wav")], check=True)
mapa, acc = [], 0.0
for a, b in keep:
    mapa.append({"original_inicio": round(a, 4), "original_fim": round(b, 4), "corte_inicio": round(acc, 4)}); acc += b - a

def novo(t):
    for m in mapa:
        if m["original_inicio"] - 1e-6 <= t <= m["original_fim"] + 1e-6:
            return round(m["corte_inicio"] + t - m["original_inicio"], 3)
    m = min(mapa, key=lambda m: min(abs(t - m["original_inicio"]), abs(t - m["original_fim"])))
    tt = min(max(t, m["original_inicio"]), m["original_fim"])
    return round(m["corte_inicio"] + tt - m["original_inicio"], 3)

pal = json.loads((OUT / "palavras_bruto.json").read_text(encoding="utf-8"))
for p in pal:
    p["start"], p["end"] = novo(p["start"]), novo(p["end"])
(OUT / "palavras.json").write_text(json.dumps(pal, ensure_ascii=False, indent=1), encoding="utf-8")
(OUT / "mapa.json").write_text(json.dumps(mapa, indent=1), encoding="utf-8")
print(f"{len(keep)} trechos · {dur:.2f} s → {acc:.2f} s")
print("  ".join(f"{i}:{p['text']}@{p['start']:.2f}" for i, p in enumerate(pal)))
