"use strict";

const { SITES } = globalThis.SitesPrecoPorUnidade;
const situacao = document.getElementById("situacao");

function descrever(r) {
  if (!r) return "Abra uma busca em um dos sites abaixo. Se já estiver em uma, recarregue a página.";
  if (!r.ligado) return `Desligado em ${SITES[r.site].nome}.`;
  if (!r.busca) return `Faça uma busca em ${SITES[r.site].nome} para ver os preços por medida.`;
  if (!r.itens) return "Nenhum resultado encontrado nesta página. O site pode ter mudado o visual.";
  return `${r.comSelo} de ${r.itens} resultados desta página com preço por medida.`;
}

async function mostrarSituacao() {
  let r = null;
  try {
    const [aba] = await chrome.tabs.query({ active: true, currentWindow: true });
    r = await chrome.tabs.sendMessage(aba.id, "situacao");
  } catch {
    // A aba não é de um dos sites, ou foi aberta antes da instalação.
  }
  situacao.textContent = descrever(r);
  for (const linha of document.querySelectorAll("label")) {
    const atual = !!r && linha.htmlFor === r.site;
    linha.classList.toggle("atual", atual);
    linha.querySelector("small").textContent = atual ? "nesta aba" : "";
  }
}

function criarLinha(id, ligado) {
  const linha = document.createElement("label");
  linha.htmlFor = id;
  const nome = document.createElement("span");
  nome.append(SITES[id].nome, document.createElement("small"));
  const chave = document.createElement("input");
  chave.type = "checkbox";
  chave.setAttribute("role", "switch");
  chave.id = id;
  chave.checked = ligado;
  chave.addEventListener("change", async () => {
    await chrome.storage.local.set({ [id]: chave.checked });
    setTimeout(mostrarSituacao, 150);
  });
  linha.append(nome, chave);
  return linha;
}

async function iniciar() {
  const ids = Object.keys(SITES);
  const salvo = await chrome.storage.local.get(Object.fromEntries(ids.map((id) => [id, true])));
  document.getElementById("sites").append(...ids.map((id) => criarLinha(id, salvo[id])));
  await mostrarSituacao();
}

iniciar();
