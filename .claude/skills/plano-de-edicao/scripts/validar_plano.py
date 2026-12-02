"""Valida trabalho/plano.json: JSON válido, campos obrigatórios, tempos coerentes e sem cortes sobrepostos.

Uso:  python .claude/skills/plano-de-edicao/scripts/validar_plano.py [trabalho/plano.json]
"""
import json
import sys
from pathlib import Path

TIPOS = {"letreiro", "grafico", "lista", "zoom",
         # vocabulário do estilo (estilo/ESTILO.md §9)
         "numero", "tela_dividida", "transicao", "broll", "cta", "legenda", "interface", "objeto"}


def main():
    caminho = Path(sys.argv[1] if len(sys.argv) > 1 else "trabalho/plano.json")
    try:
        d = json.loads(caminho.read_text(encoding="utf-8-sig"))
    except Exception as e:
        sys.exit(f"ERRO: não consegui ler {caminho}: {e}")
    erros = []
    for k in ("video", "transcricao", "unidade_tempo", "cortes", "elementos_visuais"):
        if k not in d:
            erros.append(f"falta o campo '{k}'")
    if d.get("unidade_tempo") != "segundos":
        erros.append("unidade_tempo deve ser 'segundos'")
    for nome in ("cortes", "elementos_visuais"):
        for i, it in enumerate(d.get(nome, []), 1):
            for k in ("inicio", "fim", "descricao") + (("tipo",) if nome == "elementos_visuais" else ()):
                if k not in it:
                    erros.append(f"{nome}[{i}] sem '{k}'")
            if isinstance(it.get("inicio"), (int, float)) and isinstance(it.get("fim"), (int, float)):
                if it["fim"] <= it["inicio"]:
                    erros.append(f"{nome}[{i}] termina antes de começar ({it['inicio']} -> {it['fim']})")
            if nome == "elementos_visuais" and it.get("tipo") not in TIPOS:
                erros.append(f"elementos_visuais[{i}] tipo '{it.get('tipo')}' fora de {sorted(TIPOS)}")
    cs = sorted((c for c in d.get("cortes", []) if "inicio" in c and "fim" in c), key=lambda c: c["inicio"])
    for a, b in zip(cs, cs[1:]):
        if b["inicio"] < a["fim"]:
            erros.append(f"cortes sobrepostos: {a['inicio']}-{a['fim']} e {b['inicio']}-{b['fim']}")
    if erros:
        print("Plano INVÁLIDO:\n- " + "\n- ".join(erros))
        sys.exit(1)
    print(f"Plano válido: {len(d['cortes'])} cortes, {len(d['elementos_visuais'])} elementos visuais.")


if __name__ == "__main__":
    main()
