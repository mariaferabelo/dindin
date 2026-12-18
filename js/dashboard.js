const rendaElemento = document.getElementById("renda");
const gastosElemento = document.getElementById("gastos");
const saldoElemento = document.getElementById("saldo");

const periodoElemento = document.getElementById("periodo");
const percentualElemento = document.getElementById("percentualGastos");

const listaMetas = document.getElementById("listaMetas");
const listaTransacoes = document.getElementById("listaTransacoes");

// Formatação de valores monetários
const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// Formatação de datas
function formatarData(data) {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

// Carrega os dados do dashboard
async function carregarDashboard() {
  try {
    const resposta = await fetch("/api/dashboard");

    if (resposta.status === 401) {
      window.location.href = "/html/login.html";
      return;
    }

    if (!resposta.ok) {
      throw new Error("Erro ao buscar informações.");
    }

    const dados = await resposta.json();

    // Atualiza o período
    const agora = new Date();

    periodoElemento.textContent = agora.toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });

    // Atualiza os valores financeiros
    const { renda, gastos, saldo } = dados.resumo;

    rendaElemento.textContent = moeda.format(renda);
    gastosElemento.textContent = moeda.format(gastos);
    saldoElemento.textContent = moeda.format(saldo);

    // Percentual dos gastos sobre a renda
    const percentual = renda > 0 ? (gastos / renda) * 100 : 0;

    percentualElemento.textContent = `${percentual.toFixed(1).replace(".", ",")}% da renda`;

    // Atualiza categorias
    carregarCategorias(dados.categorias);

    // Atualiza transações
    carregarTransacoes(dados.transacoes);
  } catch (erro) {
    console.error("Erro no dashboard:", erro);

    listaMetas.textContent = "Erro ao carregar categorias.";

    listaTransacoes.textContent = "Erro ao carregar transações.";
  }
}

// Exibe os limites das categorias
function carregarCategorias(categorias) {
  listaMetas.innerHTML = "";

  if (categorias.length === 0) {
    listaMetas.textContent = "Nenhuma categoria com limite cadastrado.";
    return;
  }

  categorias.forEach((categoria) => {
    const percentual =
      categoria.limite > 0 ? (categoria.gasto / categoria.limite) * 100 : 0;

    const percentualExibicao = Math.round(percentual);

    const li = document.createElement("li");

    const info = document.createElement("div");
    info.className = "meta-info";

    const nome = document.createElement("span");
    nome.textContent = categoria.nome;

    const valor = document.createElement("span");

    valor.textContent =
      `${moeda.format(categoria.gasto)} de ` +
      `${moeda.format(categoria.limite)} ` +
      `(${percentualExibicao}%)`;

    const progresso = document.createElement("progress");

    progresso.value = Math.min(percentual, 100);
    progresso.max = 100;

    progresso.setAttribute(
      "aria-label",
      `${categoria.nome}: ${percentualExibicao}% do limite utilizado`,
    );

    info.appendChild(nome);
    info.appendChild(valor);

    li.appendChild(info);
    li.appendChild(progresso);

    listaMetas.appendChild(li);
  });
}

// Exibe as últimas transações
function carregarTransacoes(transacoes) {
  listaTransacoes.innerHTML = "";

  if (transacoes.length === 0) {
    const linha = document.createElement("tr");
    const coluna = document.createElement("td");

    coluna.colSpan = 4;
    coluna.textContent = "Nenhuma transação cadastrada.";

    linha.appendChild(coluna);
    listaTransacoes.appendChild(linha);

    return;
  }

  transacoes.forEach((transacao) => {
    const linha = document.createElement("tr");

    const descricao = document.createElement("td");
    const categoria = document.createElement("td");
    const valor = document.createElement("td");
    const data = document.createElement("td");

    descricao.textContent = transacao.descricao;

    categoria.textContent = transacao.categoria || "Sem categoria";

    const sinal = transacao.tipo === "receita" ? "+" : "-";

    valor.textContent = `${sinal} ${moeda.format(transacao.valor)}`;

    data.textContent = formatarData(transacao.data);

    linha.appendChild(descricao);
    linha.appendChild(categoria);
    linha.appendChild(valor);
    linha.appendChild(data);

    listaTransacoes.appendChild(linha);
  });
}

// Executa ao abrir a página
carregarDashboard();
