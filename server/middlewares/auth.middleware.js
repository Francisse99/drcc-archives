"use strict";

/**
 * middlewares/auth.middleware.js
 *
 * Vérifie la présence et la validité du JSON Web Token (JWT) dans l'en-tête Authorization.
 *
 * RÈGLES APPLIQUÉES :
 * - RG14 / RG27 : Un utilisateur désactivé ne peut plus accéder à la plateforme (blocage sur chaque requête).
 * - RG26 : Toute opération protégée est vérifiée côté serveur.
 *
 * PROCESSUS :
 * 1. Extraction du token depuis "Authorization: Bearer <token>".
 * 2. Vérification cryptographique de la signature et de la date d'expiration.
 * 3. Vérification en base de données de l'existence de l'utilisateur et de son statut `actif`.
 * 4. Chargement des permissions individuelles (V2 — table utilisateur_permissions).
 * 5. Injection de l'utilisateur authentifié dans `req.user` (incluant son rôle et ses permissions).
 */

const jwt = require("jsonwebtoken");
const { Utilisateur, Role, Permission } = require("../models");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw ApiError.unauthorized(
      "Accès refusé : token manquant ou format invalide (Bearer requis)",
    );
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw ApiError.unauthorized("Session expirée. Veuillez vous reconnecter");
    }
    throw ApiError.unauthorized("Token d'authentification invalide");
  }

  // Vérification en base de données + chargement du rôle et des permissions (V2)
  const utilisateur = await Utilisateur.findByPk(decoded.id_utilisateur, {
    include: [
      {
        model: Role,
        as: "role",
        attributes: ["id_role", "nom"],
      },
      {
        model: Permission,
        as: "permissions",
        through: { attributes: [] },
        attributes: ["id_permission", "code", "nom"],
      },
    ],
  });

  if (!utilisateur) {
    throw ApiError.unauthorized("Utilisateur associé au token introuvable");
  }

  // RG14 / RG27 : Blocage immédiat d'un compte désactivé
  if (!utilisateur.actif) {
    throw ApiError.forbidden(
      "Ce compte utilisateur a été désactivé. Veuillez contacter un administrateur",
    );
  }

  // V2 — Normalise les permissions en tableau de codes (strings) pour usage rapide dans requirePermission
  // L'ADMIN aura un tableau vide ici (ses droits sont implicites, bypass dans requirePermission)
  utilisateur.permissionCodes = (utilisateur.permissions || []).map(
    (p) => p.code,
  );

  // Attachement de l'utilisateur à la requête
  req.user = utilisateur;
  next();
});

module.exports = authenticate;
