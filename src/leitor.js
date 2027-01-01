// Leitor de títulos: descobre quanto produto há em um anúncio.
// Só funções puras: não toca na página, não usa rede nem armazenamento.
// Regra geral: na dúvida, devolve null (sem selo) em vez de arriscar um valor errado.
(function (raiz) {
  "use strict";

  const NUM = String.raw`\d+(?:[.,]\d+)*`;
  const INICIO = String.raw`(?<![\w.,])`; // o número não pode ser pedaço de outro ("b12", "1,5")

  const UNIDADES = {
    kg: { tipo: "kg", fator: 1 }, g: { tipo: "kg", fator: 0.001 },
    l: { tipo: "L", fator: 1 }, ml: { tipo: "L", fator: 0.001 },
  };
  const RE_UNIDADE = String.raw`(kgs?|kilos?|quilos?|quilogramas?|gramas?|grs?|g|ml|mls|mililitros?|litros?|lts?|l)`;

  // Coisas contadas uma a uma. "limite" é o maior pacote comum: acima dele,
  // em um kit, não dá para saber se o número é de cada pacote ou do total.
  const CONTAVEIS = [
    { re: "capsulas?|caps|comprimidos?|softgels?|drageas?|gomas", limite: 120 },
    { re: "fraldas?|absorventes?|lencos?", limite: 100 },
    { re: "rolos?", limite: 24 },
    { re: "saches?|pastilhas?|tabletes?|refis|ovos", limite: 60 },
  ];
  const RE_CONTAVEL = CONTAVEIS.map((c) => c.re).join("|");
  const RE_GENERICO = "unidades?|unids?|unds?|uns?|und";
  const RE_EMBALAGEM = "pacotes?|pcts?|potes?|frascos?|latas?|latinhas?|garrafas?|garrafinhas?|caixas?|cxs?|fardos?|sacos?|galoes|galao|embalagens|bisnagas?|barras?|tubos?";

  // Utensílios em que "500 ml" é a capacidade, mas que também são embalagem
  // de comida e bebida. Só contam quando são o próprio produto (início do título).
  const RE_RECIPIENTE = "garrafas?|garrafoes|garrafao|squeezes?|copos?|potes?|baldes?|jarras?|canecas?|tacas?|tigelas?|bowls?|formas?|cestos?|cestas?|sacos?|sacolas?|galao|galoes|caixas? (?:organizadoras?|plasticas?)|frascos? (?:vazios?|pet|plasticos?|de vidro)|frascos?|vasos?|bacias?|borrifadores|borrifador|dispensers?";

  const RE_LAVAR = "maquinas? de lavar|lavadoras?|lava[ -]?(?:loucas?|roupas?)";

  // Produtos em que litro ou quilo é capacidade, peso próprio ou gramatura.
  const RE_DURAVEL = [
    RE_LAVAR,
    "air ?-?fryers?|fritadeiras?|panelas?|panelao|cacarolas?|frigideiras?|leiteiras?|chaleiras?|cafeteiras?|liquidificador(?:es)?|batedeiras?|processador(?:es)?|espremedor(?:es)?|mixers?",
    "geladeiras?|refrigerador(?:es)?|frigobar(?:es)?|freezers?|cervejeiras?|adegas?|coolers?|caixas? termicas?|bolsas? termicas?|garrafas? termicas?|copos? termicos?",
    "fornos?|micro-?ondas|fogao|fogoes|fogareiros?|churrasqueiras?|panificadoras?|iogurteiras?|sorveteiras?",
    "mochilas?|malas?|bolsas?|pochetes?|necessaires?|lancheiras?|marmitas?|marmiteiras?|barracas?",
    "coqueteleiras?|shakers?|mamadeiras?|lixeiras?|aquarios?|pulverizador(?:es)?|regador(?:es)?|bebedouros?|purificador(?:es)?|umidificador(?:es)?|difusor(?:es)?|aspirador(?:es)?|compressor(?:es)?|lavadora de alta pressao|botijao|tanques?|reservatorios?|organizador(?:es)?|assadeiras?|refratarios?",
    "balancas?|halter(?:es)?|anilhas?|kettlebells?|caneleiras?|tornozeleiras?|esteiras?|bicicletas?|patinetes?|triciclos?|carrinhos?|cadeiras?|cadeirinhas?|banquetas?|bancos?|mesas?|escadas?|suportes?|ganchos?|prateleiras?|colchao|colchoes|colchonetes?|bercos?|guinchos?|macacos? hidraulicos?",
    "notebooks?|celular(?:es)?|smartphones?|tablets?|roteador(?:es)?|modems?|fones?|cameras?|drones?|smartwatch(?:es)?|parafusadeiras?|furadeiras?",
    "camisetas?|camisas?|calcas?|cuecas?|calcinhas?|meias|moletom|moletons|jaquetas?|casacos?|vestidos?|bermudas?|shorts?|tenis|sapatos?|botas?|luvas?|cobertor(?:es)?|edredom|edredons|travesseiros?|toalhas? de (?:banho|rosto|mesa)",
    "papel (?:sulfite|a4|fotografico|cartao|kraft|offset)|cartolinas?|bonecas?|brinquedos?|bolas? de|seringas?",
    "sacos? (?:de |para |p\\/ ?)?(?:lixo|pancada|boxe|dormir)",
    "cabos?|cordas?|cintas?|correntes?|talhas?|roldanas?|mosquetao|tripes?|elevador(?:es)?|pesos? de|extrator(?:es)?|colher(?:es)? medidoras?|medidor(?:es)?|bonecos?|pipoqueiras?|ventilador(?:es)?|climatizador(?:es)?|aquecedor(?:es)?|secadoras?|centrifugas?|tanquinhos?|mops?|piscinas?|banheiras?|ofuros?|bombas?|baloes|balao|caixas? (?:de som|d'? ?agua|de ferramentas?)",
  ].join("|");

  const NUTRIENTES = "proteinas?|protein|carbo\\w*|bcaas?|acucar(?:es)?|gorduras?|fibras?|creatina|cafeina|colageno|glutamina|eaas?|leucina|sodio|calorias";

  function normalizar(titulo) {
    return String(titulo || "")
      // "5G" e "4G" são rede de celular, não gramas.
      .replace(/(?<![\w.,])[2-5]G(?!\w)/g, " ")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[×✕]/g, "x")
      .replace(/[–—]/g, "-")
      .replace(/\s+/g, " ")
      .trim();
  }

  // "1,5" → 1.5 | "1.500" → 1500 | devolve null quando dá para ler de dois jeitos.
  function lerNumero(texto, unidadeGrande) {
    if (/^\d+$/.test(texto)) return Number(texto);
    const milhar = /^[1-9]\d{0,2}(\.\d{3})+$/.test(texto);
    if (milhar) return unidadeGrande ? null : Number(texto.replace(/\./g, ""));
    if (/^\d+[.,]\d{1,2}$/.test(texto)) return Number(texto.replace(",", "."));
    if (/^\d+,\d{3}$/.test(texto) && unidadeGrande) return Number(texto.replace(",", "."));
    return null;
  }

  function nomeUnidade(texto) {
    if (/^(kg|kilo|quilo)/.test(texto)) return "kg";
    if (/^m/.test(texto)) return "ml";
    if (/^l/.test(texto)) return "l";
    return "g";
  }

  function mesmoValor(a, b) {
    return Math.abs(a - b) <= 1e-6 * Math.max(a, b);
  }

  // A medida descreve outra coisa (dose, peso suportado, faixa de peso, rendimento)?
  function medidaDeOutraCoisa(t, inicio, fim, valor, unidade) {
    const antes = t.slice(0, inicio);
    const depois = t.slice(fim);
    if (/^ ?\/ ?[a-z]/.test(depois) || /^ ?(?:m2|m²|por m)/.test(depois)) return true; // g/m², L/h
    if (/^ ?(?:por|a cada|\/) ?(?:dose|porcao|scoop|capsula|comprimido|sache|medida|hora|minuto|dia)/.test(depois)) return true;
    if ((unidade === "g" && valor < 100) && new RegExp(`^ ?(?:de |em )?(?:${NUTRIENTES})\\b`).test(depois)) return true;
    if (/^ ?(?:de )?(?:capacidade|carga|peso maximo)\b/.test(depois)) return true;
    if (/(?:suporta\w*|aguenta\w*|capacidade|carga|peso max\w*|resiste\w*|limite)(?: \S+){0,3} ?$/.test(antes)) return true;
    if (/(?:\bate|acima de|a partir de|mais de|menos de|maior(?:es)? que|menor(?:es)? que|rende\w*|\bfaz|(?<!\bdo )\bpara|\bp\/|\bpra|equivale a|dose de|porcao de|doses de|porcoes de|\bcom peso de)(?: (?:ate|de|mais de))? ?$/.test(antes)) return true;
    if (/(?:caes|cao|gatos?|bebes?|criancas?|pessoas?|adultos?) (?:de|com|ate) $/.test(antes)) return true;
    const faixa = antes.match(/(\d+(?:[.,]\d+)?) ?(?:kg|g|l|ml)?( a | ate | e |-| - )$/);
    if (faixa) {
      const primeiro = Number(faixa[1].replace(",", "."));
      if (faixa[2] !== " - " || (primeiro < valor && valor / primeiro <= 3)) return true;
    }
    return false;
  }

  // A primeira metade de uma faixa, como "10 kg a 15 kg" (mas não "1 kg - 24 g de proteína").
  function comecoDeFaixa(depois, valor, unidade) {
    const m = depois.match(new RegExp(`^ ?(?:a|ate|-) ?(${NUM}) ?${RE_UNIDADE}(?!\\w)`));
    return !!m && nomeUnidade(m[2]) === unidade && Number(m[1].replace(",", ".")) > valor;
  }

  function acharMedidas(t) {
    const re = new RegExp(`${INICIO}(${NUM}) ?${RE_UNIDADE}(?![\\w²])`, "g");
    // "3x500 ml": o número vem colado no "x", então a busca roda com um espaço extra.
    const medidas = [];
    let duvida = false;
    for (const m of t.matchAll(re)) {
      const unidade = nomeUnidade(m[2]);
      const inicio = m.index;
      const fim = inicio + m[0].length;
      if (/\d ?\/ ?$|\d\+$/.test(t.slice(0, inicio))) { duvida = true; continue; } // "1/2 kg", "250/500 g", "15+2 kg"
      const valor = lerNumero(m[1], unidade === "kg" || unidade === "l");
      if (valor === null) { duvida = true; continue; }
      if (valor === 0) continue;
      if (medidaDeOutraCoisa(t, inicio, fim, valor, unidade) || comecoDeFaixa(t.slice(fim), valor, unidade)) continue;
      const { tipo, fator } = UNIDADES[unidade];
      medidas.push({ tipo, valor: valor * fator, inicio, fim, cada: /^ ?\)? ?(?:cada|cd|a unidade|por unidade)\b/.test(t.slice(fim)), total: ehTotal(t, inicio, fim) });
    }
    return { medidas, duvida };
  }

  function ehTotal(t, inicio, fim) {
    return /\b(?:total|totalizando|ao todo)(?: de)?:? ?$/.test(t.slice(0, inicio)) || /^ ?(?:no |ao |em )?(?:total|todo)\b/.test(t.slice(fim));
  }

  function acharContagens(t) {
    const re = new RegExp(`${INICIO}(\\d+(?:\\.\\d{3})?) ?(?:(${RE_CONTAVEL})|(${RE_GENERICO}))(?!\\w)`, "g");
    const contagens = [];
    for (const m of t.matchAll(re)) {
      const inicio = m.index;
      const fim = inicio + m[0].length;
      const valor = lerNumero(m[1], false);
      if (!valor || valor === 1) continue;
      const depois = t.slice(fim);
      if (/^ ?(?:por|ao|\/) ?(?:dia|dose|porcao)/.test(depois)) continue;
      if (/(?:\bpague|\bate|rende\w*|\bfaz|(?<!\bdo )\bpara|\bp\/|\bde \d+ a|\d a|\d-) ?$/.test(t.slice(0, inicio))) continue;
      const contavel = m[2] ? CONTAVEIS.find((c) => new RegExp(`^(?:${c.re})$`).test(m[2])) : null;
      contagens.push({ valor, inicio, fim, forte: !!m[2], limite: contavel ? contavel.limite : 0, cada: /^ ?\)? ?cada\b/.test(depois), total: ehTotal(t, inicio, fim) });
    }
    return contagens;
  }

  // Quantas embalagens vêm no anúncio: "kit 3", "pack com 12", "6 latas", "leve 4 pague 3".
  function acharMultiplicadores(t) {
    const achados = [];
    const incluir = (m, valor, extra) => {
      const inicio = m.index + m[0].indexOf(m[1]);
      if (valor > 1 && valor <= 1000 && !achados.some((a) => a.inicio === inicio)) achados.push({ valor, inicio, fim: inicio + m[1].length, ...extra });
    };
    const naoEhQuantidade = String.raw`(?! ?(?:em|in) ?(?:1|um)\b)(?! ?(?:x|cm|mm|m|mt|mts|metros?|v|volts?|w|watts?|gb|tb|mg|mcg|ui|anos?|mes(?:es)?|dias?|polegadas?|pol|pessoas?|pecas?|pcs?|lugares|cores|tamanhos|modelos|sabores|%|"|'|/|\+)(?!\w))(?![\d.,]*\d)(?! ?${RE_UNIDADE}(?!\w))`;

    for (const m of t.matchAll(/\bleve (\d+)(?: \w+)?,? ?(?:e )?pague (\d+)(?![\w.,]*\d| ?(?:g|kg|ml|l)\b)/g)) incluir(m, Number(m[1]), { promo: true });
    for (const m of t.matchAll(/(?<!\w)l(\d+) ?p\d+(?!\w)/g)) incluir(m, Number(m[1]), { promo: true });
    for (const m of t.matchAll(new RegExp(`\\b(?:kit|combo|pack|fardo|caixa|cx|pacote|pct|display|conjunto|embalagem|leve)(?: (?:com|c\\/|de|economico))*:? ?(\\d+)${naoEhQuantidade}`, "g"))) incluir(m, Number(m[1]), { kit: true });
    for (const m of t.matchAll(new RegExp(`${INICIO}(\\d+) (?:${RE_EMBALAGEM})(?!\\w)`, "g"))) incluir(m, Number(m[1]), { embalagem: true });
    for (const m of t.matchAll(/(?:\bcom|\bc\/) ?(\d+)(?= ?(?:$|[),;|]| - ))/g)) incluir(m, Number(m[1]), {});
    // Marca "kit 3 potes" como embalagem mesmo quando a regra do kit chegou antes.
    for (const a of achados) if (new RegExp(`^ (?:${RE_EMBALAGEM})(?!\\w)`).test(t.slice(a.fim))) a.embalagem = true;
    return achados;
  }

  // "3x 500 ml", "500 ml x 12", "2x 60 cápsulas". Devolve o número que multiplica.
  function multiplicadorColado(t, item) {
    const antes = t.slice(0, item.inicio).match(/(?<![\w.,])(\d+) ?x ?(?:de )?$/);
    if (antes) return Number(antes[1]);
    const depois = t.slice(item.fim).match(/^ ?x ?(\d+)(?! ?(?:cm|mm|m|g|kg|ml|l|x|sem)\b)(?![\d.,]*\d)/);
    return depois ? Number(depois[1]) : null;
  }

  // Separa "3x500ml" em "3x 500ml" para o número não ficar colado no "x".
  function soltarX(t) {
    return t.replace(/(\d) ?x ?(?=\d)/g, "$1 x ");
  }

  function semInicioDeKit(t) {
    return t.replace(/^(?:(?:kit|jogo|conjunto|combo|pack|par|novo|nova|leve)\b ?)?(?:(?:com|de|c\/) ?)?(?:\d+ ?(?:x |un\w* |pecas? )?)?(?:de )?/, "");
  }

  // Diz quais medidas valem para o produto: { kg: bool, L: bool }.
  function medidasPermitidas(t) {
    const nenhum = { kg: false, L: false };
    const comeco = semInicioDeKit(t);
    const sacaria = /^sacos? de (?:racao|arroz|feijao|cafe|acucar|farinha|milho|carvao|cimento|adubo|terra)\b/.test(comeco);
    if (!sacaria && new RegExp(`^(?:${RE_RECIPIENTE})(?!\\w)`).test(comeco)) return nenhum;
    const permitido = { kg: true, L: true };
    for (const m of t.matchAll(new RegExp(`(?<!\\w)(?:${RE_DURAVEL})(?!\\w)`, "g"))) {
      // "sabão para máquina de lavar 3 L" é consumível; "cesto para air fryer 4 L", não.
      const antes = t.slice(0, m.index);
      if (!/(?:\bpara|\bp\/|\bpra|\blimpa) ?(?:(?:a|o|as|os|sua|seu|uso em|todas as) )?$/.test(antes)) return nenhum;
      if (!new RegExp(`^(?:${RE_LAVAR})$`).test(m[0]) && !/\blimpa ?$/.test(antes)) permitido.L = false;
    }
    if (/\bfraldas?\b/.test(t)) permitido.kg = false; // o peso é o do bebê
    return permitido;
  }

  function unico(lista) {
    return lista.length > 0 && lista.every((x) => mesmoValor(x.valor, lista[0].valor));
  }

  // Junta contagens e embalagens em um total de unidades.
  // { total } | { duvida: true } | { total: null } quando não há contagem.
  function resolverContagem(t, contagens, multiplicadores) {
    const mults = multiplicadores.filter((m) => !contagens.some((c) => c.inicio === m.inicio));
    const mult = mults.length ? mults[0] : null;
    if (mults.length && !unico(mults)) return { duvida: true };
    if (!contagens.length) return { total: mult ? mult.valor : null };

    const declarado = contagens.filter((c) => c.total);
    if (declarado.length) return unico(declarado) ? { total: declarado[0].valor } : { duvida: true };

    const fortes = contagens.filter((c) => c.forte);
    const usadas = fortes.length ? fortes : contagens;
    if (!unico(usadas)) return { duvida: true };
    const c = usadas[0];
    // "2 unidades de 60 cápsulas": a contagem genérica funciona como embalagem.
    const genericas = fortes.length ? contagens.filter((g) => !g.forte && g.valor !== c.valor) : [];

    const colado = multiplicadorColado(t, c);
    if (colado) return genericas.length || (mult && mult.valor !== colado) ? { duvida: true } : { total: colado * c.valor };
    if (genericas.length) return c.cada && unico(genericas) && !mult ? { total: genericas[0].valor * c.valor } : { duvida: true };
    if (!mult) return c.cada ? { duvida: true } : { total: c.valor };
    if (c.cada) return { total: mult.valor * c.valor };
    // "leve 16 pague 15 ... 16 rolos" repete o mesmo número.
    if (mult.valor === c.valor && !mult.embalagem) return { total: c.valor };
    if (mult.promo) return { duvida: true };

    const entre = t.slice(mult.fim, c.inicio);
    const explicito = mult.fim <= c.inicio && new RegExp(`^ (?:${RE_EMBALAGEM}) (?:de|com|c\\/) ?$`).test(entre);
    if (explicito) return { total: mult.valor * c.valor };
    if (!c.forte || mult.fim > c.inicio) return { duvida: true };
    if (c.valor > c.limite && c.valor % mult.valor === 0) return { duvida: true };
    return { total: mult.valor * c.valor };
  }

  function resolverMedida(t, medidas, contagem, contagens, multiplicadores) {
    if (medidas.some((m) => m.tipo !== medidas[0].tipo)) return null;
    const tipo = medidas[0].tipo;

    // "leve 500 ml pague 450 ml": o que chega em casa é o primeiro valor.
    const promo = t.match(new RegExp(`\\bleve (${NUM}) ?${RE_UNIDADE},? (?:e )?pague (${NUM}) ?${RE_UNIDADE}(?!\\w)`));
    if (promo) {
      const inicioPromo = promo.index;
      const dentro = medidas.filter((m) => m.inicio >= inicioPromo && m.fim <= inicioPromo + promo[0].length);
      const fora = medidas.filter((m) => !dentro.includes(m));
      if (!dentro.length || contagem.total || !fora.every((m) => mesmoValor(m.valor, dentro[0].valor))) return null;
      return { tipo, quantidade: dentro[0].valor };
    }

    const colados = medidas.map((m) => ({ m, x: multiplicadorColado(t, m) })).filter((c) => c.x);
    if (colados.length) {
      if (colados.length > 1) return null;
      const { m, x } = colados[0];
      const total = m.valor * x;
      const outrasBatem = medidas.every((o) => o === m || mesmoValor(o.valor, total) || mesmoValor(o.valor, m.valor));
      const contagemBate = !contagem.duvida && (contagem.total === null || contagem.total === x);
      return outrasBatem && contagemBate ? { tipo, quantidade: total } : null;
    }

    const n = contagem.total;
    const total = medidas.filter((m) => m.total);
    if (total.length) return unico(total) ? { tipo, quantidade: total[0].valor } : null;

    if (!unico(medidas)) {
      // "12 garrafas 500 ml (6 L)": aceita se um valor for exatamente o total do outro.
      const valores = [...new Set(medidas.map((m) => m.valor))].sort((a, b) => a - b);
      return n && valores.length === 2 && mesmoValor(valores[0] * n, valores[1]) ? { tipo, quantidade: valores[1] } : null;
    }

    const valor = medidas[0].valor;
    const cada = medidas.some((m) => m.cada);
    if (contagem.duvida) return null;
    if (!n) return cada ? null : { tipo, quantidade: valor };
    if (cada) return { tipo, quantidade: valor * n };

    const emKit = multiplicadores.length > 0;
    const bebidaEmLata = tipo === "L" && valor <= 1 && /\b(?:latas?|latinhas?|garrafas?|garrafinhas?|long ?neck|pet)\b/.test(t);
    if (emKit || bebidaEmLata) {
      // "kit 3 whey 2,7 kg" pode ser 3 potes de 900 g: melhor não arriscar.
      return valor > 2 ? null : { tipo, quantidade: valor * n };
    }
    // "sabonete 90 g 12 unidades": o preço por unidade está certo de qualquer jeito.
    return { tipo: "un", quantidade: n };
  }

  // "10 peças meias" e "5 pares de meias" são contagem quando abrem o título.
  // Conjuntos de peças diferentes (pijama, panelas, ferramentas) ficam de fora.
  function trocarPecas(t) {
    const m = t.match(/^((?:kit|pacote|pack|lote)\b ?(?:com |c\/ ?|de )?)?(\d+) ?(?:pares|pecas|pcs)(?!\w)(?: ?\/ ?[a-z]+)?/);
    if (!m) return t;
    const resto = t.slice(m[0].length);
    const variado = /\b(?:biquinis?|pijamas?|ternos?|jogos?|ferramentas?|panelas?|cama|lencol|lencois|loucas?|talheres|blocos?|quebra-cabecas?|conjuntos?|kits?|sets?)\b| (?:e|com) (?:shorts?|calcas?|saias?|blusas?|tops?|brincos?|anel|aneis|colar|colares|pulseiras?)\b/.test(resto);
    return variado ? resto.trim() : `${m[2]} unidades ${resto.trim()}`;
  }

  // Título → { tipo: "kg" | "L" | "un", quantidade } ou null.
  function lerTitulo(titulo) {
    const t = trocarPecas(soltarX(normalizar(titulo)));
    if (!t) return null;

    const contagens = acharContagens(t);
    const multiplicadores = acharMultiplicadores(t);
    const contagem = resolverContagem(t, contagens, multiplicadores);
    const variosProdutos = / \+ ?[a-z\d]/.test(t) || /\b(?:brinde|gratis)\b/.test(t);

    // Cápsulas, fraldas, rolos etc. são comparados por unidade, mesmo com peso no título.
    if (contagens.some((c) => c.forte)) {
      return contagem.duvida || !contagem.total ? null : { tipo: "un", quantidade: contagem.total };
    }
    if (variosProdutos) return null;

    const permitido = medidasPermitidas(t);
    const achado = acharMedidas(t);
    const medidas = achado.medidas.filter((m) => permitido[m.tipo]);
    if (achado.duvida && (permitido.kg || permitido.L)) return null;
    // "2 Whey 900 g" e "Suco 1,5 L 6x": há um número solto que pode multiplicar.
    const numeroSolto = !multiplicadores.length && /^(?!3 coracoes)\d+ [a-z]{3,}| \d+ ?x$/.test(t) && !contagens.length;
    if (medidas.length && numeroSolto) return null;
    // "Cooler 12 latas" e "Adega 8 garrafas" falam de capacidade, não de quantidade.
    const soCapacidade = !permitido.kg && !permitido.L && !contagens.length && multiplicadores.every((m) => m.embalagem && !m.kit);
    if (soCapacidade) return null;
    if (medidas.length) return resolverMedida(t, medidas, contagem, contagens, multiplicadores);
    if (contagem.duvida || !contagem.total) return null;
    return { tipo: "un", quantidade: contagem.total };
  }

  // "R$ 1.234,56" → 1234.56
  function lerPreco(texto) {
    const m = String(texto || "").replace(/\s/g, "").match(/^(?:R\$)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/);
    if (!m) return null;
    const valor = Number(m[1].replace(/\./g, "") + "." + (m[2] || "0").padEnd(2, "0"));
    return valor > 0 ? valor : null;
  }

  // Acha o preço à vista em um texto solto, como "R$ 29 ,90 3x de R$ 9,97 R$5 OFF".
  // Faixas ("R$ 10 - R$ 20") ou dois preços diferentes não dão certeza: devolve null.
  function acharPreco(texto) {
    const t = String(texto || "").replace(/\s+/g, " ");
    const achados = new Set();
    for (const m of t.matchAll(/R\$ ?(\d{1,3}(?:\.\d{3})+|\d+)(?: ?, ?(\d{1,2})(?!\d)|(?! ?,? ?\d))/g)) {
      const antes = t.slice(0, m.index).toLowerCase();
      const depois = t.slice(m.index + m[0].length).toLowerCase();
      if (/^ ?(?:-|–|~|a) ?r\$/.test(depois) || /a partir de ?$/.test(antes)) return null;
      if (/^ ?(?:off\b|de desconto|de cashback|de frete|em cupo)/.test(depois)) continue;
      if (/(?:\d ?x(?: de)?|frete(?: de)?|economi\w+|acima de|cupom(?: de)?|desconto(?: de)?|estimado|minim[ao](?: de)?) ?:? ?$/.test(antes)) continue;
      achados.add(lerPreco(m[1] + (m[2] ? "," + m[2] : "")));
    }
    return achados.size === 1 ? [...achados][0] : null;
  }

  function precoPorMedida(titulo, preco) {
    if (!(preco > 0)) return null;
    const lido = lerTitulo(titulo);
    if (!lido) return null;
    return { ...lido, preco: preco / lido.quantidade };
  }

  function formatar(resultado) {
    const casas = resultado.preco < 0.1 ? 3 : 2;
    // O pequeno acréscimo evita que 0,665 (guardado como 0,66499…) vire 0,66.
    const numero = (resultado.preco + 1e-9).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
    return `R$ ${numero}/${resultado.tipo}`;
  }

  // Ordena sem misturar medidas: um grupo de cada vez e, por fim, os sem medida.
  // Empates mantêm a ordem em que estavam.
  function comparar(a, b, grupos = ["kg", "L", "un"]) {
    const grupo = (r) => (r ? grupos.indexOf(r.tipo) : grupos.length);
    return grupo(a) - grupo(b) || (a && b ? a.preco - b.preco : 0);
  }

  const api = { lerTitulo, lerPreco, acharPreco, precoPorMedida, formatar, comparar };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.LeitorDeTitulos = api;
})(globalThis);
