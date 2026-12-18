const express = require("express");
const session = require("express-session");
const dashboardRoutes = require("./routes/dashboard");
const transacoesRoutes = require("./routes/transacoes");
const categoriasRoutes = require("./routes/categorias");
const gestaoRoutes = require("./routes/gestao");
const relatoriosRoutes = require("./routes/relatorios");
const SQLiteStore = require("connect-sqlite3")(session);
const path = require("path");
require("dotenv").config();

const db = require("./database");

const app = express();

// Verifica se a chave secreta foi configurada
if (!process.env.SESSION_SECRET) {
  throw new Error("Configure SESSION_SECRET no arquivo .env");
}

// Configura o Express
app.use(express.json());

// Configura as sessões
app.use(
  session({
    name: "dindin.sid",
    store: new SQLiteStore({
      db: "sessoes.db",
      dir: path.join(__dirname, "database"),
      table: "sessoes",
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24,
    },
  }),
);

// Disponibiliza os arquivos estáticos
const raiz = path.join(__dirname, "..");

app.use("/css", express.static(path.join(raiz, "css")));
app.use("/js", express.static(path.join(raiz, "js")));
app.use("/assets", express.static(path.join(raiz, "assets")));
app.use("/html", express.static(path.join(raiz, "html")));
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/transacoes", transacoesRoutes);
app.use("/api/categorias", categoriasRoutes);
app.use("/api/gestao", gestaoRoutes);
app.use("/api/relatorios", relatoriosRoutes);

// Importa as rotas
const authRoutes = require("./routes/auth");

// Registra as rotas
app.use("/api/auth", authRoutes);

// Página inicial
app.get("/", (req, res) => {
  res.redirect("/html/index.html");
});

// Teste do servidor e banco
app.get("/api/status", (req, res) => {
  const resultado = db.prepare("SELECT 1 AS conectado").get();

  res.json({
    servidor: "online",
    banco: resultado.conectado === 1 ? "conectado" : "erro",
  });
});

// Inicializa o servidor
const PORTA = 3000;

app.listen(PORTA, () => {
  console.log(`DinDin rodando em http://localhost:${PORTA}`);
});
