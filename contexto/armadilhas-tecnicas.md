# Armadilhas técnicas já resolvidas

| Sintoma | Causa | Solução |
|---|---|---|
| Vídeo esbranquiçado/estourado | HDR→SDR com npl 165, exposição −1,45 e `desat=0.8`; `corte.mp4` sem etiqueta de cor → Chrome do render clareou ~9% e tirou ~27% de saturação | `cortar.py`: HLG com branco de referência 203 nits + mobius sem dessaturar; gravar etiquetas BT.709. Medir YAVG/SATAVG antes×depois |
| MP4 final com fonte genérica (snapshot certo) | Render só baixa fontes citadas dentro do HTML; `var()` em `font-family` e CSS via `<link>` são ignorados | CSS embutido em `<style id="estilo-kit">` (o `novo_projeto.py` faz); nomes de fonte literais; conferir o MP4 final |
| Voz baixa (~ −21 LUFS) no render | padrão do render | `finalizar.py` (−14 LUFS / −1 dBTP) em todo render |
| Câmera tremendo | `zoompan` do FFmpeg arredonda para pixel | zoom por reamostragem no `cortar.py` (`z0≠z1`) |
| Silêncio sobrando | só se cortava entre takes | `silencedetect` −34 dB / 0,14 s dentro de cada take; dividir `trechos_mantidos` nas pausas > 0,15 s |
| Gravações espelhadas (camiseta ilegível) | câmera frontal | corrigir espelhamento no corte |
| Python não roda | atalho da Microsoft Store no PATH | usar caminho completo do Python 3.12; `PYTHONIOENCODING=utf-8` |
| Máquina travando | pouca RAM livre | Whisper e render em segundo plano, um de cada vez |
| Traço SVG solto no quadro | path visível antes de desenhar | `opacity:0` até começar a traçar |
| Selfie/ambiente interno estourado (parede branca, pele rosada) | HLG convertido com npl 203, calibrado para céu aberto | `cortar.py --amostra-npl <s>` mostra A/B/C; cortar com `--npl 1000` (ou `"npl": 1000` no plano). Sem outra correção de cor |
| Legenda quebrando em 2 linhas | grupo de 3 palavras longas | `Estilo.legendas({ maxChars: 21 })` (valor usado no IMG_2406) |
| Whisper com tempos errados em bruto de takes repetidos | o modelo "pula" entre repetições da mesma frase | `ferramentas/segmentar_falas.py` (transcreve cada fala isolada) |
| Pico de áudio em −0,1 dBTP após `finalizar.py` | loudnorm + AAC passam do teto | limitador a 192 kHz já embutido (`--limite 0.85`; se avisar, `--limite 0.8`) |
| Render HyperFrames com ~260 MB | sem teto de bitrate | `hyperframes render --crf 18 --max-bitrate 14M` |
| Base 3D clara/desbotada no motion | MP4 sem etiqueta de cor | `kit-agro-3d/preparar_motion.py` grava BT.709 |
| Elemento do storyboard aprovado sumiu do vídeo final | `display:none` usado para resolver sobreposição | mover/adiantar, nunca esconder; conferir quadro a quadro contra `dados.mjs` antes do render final |
| Palavra trocada no fim ("Comenta a drone") | Whisper sem roteiro | `palavras.py --texto roteiro.txt` e conferir palavras-chave |
| Drone/cenário 3D com cara de "bonequinho" | formas simples do `kit-video-3d` | usar `kit-agro-3d/biblioteca` (drone modelado por código, motor com GTAO/bloom) |
