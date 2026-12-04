# Prompts-base

Modelos curtos para iniciar cada etapa. Trocar `<video>`. As skills fazem o resto; estes prompts só apontam o alvo e as exigências de João.

## 1. Transcrever
```
Transcreva bruto/<video> (skill transcricao, modelo small). Corrija nomes, marcas e números evidentes e marque [incerto] o que não der para decidir.
```

## 2. Planejar (nunca montar antes de aprovar)
```
Monte o plano de edição de <video> (skill plano-de-edicao), lendo estilo/ESTILO.md.
Corte silêncios, erros, vícios e falas do diretor (volume baixo, confirmado pelo conteúdo); cortes rentes, inclusive pausas internas.
Para cada frase, escolha UM modo de texto: tipografia cinética (frase inteira, sem legenda) ou legenda.
Quebra de padrão a cada ~2,5 s; transições só nos pares do estilo; sem dado inventado.
Mostre o plano em duas listas (cortar / acrescentar) com tempos e incertezas, e espere meu "pode seguir".
```

## 3. Editar (só com plano aprovado)
```
Plano aprovado. Edite <video> com a skill edicao-no-estilo.
Imite final/IMG_1867_Comenta_DRONE_v2.mp4: câmera estática com no máximo um zoom lento, SFX só em transições, lettering de frase inteira em pedaços, legenda com sombra forte.
Antes de entregar: meça cor bruto × final, confira fontes no MP4 final, rode finalizar.py e me mostre a folha de quadros. Renders em segundo plano, um por vez.
```

## 4. Ajuste de gosto
```
Ajuste: <o que mudar>. Aplique, re-renderize só o necessário e registre a preferência em estilo/ESTILO.md e contexto/decisoes.md.
```

## 5. Versão WhatsApp (mesmo corpo, fim diferente)
```
Gere a versão WhatsApp de <video> usando o corpo da v3 aprovada; troque só o convite final por "clique no botão e me chama no WhatsApp". Sem logo no final.
```

## 6. Nova referência
```
Analise a referência nova (analisar_referencias.py), acrescente ao estilo/REFERENCIAS.md o que aproveitar e atualize contexto/referencias.md.
```

## 7. Retomar sessão
```
Leia CLAUDE.md, estilo/ESTILO.md e contexto/*.md. Diga em 5 linhas o estado atual e o que está pendente de aprovação.
```

## 8. Vídeo 3D narrado (agro/drone)
```
Faça um vídeo 3D narrado (skill video-3d-narrado) com a narração bruto/<narracao> e o roteiro bruto/<roteiro.txt> [modelando a referência bruto/<ref>].
Use as peças do kit-agro-3d; mostre o storyboard em PDF e espere meu "pode seguir". No fim, registre o vídeo em contexto/projetos.md e promova peças novas para a biblioteca.
```

## 9. Fechar o vídeo e registrar
```
Vídeo aprovado. Faça os registros de contexto/COMO-REGISTRAR.md: projetos.md, decisões, armadilhas, e promova para ferramentas/ o que servir para outros vídeos.
```
