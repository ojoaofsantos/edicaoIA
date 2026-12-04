"""Separa um bruto longo com muitos takes repetidos em falas (por atividade de voz) e transcreve cada uma.

Uso:
  python ferramentas/segmentar_falas.py bruto/VIDEO.MOV [--modelo medium] [--prompt "termos, marcas"] [--saida ...]

Por quê: o Whisper sobre o bruto inteiro erra os tempos quando a mesma frase é repetida várias vezes
(gravações de tráfego pago/IMG_2406, 04/12/2026). Transcrever cada fala isolada dá tempos confiáveis.

Saída: trabalho/<video>/falas.json  [{i, ini, fim, db, texto, palavras:[{text,start,end,prob}]}]
  - ini/fim: limites da fala no bruto (silêncio < -35 dB por ≥ 0,25 s separa falas; falas a < 0,45 s se juntam)
  - db: volume médio da fala (voz baixa = videomaker ditando; confirme com ferramentas/vozes.py)
Depois: escolha a última tomada boa de cada frase e monte os trechos_mantidos do plano
(dividindo nas pausas internas > 0,15 s, como no resto do fluxo).
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--modelo", default="medium", help="small é mais rápido; medium acerta mais em takes repetidos")
    ap.add_argument("--prompt", default="", help="vocabulário do vídeo para o Whisper (marcas, termos técnicos)")
    ap.add_argument("--ruido", default="-35dB")
    ap.add_argument("--saida")
    a = ap.parse_args()
    video = Path(a.video)
    saida = Path(a.saida) if a.saida else RAIZ / "trabalho" / video.stem / "falas.json"
    saida.parent.mkdir(parents=True, exist_ok=True)

    wav = saida.parent / "audio_16k.wav"
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(video), "-vn", "-ac", "1", "-ar", "16000", str(wav)], check=True)
    log = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(wav), "-af", f"silencedetect=noise={a.ruido}:d=0.25",
                          "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)],
                               capture_output=True, text=True).stdout)
    ini = [max(0.0, float(x)) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]
    fim = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    sil = [(s, fim[i] if i < len(fim) else dur) for i, s in enumerate(ini)]

    fala, t = [], 0.0
    for s, e in sil:
        if s - t > 0.12:
            fala.append([t, s])
        t = e
    if dur - t > 0.12:
        fala.append([t, dur])
    juntas = []
    for f in fala:
        if juntas and f[0] - juntas[-1][1] < 0.45:
            juntas[-1][1] = f[1]
        else:
            juntas.append(f)
    print(f"{len(juntas)} falas em {dur:.1f} s")

    import whisper
    SR = 16000
    audio = whisper.load_audio(str(wav))
    m = whisper.load_model(a.modelo, download_root=str(RAIZ / "trabalho" / "modelos-whisper"))
    out = []
    for k, (ia, ib) in enumerate(juntas):
        a2, b2 = max(0, ia - 0.25), min(dur, ib + 0.25)
        core = audio[int(ia * SR):int(ib * SR)]
        db = float(20 * np.log10(np.sqrt(np.mean(core ** 2)) + 1e-9))
        item = {"i": k, "ini": round(ia, 2), "fim": round(ib, 2), "db": round(db, 1), "texto": "", "palavras": []}
        if ib - ia >= 0.3 and db > -42:
            r = m.transcribe(audio[int(a2 * SR):int(b2 * SR)], language="pt", word_timestamps=True,
                             condition_on_previous_text=False, temperature=0, initial_prompt=a.prompt or None)
            ws = [{"text": w["word"].strip(), "start": round(a2 + w["start"], 2), "end": round(a2 + w["end"], 2),
                   "prob": round(w.get("probability", 0), 2)} for sg in r["segments"] for w in sg.get("words", [])]
            item["palavras"], item["texto"] = ws, " ".join(w["text"] for w in ws)
        out.append(item)
        print(f'{k:3d} {ia:7.2f}-{ib:7.2f} {db:6.1f} dB | {item["texto"]}', flush=True)
    saida.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    wav.unlink(missing_ok=True)
    print("salvo:", saida)


if __name__ == "__main__":
    main()
