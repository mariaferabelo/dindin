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

router.get("/", (req, res) => {
  const usuarioId = req.session.usuario.id;
  const { inicio, fim, tipo, categoria_id, agrupamento } = req.query;

  if (!inicio || !fim || inicio > fim) {
    return res.status(400).json({ mensagem: "Informe um período válido." });
  }

  if (tipo && !["receita", "despesa"].includes(tipo)) {
    return res.status(400).json({ mensagem: "Tipo de transação inválido." });
  }

  const filtros = ["t.usuario_id = ?", "t.data >= ?", "t.data <= ?"];

  const parametros = [usuarioId, inicio, fim];

  if (tipo) {
    filtros.push("t.tipo = ?");
    parametros.push(tipo);
  }

  if (categoria_id) {
    const idCategoria = Number(categoria_id);

    if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
      return res.status(400).json({ mensagem: "Categoria inválida." });
    }

    filtros.push("t.categoria_id = ?");
    parametros.push(idCategoria);
  }

  const where = filtros.join(" AND ");

  const resumo = db
    .prepare(
      `
    SELECT
      COALESCE(SUM(CASE WHEN t.tipo = 'receita' THEN t.valor ELSE 0 END), 0) AS receitas,
      COALESCE(SUM(CASE WHEN t.tipo = 'despesa' THEN t.valor ELSE 0 END), 0) AS despesas
    FROM transacoes t
    WHERE ${where}
  `,
    )
    .get(...parametros);

  let dados;

  if (agrupamento === "categoria") {
    dados = db
      .prepare(
        `
      SELECT
        COALESCE(c.nome, 'Sem categoria') AS categoria,
        COUNT(t.id) AS quantidade,
        SUM(t.valor) AS total
      FROM transacoes t
      LEFT JOIN categorias c ON c.id = t.categoria_id
      WHERE ${where} AND t.tipo = 'despesa'
      GROUP BY t.categoria_id
      ORDER BY total DESC
    `,
      )
      .all(...parametros);
  } else {
    dados = db
      .prepare(
        `
      SELECT
        t.id,
        t.descricao,
        t.valor,
        t.tipo,
        t.data,
        t.observacao,
        COALESCE(c.nome, 'Sem categoria') AS categoria
      FROM transacoes t
      LEFT JOIN categorias c ON c.id = t.categoria_id
      WHERE ${where}
      ORDER BY t.data DESC, t.id DESC
    `,
      )
      .all(...parametros);
  }

  res.json({
    resumo: {
      receitas: resumo.receitas,
      despesas: resumo.despesas,
      saldo: resumo.receitas - resumo.despesas,
    },
    dados,
  });
});

// Categorias disponíveis para os filtros
router.get("/categorias", (req, res) => {
  const categorias = db
    .prepare(
      `
    SELECT id, nome, tipo
    FROM categorias
    WHERE usuario_id = ?
    ORDER BY nome
  `,
    )
    .all(req.session.usuario.id);

  res.json(categorias);
});

module.exports = router;
