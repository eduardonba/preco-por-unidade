// Aparência do selo e da barra. Tudo fica dentro de um Shadow DOM: o CSS do site
// não alcança o que está aqui dentro (era o que tirava o espaço interno do selo).
(function (raiz) {
  "use strict";

  const CORES = "--tinta:#12382b; --folha:#e6f1ec; --oferta:#ffd83d; --papel:#fff;";

  const CSS_SELO = `
    .selo {
      ${CORES}
      display: inline-flex; flex-direction: column; align-items: flex-start;
      box-sizing: border-box; max-width: 100%; margin: 6px 0; padding: 4px 10px;
      border-radius: 4px; background: var(--folha); color: var(--tinta);
      font-family: inherit; font-size: 14px; font-weight: 400; line-height: 20px;
      letter-spacing: normal; text-align: left; text-transform: none; white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .valor { font-weight: 700; }
    .aviso { display: none; font-size: 12px; line-height: 16px; font-weight: 600; }
    .melhor { background: var(--oferta); }
    .melhor .aviso { display: inline; }`;

  const CSS_BARRA = `
    .barra, .abrir {
      ${CORES}
      position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; box-sizing: border-box;
      background: var(--tinta); color: #fff; font: 400 14px/20px system-ui, sans-serif;
      box-shadow: 0 6px 20px rgb(18 56 43 / 35%);
      letter-spacing: normal; text-align: left; text-transform: none;
    }
    .barra { width: min(384px, calc(100vw - 32px)); padding: 12px; border-radius: 12px; }
    .topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 0 8px; padding-left: 4px; }
    .topo p { margin: 0; font-weight: 600; }
    .opcoes { display: grid; grid-template-columns: 2fr 3fr; gap: 4px; padding: 4px; border-radius: 8px; background: rgb(255 255 255 / 12%); }
    button { box-sizing: border-box; margin: 0; border: 0; color: inherit; font: inherit; text-align: center; cursor: pointer; }
    .opcoes button { min-height: 40px; padding: 8px; border-radius: 5px; background: transparent; font-weight: 600; }
    .opcoes button:hover { background: rgb(255 255 255 / 14%); }
    .opcoes button[aria-pressed="true"] { background: var(--oferta); color: var(--tinta); }
    .recolher { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 6px; background: transparent; }
    .recolher:hover { background: rgb(255 255 255 / 14%); }
    .situacao { margin: 8px 4px 0; color: #d3e4dc; font-size: 13px; }
    .abrir { min-height: 44px; padding: 8px 16px; border-radius: 22px; font-weight: 600; }
    button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
    .abrir:focus-visible { outline-color: var(--tinta); }
    [hidden] { display: none; }`;

  const folhas = {};
  function comSombra(host, nome, css) {
    if (!folhas[nome]) {
      folhas[nome] = new CSSStyleSheet();
      folhas[nome].replaceSync(css);
    }
    const sombra = host.attachShadow({ mode: "open" });
    sombra.adoptedStyleSheets = [folhas[nome]];
    return sombra;
  }

  function criar(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto) e.textContent = texto;
    if (tag === "button") e.type = "button";
    return e;
  }

  const NOMES = { kg: "kg", L: "litro", un: "unidade" };

  function criarSelo(texto, tipo) {
    const host = criar("div", "ppu-selo");
    host.style.setProperty("display", "block", "important");
    const selo = criar("span", "selo");
    selo.title = "Calculado pelo título e pelo preço do anúncio. Confira a quantidade antes de comprar.";
    selo.append(criar("span", "valor", texto), criar("span", "aviso", `Menor por ${NOMES[tipo]}`));
    comSombra(host, "selo", CSS_SELO).append(selo);
    return host;
  }

  function destacarSelo(host, melhor) {
    host.shadowRoot.querySelector(".selo").classList.toggle("melhor", melhor);
  }

  function criarBarra({ aoOrdenar, aoRecolher }) {
    const host = criar("div", "ppu-barra");
    const sombra = comSombra(host, "barra", CSS_BARRA);
    const painel = criar("section", "barra");
    painel.setAttribute("aria-label", "Preço por Unidade");

    const topo = criar("div", "topo");
    const recolher = criar("button", "recolher");
    recolher.setAttribute("aria-label", "Recolher");
    recolher.title = "Recolher";
    recolher.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>';
    topo.append(criar("p", "", "Ordenar resultados"), recolher);

    const opcoes = criar("div", "opcoes");
    opcoes.setAttribute("role", "group");
    opcoes.setAttribute("aria-label", "Ordenar resultados");
    const original = criar("button", "", "Ordem original");
    const ordenar = criar("button", "", "Menor preço por medida");
    original.addEventListener("click", () => aoOrdenar(false));
    ordenar.addEventListener("click", () => aoOrdenar(true));
    opcoes.append(original, ordenar);

    const situacao = criar("p", "situacao");
    situacao.setAttribute("role", "status");
    painel.append(topo, opcoes, situacao);

    const abrir = criar("button", "abrir", "Ordenar por medida");
    const mostrar = (recolhida) => {
      painel.hidden = recolhida;
      abrir.hidden = !recolhida;
    };
    recolher.addEventListener("click", () => { mostrar(true); abrir.focus(); aoRecolher(true); });
    abrir.addEventListener("click", () => { mostrar(false); ordenar.focus(); aoRecolher(false); });
    sombra.append(painel, abrir);

    return {
      host,
      recolher: mostrar,
      atualizar(ordenado, texto) {
        ordenar.setAttribute("aria-pressed", String(ordenado));
        original.setAttribute("aria-pressed", String(!ordenado));
        if (situacao.textContent !== texto) situacao.textContent = texto;
      },
    };
  }

  raiz.VisualPrecoPorUnidade = { NOMES, criarSelo, destacarSelo, criarBarra };
})(globalThis);
