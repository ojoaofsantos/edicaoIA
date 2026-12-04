# Como esta pasta aprende

Tudo o que se aprende num vídeo fica registrado **nos arquivos da pasta**. A memória do Claude e as pastas de `trabalho/` não contam como registro: a memória não vai para outra pessoa nem para outro computador, e `trabalho/` é material pessoal que fica fora do repositório.

**Regra:** se só existe na memória ou dentro de `trabalho/<projeto>/`, ainda não foi aprendido.

## Onde cada coisa vai

| Aprendi… | Registrar em | Exemplo |
|---|---|---|
| Preferência ou correção de João (gosto, regra) | `estilo/ESTILO.md` (seção certa) **e** `contexto/decisoes.md` (data + motivo) | "sem selo de animação ilustrativa" |
| Erro técnico e como resolver | `contexto/armadilhas-tecnicas.md` | pico em −0,1 dBTP depois do AAC |
| Vídeo entregue | `contexto/projetos.md`: o que é, onde está, como refazer, o que reaproveitar | Volume × Gota |
| Script feito num projeto que serve para outros | **promover**: versão genérica em `ferramentas/` (sem caminhos fixos, com `--help`) + linha na tabela de ferramentas do `CLAUDE.md` | `segmentar.py` → `ferramentas/segmentar_falas.py` |
| Ajuste num script existente | mudar o script em `ferramentas/` (opção nova, padrão antigo mantido), nunca uma cópia `_B.py` no projeto | `cortar_B.py` → `cortar.py --npl` |
| Peça 3D nova reutilizável | `ferramentas/kit-agro-3d/biblioteca/` + catálogo do README do kit; o código do vídeo em `exemplos/<nome>/` | `cafe.js` |
| Movimento/efeito novo de motion | `ferramentas/kit-hyperframes/assets/estilo.js` ou `estilo.css`, com comentário de quando usar | `Estilo.legendas({ maxChars })` |
| Etapa nova do fluxo, ou mudança na ordem | a skill da etapa em `.claude/skills/` (ou uma skill nova) | `video-3d-narrado` |
| Prompt que funcionou bem | `contexto/prompts-base.md` | — |

## Ao fim de cada vídeo (checklist)

- [ ] `contexto/projetos.md` atualizado
- [ ] correções de João em `ESTILO.md` + `decisoes.md`
- [ ] erros novos em `armadilhas-tecnicas.md`
- [ ] scripts e peças reutilizáveis promovidos para `ferramentas/` (testados com `--help` e uma execução)
- [ ] skills e `CLAUDE.md` citam as ferramentas novas
- [ ] nada que dependa de `trabalho/<projeto>/` é citado como modelo em skill ou guia (se for modelo, foi promovido)

## O que nunca entra nos registros compartilháveis

Vídeos de João, de clientes ou de terceiros; chaves de API; caminhos do HD pessoal (`D:\...`) fora da skill `biblioteca-midia`.
