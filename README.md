# Preço por Unidade

Extensão do Chrome que mostra o preço por kg, litro ou unidade nas buscas do Mercado Livre, Amazon Brasil, Shopee e Shein.

## Instalar

1. Nesta página do GitHub, clique em **Code** e em **Download ZIP**. Extraia o arquivo.
2. Abra `chrome://extensions`.
3. Ligue o **Modo do desenvolvedor**, no canto superior direito.
4. Clique em **Carregar sem compactação** e escolha a pasta extraída, a que contém o `manifest.json`.
5. Faça uma busca em um dos quatro sites. Abas que já estavam abertas precisam ser recarregadas.

Depois de mudar algum arquivo, clique no botão de recarregar da extensão em `chrome://extensions` e recarregue a página.

## Usar

- O selo em cada resultado mostra o preço por medida. A etiqueta amarela marca o menor por kg, por litro ou por unidade entre os resultados carregados.
- A barra no canto inferior esquerdo ordena os resultados já carregados e volta à ordem original. A medida mais comum na busca vem primeiro, e os itens sem selo ficam no fim. A seta recolhe a barra.
- O ícone da extensão liga e desliga cada site e mostra quantos resultados foram reconhecidos.
- Em "10 pares de meias", a unidade é o par.

O cálculo usa só o título e o preço à vista do anúncio, sem frete nem cupom. Quando o título deixa dúvida, o selo não aparece.

## Privacidade

Tudo roda no seu navegador. A permissão `storage` serve para lembrar os sites ligados e se a barra está recolhida. No Mercado Livre e na Amazon, a extensão só entra nas páginas de busca. Na Shopee e na Shein ela é carregada em todas as páginas, porque a busca abre sem recarregar o site, mas só age na busca.

## Se os selos sumirem

Abra o popup em uma página de busca. Se ele disser que não encontrou os resultados, o site mudou o visual: atualize os seletores em `src/sites.js`.

As páginas em `exemplos/` são inventadas e imitam a estrutura esperada dos sites.

## Aviso

Projeto independente, sem ligação com Mercado Livre, Amazon, Shopee ou Shein. Confira a quantidade e o preço no anúncio antes de comprar.

## Testes

Com o Node instalado, rode nesta pasta:

```
node --test
```

## Arquivos

- `src/leitor.js`: lê a medida no título e calcula o preço (funções puras)
- `src/sites.js`: seletores de cada site
- `src/visual.js`: aparência do selo e da barra
- `src/pagina.js`: selos, ordenação e acompanhamento da rolagem
- `popup/`: ligar e desligar por site

## Licença

Criado por [eduardonba](https://github.com/eduardonba) e distribuído sob a [licença Apache 2.0](LICENSE). Você pode usar, modificar e distribuir, desde que mantenha os créditos do arquivo [NOTICE](NOTICE), inclua a licença e indique os arquivos que alterou.
