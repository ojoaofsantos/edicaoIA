"""Separa a voz do APRESENTADOR da voz do VIDEOMAKER (quem dita o roteiro atrás da câmera).

Regra de João: o apresentador usa o microfone de lapela e sai SEMPRE mais alto no áudio; o videomaker
fala longe do microfone e sai mais baixo. A voz do videomaker NUNCA pode ir para o vídeo final.

Como funciona:
  1. lê as palavras com tempo (JSON do ferramentas/palavras.py: [{text,start,end}, ...]);
  2. agrupa em frases (pausa > --pausa s);
  3. mede o volume (RMS em dBFS) de cada palavra e de cada frase no áudio do vídeo;
  4. separa em dois grupos pelo maior salto entre os volumes das frases (k-means 1D com 2 grupos);
  5. marca cada frase como APRESENTADOR (grupo alto) ou VIDEOMAKER (grupo baixo).
  Frases mistas (o videomaker dita e o apresentador repete em seguida, sem pausa) aparecem como
  palavras com rótulos diferentes dentro da mesma frase — o relatório mostra palavra a palavra.

Uso:
  python ferramentas/vozes.py bruto/VIDEO.MP4 --palavras trabalho/VIDEO/palavras_bruto.json
  python ferramentas/vozes.py ... --checar trabalho/plano_VIDEO.json   # confere os trechos_mantidos

Saída: trabalho/<video>/vozes.json + relatório no terminal. Com --checar, aponta trechos mantidos que
contêm palavras do videomaker (o plano NÃO pode ter nenhum).
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
SR = 16000


def audio(video: Path) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", str(video), "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32)


def db(x: np.ndarray) -> float:
    if len(x) == 0:
        return -120.0
    return float(20 * np.log10(np.sqrt(np.mean(x.astype(np.float64) ** 2)) + 1e-9))


def nivel(sinal, a, b):
    """Volume da fala no intervalo: RMS das janelas de 30 ms mais fortes (ignora as pausas entre sílabas)."""
    seg = sinal[int(a * SR):int(b * SR)]
    if len(seg) < SR * 0.03:
        return db(seg)
    n = int(SR * 0.03)
    jan = [db(seg[i:i + n]) for i in range(0, len(seg) - n + 1, n)]
    jan.sort(reverse=True)
    topo = jan[:max(1, len(jan) // 2)]
    return float(np.mean(topo))


def dois_grupos(v):
    v = np.array(v)
    c = np.array([v.min(), v.max()])
    for _ in range(50):
        g = np.abs(v[:, None] - c[None, :]).argmin(1)
        novo = np.array([v[g == k].mean() if np.any(g == k) else c[k] for k in range(2)])
        if np.allclose(novo, c):
            break
        c = novo
    return (c[0] + c[1]) / 2, c


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--palavras", required=True)
    ap.add_argument("--pausa", type=float, default=0.45, help="pausa que separa frases (s)")
    ap.add_argument("--limiar", type=float, help="força o limiar em dBFS (padrão: automático)")
    ap.add_argument("--checar", help="plano .json: confere se algum trecho mantido tem voz do videomaker")
    ap.add_argument("--saida")
    a = ap.parse_args()
    video = Path(a.video) if Path(a.video).is_absolute() else RAIZ / a.video
    ws = json.loads(Path(a.palavras).read_text(encoding="utf-8"))
    s = audio(video)
    for w in ws:
        w["db"] = round(nivel(s, w["start"], max(w["end"], w["start"] + 0.06)), 1)
    frases, cur = [], []
    for w in ws:
        if cur and w["start"] - cur[-1]["end"] > a.pausa:
            frases.append(cur); cur = []
        cur.append(w)
    if cur:
        frases.append(cur)
    niv = [nivel(s, f[0]["start"], f[-1]["end"]) for f in frases]
    lim, centros = dois_grupos(niv)
    if a.limiar is not None:
        lim = a.limiar
    print(f"Grupos: videomaker ≈ {centros.min():.1f} dBFS · apresentador ≈ {centros.max():.1f} dBFS · limiar {lim:.1f}")
    if centros.max() - centros.min() < 6:
        print("AVISO: diferença < 6 dB entre os grupos — confira pelo conteúdo (o videomaker dita, o apresentador repete).")
    saida = []
    for f, n in zip(frases, niv):
        quem = "APRESENTADOR" if n >= lim else "VIDEOMAKER"
        for w in f:
            w["voz"] = "apresentador" if w["db"] >= lim - 3 else "videomaker"  # tolerância por palavra
        txt = " ".join(w["text"].strip() for w in f)
        print(f"{f[0]['start']:7.2f}–{f[-1]['end']:7.2f}  {n:6.1f} dB  {quem:12s}  {txt}")
        saida.append({"inicio": f[0]["start"], "fim": f[-1]["end"], "db": round(n, 1), "voz": quem.lower(), "texto": txt,
                      "palavras": [{"t": w["start"], "texto": w["text"].strip(), "db": w["db"], "voz": w["voz"]} for w in f]})
    out = Path(a.saida) if a.saida else RAIZ / "trabalho" / video.stem / "vozes.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"limiar_db": round(lim, 1), "frases": saida}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"→ {out}")
    if a.checar:
        plano = json.loads(Path(a.checar).read_text(encoding="utf-8"))
        ruins = 0
        for t in plano.get("trechos_mantidos", []):
            n = nivel(s, t["inicio"], t["fim"])
            fracos = [w for w in ws if w["start"] >= t["inicio"] - 0.02 and w["end"] <= t["fim"] + 0.02 and w["db"] < lim - 3]
            marca = "OK " if n >= lim and not fracos else "VIDEOMAKER?"
            if marca != "OK ":
                ruins += 1
            print(f"  {marca} {t.get('id','')}: {t['inicio']:.2f}–{t['fim']:.2f}  {n:.1f} dB  " +
                  (f"palavras baixas: {' '.join(w['text'].strip() for w in fracos)}" if fracos else ""))
        sys.exit(1 if ruins else 0)


if __name__ == "__main__":
    main()
