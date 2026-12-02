"""Corte contínuo a partir de vários brutos (plano com trechos_mantidos: fonte parte1/parte2, ini, fim).
Uso: python ferramentas/cortar_multi.py trabalho/plano_v2.json trabalho/DZOT/corte.mp4
Fontes já em SDR BT.709 (iPhone). Saída 1080x1920@30 com etiquetas BT.709; escreve .mapa.json."""
import json,subprocess,sys
from pathlib import Path
R=Path(__file__).resolve().parent.parent
FONTES={"parte1":R/"bruto/HJOH1897 (parte 1).MP4","parte2":R/"bruto/DZOT5786 (parte 2).MP4"}
TAGS=["-bsf:v","h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0"]
plano=json.load(open(sys.argv[1],encoding="utf-8")); saida=Path(sys.argv[2]).resolve(); tmp=saida.parent/"pecas"; tmp.mkdir(exist_ok=True,parents=True)
PAD_I,PAD_F=0.05,0.08
lista=[];mapa=[];t=0.0
for i,s in enumerate(plano["trechos_mantidos"]):
    a=round(s["ini"]-PAD_I,3);b=round(s["fim"]+PAD_F,3);d=b-a
    p=tmp/f"p{i:02d}.mp4"
    subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-ss",str(a),"-t",str(d),"-i",str(FONTES[s["fonte"]]),
      "-vf","scale=1080:1920,fps=30,format=yuv420p","-af",f"afade=t=in:d=0.02,afade=t=out:st={d-0.03:.3f}:d=0.03,aresample=48000",
      "-c:v","libx264","-crf","14","-preset","fast","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",
      "-c:a","aac","-b:a","256k","-ac","2",*TAGS,str(p)],check=True)
    lista.append(f"file '{p.as_posix()}'")
    mapa.append({"n":s["n"],"fonte":s["fonte"],"orig_ini":a,"orig_fim":b,"corte_ini":round(t,3),"corte_fim":round(t+d,3)}); t+=d
(tmp/"lista.txt").write_text("\n".join(lista),encoding="utf-8")
subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-f","concat","-safe","0","-i",str(tmp/"lista.txt"),"-c","copy",str(saida)],check=True)
json.dump(mapa,open(str(saida)+".mapa.json","w"),indent=1)
print("duração",round(t,2))
