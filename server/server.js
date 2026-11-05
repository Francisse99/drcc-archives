const express = require("express");
const cors = require("cors");
const pool = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ message: "API DRCC opérationnelle" });
});

app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({ database: "connectée", time: result.rows[0].now });
  } catch (error) {
    res.status(500).json({ error: "Échec de connexion à PostgreSQL" });
  }
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
