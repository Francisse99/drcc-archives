'use strict';

/**
 * services/categorie.service.js
 *
 * RÈGLE MÉTIER CRITIQUE :
 * - RG13 : Une catégorie déjà utilisée par une archive ne doit pas pouvoir être supprimée.
 *   Elle peut être désactivée.
 */

const { Op } = require('sequelize');
const { Categorie, Archive } = require('../models');
const ApiError = require('../utils/ApiError');

class CategorieService {
  async getAll({ actif } = {}) {
    const where = {};
    if (actif !== undefined && actif !== '') {
      where.actif = actif === 'true' || actif === true;
    }

    return Categorie.findAll({
      where,
      order: [['nom', 'ASC']],
    });
  }

  async getById(id) {
    const categorie = await Categorie.findByPk(id, {
      include: [
        {
          model: Archive,
          as: 'archives',
          attributes: ['id_archive', 'titre', 'type_contenu', 'created_at'],
          limit: 10,
        },
      ],
    });

    if (!categorie) {
      throw ApiError.notFound(`Catégorie avec l'identifiant ${id} introuvable`);
    }

    return categorie;
  }

  async create({ nom, description, actif = true }) {
    const nomExistant = await Categorie.findOne({
      where: { nom: { [Op.iLike]: nom.trim() } },
    });

    if (nomExistant) {
      throw ApiError.conflict(`La catégorie "${nom}" existe déjà`);
    }

    return Categorie.create({
      nom: nom.trim(),
      description: description ? description.trim() : null,
      actif,
    });
  }

  async update(id, { nom, description }) {
    const categorie = await Categorie.findByPk(id);
    if (!categorie) {
      throw ApiError.notFound(`Catégorie avec l'identifiant ${id} introuvable`);
    }

    if (nom && nom.trim().toLowerCase() !== categorie.nom.toLowerCase()) {
      const nomExistant = await Categorie.findOne({
        where: {
          nom: { [Op.iLike]: nom.trim() },
          id_categorie: { [Op.ne]: id },
        },
      });

      if (nomExistant) {
        throw ApiError.conflict(`La catégorie "${nom}" existe déjà`);
      }
      categorie.nom = nom.trim();
    }

    if (description !== undefined) {
      categorie.description = description ? description.trim() : null;
    }

    await categorie.save();
    return categorie;
  }

  /**
   * Active ou désactive une catégorie (RG13).
   */
  async toggleActif(id, actif) {
    const categorie = await Categorie.findByPk(id);
    if (!categorie) {
      throw ApiError.notFound(`Catégorie avec l'identifiant ${id} introuvable`);
    }

    categorie.actif = Boolean(actif);
    await categorie.save();
    return categorie;
  }

  /**
   * Suppression avec vérification stricte de RG13
   */
  async delete(id) {
    const categorie = await Categorie.findByPk(id);
    if (!categorie) {
      throw ApiError.notFound(`Catégorie avec l'identifiant ${id} introuvable`);
    }

    // RG13 : Vérifie si des archives sont rattachées à cette catégorie
    // paranoid: false → compte aussi les archives supprimées logiquement (V2)
    const countArchives = await Archive.count({ where: { id_categorie: id }, paranoid: false });
    if (countArchives > 0) {
      throw ApiError.conflict(
        `Impossible de supprimer la catégorie "${categorie.nom}" : ${countArchives} archive(s) y sont rattachée(s). Vous pouvez la désactiver à la place.`
      );
    }

    await categorie.destroy();
    return { id, nom: categorie.nom };
  }
}

module.exports = new CategorieService();
