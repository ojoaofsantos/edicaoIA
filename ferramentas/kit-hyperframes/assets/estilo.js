/* ==========================================================================
   Estilo.* — vocabulário de movimento do guia (estilo/ESTILO.md, "Movimento").
   Todas as funções recebem a timeline da cena e um tempo LOCAL da cena.
   Determinístico: nada de Math.random sem semente, timers ou fetch.

   Tempos de fala: window.PALAVRAS (gerado por ferramentas/novo_projeto.py)
     Estilo.w(i)        início da palavra i (global, s)
     Estilo.fim(i)      fim da palavra i
     Estilo.acha("texto", n=1)  índice da n-ésima palavra que começa com "texto"
   Para usar em uma cena que começa em S: tempoLocal = Estilo.w(i) - S
   ========================================================================== */
(function () {
  const P = () => window.PALAVRAS || [];
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9%]/g, "");

  const E = {
    // ---------- tempos ----------
    w: (i) => P()[i].start,
    fim: (i) => P()[i].end,
    acha(texto, n = 1) {
      const alvo = norm(texto);
      let c = 0;
      for (let i = 0; i < P().length; i++) if (norm(P()[i].text).startsWith(alvo) && ++c === n) return i;
      throw new Error(`Palavra "${texto}" (#${n}) não encontrada em PALAVRAS`);
    },
    em(texto, n = 1, desloc = 0) { return E.w(E.acha(texto, n)) + desloc; },

    // ---------- entradas ----------
    /** Desfoque → nítido, subindo um pouco. Padrão das refs para palavras soltas. */
    blurIn(tl, alvo, t, o = {}) {
      tl.fromTo(alvo, { opacity: 0, y: o.y ?? 28, filter: `blur(${o.blur ?? 18}px)` },
        { opacity: 1, y: 0, filter: "blur(0px)", duration: o.dur ?? 0.38, ease: o.ease ?? "power3.out", stagger: o.stagger ?? 0 }, t);
    },
    /** Sobe de dentro de uma máscara (.mascara > .palavra). Títulos e manchetes. */
    slideUp(tl, alvo, t, o = {}) {
      tl.fromTo(alvo, { yPercent: 110, opacity: 1 },
        { yPercent: 0, duration: o.dur ?? 0.5, ease: o.ease ?? "expo.out", stagger: o.stagger ?? 0.06 }, t);
    },
    /** Estoura com elástico. Ícones, pílulas, números curtos. */
    popIn(tl, alvo, t, o = {}) {
      tl.fromTo(alvo, { scale: o.de ?? 0.4, opacity: 0, rotation: o.giro ?? 0 },
        { scale: 1, opacity: 1, rotation: 0, duration: o.dur ?? 0.45, ease: o.ease ?? "back.out(2.2)", stagger: o.stagger ?? 0 }, t);
    },
    /** Entra deslizando de um lado ("esquerda"|"direita"|"baixo"|"cima"). */
    slideIn(tl, alvo, t, lado = "baixo", o = {}) {
      const d = o.dist ?? 220;
      const de = { esquerda: { x: -d }, direita: { x: d }, baixo: { y: d }, cima: { y: -d } }[lado];
      tl.fromTo(alvo, { ...de, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: o.dur ?? 0.55, ease: o.ease ?? "power4.out", stagger: o.stagger ?? 0 }, t);
    },
    /** Letras uma a uma (máquina de escrever suave) — "Really important", ref 2751. */
    letras(tl, el, t, o = {}) {
      const txt = el.textContent;
      el.textContent = "";
      const spans = [...txt].map((ch) => {
        const s = document.createElement("span");
        s.textContent = ch;
        s.style.display = "inline-block";
        if (ch === " ") s.style.width = "0.28em";
        el.appendChild(s);
        return s;
      });
      tl.fromTo(spans, { opacity: 0, filter: "blur(8px)", x: -6 },
        { opacity: 1, filter: "blur(0px)", x: 0, duration: 0.22, ease: "power2.out", stagger: o.stagger ?? 0.035 }, t);
    },
    /** Saída padrão: some com leve desfoque. */
    sai(tl, alvo, t, o = {}) {
      tl.to(alvo, { opacity: 0, filter: "blur(10px)", y: o.y ?? -16, duration: o.dur ?? 0.22, ease: "power2.in", stagger: o.stagger ?? 0 }, t);
    },

    // ---------- dados ----------
    /** Contador numérico. fmt: n => texto (padrão pt-BR com ponto de milhar). */
    conta(tl, el, de, ate, t, o = {}) {
      const obj = { v: de };
      const fmt = o.fmt ?? ((n) => Math.round(n).toLocaleString("pt-BR"));
      el.textContent = fmt(de);
      tl.to(obj, { v: ate, duration: o.dur ?? 0.9, ease: o.ease ?? "power2.out", onUpdate: () => (el.textContent = fmt(obj.v)) }, t);
    },
    /** Desenha um traço SVG (path/line/polyline) — gráficos, rotas, sublinhados. */
    traca(tl, alvo, t, o = {}) {
      const els = typeof alvo === "string" ? document.querySelectorAll(alvo) : [].concat(alvo);
      els.forEach((p) => {
        const L = p.getTotalLength ? p.getTotalLength() : 1000;
        p.style.strokeDasharray = L;
        tl.fromTo(p, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: o.dur ?? 0.9, ease: o.ease ?? "power2.inOut" }, t);
      });
    },
    /** Barras crescendo de baixo (transform-origin bottom). */
    barras(tl, alvo, t, o = {}) {
      tl.fromTo(alvo, { scaleY: 0, transformOrigin: "50% 100%" },
        { scaleY: 1, duration: o.dur ?? 0.6, ease: o.ease ?? "back.out(1.4)", stagger: o.stagger ?? 0.09 }, t);
    },

    // ---------- câmera ----------
    /** Punch-in seco (sensação de corte) no apresentador. */
    punch(tl, alvo, t, escala = 1.14, o = {}) {
      tl.to(alvo, { scale: escala, duration: o.dur ?? 0.18, ease: "power3.out", transformOrigin: o.origem ?? "50% 38%" }, t);
    },
    /** Zoom lento ao longo do trecho (1 → 1.06). */
    zoomLento(tl, alvo, t, dur, de = 1, ate = 1.06, origem = "50% 40%") {
      tl.fromTo(alvo, { scale: de, transformOrigin: origem }, { scale: ate, duration: dur, ease: "none" }, t);
    },
    /** Flutuação sutil contínua para objetos (determinística). */
    flutua(tl, alvo, t, dur, amp = 14) {
      tl.fromTo(alvo, { y: -amp / 2 }, { y: amp / 2, duration: dur, ease: "sine.inOut" }, t);
    },

    // ---------- tipografia cinética de FRASE INTEIRA ----------
    /**
     * Mostra uma frase inteira em pedaços que se sucedem: cada pedaço entra na sua 1ª palavra
     * e sai quando o próximo entra (o último fica até `o.ate`). Regra de João: a frase toda vira
     * lettering, não só palavras soltas — e a legenda fica escondida nesse intervalo.
     * pedacos: [{ el: "#id", em: tempoLocal, entrada: "blur"|"sobe"|"pop"|"escala" }, ...]
     * ATENÇÃO: Estilo.em("e") também acha "é"/"entregar" e Estilo.em("de") acha "defensivos" —
     * para palavras curtas/repetidas use o tempo explícito do palavras.json.
     */
    frase(tl, pedacos, o = {}) {
      pedacos.forEach((p, i) => {
        const prox = pedacos[i + 1];
        const ent = p.entrada ?? "blur";
        if (ent === "pop") E.popIn(tl, p.el, p.em - 0.04, { de: 0.5 });
        else if (ent === "sobe") tl.fromTo(p.el, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.35, ease: "power4.out" }, p.em - 0.04);
        else if (ent === "escala") tl.fromTo(p.el, { opacity: 0, scale: 1.35, filter: "blur(14px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.3, ease: "power4.out" }, p.em - 0.04);
        else E.blurIn(tl, p.el, p.em - 0.04, { y: 26 });
        const saida = prox ? prox.em - 0.06 : o.ate;
        if (saida != null && !p.fica) tl.to(p.el, { opacity: 0, y: -20, filter: "blur(8px)", duration: 0.14, ease: "power2.in" }, saida - 0.1);
      });
    },

    // ---------- legendas palavra a palavra (refs 4791, 2520, 7048) ----------
    /**
     * Cria grupos de legenda dentro de `caixa` e anima: o grupo aparece, cada palavra "acende"
     * no instante em que é falada. Palavras ainda não ditas ficam apagadas (cinza translúcido).
     * o.inicioCena: início da cena no vídeo (s) — subtrai dos tempos globais.
     * o.max: palavras por grupo (2–4). o.y: posição vertical do texto (px).
     * o.fortes: lista de palavras a destacar em amarelo.
     * o.de / o.ate: só as palavras faladas nesse intervalo (s, global) — use para mudar a posição
     *   da legenda quando o layout muda (tela cheia y≈1180; tela dividida y≈1030, acima do cartão).
     */
    legendas(tl, caixa, o = {}) {
      const S = o.inicioCena ?? 0, max = o.max ?? 3, fortes = (o.fortes ?? []).map(norm);
      const de = o.de ?? S;
      const ws = P().filter((w) => w.start >= de - 0.01 && w.end > S && (o.ate == null || w.start < o.ate));
      const grupos = [];
      let g = [];
      ws.forEach((w, i) => {
        g.push(w);
        const prox = ws[i + 1];
        const pausa = prox ? prox.start - w.end : 1;
        // maxChars (opcional): fecha o grupo antes que a legenda quebre em 2 linhas (vindo do IMG_2406, 04/12/2026)
        const nx = prox ? g.concat(prox).map((x) => x.text).join(' ').length : 0;
        if (g.length >= max || (o.maxChars && nx > o.maxChars) || /[.,!?:;]$/.test(w.text) || pausa > 0.15 || !prox) { grupos.push(g); g = []; }
      });
      grupos.forEach((grp, gi) => {
        const div = document.createElement("div");
        div.className = "leg-grupo";
        div.style.top = (o.y ?? 1180) + "px";
        grp.forEach((w) => {
          const s = document.createElement("span");
          s.className = "leg-p" + (fortes.includes(norm(w.text)) ? " forte-pendente" : "");
          s.textContent = w.text.replace(/[,;:]$/, "");
          div.appendChild(s);
          w._el = s;
        });
        caixa.appendChild(div);
        const ini = Math.max(0, grp[0].start - S - 0.06);
        const prox = grupos[gi + 1];
        let fimG = prox ? prox[0].start - S - 0.06 : grp[grp.length - 1].end - S + 0.5;
        if (o.ate != null) fimG = Math.min(fimG, o.ate - S); // não invade o trecho seguinte
        tl.fromTo(div, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.12, ease: "power2.out" }, ini);
        grp.forEach((w) => {
          const cor = fortes.includes(norm(w.text)) ? "#FFC21A" : (o.corOn ?? "#FFFFFF");
          tl.to(w._el, { color: cor, duration: 0.08, ease: "none" }, Math.max(0, w.start - S));
          if (fortes.includes(norm(w.text))) tl.fromTo(w._el, { scale: 1 }, { scale: 1.12, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" }, Math.max(0, w.start - S));
        });
        tl.to(div, { opacity: 0, duration: 0.06, ease: "power2.in" }, fimG - 0.06);
        tl.set(div, { opacity: 0, visibility: "hidden" }, fimG);
      });
    },
  };
  window.Estilo = E;
})();
