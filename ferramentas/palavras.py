"""Tempo de cada PALAVRA da fala (Whisper local, português) para sincronizar letreiros e legendas.

Uso:
  python ferramentas/palavras.py ARQUIVO [--modelo small] [--saida caminho.json] [--texto roteiro.txt]

Saída (JSON, lista):  [{"id": "w0", "text": "Você", "start": 0.12, "end": 0.38}, ...]
Formato igual ao que a HyperFrames espera para legendas (references/captions.md).

--texto: quando o roteiro exato é conhecido (ex.: narração gerada), as palavras do roteiro
substituem as reconhecidas, mantendo os tempos do Whisper (casamento por posição).
Palavras que começam dentro do silêncio final são descartadas (Whisper "inventa" fala no silêncio).
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def silencio_final(arquivo: Path) -> float | None:
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(arquivo), "-vn", "-af",
                        "silencedetect=noise=-35dB:d=0.6", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    inicios = re.findall(r"silence_start: ([\d.]+)", r.stderr)
    fins = re.findall(r"silence_end: ([\d.]+)", r.stderr)
    if inicios and len(inicios) > len(fins):  # silêncio que vai até o fim do arquivo
        return float(inicios[-1])
    return None


def _norm(t: str) -> str:
    import unicodedata
    t = unicodedata.normalize("NFD", t.lower())
    return "".join(c for c in t if c.isalnum())


def alinhar(roteiro: list[str], reconhecidas: list[dict]) -> list[dict]:
    """Dá a cada palavra do roteiro o tempo da palavra reconhecida correspondente.

    Casamento aproximado (difflib) sobre as formas normalizadas; palavras do roteiro sem par
    recebem tempo interpolado entre os vizinhos casados. Resultado: grafia do roteiro + tempos reais.
    """
    from difflib import SequenceMatcher
    a = [_norm(t) for t in roteiro]
    b = [_norm(w["text"]) for w in reconhecidas]
    par: dict[int, dict] = {}
    for blk in SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            par[blk.a + k] = reconhecidas[blk.b + k]
    fim_total = reconhecidas[-1]["end"] if reconhecidas else 0.0
    saida = []
    for i, t in enumerate(roteiro):
        if i in par:
            w = par[i]
            saida.append({"text": t, "start": w["start"], "end": w["end"], "prob": w["prob"]})
            continue
        ant = max((j for j in par if j < i), default=None)
        prox = min((j for j in par if j > i), default=None)
        t0 = par[ant]["end"] if ant is not None else 0.0
        t1 = par[prox]["start"] if prox is not None else fim_total
        # distribui as palavras sem par entre t0 e t1, proporcional ao tamanho
        bloco = [j for j in range((ant if ant is not None else -1) + 1, prox if prox is not None else len(roteiro))]
        pesos = [max(len(roteiro[j]), 2) for j in bloco]
        antes = sum(pesos[:bloco.index(i)])
        dur = (t1 - t0) / max(sum(pesos), 1)
        ini = t0 + antes * dur
        saida.append({"text": t, "start": round(ini, 3), "end": round(ini + pesos[bloco.index(i)] * dur, 3),
                      "prob": 0.0, "interpolada": True})
    n = sum(1 for w in saida if w.get("interpolada"))
    if n:
        print(f"AVISO: {n} de {len(saida)} palavras do roteiro tiveram o tempo interpolado.", file=sys.stderr)
    return saida


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("arquivo")
    ap.add_argument("--modelo", default="small")
    ap.add_argument("--saida")
    ap.add_argument("--texto", help="roteiro exato (.txt) para corrigir a grafia das palavras")
    a = ap.parse_args()
    arq = Path(a.arquivo).resolve()
    saida = Path(a.saida) if a.saida else arq.with_name(arq.stem + "_palavras.json")

    import whisper
    modelos = RAIZ / "trabalho" / "modelos-whisper"
    modelos.mkdir(parents=True, exist_ok=True)
    m = whisper.load_model(a.modelo, download_root=str(modelos))
    prompt = Path(a.texto).read_text(encoding="utf-8-sig").strip() if a.texto else None
    r = m.transcribe(str(arq), language="pt", fp16=False, word_timestamps=True,
                     condition_on_previous_text=False, temperature=0.0)
    palavras = [w for seg in r["segments"] for w in seg.get("words", [])]
    corte = silencio_final(arq)
    if corte is not None:
        palavras = [w for w in palavras if w["start"] < corte]

    lista = [{"text": w["word"].strip(), "start": round(w["start"], 3), "end": round(w["end"], 3),
              "prob": round(w.get("probability", 1.0), 2)} for w in palavras if w["word"].strip()]
    if a.texto:
        lista = alinhar(prompt.split(), lista)
    for i, w in enumerate(lista):
        w["id"] = f"w{i}"
    saida.write_text(json.dumps(lista, ensure_ascii=False, indent=1), encoding="utf-8")
    duvidosas = [w["text"] for w in lista if w["prob"] < 0.5]
    print(f"{len(lista)} palavras → {saida}")
    if duvidosas:
        print("Baixa confiança (revisar):", ", ".join(duvidosas))


if __name__ == "__main__":
    main()
