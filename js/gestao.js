const listaRendas = document.getElementById("listaRendas");
const listaMetas = document.getElementById("listaMetas");

const formRenda = document.getElementById("formRenda");
const formMeta = document.getElementById("formMeta");

const descricaoRenda = document.getElementById("descricaoRenda");
const valorRenda = document.getElementById("valorRenda");
const percentualMeta = document.getElementById("percentualMeta");

let rendas = [];
let metas = [];
let rendaSelecionada = null;
let metaSelecionada = null;

const moeda = (valor) =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

async function requisicao(url, opcoes = {}) {
  const resposta = await fetch(url, {
    ...opcoes,
    headers: {
      "Content-Type": "application/json",
      ...opcoes.headers,
    },
  });

  const dados = await resposta.json();

  if (resposta.status === 401) {
    window.location.href = "/html/login.html";
    throw new Error("Sessão expirada.");
  }

  if (!resposta.ok) {
    throw new Error(dados.mensagem || "Erro na operação.");
  }

  return dados;
}

// Carregar dados
async function carregarGestao() {
  try {
    const dados = await requisicao("/api/gestao");

    rendas = dados.rendas;
    metas = dados.metas;

    document.getElementById("totalRendas").textContent = moeda(
      dados.totalRendas,
    );
    document.getElementById("rendaBase").textContent = moeda(dados.totalRendas);

    renderizarRendas();
    renderizarMetas();
  } catch (erro) {
    listaRendas.innerHTML = `<tr><td colspan="2">${erro.message}</td></tr>`;
    listaMetas.innerHTML = `<tr><td colspan="3">${erro.message}</td></tr>`;
  }
}

// Renderizar rendas
function renderizarRendas() {
  listaRendas.innerHTML = "";

  if (rendas.length === 0) {
    listaRendas.innerHTML =
      '<tr><td colspan="2">Nenhuma renda cadastrada.</td></tr>';
    return;
  }

  rendas.forEach((renda) => {
    const linha = document.createElement("tr");

    linha.innerHTML = `
      <td>${renda.descricao}</td>
      <td>${moeda(renda.valor)}</td>
    `;

    linha.addEventListener("click", () => {
      document
        .querySelectorAll("#listaRendas tr")
        .forEach((tr) => tr.classList.remove("selecionado"));

      linha.classList.add("selecionado");
      rendaSelecionada = renda;
    });

    listaRendas.appendChild(linha);
  });
}

// Renderizar metas
function renderizarMetas() {
  listaMetas.innerHTML = "";

  if (metas.length === 0) {
    listaMetas.innerHTML =
      '<tr><td colspan="3">Nenhuma categoria de despesa ativa cadastrada.</td></tr>';
    return;
  }

  metas.forEach((meta) => {
    const linha = document.createElement("tr");

    linha.innerHTML = `
      <td>${meta.nome}</td>
      <td>${Number(meta.percentual_limite || 0)}%</td>
      <td>${moeda(meta.limite)}</td>
    `;

    linha.addEventListener("click", () => {
      document
        .querySelectorAll("#listaMetas tr")
        .forEach((tr) => tr.classList.remove("selecionado"));

      linha.classList.add("selecionado");
      metaSelecionada = meta;
    });

    listaMetas.appendChild(linha);
  });
}

// Limpar formulários
function fecharFormularioRenda() {
  formRenda.reset();
  formRenda.hidden = true;
  rendaSelecionada = null;

  document
    .querySelectorAll("#listaRendas tr")
    .forEach((tr) => tr.classList.remove("selecionado"));
}

function fecharFormularioMeta() {
  formMeta.reset();
  formMeta.hidden = true;
  metaSelecionada = null;

  document
    .querySelectorAll("#listaMetas tr")
    .forEach((tr) => tr.classList.remove("selecionado"));
}

// Nova renda
document.getElementById("btnNovaRenda").addEventListener("click", () => {
  fecharFormularioRenda();

  document.getElementById("tituloRenda").textContent = "Nova renda";
  document.getElementById("mensagemRenda").textContent = "";

  formRenda.hidden = false;
});

// Editar renda
document.getElementById("btnEditarRenda").addEventListener("click", () => {
  if (!rendaSelecionada) {
    alert("Selecione uma renda para editar.");
    return;
  }

  descricaoRenda.value = rendaSelecionada.descricao;
  valorRenda.value = rendaSelecionada.valor;

  document.getElementById("tituloRenda").textContent = "Editar renda";
  document.getElementById("mensagemRenda").textContent = "";

  formRenda.hidden = false;
});

// Cancelar renda
document
  .getElementById("cancelarRenda")
  .addEventListener("click", fecharFormularioRenda);

// Salvar renda
formRenda.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const dados = {
    descricao: descricaoRenda.value.trim(),
    valor: Number(valorRenda.value),
  };

  try {
    if (rendaSelecionada) {
      await requisicao(`/api/gestao/rendas/${rendaSelecionada.id}`, {
        method: "PUT",
        body: JSON.stringify(dados),
      });
    } else {
      await requisicao("/api/gestao/rendas", {
        method: "POST",
        body: JSON.stringify(dados),
      });
    }

    fecharFormularioRenda();
    await carregarGestao();
  } catch (erro) {
    document.getElementById("mensagemRenda").textContent = erro.message;
  }
});

// Remover renda
document
  .getElementById("btnRemoverRenda")
  .addEventListener("click", async () => {
    if (!rendaSelecionada) {
      alert("Selecione uma renda para remover.");
      return;
    }

    if (!confirm(`Deseja remover a renda "${rendaSelecionada.descricao}"?`)) {
      return;
    }

    try {
      await requisicao(`/api/gestao/rendas/${rendaSelecionada.id}`, {
        method: "DELETE",
      });

      fecharFormularioRenda();
      await carregarGestao();
    } catch (erro) {
      alert(erro.message);
    }
  });

// Editar meta
document.getElementById("btnEditarMeta").addEventListener("click", () => {
  if (!metaSelecionada) {
    alert("Selecione uma categoria para editar a meta.");
    return;
  }

  document.getElementById("nomeCategoriaMeta").textContent =
    `Meta de ${metaSelecionada.nome}`;

  percentualMeta.value = metaSelecionada.percentual_limite || 0;
  document.getElementById("mensagemMeta").textContent = "";

  formMeta.hidden = false;
});

// Cancelar meta
document
  .getElementById("cancelarMeta")
  .addEventListener("click", fecharFormularioMeta);

// Salvar meta
formMeta.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  try {
    await requisicao(`/api/gestao/metas/${metaSelecionada.id}`, {
      method: "PUT",
      body: JSON.stringify({
        percentual: Number(percentualMeta.value),
      }),
    });

    fecharFormularioMeta();
    await carregarGestao();
  } catch (erro) {
    document.getElementById("mensagemMeta").textContent = erro.message;
  }
});

// Inicialização
carregarGestao();
