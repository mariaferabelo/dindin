const db = require("./backend/database");
const bcrypt = require("bcryptjs");

const nome = "Maria Fernanda Rabelo";
const email = "mariafernandamrabelo@gmail.com";
const senha = "123456";

const senhaHash = bcrypt.hashSync(senha, 10);

try {
  const resultado = db
    .prepare(
      `
        INSERT INTO usuarios (nome, email, senha)
        VALUES (?, ?, ?)
    `,
    )
    .run(nome, email, senhaHash);

  console.log("Usuário cadastrado com sucesso!");
  console.log("ID:", resultado.lastInsertRowid);
} catch (erro) {
  console.error("Erro ao cadastrar usuário:", erro.message);
}
