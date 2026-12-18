const express = require("express");
const router = express.Router();
const db = require("../database");

function verificarLogin(req, res, next) {
  if (!req.session.usuario) {
    return res.status(401).json({ mensagem: "Faça login novamente." });
  }
  next();
}

router.use(verificarLogin);

// Listar categorias
router.get("/", (req, res) => {
  const categorias = db
    .prepare(
      `
    SELECT id, nome, tipo, limite, ativo
    FROM categorias
    WHERE usuario_id = ?
    ORDER BY nome
  `,
    )
    .all(req.session.usuario.id);

  res.json(categorias);
});

// Cadastrar categoria
router.post("/", (req, res) => {
  const { nome, tipo, limite, ativo } = req.body;

  if (!nome || !["receita", "despesa"].includes(tipo)) {
    return res
      .status(400)
      .json({ mensagem: "Preencha os campos corretamente." });
  }

  const valorLimite = Number(limite) || 0;

  if (valorLimite < 0) {
    return res
      .status(400)
      .json({ mensagem: "O limite não pode ser negativo." });
  }

  try {
    const resultado = db
      .prepare(
        `
      INSERT INTO categorias (usuario_id, nome, tipo, limite, ativo)
      VALUES (?, ?, ?, ?, ?)
    `,
      )
      .run(
        req.session.usuario.id,
        nome.trim(),
        tipo,
        valorLimite,
        Number(ativo) === 0 ? 0 : 1,
      );

    res.status(201).json({
      mensagem: "Categoria cadastrada com sucesso!",
      id: resultado.lastInsertRowid,
    });
  } catch (erro) {
    if (erro.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res
        .status(400)
        .json({ mensagem: "Essa categoria já existe para esse tipo." });
    }
    res.status(500).json({ mensagem: "Erro ao cadastrar categoria." });
  }
});

// Editar categoria
router.put("/:id", (req, res) => {
  const { nome, tipo, limite, ativo } = req.body;
  const id = Number(req.params.id);
  const usuarioId = req.session.usuario.id;

  if (
    !nome ||
    !["receita", "despesa"].includes(tipo) ||
    !Number.isInteger(id)
  ) {
    return res.status(400).json({ mensagem: "Dados inválidos." });
  }

  const valorLimite = Number(limite) || 0;

  if (valorLimite < 0) {
    return res
      .status(400)
      .json({ mensagem: "O limite não pode ser negativo." });
  }

  const categoria = db
    .prepare(
      `
    SELECT id FROM categorias WHERE id = ? AND usuario_id = ?
  `,
    )
    .get(id, usuarioId);

  if (!categoria) {
    return res.status(404).json({ mensagem: "Categoria não encontrada." });
  }

  try {
    db.prepare(
      `
      UPDATE categorias
      SET nome = ?, tipo = ?, limite = ?, ativo = ?
      WHERE id = ? AND usuario_id = ?
    `,
    ).run(
      nome.trim(),
      tipo,
      valorLimite,
      Number(ativo) === 0 ? 0 : 1,
      id,
      usuarioId,
    );

    res.json({ mensagem: "Categoria atualizada com sucesso!" });
  } catch (erro) {
    if (erro.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res
        .status(400)
        .json({ mensagem: "Essa categoria já existe para esse tipo." });
    }
    res.status(500).json({ mensagem: "Erro ao atualizar categoria." });
  }
});

module.exports = router;
