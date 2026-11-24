"use strict";

/**
 * services/auth.service.js
 *
 * Logique métier de l'authentification et de la gestion de session.
 *
 * SÉCURITÉ :
 * - Message d'erreur uniforme en cas d'échec pour contrer les attaques par énumération d'utilisateurs.
 * - Hachage comparé via bcryptjs en temps constant.
 * - Le token inclut l'id, le login et le libellé du rôle.
 *
 * V2 — Les permissions individuelles sont incluses dans la réponse /me.
 */

const bcrypt = require("bcryptjs");
const { Utilisateur, Role, Permission } = require("../models");
const ApiError = require("../utils/ApiError");
const generateToken = require("../utils/generateToken");

class AuthService {
  /**
   * Authentifie un utilisateur par son login et son mot de passe.
   *
   * @param {string} login - Identifiant de connexion
   * @param {string} motDePasse - Mot de passe en clair
   * @returns {Promise<{utilisateur: Object, token: string}>}
   */
  async login(login, motDePasse) {
    // Recherche par login avec le rôle associé
    const utilisateur = await Utilisateur.findOne({
      where: { login },
      include: [
        {
          model: Role,
          as: "role",
          attributes: ["id_role", "nom"],
        },
      ],
    });

    // Erreur générique en cas d'identifiant inexistant (bonne pratique sécurité OWASP)
    if (!utilisateur) {
      throw ApiError.unauthorized(
        "Identifiants invalides : identifiant ou mot de passe incorrect",
      );
    }

    // RG14 : Vérification du statut du compte
    if (!utilisateur.actif) {
      throw ApiError.forbidden(
        "Votre compte a été désactivé. Veuillez contacter l'administrateur",
      );
    }

    // Vérification cryptographique du mot de passe
    const motDePasseValide = await bcrypt.compare(
      motDePasse,
      utilisateur.mot_de_passe_hash,
    );
    if (!motDePasseValide) {
      throw ApiError.unauthorized(
        "Identifiants invalides : login ou mot de passe incorrect",
      );
    }

    // Génération du token JWT
    const payload = {
      id_utilisateur: utilisateur.id_utilisateur,
      login: utilisateur.login,
      role: utilisateur.role.nom,
    };

    const token = generateToken(payload);

    return {
      utilisateur,
      token,
    };
  }

  /**
   * Récupère le profil complet de l'utilisateur connecté, incluant ses permissions (V2).
   *
   * @param {number} idUtilisateur
   * @returns {Promise<Object>}
   */
  async getMe(idUtilisateur) {
    const utilisateur = await Utilisateur.findByPk(idUtilisateur, {
      include: [
        {
          model: Role,
          as: "role",
          attributes: ["id_role", "nom"],
        },
        {
          // V2 — Inclut les permissions individuelles dans le profil
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
          attributes: ["id_permission", "code", "nom"],
        },
      ],
    });

    if (!utilisateur) {
      throw ApiError.notFound("Utilisateur introuvable");
    }

    if (!utilisateur.actif) {
      throw ApiError.forbidden("Compte désactivé");
    }

    return utilisateur;
  }
}

module.exports = new AuthService();

