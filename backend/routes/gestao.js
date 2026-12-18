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

function atualizarLimites(usuarioId) {
  const total = db
    .prepare(
      `
    SELECT COALESCE(SUM(valor), 0) AS total
    FROM rendas
    WHERE usuario_id = ?
  `,
    )
    .get(usuarioId).total;

  db.prepare(
    `
    UPDATE categorias
    SET limite = (? * percentual_limite) / 100
    WHERE usuario_id = ? AND tipo = 'despesa'
  `,
  ).run(total, usuarioId);
}

// Buscar rendas e metas
router.get("/", (req, res) => {
  const usuarioId = req.session.usuario.id;

  atualizarLimites(usuarioId);

  const rendas = db
    .prepare(
      `
    SELECT id, descricao, valor
    FROM rendas
    WHERE usuario_id = ?
    ORDER BY id
  `,
    )
    .all(usuarioId);

  const totalRendas = rendas.reduce((total, renda) => total + renda.valor, 0);

  const metas = db
    .prepare(
      `
    SELECT id, nome, percentual_limite, limite
    FROM categorias
    WHERE usuario_id = ?
      AND tipo = 'despesa'
      AND ativo = 1
    ORDER BY nome
  `,
    )
    .all(usuarioId);

  res.json({ rendas, totalRendas, metas });
});

// Cadastrar renda
router.post("/rendas", (req, res) => {
  const { descricao, valor } = req.body;
  const usuarioId = req.session.usuario.id;
  const numero = Number(valor);

  if (!descricao || !Number.isFinite(numero) || numero <= 0) {
    return res
      .status(400)
      .json({ mensagem: "Informe uma descrição e um valor válido." });
  }

  db.prepare(
    `
    INSERT INTO rendas (usuario_id, descricao, valor)
    VALUES (?, ?, ?)
  `,
  ).run(usuarioId, descricao.trim(), numero);

  atualizarLimites(usuarioId);

  res.status(201).json({ mensagem: "Renda cadastrada com sucesso!" });
});

// Editar renda
router.put("/rendas/:id", (req, res) => {
  const { descricao, valor } = req.body;
  const usuarioId = req.session.usuario.id;
  const id = Number(req.params.id);
  const numero = Number(valor);

  if (
    !Number.isInteger(id) ||
    !descricao ||
    !Number.isFinite(numero) ||
    numero <= 0
  ) {
    return res.status(400).json({ mensagem: "Dados inválidos." });
  }

  const resultado = db
    .prepare(
      `
    UPDATE rendas
    SET descricao = ?, valor = ?
    WHERE id = ? AND usuario_id = ?
  `,
    )
    .run(descricao.trim(), numero, id, usuarioId);

  if (resultado.changes === 0) {
    return res.status(404).json({ mensagem: "Renda não encontrada." });
  }

  atualizarLimites(usuarioId);

  res.json({ mensagem: "Renda atualizada com sucesso!" });
});

// Remover renda
router.delete("/rendas/:id", (req, res) => {
  const usuarioId = req.session.usuario.id;
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ mensagem: "ID inválido." });
  }

  const resultado = db
    .prepare(
      `
    DELETE FROM rendas
    WHERE id = ? AND usuario_id = ?
  `,
    )
    .run(id, usuarioId);

  if (resultado.changes === 0) {
    return res.status(404).json({ mensagem: "Renda não encontrada." });
  }

  atualizarLimites(usuarioId);

  res.json({ mensagem: "Renda removida com sucesso!" });
});

// Editar percentual de uma meta
router.put("/metas/:id", (req, res) => {
  const usuarioId = req.session.usuario.id;
  const id = Number(req.params.id);
  const percentual = Number(req.body.percentual);

  if (
    !Number.isInteger(id) ||
    !Number.isFinite(percentual) ||
    percentual < 0 ||
    percentual > 100
  ) {
    return res
      .status(400)
      .json({ mensagem: "Informe um percentual entre 0 e 100." });
  }

  const resultado = db
    .prepare(
      `
    UPDATE categorias
    SET percentual_limite = ?
    WHERE id = ? AND usuario_id = ? AND tipo = 'despesa'
  `,
    )
    .run(percentual, id, usuarioId);

  if (resultado.changes === 0) {
    return res.status(404).json({ mensagem: "Categoria não encontrada." });
  }

  atualizarLimites(usuarioId);

  res.json({ mensagem: "Meta atualizada com sucesso!" });
});

module.exports = router;
