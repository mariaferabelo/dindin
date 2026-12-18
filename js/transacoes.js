const form = document.getElementById("formTransacao");
const lista = document.getElementById("listaTransacoes");

const btnNovo = document.getElementById("btnNovo");
const btnEditar = document.getElementById("btnEditar");
const btnRemover = document.getElementById("btnRemover");
const btnCancelar = document.getElementById("btnCancelar");

const descricao = document.getElementById("descricao");
const valor = document.getElementById("valor");
const tipo = document.getElementById("tipo");
const categoria = document.getElementById("categoria");
const data = document.getElementById("data");
const observacao = document.getElementById("observacao");

const mensagem = document.getElementById("mensagem");
const tituloFormulario = document.getElementById("tituloFormulario");

let transacoes = [];
let categorias = [];
let selecionada = null;

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// Faz requisições para o backend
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
    throw new Error(dados.mensagem || "Ocorreu um erro.");
  }

  return dados;
}

// Carrega as categorias
async function carregarCategorias() {
  categorias = await requisicao("/api/transacoes/categorias");

  categoria.innerHTML = '<option value="">Selecione uma categoria</option>';

  categorias.forEach((item) => {
    const option = document.createElement("option");

    option.value = item.id;
    option.textContent = item.nome;

    categoria.appendChild(option);
  });
}

// Carrega as transações
async function carregarTransacoes() {
  transacoes = await requisicao("/api/transacoes");

  lista.innerHTML = "";

  selecionada = null;

  if (transacoes.length === 0) {
    const linha = document.createElement("tr");
    const coluna = document.createElement("td");

    coluna.colSpan = 6;
    coluna.textContent = "Nenhuma transação cadastrada.";

    linha.appendChild(coluna);
    lista.appendChild(linha);

    return;
  }

  transacoes.forEach((item) => {
    const linha = document.createElement("tr");

    const valores = [
      item.id,
      item.descricao,
      item.categoria || "Sem categoria",
      moeda.format(item.valor),
      item.tipo === "receita" ? "Entrada" : "Saída",
      formatarData(item.data),
      item.observacao || "",
    ];

    valores.forEach((texto) => {
      const coluna = document.createElement("td");
      coluna.textContent = texto;

      linha.appendChild(coluna);
    });

    // Seleciona uma transação ao clicar na linha
    linha.addEventListener("click", () => {
      document
        .querySelectorAll("#listaTransacoes tr")
        .forEach((l) => l.classList.remove("selecionado"));

      linha.classList.add("selecionado");

      selecionada = item;
    });

    lista.appendChild(linha);
  });
}

// Formata data para exibição
function formatarData(dataISO) {
  const [ano, mes, dia] = dataISO.split("-");

  return `${dia}/${mes}/${ano}`;
}

// Abre o formulário
function abrirFormulario(titulo) {
  form.hidden = false;
  tituloFormulario.textContent = titulo;

  mensagem.textContent = "";

  form.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

// Limpa o formulário
function limparFormulario() {
  form.reset();
  form.hidden = true;

  mensagem.textContent = "";
}

// Botão NOVO
btnNovo.addEventListener("click", () => {
  selecionada = null;

  form.reset();

  tituloFormulario.textContent = "Nova transação";

  tipo.disabled = false;
  categoria.disabled = false;

  abrirFormulario("Nova transação");
});

// Atualiza as categorias conforme o tipo
tipo.addEventListener("change", () => {
  const tipoSelecionado = tipo.value;

  categoria.innerHTML = '<option value="">Selecione uma categoria</option>';

  categorias
    .filter((item) => item.tipo === tipoSelecionado)
    .forEach((item) => {
      const option = document.createElement("option");

      option.value = item.id;
      option.textContent = item.nome;

      categoria.appendChild(option);
    });
});

// Botão EDITAR
btnEditar.addEventListener("click", () => {
  if (!selecionada) {
    alert("Selecione uma transação na tabela.");
    return;
  }

  form.reset();

  descricao.value = selecionada.descricao;
  valor.value = selecionada.valor;
  tipo.value = selecionada.tipo;

  // Atualiza as categorias do tipo selecionado
  tipo.dispatchEvent(new Event("change"));

  categoria.value = selecionada.categoria_id || "";

  data.value = selecionada.data;
  observacao.value = selecionada.observacao || "";

  tipo.disabled = false;
  categoria.disabled = false;

  abrirFormulario("Editar transação");
});

// Botão CANCELAR
btnCancelar.addEventListener("click", limparFormulario);

// Salvar ou editar
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const dados = {
    descricao: descricao.value.trim(),
    valor: Number(valor.value),
    tipo: tipo.value,
    categoria_id: categoria.value || null,
    data: data.value,
    observacao: observacao.value.trim(),
  };

  try {
    const editando = selecionada !== null;

    const url = editando
      ? `/api/transacoes/${selecionada.id}`
      : "/api/transacoes";

    const metodo = editando ? "PUT" : "POST";

    const resultado = await requisicao(url, {
      method: metodo,
      body: JSON.stringify(dados),
    });

    alert(resultado.mensagem);

    limparFormulario();

    await carregarTransacoes();
  } catch (erro) {
    mensagem.textContent = erro.message;
  }
});

// Botão REMOVER
btnRemover.addEventListener("click", async () => {
  if (!selecionada) {
    alert("Selecione uma transação na tabela.");
    return;
  }

  const confirmar = confirm("Deseja realmente excluir esta transação?");

  if (!confirmar) return;

  try {
    const resultado = await requisicao(`/api/transacoes/${selecionada.id}`, {
      method: "DELETE",
    });

    alert(resultado.mensagem);

    selecionada = null;

    await carregarTransacoes();
  } catch (erro) {
    alert(erro.message);
  }
});

// Inicialização da página
async function iniciar() {
  try {
    await carregarCategorias();
    await carregarTransacoes();
  } catch (erro) {
    console.error(erro);

    lista.textContent = "Erro ao carregar as informações.";
  }
}

iniciar();
