const formFiltros = document.getElementById("formFiltros");
const resultadoRelatorio = document.getElementById("resultadoRelatorio");
const filtrosPersonalizados = document.getElementById("filtrosPersonalizados");

const dataInicio = document.getElementById("dataInicio");
const dataFim = document.getElementById("dataFim");
const tipoRelatorio = document.getElementById("tipoRelatorio");
const categoriaRelatorio = document.getElementById("categoriaRelatorio");

let modoRelatorio = "gastos";

const moeda = (valor) =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function dataLocal() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function formatarData(data) {
  if (!data) return "-";
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

async function requisicao(url) {
  const resposta = await fetch(url);
  const dados = await resposta.json();

  if (resposta.status === 401) {
    window.location.href = "/html/login.html";
    throw new Error("Sessão expirada.");
  }

  if (!resposta.ok) {
    throw new Error(dados.mensagem || "Erro ao carregar relatório.");
  }

  return dados;
}

// Carregar categorias no filtro
async function carregarCategorias() {
  try {
    const categorias = await requisicao("/api/relatorios/categorias");

    categorias.forEach((categoria) => {
      const opcao = document.createElement("option");
      opcao.value = categoria.id;
      opcao.textContent = `${categoria.nome} (${categoria.tipo === "receita" ? "Receita" : "Despesa"})`;

      categoriaRelatorio.appendChild(opcao);
    });
  } catch (erro) {
    document.getElementById("mensagem").textContent = erro.message;
  }
}

// Abrir formulário de filtros
function abrirFiltros(modo) {
  modoRelatorio = modo;

  formFiltros.hidden = false;
  resultadoRelatorio.hidden = true;

  document.getElementById("mensagem").textContent = "";

  const personalizado = modo === "personalizado";

  filtrosPersonalizados.hidden = !personalizado;

  const titulos = {
    gastos: "Relatório de Gastos",
    categorias: "Relatório por Categorias",
    personalizado: "Relatório Personalizado",
  };

  document.getElementById("tituloFiltros").textContent = titulos[modo];

  if (!dataInicio.value) {
    dataInicio.value = `${dataLocal().slice(0, 7)}-01`;
  }

  if (!dataFim.value) {
    dataFim.value = dataLocal();
  }
}

// Botões dos relatórios
document.getElementById("btnGastos").addEventListener("click", () => {
  abrirFiltros("gastos");
});

document.getElementById("btnCategorias").addEventListener("click", () => {
  abrirFiltros("categorias");
});

document.getElementById("btnPersonalizado").addEventListener("click", () => {
  abrirFiltros("personalizado");
});

// Cancelar
document.getElementById("btnCancelar").addEventListener("click", () => {
  formFiltros.hidden = true;
});

// Gerar relatório
formFiltros.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  if (dataInicio.value > dataFim.value) {
    document.getElementById("mensagem").textContent =
      "A data inicial não pode ser posterior à data final.";
    return;
  }

  const parametros = new URLSearchParams({
    inicio: dataInicio.value,
    fim: dataFim.value,
  });

  if (modoRelatorio === "gastos") {
    parametros.set("tipo", "despesa");
  }

  if (modoRelatorio === "categorias") {
    parametros.set("agrupamento", "categoria");
    parametros.set("tipo", "despesa");
  }

  if (modoRelatorio === "personalizado") {
    if (tipoRelatorio.value) {
      parametros.set("tipo", tipoRelatorio.value);
    }

    if (categoriaRelatorio.value) {
      parametros.set("categoria_id", categoriaRelatorio.value);
    }
  }

  try {
    document.getElementById("mensagem").textContent = "Gerando relatório...";

    const dados = await requisicao(`/api/relatorios?${parametros.toString()}`);

    exibirRelatorio(dados);

    formFiltros.hidden = true;
    resultadoRelatorio.hidden = false;
  } catch (erro) {
    document.getElementById("mensagem").textContent = erro.message;
  }
});

// Exibir resultado
function exibirRelatorio(dados) {
  document.getElementById("tituloResultado").textContent = {
    gastos: "Relatório de Gastos",
    categorias: "Relatório por Categorias",
    personalizado: "Relatório Personalizado",
  }[modoRelatorio];

  document.getElementById("periodoResultado").textContent =
    `Período: ${formatarData(dataInicio.value)} até ${formatarData(dataFim.value)}`;

  document.getElementById("totalReceitas").textContent = moeda(
    dados.resumo.receitas,
  );
  document.getElementById("totalDespesas").textContent = moeda(
    dados.resumo.despesas,
  );
  document.getElementById("saldoPeriodo").textContent = moeda(
    dados.resumo.saldo,
  );

  const cabecalho = document.getElementById("cabecalhoResultado");
  const corpo = document.getElementById("corpoResultado");

  cabecalho.replaceChildren();
  corpo.replaceChildren();

  if (modoRelatorio === "categorias") {
    criarCabecalho(["Categoria", "Quantidade", "Total"]);

    if (dados.dados.length === 0) {
      criarMensagemVazia(3);
      return;
    }

    dados.dados.forEach((item) => {
      const linha = document.createElement("tr");

      [item.categoria, item.quantidade, moeda(item.total)].forEach((valor) => {
        const celula = document.createElement("td");
        celula.textContent = valor;
        linha.appendChild(celula);
      });

      corpo.appendChild(linha);
    });
  } else {
    criarCabecalho(["Data", "Descrição", "Categoria", "Tipo", "Valor"]);

    if (dados.dados.length === 0) {
      criarMensagemVazia(5);
      return;
    }

    dados.dados.forEach((item) => {
      const linha = document.createElement("tr");

      const valores = [
        formatarData(item.data),
        item.descricao,
        item.categoria,
        item.tipo === "receita" ? "Receita" : "Despesa",
        moeda(item.valor),
      ];

      valores.forEach((valor) => {
        const celula = document.createElement("td");
        celula.textContent = valor;
        linha.appendChild(celula);
      });

      corpo.appendChild(linha);
    });
  }
}

function criarCabecalho(colunas) {
  const linha = document.createElement("tr");

  colunas.forEach((texto) => {
    const celula = document.createElement("th");
    celula.textContent = texto;
    linha.appendChild(celula);
  });

  document.getElementById("cabecalhoResultado").appendChild(linha);
}

function criarMensagemVazia(colspan) {
  const linha = document.createElement("tr");
  const celula = document.createElement("td");

  celula.colSpan = colspan;
  celula.textContent = "Nenhuma transação encontrada nesse período.";

  linha.appendChild(celula);
  document.getElementById("corpoResultado").appendChild(linha);
}

// Imprimir ou salvar PDF
document.getElementById("btnImprimir").addEventListener("click", () => {
  window.print();
});

// Inicialização
carregarCategorias();
