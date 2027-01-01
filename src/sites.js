// Onde achar cada coisa na página. Se um site mudar o visual, o conserto é aqui.
// Em cada lista, o primeiro seletor que encontrar algo é o usado.
(function (raiz) {
  "use strict";

  const SITES = {
    mercadolivre: {
      nome: "Mercado Livre",
      host: "lista.mercadolivre.com.br",
      item: ["li.ui-search-layout__item", ".ui-search-result__wrapper", ".poly-card"],
      titulo: [".poly-component__title", ".ui-search-item__title", "h2", "h3"],
      ondePor: [".poly-component__price", ".ui-search-price", ".ui-search-item__group--price"],
      preco(item) {
        const { LeitorDeTitulos: leitor } = raiz;
        // O preço riscado fica em <s>; parcelas ficam fora do bloco do preço atual.
        const caixa = item.querySelector(".poly-price__current, .ui-search-price__second-line") || item;
        const valor = [...caixa.querySelectorAll(".andes-money-amount")].find(
          (e) => !e.closest("s, .andes-money-amount--previous, .poly-price__installments, .ui-search-installments"));
        const inteiro = valor && valor.querySelector(".andes-money-amount__fraction");
        if (!inteiro) return null;
        const simbolo = valor.querySelector(".andes-money-amount__currency-symbol");
        if (simbolo && simbolo.textContent.trim() !== "R$") return null;
        const centavos = valor.querySelector(".andes-money-amount__cents");
        return leitor.lerPreco(inteiro.textContent + (centavos ? "," + centavos.textContent.trim() : ""));
      },
    },
    amazon: {
      nome: "Amazon Brasil",
      host: "www.amazon.com.br",
      item: ['div[data-component-type="s-search-result"][data-asin]:not([data-asin=""])'],
      titulo: ['[data-cy="title-recipe"] a h2', '[data-cy="title-recipe"] h2 a', "a h2", "h2 a", "h2"],
      ondePor: ['[data-cy="price-recipe"]', ".a-price"],
      preco(item) {
        const { LeitorDeTitulos: leitor } = raiz;
        // "a-text-price" é o preço riscado ou o preço por medida da própria Amazon.
        const caixa = item.querySelector('[data-cy="price-recipe"]') || item;
        if (caixa.querySelector(".a-price-range")) return null;
        const valor = caixa.querySelector(".a-price:not(.a-text-price) .a-offscreen");
        return valor ? leitor.lerPreco(valor.textContent) : null;
      },
    },
    // Shopee e Shein trocam os nomes das classes com frequência. Por isso, além dos
    // seletores, os produtos são achados pelo formato do link e o preço, pelo texto.
    shopee: {
      nome: "Shopee",
      host: "shopee.com.br",
      caminho: /^\/search/,
      link: /(?:-i\.|\/product\/)(\d+[./]\d+)/,
      item: [".shopee-search-item-result__item", '[data-sqe="item"]'],
      titulo: ['[data-sqe="name"]', ".line-clamp-2"],
      ondePor: ['[data-sqe="name"]', ".line-clamp-2"],
      preco: precoPeloTexto,
    },
    shein: {
      nome: "Shein",
      host: "br.shein.com",
      caminho: /^\/pdsearch\//,
      link: /-p-(\d+)/,
      item: [".bs-product-card", ".product-card"],
      titulo: [".goods-title-link", '[class*="goods-title"]', '[class*="product-card__title"]'],
      ondePor: [".goods-title-link", '[class*="goods-title"]', '[class*="product-card__title"]'],
      preco: precoPeloTexto,
    },
  };

  // Junta os textos do item, menos o título, os preços riscados e o nosso selo.
  function precoPeloTexto(item) {
    const riscado = (e) => {
      for (; e && e !== item.parentElement; e = e.parentElement) {
        if (e.matches("s, del, strike") || getComputedStyle(e).textDecorationLine.includes("line-through")) return true;
      }
      return false;
    };
    const elTitulo = primeiro(item, this.titulo);
    const textos = [];
    const passeio = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    while (passeio.nextNode()) {
      const no = passeio.currentNode;
      if (no.data.trim() && !(elTitulo && elTitulo.contains(no)) && !no.parentElement.closest("style, script") && !riscado(no.parentElement)) textos.push(no.data.trim());
    }
    return raiz.LeitorDeTitulos.acharPreco(textos.join(" "));
  }

  // Título do item: { texto, elemento }. Sem elemento conhecido, usa a descrição do link ou da foto.
  function acharTitulo(site, item) {
    const elemento = primeiro(item, site.titulo);
    if (elemento || !site.link) return { elemento, texto: elemento ? elemento.textContent.trim() : "" };
    const textos = [
      ...[...item.querySelectorAll("a[href]")].map((a) => a.getAttribute("aria-label") || a.title || ""),
      ...[...item.querySelectorAll("img[alt]")].map((i) => i.alt),
    ];
    return { elemento: null, texto: textos.reduce((maior, t) => (t.length > maior.length ? t : maior), "").trim() };
  }

  function primeiro(raizBusca, seletores) {
    for (const s of seletores) {
      const e = raizBusca.querySelector(s);
      if (e) return e;
    }
    return null;
  }

  const codigoDoLink = (site, a) => (a.getAttribute("href").match(site.link) || [])[1];

  function acharItens(site, documento) {
    if (site.caminho && !site.caminho.test(documento.location.pathname)) return [];
    for (const s of site.item) {
      const itens = [...documento.querySelectorAll(s)].filter((e) => !e.parentElement.closest(s)
        && (!site.link || [...e.querySelectorAll("a[href]")].some((a) => codigoDoLink(site, a))));
      if (itens.length) return itens;
    }
    return site.link ? acharPeloLink(site, documento) : [];
  }

  // Para cada link de produto, sobe até o maior bloco que só fala daquele produto.
  // Fica com a lista que tem mais blocos: as outras são recomendações e vitrines.
  function acharPeloLink(site, documento) {
    const VARIOS = Symbol("vários produtos");
    const dono = new Map(); // elemento → código do único produto dentro dele, ou VARIOS
    const links = [...documento.querySelectorAll("a[href]")].filter((a) => codigoDoLink(site, a));
    for (const a of links) {
      const codigo = codigoDoLink(site, a);
      for (let e = a; e; e = e.parentElement) {
        const atual = dono.get(e);
        if (atual === codigo || atual === VARIOS) {
          if (atual === VARIOS) break;
          continue;
        }
        dono.set(e, atual === undefined ? codigo : VARIOS);
      }
    }
    const listas = new Map();
    for (const a of links) {
      let e = a;
      while (e.parentElement && dono.get(e.parentElement) !== VARIOS) e = e.parentElement;
      if (!e.parentElement) continue;
      if (!listas.has(e.parentElement)) listas.set(e.parentElement, new Set());
      listas.get(e.parentElement).add(e);
    }
    return [...listas.values()].reduce((maior, l) => (l.size > maior.length ? [...l] : maior), []);
  }

  raiz.SitesPrecoPorUnidade = {
    SITES,
    primeiro,
    acharTitulo,
    acharItens,
    doEndereco: (host) => Object.keys(SITES).find((id) => SITES[id].host === host) || null,
  };
})(globalThis);
