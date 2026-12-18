const express = require("express");
const db = require("../database");

const router = express.Router();

// Verifica se o usuário está autenticado
function verificarLogin(req, res, next) {
  if (!req.session.usuario) {
    return res.status(401).json({
      mensagem: "Faça login para continuar.",
    });
  }

  next();
}

router.use(verificarLogin);

// LISTAR CATEGORIAS DO USUÁRIO
router.get("/categorias", (req, res) => {
  const categorias = db
    .prepare(
      `
        SELECT id, nome, tipo
        FROM categorias
        WHERE usuario_id = ? AND ativo = 1
        ORDER BY nome
    `,
    )
    .all(req.session.usuario.id);

  res.json(categorias);
});

// LISTAR TRANSAÇÕES
router.get("/", (req, res) => {
  const transacoes = db
    .prepare(
      `
        SELECT
            t.id,
            t.descricao,
            t.valor,
            t.tipo,
            t.data,
            t.observacao,
            t.categoria_id,
            c.nome AS categoria

        FROM transacoes t

        LEFT JOIN categorias c
          ON c.id = t.categoria_id

        WHERE t.usuario_id = ?

        ORDER BY t.data DESC, t.id DESC
    `,
    )
    .all(req.session.usuario.id);

  res.json(transacoes);
});

// CADASTRAR TRANSAÇÃO
router.post("/", (req, res) => {
  const { categoria_id, descricao, valor, tipo, data, observacao } = req.body;

  const usuarioId = req.session.usuario.id;
  const valorNumerico = Number(valor);
  const categoriaId = categoria_id ? Number(categoria_id) : null;

  if (
    !descricao ||
    !Number.isFinite(valorNumerico) ||
    valorNumerico <= 0 ||
    !["receita", "despesa"].includes(tipo) ||
    !data
  ) {
    return res.status(400).json({
      mensagem: "Verifique os dados da transação.",
    });
  }

  if (
    categoriaId !== null &&
    (!Number.isInteger(categoriaId) || categoriaId <= 0)
  ) {
    return res.status(400).json({
      mensagem: "Categoria inválida.",
    });
  }

  // Verifica se a categoria pertence ao usuário e ao tipo
  if (categoriaId !== null) {
    const categoria = db
      .prepare(
        `
            SELECT id FROM categorias
            WHERE id = ?
            AND usuario_id = ?
            AND tipo = ?
        `,
      )
      .get(categoriaId, usuarioId, tipo);

    if (!categoria) {
      return res.status(400).json({
        mensagem: "Categoria inválida para esta transação.",
      });
    }
  }

  const resultado = db
    .prepare(
      `
        INSERT INTO transacoes (
            usuario_id,
            categoria_id,
            descricao,
            valor,
            tipo,
            data,
            observacao
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    )
    .run(
      usuarioId,
      categoriaId,
      descricao.trim(),
      valorNumerico,
      tipo,
      data,
      observacao || null,
    );

  res.status(201).json({
    mensagem: "Transação cadastrada com sucesso!",
    id: resultado.lastInsertRowid,
  });
});

// EDITAR TRANSAÇÃO
router.put("/:id", (req, res) => {
  const id = Number(req.params.id);

  const { categoria_id, descricao, valor, tipo, data, observacao } = req.body;

  const usuarioId = req.session.usuario.id;
  const valorNumerico = Number(valor);
  const categoriaId = categoria_id ? Number(categoria_id) : null;

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    !descricao ||
    !Number.isFinite(valorNumerico) ||
    valorNumerico <= 0 ||
    !["receita", "despesa"].includes(tipo) ||
    !data
  ) {
    return res.status(400).json({
      mensagem: "Dados inválidos.",
    });
  }

  const existente = db
    .prepare(
      `
        SELECT id FROM transacoes
        WHERE id = ? AND usuario_id = ?
    `,
    )
    .get(id, usuarioId);

  if (!existente) {
    return res.status(404).json({
      mensagem: "Transação não encontrada.",
    });
  }

  if (categoriaId !== null) {
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
      return res.status(400).json({
        mensagem: "Categoria inválida.",
      });
    }

    const categoria = db
      .prepare(
        `
            SELECT id FROM categorias
            WHERE id = ?
            AND usuario_id = ?
            AND tipo = ?
        `,
      )
      .get(categoriaId, usuarioId, tipo);

    if (!categoria) {
      return res.status(400).json({
        mensagem: "Categoria inválida para esta transação.",
      });
    }
  }

  db.prepare(
    `
        UPDATE transacoes
        SET
            categoria_id = ?,
            descricao = ?,
            valor = ?,
            tipo = ?,
            data = ?,
            observacao = ?
        WHERE id = ? AND usuario_id = ?
    `,
  ).run(
    categoriaId,
    descricao.trim(),
    valorNumerico,
    tipo,
    data,
    observacao || null,
    id,
    usuarioId,
  );

  res.json({
    mensagem: "Transação atualizada com sucesso!",
  });
});

// EXCLUIR TRANSAÇÃO
router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      mensagem: "ID inválido.",
    });
  }

  const resultado = db
    .prepare(
      `
        DELETE FROM transacoes
        WHERE id = ? AND usuario_id = ?
    `,
    )
    .run(id, req.session.usuario.id);

  if (resultado.changes === 0) {
    return res.status(404).json({
      mensagem: "Transação não encontrada.",
    });
  }

  res.json({
    mensagem: "Transação excluída com sucesso!",
  });
});

module.exports = router;
