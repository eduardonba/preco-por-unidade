// Rodar na pasta da extensão: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerTitulo, lerPreco, acharPreco, precoPorMedida, formatar, comparar } = require("../src/leitor.js");

const COM_SELO = [
  // peso
  ["Café em Grãos Torrado Santa Mônica Gourmet 1kg", "kg", 1],
  ["Café Torrado e Moído Pilão Tradicional 500g", "kg", 0.5],
  ["Café 3 Corações em Grãos para Cafeteira Expresso 1 Kg", "kg", 1],
  ["Arroz Branco Tipo 1 Tio João 5 Quilos", "kg", 5],
  ["Pasta De Amendoim Integral 1,02 kg Dr. Peanut", "kg", 1.02],
  ["Castanha do Pará 1.000 g a Granel", "kg", 1],
  ["Doce de Leite Viçosa Pote 400 gramas", "kg", 0.4],
  ["Whey Protein Concentrado 900g 25 g de Proteína por Dose", "kg", 0.9],
  ["Creatina Monohidratada 300g Pura 3g por dose", "kg", 0.3],
  ["Leite em Pó Ninho Fases 1+ 800g", "kg", 0.8],
  ["Ração Golden Cães Adultos de 10 a 25 kg Frango 15kg", "kg", 15],
  ["Ração Premier Cães até 10kg Sabor Salmão 2,5kg", "kg", 2.5],
  ["Café em Grãos 1kg (1000g)", "kg", 1],
  ["Whey Protein 1kg - 24g de Proteína - 5,5g BCAA", "kg", 1],
  ["3 Corações Café Torrado e Moído 500g", "kg", 0.5],
  // volume
  ["Azeite de Oliva Extra Virgem Gallo Garrafa 500ml", "L", 0.5],
  ["Refrigerante Coca-Cola Garrafa 1,5 L", "L", 1.5],
  ["Sabão Líquido Omo Lavagem Perfeita 3 Litros", "L", 3],
  ["Sabão Líquido para Máquina de Lavar Ariel 1.8L", "L", 1.8],
  ["Limpa Forno Diabo Verde 250 ml", "L", 0.25],
  ["Amaciante Downy Leve 1,5L Pague 1,35L", "L", 1.5],
  // kits e multiplicadores
  ["Kit 3x 500 ml Shampoo Johnson's Baby", "L", 1.5],
  ["Água Mineral Crystal 12x500ml", "L", 6],
  ["Leite Integral Italac 1L x 12", "L", 12],
  ["Kit 3 Café Melitta Extra Forte 500g", "kg", 1.5],
  ["Kit 3 Pacotes Ração Úmida 2 kg cada", "kg", 6],
  ["Kit 4 Sacos de Ração 10 kg cada", "kg", 40],
  ["Cerveja Heineken Lata 350ml Pack com 12", "L", 4.2],
  ["Cerveja Heineken Long Neck 330ml 6 Unidades", "L", 1.98],
  ["Energético Monster 6 Latas 473 ml", "L", 2.838],
  ["Água de Coco 12 Garrafas 500 ml (6 L)", "L", 6],
  ["Fardo 6 Refrigerante Guaraná 2L", "L", 12],
  ["Kit 2 Creme de Avelã Nutella Pote 650g", "kg", 1.3],
  ["Kit 2 Potes Creme de Avelã 650g", "un", 2],
  ["Leve 4 Pague 3 Creme Dental Colgate 90g", "kg", 0.36],
  // contagem
  ["Vitamina C 1000 mg 60 Cápsulas", "un", 60],
  ["Ômega 3 1000mg 120 caps", "un", 120],
  ["Vitamina D3 + K2 60 Cápsulas", "un", 60],
  ["Dipirona 500mg 30 Comprimidos", "un", 30],
  ["Kit 2 Vitamina C com 60 Cápsulas cada", "un", 120],
  ["Kit 3 Potes Colágeno Tipo 2 60 Cápsulas", "un", 180],
  ["Cápsulas de Café Nespresso 10 Cápsulas 52g", "un", 10],
  ["Fralda Pampers Confort Sec G 9 a 13kg 80 Unidades", "un", 80],
  ["Fralda Huggies Supreme Care XG 58 fraldas", "un", 58],
  ["Papel Higiênico Neve Folha Dupla 12 Rolos 30m", "un", 12],
  ["Papel Higiênico Personal Leve 16 Pague 15 Rolos", "un", 16],
  ["Papel Higiênico Folha Tripla 30m L12P11", "un", 12],
  ["Kit 2 Pacotes de 12 Rolos Papel Higiênico", "un", 24],
  ["Sabonete Dove Original 90g 12 Unidades", "un", 12],
  ["Saco de Lixo 100 Litros Reforçado 50 Unidades", "un", 50],
  ["Ovos Brancos Grandes 30 unidades", "un", 30],
  ["Pilha Alcalina AA Duracell com 16", "un", 16],
  // peças e pares, comuns na Shein e na Shopee
  ["10 peças Meias Femininas Cano Curto Confortáveis", "un", 10],
  ["5pçs/conjunto Calcinhas de Renda Sem Costura", "un", 5],
  ["Kit 10 Pares de Meias Esportivas", "un", 10],
  ["50 pcs Elásticos de Cabelo Coloridos", "un", 50],
  ["Sérum Facial Vitamina C 30ml", "L", 0.03],
];

const SEM_SELO = [
  // capacidade, peso suportado, peso próprio
  "Air Fryer Mondial 4 L Family Inox 1500W",
  "Fritadeira Elétrica Sem Óleo Philco 4,4 Litros",
  "Mochila Impermeável 30 L Notebook 15,6",
  "Panela de Pressão Tramontina 4,5 L",
  "Kit de Panela Pressão 4,5 L",
  "Cesto de Silicone para Air Fryer 4 L",
  "Garrafa Térmica Stanley 1 Litro",
  "Copo Térmico Stanley Cerveja 473ml",
  "Suporte de TV Articulado Suporta até 35 kg",
  "Cadeira Gamer Reclinável Suporta 120 kg",
  "Rack de Parede Aço Capacidade 50 kg",
  "Halter Emborrachado 5 kg",
  "Balança de Cozinha Digital 10 kg",
  "Geladeira Frost Free Brastemp 375 Litros",
  "Smartphone Samsung Galaxy A15 5G 128GB",
  "Papel Sulfite A4 75g Chamex",
  "Lona Impermeável 200 g/m² Azul",
  "Bomba Submersa 1000 L/h Aquário",
  // dose, sem quantidade total
  "Whey Protein Isolado 25 g de proteína",
  "Dipirona Monoidratada 500 mg",
  // ambíguos
  "Kit Shampoo 350ml + Condicionador 325ml",
  "Kit Shampoo + Condicionador Pantene 300ml",
  "Whey 900g + Coqueteleira",
  "Café Especial em Grãos 250g ou 500g ou 1kg",
  "Ração Seca 2 kg cada",
  "Kit 3 Whey Protein 2,7kg",
  "Kit 2 Ômega 3 240 Cápsulas",
  "Lenço Umedecido 192 unidades 4 pacotes",
  "Queijo Parmesão 1/2 kg",
  "Óleo de Coco 500ml 460g",
  "Fralda Pampers XG 11 a 15 kg",
  "Caneta 3 em 1 Multifuncional",
  "Kit 3 em 1 Barbeador Elétrico",
  "Tapete 20x30 cm Antiderrapante",
  "Cabo USB 2 metros em até 12x sem juros",
  "Livro O Pequeno Príncipe",
  "2 peças Conjunto de Biquíni com Estampa Floral",
  "3 peças Blusa e Calça Feminina",
  "Jogo de Panelas Antiaderente 5 Peças",
  "Tênis Casual Acompanha 2 pares de cadarço",
  "SHEIN Vestido Midi Floral Manga Curta",
  "Ração Dog Chow 15+2 kg",
  "2 Whey Protein 900g",
  "Suco de Uva Integral 1,5L Aurora 6x",
  "Cooler 12 Latas 8,5L",
  "Adega Climatizada 8 Garrafas",
  "Cabo de Aço 10 m 200 kg",
  "Caixa d'Água 1000 L",
  "",
];

for (const [titulo, tipo, quantidade] of COM_SELO) {
  test(`com selo: ${titulo}`, () => {
    const lido = lerTitulo(titulo);
    assert.ok(lido, "deveria reconhecer a medida");
    assert.equal(lido.tipo, tipo);
    assert.ok(Math.abs(lido.quantidade - quantidade) < 1e-9, `leu ${lido.quantidade}, esperava ${quantidade}`);
  });
}

for (const titulo of SEM_SELO) {
  test(`sem selo: ${titulo || "(vazio)"}`, () => assert.equal(lerTitulo(titulo), null));
}

test("lê preços em reais", () => {
  assert.equal(lerPreco("R$ 1.234,56"), 1234.56);
  assert.equal(lerPreco("R$\u00a089,90"), 89.9);
  assert.equal(lerPreco("45"), 45);
  assert.equal(lerPreco("R$ 20,00 - R$ 40,00"), null);
  assert.equal(lerPreco(""), null);
});

test("acha o preço à vista em texto solto", () => {
  assert.equal(acharPreco("R$ 29,90 10mil+ vendidos"), 29.9);
  assert.equal(acharPreco("-20% R$ 29 ,90 100+ vendidos"), 29.9);
  assert.equal(acharPreco("R$ 1.299,00 em até 12x de R$ 108,25"), 1299);
  assert.equal(acharPreco("R$5 OFF R$ 45,00 Frete R$ 9,90"), 45);
  assert.equal(acharPreco("R$ 45 10 vendidos"), null);
  assert.equal(acharPreco("R$ 10,00 - R$ 25,00"), null);
  assert.equal(acharPreco("a partir de R$ 10,00"), null);
  assert.equal(acharPreco("R$ 29,90 R$ 24,90"), null);
  assert.equal(acharPreco("sem preço"), null);
});

test("calcula e formata o selo", () => {
  assert.equal(formatar(precoPorMedida("Café 500g", 42.5)), "R$ 85,00/kg");
  assert.equal(formatar(precoPorMedida("Refrigerante 2 L", 12.4)), "R$ 6,20/L");
  assert.equal(formatar(precoPorMedida("Fralda G 80 unidades", 88)), "R$ 1,10/un");
  assert.equal(formatar(precoPorMedida("Vitamina C 60 Cápsulas", 39.9)), "R$ 0,67/un");
  assert.equal(formatar(precoPorMedida("Lenços Umedecidos 600 unidades", 30)), "R$ 0,050/un");
  assert.equal(precoPorMedida("Café 500g", null), null);
});

test("ordena por grupo e deixa os sem medida no fim", () => {
  const lista = [null, { tipo: "un", preco: 1 }, { tipo: "kg", preco: 90 }, { tipo: "L", preco: 5 }, { tipo: "kg", preco: 40 }];
  assert.deepEqual(lista.sort(comparar).map((r) => r && `${r.tipo}${r.preco}`), ["kg40", "kg90", "L5", "un1", null]);
  assert.deepEqual(lista.sort((a, b) => comparar(a, b, ["un", "kg", "L"])).map((r) => r && r.tipo), ["un", "kg", "kg", "L", null]);
});
