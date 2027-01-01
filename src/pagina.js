// Liga o leitor de títulos à página: selos, ordenação e a barra de botões.
(function () {
  "use strict";

  const leitor = globalThis.LeitorDeTitulos;
  const { SITES, primeiro, acharTitulo, acharItens, doEndereco } = globalThis.SitesPrecoPorUnidade;
  const { NOMES, criarSelo, destacarSelo, criarBarra } = globalThis.VisualPrecoPorUnidade;
  const idSite = doEndereco(location.hostname);
  if (!idSite) return;
  const site = SITES[idSite];

  const lidos = new WeakMap(); // item → { chave, resultado, selo }
  const posicao = new WeakMap(); // item → lugar na ordem original
  let proximaPosicao = 0;
  let ligado = false;
  let ordenado = false; // o que a pessoa escolheu
  let foraDaOrdem = false; // se a página está mesmo ordenada por nós agora
  let grupos = ["kg", "L", "un"]; // qual medida vem primeiro na ordenação
  let recolhida = false;
  let barra = null;
  let espera = null;
  const observador = new MutationObserver(agendar);

  function agendar() {
    if (espera === null) espera = setTimeout(atualizar, 250);
  }

  // Faz mudanças na página sem que o observador reaja a elas.
  function semObservar(fazer) {
    observador.disconnect();
    try {
      fazer();
    } finally {
      if (ligado) observador.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  function marcar(item) {
    const { elemento: elTitulo, texto: titulo } = acharTitulo(site, item);
    const preco = site.preco(item);
    const chave = `${titulo}|${preco}`;
    const antes = lidos.get(item);
    if (antes && antes.chave === chave && (!antes.selo || item.contains(antes.selo))) return;

    item.querySelectorAll(".ppu-selo").forEach((e) => e.remove());
    const resultado = leitor.precoPorMedida(titulo, preco);
    let selo = null;
    if (resultado) {
      selo = criarSelo(leitor.formatar(resultado), resultado.tipo);
      const alvo = primeiro(item, site.ondePor) || elTitulo;
      if (alvo) alvo.insertAdjacentElement("afterend", selo);
      else item.append(selo);
    }
    lidos.set(item, { chave, resultado, selo });
  }

  const resultadoDe = (item) => (lidos.get(item) || {}).resultado || null;

  // Etiqueta de oferta no mais barato de cada medida, se houver com o que comparar.
  function destacarMelhores(itens) {
    for (const tipo of grupos) {
      const doGrupo = itens.filter((item) => resultadoDe(item) && resultadoDe(item).tipo === tipo);
      const precos = doGrupo.map((item) => resultadoDe(item).preco);
      const menor = Math.min(...precos);
      const haDiferenca = precos.some((p) => p > menor);
      doGrupo.forEach((item, i) => destacarSelo(lidos.get(item).selo, haDiferenca && precos[i] === menor));
    }
  }

  // Troca os itens de lugar entre si. Banners e títulos de seção não se mexem.
  function colocarNaOrdem(itens, novaOrdem) {
    if (itens.every((item, i) => item === novaOrdem[i])) return;
    const lugares = itens.map((item) => {
      const lugar = document.createComment("ppu");
      item.replaceWith(lugar);
      return lugar;
    });
    lugares.forEach((lugar, i) => lugar.replaceWith(novaOrdem[i]));
  }

  // Enquanto a ordem é a do site, só anota os lugares e não mexe em nada.
  function anotarPosicoes(itens) {
    if (!foraDaOrdem) proximaPosicao = 0;
    for (const item of itens) if (!foraDaOrdem || !posicao.has(item)) posicao.set(item, proximaPosicao++);
  }

  function aplicarOrdem(itens) {
    if (!ordenado && !foraDaOrdem) return;
    const novaOrdem = [...itens].sort((a, b) => posicao.get(a) - posicao.get(b));
    if (ordenado) novaOrdem.sort((a, b) => leitor.comparar(resultadoDe(a), resultadoDe(b), grupos));
    colocarNaOrdem(itens, novaOrdem);
    foraDaOrdem = ordenado;
  }

  const contar = (itens, tipo) => itens.filter((item) => resultadoDe(item) && resultadoDe(item).tipo === tipo).length;

  function ordenar(valor) {
    if (valor && !ordenado) {
      // A medida mais comum na busca vem primeiro. Decidido só no clique, para a lista não pular na rolagem.
      const itens = acharItens(site, document);
      grupos = [...grupos].sort((a, b) => contar(itens, b) - contar(itens, a));
    }
    ordenado = valor;
    atualizar();
    const primeiroItem = acharItens(site, document)[0];
    if (primeiroItem && primeiroItem.getBoundingClientRect().top < 0) {
      const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
      // A folga de 160 px deixa o primeiro item abaixo do cabeçalho fixo do site.
      scrollTo({ top: scrollY + primeiroItem.getBoundingClientRect().top - 160, behavior: calmo ? "auto" : "smooth" });
    }
  }

  function textoDaSituacao(itens) {
    const presentes = grupos.filter((tipo) => contar(itens, tipo)).map((tipo) => NOMES[tipo]);
    if (ordenado && presentes.length > 1) return `Primeiro por ${presentes[0]}, depois por ${presentes.slice(1).join(" e por ")}.`;
    return `${itens.filter(resultadoDe).length} de ${itens.length} resultados com preço por medida.`;
  }

  function mostrarBarra(itens) {
    if (!itens.some(resultadoDe)) {
      if (barra) barra.host.remove();
      return;
    }
    if (!barra) {
      barra = criarBarra({
        aoOrdenar: ordenar,
        aoRecolher(valor) {
          recolhida = valor;
          chrome.storage.local.set({ recolhida });
        },
      });
      barra.recolher(recolhida);
    }
    if (!barra.host.isConnected) document.body.append(barra.host);
    barra.atualizar(ordenado, textoDaSituacao(itens));
  }

  function atualizar() {
    clearTimeout(espera);
    espera = null;
    if (!ligado) return;
    semObservar(() => {
      const itens = acharItens(site, document);
      anotarPosicoes(itens);
      itens.forEach(marcar);
      destacarMelhores(itens);
      aplicarOrdem(itens);
      mostrarBarra(itens);
    });
  }

  function desligar() {
    clearTimeout(espera);
    espera = null;
    ligado = false;
    ordenado = false;
    semObservar(() => {
      const itens = acharItens(site, document).filter((item) => posicao.has(item));
      aplicarOrdem(itens);
      for (const item of itens) {
        lidos.delete(item);
        item.querySelectorAll(".ppu-selo").forEach((e) => e.remove());
      }
      if (barra) barra.host.remove();
    });
  }

  function definirLigado(valor) {
    if (valor === ligado) return;
    if (!valor) return desligar();
    ligado = true;
    atualizar();
  }

  chrome.storage.local.get({ [idSite]: true, recolhida: false }).then((r) => {
    recolhida = r.recolhida;
    definirLigado(r[idSite]);
  });
  chrome.storage.onChanged.addListener((mudancas, area) => {
    if (area === "local" && mudancas[idSite]) definirLigado(mudancas[idSite].newValue !== false);
  });

  // O popup pergunta quantos resultados foram achados nesta aba.
  chrome.runtime.onMessage.addListener((mensagem, _remetente, responder) => {
    if (mensagem !== "situacao") return;
    const itens = acharItens(site, document);
    responder({ site: idSite, busca: !site.caminho || site.caminho.test(location.pathname), ligado, itens: itens.length, comSelo: itens.filter(resultadoDe).length });
  });
})();
