"""Monta o "corte" contínuo do bruto a partir do plano aprovado — com enquadramento de câmera.

Uso:
  python ferramentas/cortar.py [trabalho/plano.json] [--versao whatsapp] [--saida ...]

Trechos:
  - Se o plano tem `trechos_mantidos` (lista com inicio/fim do bruto), usa exatamente esses.
  - Senão, mantém tudo que não está em `cortes` (encolhendo cada remoção em --folga s nas pontas).
  - --versao X troca o último trecho por `trecho_<X>` do plano (ex.: CTA de WhatsApp).

Câmera (opcional, `camera` no plano): lista de enquadramentos no tempo EDITADO
  {"editado_inicio": 2.5, "editado_fim": 4.3, "z0": 2.0, "z1": 2.08, "cx": 1160, "cy": 1772}
  z = zoom sobre o quadro inteiro do bruto (1 = quadro todo; 2 = metade da largura → recorte nativo em 4K),
  z0=z1 → enquadramento estático (padrão); z0≠z1 → zoom lento suave (use só em momentos específicos); cx,cy = centro do recorte em pixels do bruto já rotacionado.
  O último item pode usar "editado_fim": "fim". Sem `camera`, preenche 9:16 inteiro.

Qualidade:
  - HDR (HLG/PQ, iPhone) → SDR BT.709 com exposição corrigida (o tom padrão estoura céu e pele).
  - Recorte feito no 4K original, depois reduzido a 1080×1920 → punch-ins sem perda de nitidez.
  - Tempos alinhados à grade de quadros (30 fps) → áudio e vídeo nunca escorregam.
  - Peça por peça em arquivos intermediários (pouca memória), depois junta.
Saídas: trabalho/<nome>/corte[_versao].mp4 + .mapa.json (bruto → editado) + palavras ajustadas, se existirem.
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FPS = 30
for s in (sys.stdout, sys.stderr):
    try:
        s.reconfigure(encoding="utf-8")
    except Exception:
        pass

# HDR (HLG do iPhone) → SDR. Branco de referência HLG = 203 nits (ITU-R BT.2408) → 1.0 linear;
# altas luzes comprimidas com mobius SEM dessaturar. (Versão antiga usava npl=165 + exposição −1,45 +
# desat=0.8: tirava a cor do céu e do rosto e deixava tudo leitoso — não volte a ela.)
# npl: 203 para externo/drone/céu aberto (padrão). Selfie/ambiente interno claro estoura com 203 (parede
# branca, pele rosada; IMG_2382/2406, 12/2026): use --npl 1000 ("conversão B", escolhida por João).
# Na dúvida, gere um quadro com cada opção (--amostra-npl) e mostre a João antes de cortar.
TOM_HDR = ("zscale=t=linear:npl={npl},format=gbrpf32le,zscale=p=bt709,"
           "tonemap=mobius:param=0.3:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p")
# Etiquetas de cor gravadas no próprio fluxo H.264. Sem elas o Chrome (render da HyperFrames)
# interpreta o vídeo errado: +9% de brilho, branco acima de 235 e −27% de saturação.
TAGS_709 = ["-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0"]


def ff(args: list, desc: str):
    r = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y", *map(str, args)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        sys.exit(f"ERRO no FFmpeg ({desc}):\n" + r.stderr[-1500:])


def sonda(v: Path) -> dict:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(v)],
                       capture_output=True, text=True, encoding="utf-8")
    d = json.loads(r.stdout)
    vs = next(s for s in d["streams"] if s["codec_type"] == "video")
    rot = 0
    for sd in vs.get("side_data_list", []):
        rot = int(sd.get("rotation", rot))
    w, h = vs["width"], vs["height"]
    if abs(rot) % 180 == 90:
        w, h = h, w
    return {"dur": float(d["format"]["duration"]), "w": w, "h": h,
            "hdr": vs.get("color_transfer") in ("arib-std-b67", "smpte2084")}


def q(t: float) -> float:
    """Arredonda para a grade de quadros."""
    return round(t * FPS) / FPS


def trechos_do_plano(plano: dict, dur: float, folga: float, versao: str | None) -> list[dict]:
    if plano.get("trechos_mantidos"):
        ts = [dict(t) for t in plano["trechos_mantidos"]]
    else:
        rem = sorted((max(0.0, c["inicio"] + folga), min(dur, c["fim"] - folga)) for c in plano.get("cortes", []))
        ts, cur = [], 0.0
        for a, b in rem:
            if b > a and a > cur + 0.04:
                ts.append({"inicio": cur, "fim": a})
            cur = max(cur, b)
        if dur - cur > 0.04:
            ts.append({"inicio": cur, "fim": dur})
    if versao:
        alt = plano.get(f"trecho_{versao}")
        if not alt:
            sys.exit(f"ERRO: o plano não tem 'trecho_{versao}'.")
        ts[-1] = dict(alt)
    # tempos editados na grade de quadros
    pos = 0.0
    for t in ts:
        t["ed0"] = q(pos)
        pos += t["fim"] - t["inicio"]
        t["ed1"] = q(pos)
    return ts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plano", nargs="?", default=str(RAIZ / "trabalho" / "plano.json"))
    ap.add_argument("--versao")
    ap.add_argument("--saida")
    ap.add_argument("--folga", type=float, default=0.06)
    ap.add_argument("--npl", type=int, default=None,
                    help="branco de referência do HDR→SDR (203 externo; 1000 selfie/interno). Também pode vir do plano: \"npl\"")
    ap.add_argument("--amostra-npl", type=float, metavar="SEG",
                    help="só gera trabalho/conferencia/<video>_npl_<valor>.jpg (203, 1000 e hable) no instante SEG do bruto, para escolher")
    a = ap.parse_args()
    plano = json.loads(Path(a.plano).read_text(encoding="utf-8-sig"))
    video = Path(plano["video"]) if Path(plano["video"]).is_absolute() else RAIZ / plano["video"]
    info = sonda(video)
    npl = a.npl or plano.get("npl") or 203
    if a.amostra_npl is not None:
        conf = RAIZ / "trabalho" / "conferencia"
        conf.mkdir(parents=True, exist_ok=True)
        opcoes = {"203": TOM_HDR.format(npl=203), "1000": TOM_HDR.format(npl=1000),
                  "hable": TOM_HDR.format(npl=1000).replace("tonemap=mobius:param=0.3", "tonemap=hable")}
        for nome, vf in opcoes.items():
            out = conf / f"{video.stem}_npl_{nome}.jpg"
            ff(["-ss", a.amostra_npl, "-i", video, "-frames:v", 1, "-vf", vf + ",scale=540:-2", "-q:v", 3, out], "amostra")
            print(out)
        return
    sufixo = f"_{a.versao}" if a.versao else ""
    saida = Path(a.saida) if a.saida else RAIZ / "trabalho" / video.stem / f"corte{sufixo}.mp4"
    pecas_dir = saida.parent / f"pecas{sufixo}"
    shutil.rmtree(pecas_dir, ignore_errors=True)
    pecas_dir.mkdir(parents=True)
    ts = trechos_do_plano(plano, info["dur"], a.folga, a.versao)
    total = ts[-1]["ed1"]

    W, H = info["w"], info["h"]
    cams = plano.get("camera") or [{"editado_inicio": 0, "editado_fim": "fim", "z0": 1, "z1": 1,
                                     "cx": W / 2, "cy": H / 2}]
    tom = TOM_HDR.format(npl=npl) + "," if info["hdr"] else ""
    if info["hdr"]:
        print(f"HDR→SDR com npl={npl}")

    # peças de vídeo = interseção trechos × enquadramentos
    # enquadramentos contíguos: cada um começa onde o anterior termina (evita quadros duplicados
    # ou faltando nas emendas, que tirariam o áudio de sincronia)
    cams = sorted(cams, key=lambda c: c["editado_inicio"])
    limites = [0.0] + [q(c["editado_inicio"]) for c in cams[1:]] + [total]
    lista, n = [], 0
    for ci, c in enumerate(cams):
        c0, c1 = limites[ci], limites[ci + 1]
        for t in ts:
            e0, e1 = max(c0, t["ed0"]), min(c1, t["ed1"])
            nq = round((e1 - e0) * FPS)
            if nq <= 0:
                continue
            src = t["inicio"] + (e0 - t["ed0"])
            # zoom na posição desta peça dentro do enquadramento
            f0 = (e0 - c0) / max(c1 - c0, 1e-6)
            f1 = (e1 - c0) / max(c1 - c0, 1e-6)
            za = c["z0"] + (c["z1"] - c["z0"]) * f0
            zb = c["z0"] + (c["z1"] - c["z0"]) * f1
            cx, cy = c["cx"], c["cy"]
            if abs(zb - za) < 1e-4:
                # enquadramento ESTÁTICO (padrão): recorte fixo no 4K e redução → nenhuma trepidação
                cw, ch = W / za, H / za
                x0 = min(max(cx - cw / 2, 0), W - cw)
                y0 = min(max(cy - ch / 2, 0), H - ch)
                pan = f"crop={cw:.0f}:{ch:.0f}:{x0:.0f}:{y0:.0f},scale=1080:1920:flags=lanczos"
            else:
                # zoom lento SUAVE: escala por quadro com reamostragem (subpixel) e recorte central.
                # (zoompan arredonda a posição para pixel inteiro e faz a imagem "tremer" — não usar.)
                k = 1080 / W
                zexp = f"({za:.5f}+({zb - za:.5f})*n/{max(nq - 1, 1)})"
                sw, sh = f"{W}*{k}*{zexp}", f"{H}*{k}*{zexp}"
                pan = (f"scale=w='2*trunc({sw}/2)':h='2*trunc({sh}/2)':eval=frame:flags=bicubic,"
                       f"crop=1080:1920:x='max(0,min(iw-1080,{cx}*{k}*{zexp}-540))':y='max(0,min(ih-1920,{cy}*{k}*{zexp}-960))'")
            if abs(W / H - 9 / 16) > 0.01:  # bruto não-vertical: primeiro preenche 9:16
                pan = (f"scale={W if W / H < 9 / 16 else -2}:{H if W / H < 9 / 16 else 1920 * 2},"
                       f"crop='min(iw,ih*9/16)':'min(ih,iw*16/9)'," + pan)
            arq = pecas_dir / f"v{n:02d}.mkv"
            ff(["-ss", f"{src:.3f}", "-t", f"{(e1 - e0) + 0.3:.3f}", "-i", video, "-an",
                "-vf", f"fps={FPS},{tom}{pan},setsar=1,tpad=stop=4:stop_mode=clone,trim=end_frame={nq}",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", *TAGS_709, arq], f"vídeo {n}")
            lista.append(arq)
            print(f"  peça {n:02d}: editado {e0:6.2f}–{e1:6.2f}  bruto {src:7.2f}  zoom {za:.2f}→{zb:.2f}", flush=True)
            n += 1

    # áudio por trecho (com microfades nas emendas)
    alist = []
    for i, t in enumerate(ts):
        d = t["ed1"] - t["ed0"]
        arq = pecas_dir / f"a{i:02d}.wav"
        ff(["-ss", f"{t['inicio']:.3f}", "-t", f"{d + 0.2:.3f}", "-i", video, "-vn", "-af",
            f"aresample=48000,atrim=duration={d:.4f},afade=t=in:d=0.012,afade=t=out:st={max(0, d - 0.012):.4f}:d=0.012",
            "-ac", "2", "-c:a", "pcm_s16le", arq], f"áudio {i}")
        alist.append(arq)

    (pecas_dir / "v.txt").write_text("".join(f"file '{p.name}'\n" for p in lista), encoding="utf-8")
    (pecas_dir / "a.txt").write_text("".join(f"file '{p.name}'\n" for p in alist), encoding="utf-8")
    ff(["-f", "concat", "-safe", "0", "-i", pecas_dir / "v.txt", "-f", "concat", "-safe", "0", "-i", pecas_dir / "a.txt",
        "-map", "0:v", "-map", "1:a", "-fps_mode", "cfr", "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
        "-g", str(FPS), "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", *TAGS_709,
        "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-t", f"{total:.4f}", saida], "junção")
    shutil.rmtree(pecas_dir, ignore_errors=True)
    nv = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries",
                             "stream=nb_read_packets", "-of", "csv=p=0", str(saida)], capture_output=True, text=True).stdout.strip() or 0)
    if nv != round(total * FPS):
        print(f"AVISO: {nv} quadros de vídeo, esperado {round(total * FPS)} — confira a sincronia.")

    mapa = [{"original_inicio": t["inicio"], "original_fim": t["fim"], "corte_inicio": t["ed0"], "corte_fim": t["ed1"]}
            for t in ts]
    Path(str(saida) + ".mapa.json").write_text(json.dumps(mapa, indent=1), encoding="utf-8")
    print(f"Corte: {saida}  ({total:.2f}s, {len(ts)} trechos, {n} peças de câmera"
          + (", HDR→SDR" if info["hdr"] else "") + ")")


if __name__ == "__main__":
    main()
