const formulario = document.getElementById("formCategoria");
const lista = document.getElementById("listaCategorias");
const mensagem = document.getElementById("mensagem");

const campoNome = document.getElementById("nome");
const campoTipo = document.getElementById("tipo");
const campoLimite = document.getElementById("limite");
const campoAtivo = document.getElementById("ativo");

let categoriaSelecionada = null;
let categorias = [];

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

async function carregarCategorias() {
  try {
    categorias = await requisicao("/api/categorias");

    lista.innerHTML = "";

    if (categorias.length === 0) {
      lista.innerHTML =
        '<tr><td colspan="3">Nenhuma categoria cadastrada.</td></tr>';
      return;
    }

    categorias.forEach((categoria) => {
      const linha = document.createElement("tr");

      linha.innerHTML = `
        <td>${categoria.id}</td>
        <td>${categoria.nome}</td>
        <td>${categoria.ativo ? "Ativo" : "Inativo"}</td>
      `;

      linha.addEventListener("click", () => {
        document.querySelectorAll("#listaCategorias tr").forEach((tr) => {
          tr.classList.remove("selecionado");
        });

        linha.classList.add("selecionado");
        categoriaSelecionada = categoria;
      });

      lista.appendChild(linha);
    });
  } catch (erro) {
    lista.innerHTML = `<tr><td colspan="3">${erro.message}</td></tr>`;
  }
}

function abrirFormulario(titulo) {
  document.getElementById("tituloFormulario").textContent = titulo;
  formulario.hidden = false;
  mensagem.textContent = "";
}

function limparFormulario() {
  formulario.reset();
  campoLimite.value = 0;
  categoriaSelecionada = null;
  formulario.hidden = true;

  document.querySelectorAll("#listaCategorias tr").forEach((tr) => {
    tr.classList.remove("selecionado");
  });
}

// Novo
document.getElementById("btnNovo").addEventListener("click", () => {
  limparFormulario();
  abrirFormulario("Nova categoria");
});

// Editar
document.getElementById("btnEditar").addEventListener("click", () => {
  if (!categoriaSelecionada) {
    alert("Selecione uma categoria para editar.");
    return;
  }

  campoNome.value = categoriaSelecionada.nome;
  campoTipo.value = categoriaSelecionada.tipo;
  campoLimite.value = categoriaSelecionada.limite || 0;
  campoAtivo.value = String(categoriaSelecionada.ativo);

  abrirFormulario("Editar categoria");
});

// Cancelar
document
  .getElementById("btnCancelar")
  .addEventListener("click", limparFormulario);

// Salvar
formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const dados = {
    nome: campoNome.value.trim(),
    tipo: campoTipo.value,
    limite: Number(campoLimite.value),
    ativo: Number(campoAtivo.value),
  };

  try {
    if (categoriaSelecionada) {
      await requisicao(`/api/categorias/${categoriaSelecionada.id}`, {
        method: "PUT",
        body: JSON.stringify(dados),
      });
    } else {
      await requisicao("/api/categorias", {
        method: "POST",
        body: JSON.stringify(dados),
      });
    }

    limparFormulario();
    await carregarCategorias();
  } catch (erro) {
    mensagem.textContent = erro.message;
  }
});

carregarCategorias();
