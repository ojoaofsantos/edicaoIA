"""Finaliza um vídeo renderizado: loudness de plataforma + conferência visual.

Uso:
  python ferramentas/finalizar.py ENTRADA.mp4 [--saida final/x.mp4] [--lufs -14] [--no-lugar]

- --trilha musica.wav: mixa a trilha --trilha-db (18) dB abaixo da voz, com ducking (sidechain) quando há fala.
- Normaliza o áudio em 2 passadas (EBU R128) para -14 LUFS integrados, pico ≤ -1 dBTP; vídeo copiado sem recodificar.
- --limite 0.85: limitador de pico a 192 kHz depois do loudnorm (padrão ligado; 0 desliga).
- Gera trabalho/conferencia/<nome>_quadros.jpg (16 quadros com tempo) para revisar antes de entregar.
- Imprime um resumo: duração, resolução, fps, LUFS final.
--no-lugar: substitui o próprio arquivo de entrada.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def ff(*args, capturar=True):
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", *map(str, args)],
                       capture_output=capturar, text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        sys.exit("ERRO no FFmpeg:\n" + (r.stderr or "")[-1200:])
    return r


def medir_lufs(arq: Path) -> float:
    r = ff("-i", arq, "-vn", "-af", "ebur128", "-f", "null", "-")
    m = re.search(r"I:\s+(-?[\d.]+) LUFS", r.stderr[r.stderr.rfind("Summary"):])
    return float(m.group(1)) if m else -23.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("entrada")
    ap.add_argument("--saida")
    ap.add_argument("--lufs", type=float, default=-14.0)
    ap.add_argument("--no-lugar", action="store_true")
    ap.add_argument("--trilha", help="música de fundo (wav/mp3) a mixar sob a voz, com ducking")
    ap.add_argument("--trilha-db", type=float, default=18.0, help="quantos dB a trilha fica abaixo da voz")
    ap.add_argument("--limite", type=float, default=0.85,
                    help="teto do limitador de pico (linear; 0.85 ≈ −1,4 dBFS). 0 desliga")
    a = ap.parse_args()
    ent = Path(a.entrada).resolve()
    if a.no_lugar:
        saida = ent.with_name(ent.stem + ".tmp" + ent.suffix)
    else:
        saida = Path(a.saida).resolve() if a.saida else ent.with_name(ent.stem + "_final" + ent.suffix)

    alvo = f"I={a.lufs}:TP=-1.0:LRA=11"
    fonte_audio = ent
    tmp = None
    if a.trilha:
        # 1) trilha N dB abaixo da voz (medido em LUFS) + ducking: abaixa mais quando há fala
        lufs_voz, lufs_mus = medir_lufs(ent), medir_lufs(Path(a.trilha))
        ganho = (lufs_voz - a.trilha_db) - lufs_mus
        tmp = saida.with_name(saida.stem + ".mix.wav")
        ff("-loglevel", "error", "-y", "-i", ent, "-i", a.trilha, "-filter_complex",
           f"[0:a]aresample=48000,asplit=2[voz][sc];[1:a]aresample=48000,volume={ganho:.2f}dB[m];"
           "[m][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[md];"
           "[voz][md]amix=inputs=2:normalize=0:duration=first[mx]",
           "-map", "[mx]", "-c:a", "pcm_s16le", tmp)
        fonte_audio = tmp
        print(f"Trilha mixada {a.trilha_db:g} dB abaixo da voz (ganho {ganho:+.1f} dB) com ducking")
    r = ff("-i", fonte_audio, "-vn", "-af", f"loudnorm={alvo}:print_format=json", "-f", "null", "-")
    m = json.loads(r.stderr[r.stderr.rfind("{"): r.stderr.rfind("}") + 1])
    filtro = (f"loudnorm={alvo}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
              f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:"
              f"offset={m['target_offset']}:linear=true")
    # loudnorm sozinho deixava o pico em ≈ −0,1 dBTP depois do AAC (vídeos 3D de 01–03/12/2026).
    # Limitador a 192 kHz (aproxima o pico real) com folga para o encoder: −1 dBTP garantido.
    if a.limite > 0:
        filtro += f",aresample=192000,alimiter=limit={a.limite}:level=false:attack=1:release=60,aresample=48000"
    ff("-loglevel", "error", "-y", "-i", ent, "-i", fonte_audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
       "-af", filtro, "-ar", "48000", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-shortest", saida)
    if tmp:
        tmp.unlink(missing_ok=True)
    if a.no_lugar:
        saida.replace(ent)
        saida = ent

    sonda = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                                       "format=duration:stream=width,height,r_frame_rate", "-of", "json", str(saida)],
                                      capture_output=True, text=True).stdout)
    dur = float(sonda["format"]["duration"])
    v = next(s for s in sonda["streams"] if s.get("width"))
    r = ff("-i", saida, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-")
    resumo = r.stderr[r.stderr.rfind("Summary"):]
    lufs = re.search(r"I:\s+(-?[\d.]+) LUFS", resumo)
    pico = re.search(r"Peak:\s+(-?[\d.]+) dBFS", resumo)

    conf = Path(__file__).resolve().parent.parent / "trabalho" / "conferencia"  # final/ fica só com entregas
    conf.mkdir(parents=True, exist_ok=True)
    folha = conf / (saida.stem + "_quadros.jpg")
    passo = dur / 16
    fonte = "C\\:/Windows/Fonts/arialbd.ttf"
    ff("-loglevel", "error", "-y", "-i", saida, "-frames:v", 1, "-vf",
       f"fps=1/{passo:.4f}:start_time={passo / 2:.3f},scale=270:-2,"
       f"drawtext=fontfile='{fonte}':text='%{{pts\\:hms}}':x=4:y=4:fontsize=18:fontcolor=yellow:box=1:boxcolor=black@0.7,"
       "tile=8x2:padding=3:color=black", "-q:v", 4, folha)
    print(f"{saida.name}: {dur:.2f}s · {v['width']}x{v['height']} · {v['r_frame_rate']} fps · "
          f"{lufs.group(1) if lufs else '?'} LUFS · pico {pico.group(1) if pico else '?'} dBTP")
    print("Quadros para revisão:", folha)
    if pico and float(pico.group(1)) > -1.0:
        print(f"ATENÇÃO: pico {pico.group(1)} dBTP acima de −1. Rode de novo com --limite 0.8.")


if __name__ == "__main__":
    main()
