# Padrões de edição de João (checklist operacional)

Versão condensada de `estilo/ESTILO.md` (a fonte completa).

## Ritmo e cortes
- Quebra de padrão a cada **~2,5 s**; mudança visual significativa a cada 1–3 s, sempre ligada a uma palavra.
- Cortar: silêncios, erros, vícios ("ééé", "hmm"), retomadas (manter a última tomada correta), falas do diretor.
- Cortes rentes (0,05 s antes / 0,05–0,10 s depois / pausas internas ≈ 0,12 s).
- Quadro 0 nunca vazio (rosto, título ou palavra-gancho). Último texto ≥ 2 s. Respiro de 0,8–1,5 s depois de trecho denso.

## Transições (corte seco é o padrão)
| Transição | SFX (`estilo/sfx/`) |
|---|---|
| Slide left | `whoosh` |
| Zoom in | `swoosh` |
| Flash | `shutter` |
| Push | `camera_motion` |
| Comic Book | `paper_bag` |
Também `whoosh` no blur+elemento. **Nenhum outro SFX** (pop/tick/impact/riser existem, mas João não quer em animações).

## Câmera (um movimento por take, de propósito)
Estática (padrão) · auto reframe (fechado seguindo o rosto) · zoom in lento no take · zoom out lento no take · close leve. Nunca `zoompan`.

## Texto
- **Tipografia cinética (lettering):** fala importante em frase inteira, em pedaços sequenciais, com fonte/cor/tamanho variados; palavra-chave em Archivo Black/League Gothic + cor de acento. **Legenda escondida enquanto ela aparece.**
- **Legenda:** Inter 800, 66 px, 2–3 palavras, efeito "acender" (não dita 40% → dita 100%), sombra forte, 1 destaque amarelo no máx.
- Fontes: Inter (info), Playfair Display itálico (contraste), Archivo Black (impacto), League Gothic (número/manchete), Space Mono (HUD).

## Layouts
- **Tela dividida:** apresentador embaixo, vídeo/animação/imagem/3D em cima. Painel 0–1120 px; cartão da câmera x44 y1150 992×720 raio 40; legenda y≈1035 (cartão) ou y≈1180 (tela cheia).
- **B-roll:** voz continua, vídeo ilustra a fala.
- **Blur + elemento gráfico:** fala cita objeto/pessoa/coisa → fundo blur 18 px em 0,3 s, item entra com slide up 0,5 s + `whoosh`.
- Zonas seguras: nada acima de y=170 nem abaixo de y=1330; laterais ≥ 130 px.

## Looks
`claro` (grade, roxo) · `noite` (verde = ganho, vermelho = perda, violeta = neutro) · `estudio` (escuro, laranja; padrão formato B) · `papel` (tutorial). Um look por vídeo; cor de acento sempre significa algo.

## Dados
Não inventar números; só os ditos e verificáveis. Gráfico sem dado real leva etiqueta "ilustrativo". Sem marcas de terceiros.

## Checklist de entrega
- [ ] Cor do final = cor do bruto convertido (YAVG/SATAVG)
- [ ] Legenda e lettering nunca juntos
- [ ] SFX só em transições/blur+elemento; abaixo da voz
- [ ] Sem silêncio sobrando dentro dos takes; sem cliques nos cortes
- [ ] Câmera sem trepidação
- [ ] Quadro 0 ok; nada fora das zonas seguras; contraste ≥ 3:1
- [ ] Fontes corretas **no MP4 final** (não só no snapshot)
- [ ] Voz −14 LUFS, pico ≤ −1 dBTP; sem tela preta no fim
- [ ] Folha `trabalho/conferencia/<video>_quadros.jpg` olhada
