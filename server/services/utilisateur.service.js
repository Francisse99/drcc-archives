'use strict';

/**
 * services/utilisateur.service.js
 *
 * Gestion métier des comptes utilisateurs de la plateforme (RG02, RG14, RG27).
 * Réservé exclusivement au rôle ADMIN (RG26).
 */

const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { Utilisateur, Role } = require('../models');
const ApiError = require('../utils/ApiError');

class UtilisateurService {
  /**
   * Récupère la liste paginée et filtrable des utilisateurs.
   */
  async getAll({ page = 1, limit = 10, search = '', actif }) {
    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const where = {};

    if (actif !== undefined && actif !== '') {
      where.actif = actif === 'true' || actif === true;
    }

    if (search && search.trim() !== '') {
      const term = `%${search.trim()}%`;
      where[Op.or] = [
        { nom: { [Op.iLike]: term } },
        { prenom: { [Op.iLike]: term } },
        { login: { [Op.iLike]: term } },
        { email: { [Op.iLike]: term } },
      ];
    }

    const { count, rows } = await Utilisateur.findAndCountAll({
      where,
      limit: parseInt(limit, 10),
      offset,
      order: [['created_at', 'DESC']],
      include: [
        {
          model: Role,
          as: 'role',
          attributes: ['id_role', 'nom'],
        },
      ],
    });

    return {
      total: count,
      page: parseInt(page, 10),
      totalPages: Math.ceil(count / limit),
      utilisateurs: rows,
    };
  }

  /**
   * Récupère un utilisateur par son identifiant.
   */
  async getById(id) {
    const utilisateur = await Utilisateur.findByPk(id, {
      include: [
        {
          model: Role,
          as: 'role',
          attributes: ['id_role', 'nom'],
        },
      ],
    });

    if (!utilisateur) {
      throw ApiError.notFound(`Utilisateur avec l'identifiant ${id} introuvable`);
    }

    return utilisateur;
  }

  /**
   * Crée un nouveau compte utilisateur avec hachage sécurisé du mot de passe.
   */
  async create({ nom, prenom, email, login, mot_de_passe, id_role, actif = true }) {
    // 1. Vérification du rôle
    const role = await Role.findByPk(id_role);
    if (!role) {
      throw ApiError.badRequest(`Le rôle avec l'identifiant ${id_role} n'existe pas`);
    }

    // 2. Vérification d'unicité du login
    const loginExistant = await Utilisateur.findOne({ where: { login } });
    if (loginExistant) {
      throw ApiError.conflict(`Le login "${login}" est déjà utilisé par un autre compte`);
    }

    // 3. Vérification d'unicité de l'email si renseigné
    if (email && email.trim() !== '') {
      const emailExistant = await Utilisateur.findOne({ where: { email: email.trim() } });
      if (emailExistant) {
        throw ApiError.conflict(`L'adresse email "${email}" est déjà attribuée`);
      }
    }

    // 4. Hachage du mot de passe
    const saltRounds = 12;
    const mot_de_passe_hash = await bcrypt.hash(mot_de_passe, saltRounds);

    // 5. Création
    const nouvelUtilisateur = await Utilisateur.create({
      nom: nom ? nom.trim() : nom,
      prenom: prenom && prenom.trim() !== '' ? prenom.trim() : null,
      email: email && email.trim() !== '' ? email.trim() : null,
      login: login.trim(),
      mot_de_passe_hash,
      id_role,
      actif,
    });

    return this.getById(nouvelUtilisateur.id_utilisateur);
  }

  /**
   * Met à jour les informations d'un utilisateur.
   */
  async update(id, { nom, prenom, email, login, mot_de_passe, id_role }, currentAdminId) {
    const utilisateur = await Utilisateur.findByPk(id);
    if (!utilisateur) {
      throw ApiError.notFound(`Utilisateur avec l'identifiant ${id} introuvable`);
    }

    // Sécurité : l'administrateur connecté ne peut pas modifier son propre rôle
    if (
      currentAdminId &&
      parseInt(id, 10) === parseInt(currentAdminId, 10) &&
      id_role &&
      parseInt(id_role, 10) !== utilisateur.id_role
    ) {
      throw ApiError.badRequest('Sécurité : vous ne pouvez pas modifier votre propre rôle');
    }

    // Vérification du rôle si modifié
    if (id_role && id_role !== utilisateur.id_role) {
      const role = await Role.findByPk(id_role);
      if (!role) {
        throw ApiError.badRequest(`Le rôle avec l'identifiant ${id_role} n'existe pas`);
      }
      utilisateur.id_role = id_role;
    }

    // Vérification du login si modifié
    if (login && login.trim() !== utilisateur.login) {
      const loginExistant = await Utilisateur.findOne({
        where: {
          login: login.trim(),
          id_utilisateur: { [Op.ne]: id },
        },
      });
      if (loginExistant) {
        throw ApiError.conflict(`Le login "${login}" est déjà pris`);
      }
      utilisateur.login = login.trim();
    }

    // Vérification de l'email si modifié
    if (email !== undefined) {
      const formattedEmail = email && email.trim() !== '' ? email.trim() : null;
      if (formattedEmail && formattedEmail !== utilisateur.email) {
        const emailExistant = await Utilisateur.findOne({
          where: {
            email: formattedEmail,
            id_utilisateur: { [Op.ne]: id },
          },
        });
        if (emailExistant) {
          throw ApiError.conflict(`L'adresse email "${formattedEmail}" est déjà utilisée`);
        }
      }
      utilisateur.email = formattedEmail;
    }

    if (nom) utilisateur.nom = nom.trim();
    if (prenom !== undefined) {
      utilisateur.prenom = prenom && prenom.trim() !== '' ? prenom.trim() : null;
    }

    // Hachage du mot de passe si mis à jour
    if (mot_de_passe && mot_de_passe.trim() !== '') {
      if (mot_de_passe.length < 8) {
        throw ApiError.badRequest('Le mot de passe doit comporter au moins 8 caractères');
      }
      utilisateur.mot_de_passe_hash = await bcrypt.hash(mot_de_passe, 12);
    }

    await utilisateur.save();
    return this.getById(id);
  }

  /**
   * Active ou désactive un utilisateur (RG14, RG27).
   * Sécurité : un administrateur ne peut pas désactiver son propre compte.
   */
  async toggleActif(id, actif, currentAdminId) {
    if (parseInt(id, 10) === parseInt(currentAdminId, 10) && !actif) {
      throw ApiError.badRequest('Sécurité : vous ne pouvez pas désactiver votre propre compte administrateur');
    }

    const utilisateur = await Utilisateur.findByPk(id);
    if (!utilisateur) {
      throw ApiError.notFound(`Utilisateur avec l'identifiant ${id} introuvable`);
    }

    utilisateur.actif = Boolean(actif);
    await utilisateur.save();

    return this.getById(id);
  }
}

module.exports = new UtilisateurService();
