---
name: transcricao
description: Transcreve em português, com Whisper local e gratuito, o vídeo da pasta bruto/ e salva em trabalho/ o texto com início e fim de cada frase. Use sempre que o usuário pedir para transcrever, legendar, "ver o que foi dito", obter o texto ou os tempos da fala de um vídeo, e também como primeiro passo antes de planejar uma edição, mesmo que ele não use a palavra "transcrição".
---

# Transcrição

Transforma a fala de um vídeo em texto com tempos. Ela é a base do plano de edição: sem tempos confiáveis não dá para cortar nem posicionar letreiros.

## Como fazer

1. Veja o que há em `bruto/`. Se houver mais de um vídeo e o usuário não disse qual, pergunte.
2. Rode, a partir da pasta do projeto (a que contém `bruto/` e `trabalho/`):

   ```bash
   python .claude/skills/transcricao/scripts/transcrever.py NOME_DO_VIDEO
   ```

   - O modelo padrão é `small`: bom equilíbrio entre precisão e velocidade em CPU. Use `--modelo medium` se o áudio for ruim ou houver muitos termos técnicos; `tiny` erra nomes próprios e só serve para teste.
   - Os modelos ficam em `trabalho/modelos-whisper/` e são baixados só na primeira vez.
   - Se a transcrição já existir, o script recusa sobrescrever. Só use `--forcar` com a confirmação do usuário.
   - Vídeos longos em CPU demoram; rode em segundo plano e avise o usuário.
3. O script cria dois arquivos em `trabalho/`:
   - `<nome>_transcricao.txt`: uma linha por frase, no formato `[00:00:03.200 --> 00:00:06.880] texto`.
   - `<nome>_transcricao.json`: os mesmos trechos com tempos em segundos (uso interno do plano).
4. Leia o resultado e confira o que o Whisper costuma errar: nomes próprios, marcas, números, siglas e termos do assunto (ex.: "Whisper" saindo "Resper"). Corrija no `.txt` o que for evidente pelo contexto e marque `[incerto]` o que não der para decidir. Não invente fala.
5. Informe ao usuário o caminho do `.txt`, a duração, o modelo usado e os trechos incertos.

## Limites que vale respeitar

Os tempos do Whisper são aproximados (erro de décimos de segundo, e mais nas pausas). Trate-os como guia: antes de cortar, o plano deve conferir o limite exato no áudio. Falas de bastidor (direção, tentativas) também são transcritas; não as apague, pois o plano de edição precisa delas para decidir os cortes.
