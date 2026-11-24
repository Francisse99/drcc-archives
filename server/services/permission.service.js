'use strict';

/**
 * services/permission.service.js
 *
 * Logique métier de gestion des permissions individuelles des agents (V2).
 *
 * RÈGLES MÉTIER :
 * - RG05 : L'ADMIN dispose implicitement de tous les droits (bypass total).
 * - RG18 : Seul l'ADMIN gère les permissions des agents.
 * - RG19 : archive.read est un prérequis obligatoire pour archive.create, archive.update et archive.delete.
 *          → Si codes contient create/update/delete sans read, refus.
 * - RG28 : Retirer archive.read retire automatiquement toutes les autres permissions de l'agent.
 *          → Si read absent des nouveaux codes → les autres sont ignorés/retirés silencieusement.
 * - RG31 : Aucune permission individuelle n'est attribuée à un ADMIN.
 *          → La cible doit être un AGENT.
 */

const { Permission, Utilisateur, Role, UtilisateurPermission, sequelize } = require('../models');
const ApiError = require('../utils/ApiError');

// Codes qui nécessitent archive.read comme prérequis
const CODES_DEPENDANTS = ['archive.create', 'archive.update', 'archive.delete'];

class PermissionService {
  /**
   * Retourne la liste complète des 4 permissions définies dans le référentiel.
   */
  async getAll() {
    return Permission.findAll({
      order: [['id_permission', 'ASC']],
    });
  }

  /**
   * Retourne les permissions actuelles d'un utilisateur donné.
   *
   * @param {number} idUtilisateur
   */
  async getUserPermissions(idUtilisateur) {
    const utilisateur = await Utilisateur.findByPk(idUtilisateur, {
      include: [
        { model: Role, as: 'role', attributes: ['id_role', 'nom'] },
        {
          model: Permission,
          as: 'permissions',
          through: {
            attributes: ['accorde_par', 'date_attribution'],
          },
          attributes: ['id_permission', 'code', 'nom', 'description'],
        },
      ],
      attributes: ['id_utilisateur', 'nom', 'prenom', 'login', 'actif'],
    });

    if (!utilisateur) {
      throw ApiError.notFound(`Utilisateur avec l'identifiant ${idUtilisateur} introuvable`);
    }

    return utilisateur;
  }

  /**
   * Remplace entièrement les permissions d'un AGENT (transaction atomique).
   *
   * @param {number} idUtilisateur  - Identifiant de l'agent cible
   * @param {string[]} codes        - Nouveaux codes de permission à accorder (liste complète souhaitée)
   * @param {number} idAdmin        - Identifiant de l'administrateur qui accorde les permissions
   */
  async setUserPermissions(idUtilisateur, codes, idAdmin) {
    // 1. Vérification de l'existence et du rôle de la cible
    const cible = await Utilisateur.findByPk(idUtilisateur, {
      include: [{ model: Role, as: 'role', attributes: ['nom'] }],
    });

    if (!cible) {
      throw ApiError.notFound(`Utilisateur avec l'identifiant ${idUtilisateur} introuvable`);
    }

    // RG31 : Un administrateur ne peut pas avoir de permissions individuelles
    if (cible.role.nom === 'ADMIN') {
      throw ApiError.badRequest(
        `Impossible d'attribuer des permissions individuelles à un administrateur. ` +
        `Les administrateurs disposent de tous les droits implicitement.`
      );
    }

    // 2. Validation et nettoyage des codes fournis
    const permissionsDisponibles = await Permission.findAll();
    const codesDisponibles = permissionsDisponibles.map((p) => p.code);

    // Filtrage : ne garder que les codes reconnus
    const codesValides = (codes || []).filter((c) => codesDisponibles.includes(c));

    // RG28 : Si archive.read est absent, tous les codes dépendants sont retirés silencieusement
    let codesFinaux = codesValides;
    if (!codesFinaux.includes('archive.read')) {
      codesFinaux = codesFinaux.filter((c) => !CODES_DEPENDANTS.includes(c));
    }

    // RG19 : Si des codes dépendants sont présents sans archive.read → refus explicite
    // (cas où l'appelant envoie create/update/delete sans read, et read n'est pas dans la liste)
    // Note : RG28 les a déjà retirés → codesFinaux est cohérent, pas d'erreur ici.
    // On lève une erreur seulement si l'API reçoit explicitement des codes dépendants sans read.
    const codesDependantsEnvoyes = (codes || []).filter((c) => CODES_DEPENDANTS.includes(c));
    if (codesDependantsEnvoyes.length > 0 && !(codes || []).includes('archive.read')) {
      throw ApiError.badRequest(
        `La permission "archive.read" est un prérequis obligatoire pour : ` +
        `${codesDependantsEnvoyes.join(', ')}. ` +
        `Incluez "archive.read" dans la liste des permissions à accorder.`
      );
    }

    // 3. Résolution des ID des permissions à partir de leurs codes
    const permissionsAAccorder = permissionsDisponibles.filter((p) =>
      codesFinaux.includes(p.code)
    );

    // 4. Remplacement atomique dans une transaction
    const transaction = await sequelize.transaction();

    try {
      // Suppression des permissions existantes de cet agent
      await UtilisateurPermission.destroy({
        where: { id_utilisateur: idUtilisateur },
        transaction,
      });

      // Insertion des nouvelles permissions avec accorde_par et date_attribution
      if (permissionsAAccorder.length > 0) {
        const nouvellesLignes = permissionsAAccorder.map((p) => ({
          id_utilisateur: idUtilisateur,
          id_permission: p.id_permission,
          accorde_par: idAdmin,
          date_attribution: new Date(),
        }));

        await UtilisateurPermission.bulkCreate(nouvellesLignes, { transaction });
      }

      await transaction.commit();

      // Retour du profil mis à jour
      return this.getUserPermissions(idUtilisateur);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
}

module.exports = new PermissionService();
