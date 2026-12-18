const formLogin = document.getElementById("formLogin");

const email = document.getElementById("email");
const senha = document.getElementById("senha");
const mensagem = document.getElementById("mensagem");

// Evento de envio do formulário
formLogin.addEventListener("submit", async (event) => {
  event.preventDefault();

  const usuario = email.value.trim();
  const password = senha.value;

  // Limpa mensagens anteriores
  mensagem.textContent = "";

  if (!usuario || !password) {
    mensagem.textContent = "Preencha todos os campos.";
    return;
  }

  try {
    // Envia os dados para o backend
    const resposta = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: usuario,
        senha: password,
      }),
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      mensagem.textContent = dados.mensagem;
      return;
    }

    // Login realizado
    mensagem.textContent = dados.mensagem;

    // Redireciona para o dashboard
    window.location.href = "/html/dashboard.html";
  } catch (erro) {
    console.error("Erro:", erro);

    mensagem.textContent = "Não foi possível conectar ao servidor.";
  }
});
