"""Transcreve um vídeo/áudio da pasta bruto/ com Whisper local, em português.

Uso (rode a partir da pasta do projeto):
    python .claude/skills/transcricao/scripts/transcrever.py [arquivo] [--modelo small]

Saída em trabalho/:
    <nome>_transcricao.txt   linhas  [HH:MM:SS.mmm --> HH:MM:SS.mmm] texto
    <nome>_transcricao.json  mesmos segmentos, com tempos em segundos
"""
import argparse
import json
import sys
from pathlib import Path

VIDEOS = {".mov", ".mp4", ".mkv", ".m4v", ".webm", ".avi", ".wav", ".mp3", ".m4a", ".aac"}


def tc(s: float) -> str:
    ms = round(max(0.0, s) * 1000)
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"


def escolher(raiz: Path, nome):
    bruto = raiz / "bruto"
    if nome:
        p = Path(nome)
        if not p.is_file():
            p = bruto / nome
        if not p.is_file():
            achados = [f for f in bruto.glob("*") if f.stem == nome]
            p = achados[0] if len(achados) == 1 else p
        if not p.is_file():
            sys.exit(f"ERRO: '{nome}' não encontrado em bruto/.")
        return p
    lista = sorted(f for f in bruto.glob("*") if f.suffix.lower() in VIDEOS)
    if len(lista) != 1:
        sys.exit("ERRO: informe qual arquivo usar. Em bruto/ há: " + (", ".join(f.name for f in lista) or "nada"))
    return lista[0]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("arquivo", nargs="?")
    ap.add_argument("--modelo", default="small", help="tiny, base, small (padrão), medium, large")
    ap.add_argument("--projeto", default=".", help="pasta que contém bruto/ e trabalho/")
    ap.add_argument("--forcar", action="store_true", help="sobrescreve transcrição existente")
    a = ap.parse_args()

    raiz = Path(a.projeto).resolve()
    video = escolher(raiz, a.arquivo)
    trabalho = raiz / "trabalho"
    trabalho.mkdir(exist_ok=True)
    txt, js = trabalho / f"{video.stem}_transcricao.txt", trabalho / f"{video.stem}_transcricao.json"
    if txt.exists() and not a.forcar:
        sys.exit(f"ERRO: {txt.name} já existe. Use --forcar para refazer (confirme com o usuário antes).")

    import whisper  # importa tarde para a mensagem de erro de uso ser rápida

    modelos = trabalho / "modelos-whisper"
    modelos.mkdir(exist_ok=True)
    print(f"Carregando modelo '{a.modelo}' (baixa na primeira vez)...", flush=True)
    modelo = whisper.load_model(a.modelo, download_root=str(modelos))
    print(f"Transcrevendo {video.name}...", flush=True)
    r = modelo.transcribe(
        str(video), language="pt", fp16=False, verbose=False,
        condition_on_previous_text=False,  # evita repetições em cascata em falas com pausas
        temperature=0.0,
    )
    segs = [{"inicio": round(s["start"], 3), "fim": round(s["end"], 3), "texto": s["text"].strip()}
            for s in r["segments"] if s["text"].strip()]
    txt.write_text("\n".join(f"[{tc(s['inicio'])} --> {tc(s['fim'])}] {s['texto']}" for s in segs) + "\n",
                   encoding="utf-8")
    js.write_text(json.dumps({"arquivo": video.name, "modelo": a.modelo, "idioma": "pt", "segmentos": segs},
                             ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(segs)} trechos salvos em:\n  {txt}\n  {js}")


if __name__ == "__main__":
    main()
