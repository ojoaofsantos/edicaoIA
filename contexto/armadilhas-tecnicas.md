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
