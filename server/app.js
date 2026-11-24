'use strict';

/**
 * app.js
 *
 * Configuration centrale de l'application Express.
 *
 * SÉPARATION app.js / server.js :
 * - app.js   : configure Express (middlewares, routes, gestion d'erreurs) — testable sans réseau
 * - server.js : démarre le serveur HTTP et vérifie la connexion DB — point d'entrée réel
 *
 * Cette séparation permet d'importer `app` dans les tests (Supertest) sans démarrer
 * le serveur sur un port réseau.
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./docs/swagger.json');

const errorMiddleware = require('./middlewares/error.middleware');
const ApiError = require('./utils/ApiError');

const app = express();

// ─── Middlewares de sécurité ────────────────────────────────────────────────

/**
 * helmet() ajoute des en-têtes HTTP de sécurité :
 * X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security, etc.
 * Il réduit les vecteurs d'attaque courants (clickjacking, MIME sniffing, etc.)
 */
app.use(helmet());

/**
 * CORS (Cross-Origin Resource Sharing) :
 * Le frontend React (port 5173 par défaut avec Vite) est sur une autre origine
 * que l'API (port 3000). Sans CORS configuré, le navigateur bloque les requêtes.
 *
 * On autorise uniquement l'origine du client définie dans .env.
 */
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Autorise les requêtes sans origin (Postman, curl, tests)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new ApiError(403, `Origine CORS non autorisée : ${origin}`));
      }
    },
    credentials: true, // Autorise l'envoi de cookies et d'en-têtes Authorization
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ─── Parsing du corps des requêtes ──────────────────────────────────────────

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Journalisation des requêtes HTTP ───────────────────────────────────────

/**
 * morgan('dev') affiche : METHOD /route STATUS temps_ms - taille_réponse
 * Exemple : GET /api/v1/archives 200 45ms - 1.2 kb
 * Désactivé en production pour éviter le bruit dans les logs.
 */
if (process.env.NODE_ENV !== 'production') {
  app.use(
    morgan('dev', {
      skip: () => process.env.TEST_QUIET === '1' || process.env.TEST_SUMMARY_ONLY === '1',
    })
  );
}

// ─── Dossier de stockage des fichiers uploadés ──────────────────────────────

/**
 * Les fichiers numériques importés sont servis statiquement.
 * L'URL /files/... correspond au dossier storage/ du backend.
 * L'accès direct est protégé par le middleware d'authentification dans les routes.
 *
 * NOTE : Pour le téléchargement, on utilisera une route dédiée /api/v1/fichiers/:id/telecharger
 * qui vérifie l'authentification avant de servir le fichier.
 * Ce static est désactivé ici — on le réactive si nécessaire ultérieurement.
 */
// app.use('/files', express.static(path.join(__dirname, 'storage')));

// ─── Documentation interactive Swagger / OpenAPI ───────────────────────────

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// ─── Route de santé ─────────────────────────────────────────────────────────

app.get('/api/v1/health', (req, res) => {
  res.json({
    success: true,
    message: 'API DRCC Haute Matsiatra opérationnelle',
    version: '1.0.0',
    documentation: '/api-docs',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// ─── Routes de l'API ────────────────────────────────────────────────────────
// Chaque groupe de routes sera activé progressivement au fil des phases.

// Phase 5 — Authentification
app.use('/api/v1/auth', require('./routes/auth.routes'));

// Phase 6 — Ressources métier
app.use('/api/v1/utilisateurs', require('./routes/utilisateur.routes'));
app.use('/api/v1/roles', require('./routes/role.routes'));
app.use('/api/v1/categories', require('./routes/categorie.routes'));
app.use('/api/v1/archives', require('./routes/archive.routes'));
app.use('/api/v1/fichiers', require('./routes/fichier.routes'));
app.use('/api/v1/supports', require('./routes/support.routes'));
app.use('/api/v1/mots-cles', require('./routes/motCle.routes'));
app.use('/api/v1/statistiques', require('./routes/statistique.routes'));
// V2 — Référentiel des permissions
app.use('/api/v1/permissions', require('./routes/permission.routes'));

// ─── 404 — Route introuvable ─────────────────────────────────────────────────

app.use((req, res, next) => {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} introuvable`));
});

// ─── Gestionnaire d'erreurs global ──────────────────────────────────────────

/**
 * Doit être déclaré EN DERNIER, après toutes les routes.
 * Express reconnaît un middleware d'erreur à ses 4 paramètres (err, req, res, next).
 */
app.use(errorMiddleware);

module.exports = app;
