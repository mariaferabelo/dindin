const express = require("express");
const db = require("../database");

const router = express.Router();

router.get("/", (req, res) => {
  // Verifica se o usuário está autenticado
  if (!req.session.usuario) {
    return res.status(401).json({
      mensagem: "Faça login para acessar o dashboard.",
    });
  }

  const usuarioId = req.session.usuario.id;

  try {
    // Resumo financeiro do mês atual
    const resumo = db
      .prepare(
        `
            SELECT
                SUM(CASE
                    WHEN tipo = 'receita' THEN valor
                    ELSE 0
                END) AS renda,

                SUM(CASE
                    WHEN tipo = 'despesa' THEN valor
                    ELSE 0
                END) AS gastos

            FROM transacoes

            WHERE usuario_id = ?
            AND data >= date('now', 'localtime', 'start of month')
            AND data < date('now', 'localtime', 'start of month', '+1 month')
        `,
      )
      .get(usuarioId);

    const renda = resumo.renda || 0;
    const gastos = resumo.gastos || 0;

    // Limites e gastos por categoria
    const categorias = db
      .prepare(
        `
            SELECT
                c.id,
                c.nome,
                c.limite,
                COALESCE(SUM(t.valor), 0) AS gasto

            FROM categorias c

            LEFT JOIN transacoes t
                ON t.categoria_id = c.id
                AND t.usuario_id = c.usuario_id
                AND t.tipo = 'despesa'
                AND t.data >= date('now', 'localtime', 'start of month')
                AND t.data < date('now', 'localtime', 'start of month', '+1 month')

            WHERE c.usuario_id = ?
            AND c.tipo = 'despesa'
            AND c.limite > 0

            GROUP BY c.id
        `,
      )
      .all(usuarioId);

    // Quatro transações mais recentes
    const transacoes = db
      .prepare(
        `
            SELECT
                t.id,
                t.descricao,
                t.valor,
                t.tipo,
                t.data,
                c.nome AS categoria

            FROM transacoes t

            LEFT JOIN categorias c
                ON c.id = t.categoria_id

            WHERE t.usuario_id = ?

            ORDER BY t.data DESC, t.id DESC
            LIMIT 4
        `,
      )
      .all(usuarioId);

    return res.json({
      resumo: {
        renda,
        gastos,
        saldo: renda - gastos,
      },

      categorias,

      transacoes,
    });
  } catch (erro) {
    console.error("Erro no dashboard:", erro);

    return res.status(500).json({
      mensagem: "Erro ao carregar o dashboard.",
    });
  }
});

module.exports = router;
