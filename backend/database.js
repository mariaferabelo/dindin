const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

// Caminho da pasta do banco de dados
const pastaBanco = path.join(__dirname, "database");

// Cria a pasta caso ela não exista
if (!fs.existsSync(pastaBanco)) {
  fs.mkdirSync(pastaBanco, { recursive: true });
}

// Conecta ao banco SQLite
const db = new Database(path.join(pastaBanco, "dindin.db"));

// Ativa as chaves estrangeiras
db.pragma("foreign_keys = ON");

// Cria as tabelas
db.exec(`

    CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        senha TEXT NOT NULL,
        criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categorias (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL,
        nome TEXT NOT NULL,
        tipo TEXT NOT NULL CHECK(tipo IN ('receita', 'despesa')),
        ativo INTEGER DEFAULT 1,
        limite REAL DEFAULT 0,
        percentual_limite REAL DEFAULT 0,

        FOREIGN KEY (usuario_id)
            REFERENCES usuarios(id)
            ON DELETE CASCADE,

        UNIQUE(usuario_id, nome, tipo)
    );

    CREATE TABLE IF NOT EXISTS transacoes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL,
        categoria_id INTEGER,
        descricao TEXT NOT NULL,
        valor REAL NOT NULL CHECK(valor > 0),
        tipo TEXT NOT NULL CHECK(tipo IN ('receita', 'despesa')),
        data DATE NOT NULL,
        observacao TEXT,
        criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (usuario_id)
            REFERENCES usuarios(id)
            ON DELETE CASCADE,

        FOREIGN KEY (categoria_id)
            REFERENCES categorias(id)
            ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS rendas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL,
        descricao TEXT NOT NULL,
        valor REAL NOT NULL CHECK(valor >= 0),
        criado_em TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
    );

`);

// Exporta a conexão
module.exports = db;

console.log("Banco de dados conectado com sucesso!");
