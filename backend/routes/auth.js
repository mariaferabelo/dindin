const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../database");

const router = express.Router();

// CADASTRO DE USUÁRIO
router.post("/cadastro", async (req, res) => {
  try {
    const { nome, email, senha } = req.body;

    // Verifica os campos
    if (!nome || !email || !senha) {
      return res.status(400).json({
        mensagem: "Preencha todos os campos.",
      });
    }

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();

    if (nomeLimpo.length < 2 || nomeLimpo.length > 100) {
      return res.status(400).json({
        mensagem: "Informe um nome válido.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      return res.status(400).json({
        mensagem: "Informe um e-mail válido.",
      });
    }

    if (senha.length < 8) {
      return res.status(400).json({
        mensagem: "A senha deve ter pelo menos 8 caracteres.",
      });
    }

    // Verifica se o e-mail já está cadastrado
    const usuarioExistente = db
      .prepare("SELECT id FROM usuarios WHERE email = ?")
      .get(emailLimpo);

    if (usuarioExistente) {
      return res.status(409).json({
        mensagem: "Este e-mail já está cadastrado.",
      });
    }

    // Protege a senha com hash
    const senhaHash = await bcrypt.hash(senha, 12);

    // Insere o usuário no banco
    const resultado = db
      .prepare(
        `
            INSERT INTO usuarios (nome, email, senha)
            VALUES (?, ?, ?)
        `,
      )
      .run(nomeLimpo, emailLimpo, senhaHash);

    return res.status(201).json({
      mensagem: "Usuário cadastrado com sucesso!",
      usuario: {
        id: resultado.lastInsertRowid,
        nome: nomeLimpo,
        email: emailLimpo,
      },
    });
  } catch (erro) {
    console.error("Erro no cadastro:", erro);

    return res.status(500).json({
      mensagem: "Erro interno ao cadastrar usuário.",
    });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({
        mensagem: "Informe e-mail e senha.",
      });
    }

    const emailLimpo = email.trim().toLowerCase();

    // Busca o usuário no banco
    const usuario = db
      .prepare("SELECT * FROM usuarios WHERE email = ?")
      .get(emailLimpo);

    if (!usuario) {
      return res.status(401).json({
        mensagem: "E-mail ou senha incorretos.",
      });
    }

    // Compara a senha digitada com o hash
    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);

    if (!senhaCorreta) {
      return res.status(401).json({
        mensagem: "E-mail ou senha incorretos.",
      });
    }

    // Renova a sessão para evitar fixação de sessão
    req.session.regenerate((erro) => {
      if (erro) {
        console.error(erro);

        return res.status(500).json({
          mensagem: "Não foi possível iniciar a sessão.",
        });
      }

      // Armazena os dados públicos do usuário
      req.session.usuario = {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
      };

      req.session.save((erro) => {
        if (erro) {
          console.error(erro);

          return res.status(500).json({
            mensagem: "Erro ao salvar a sessão.",
          });
        }

        return res.json({
          mensagem: "Login realizado com sucesso!",
          usuario: req.session.usuario,
        });
      });
    });
  } catch (erro) {
    console.error("Erro no login:", erro);

    return res.status(500).json({
      mensagem: "Erro interno ao realizar login.",
    });
  }
});

// CONSULTAR USUÁRIO AUTENTICADO
router.get("/me", (req, res) => {
  if (!req.session.usuario) {
    return res.status(401).json({
      autenticado: false,
      mensagem: "Usuário não autenticado.",
    });
  }

  return res.json({
    autenticado: true,
    usuario: req.session.usuario,
  });
});

// LOGOUT
router.post("/logout", (req, res) => {
  req.session.destroy((erro) => {
    if (erro) {
      return res.status(500).json({
        mensagem: "Erro ao encerrar a sessão.",
      });
    }

    res.clearCookie("dindin.sid");

    return res.json({
      mensagem: "Logout realizado com sucesso!",
    });
  });
});

module.exports = router;
