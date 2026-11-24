'use strict';

/**
 * services/motCle.service.js
 *
 * Gère le référentiel unique des mots-clés (tags) pour l'indexation et la recherche d'archives (RG12, RG16).
 */

const { Op } = require('sequelize');
const { MotCle, Archive } = require('../models');
const ApiError = require('../utils/ApiError');

class MotCleService {
  async getAll({ search = '' } = {}) {
    const where = {};
    if (search && search.trim() !== '') {
      where.libelle = { [Op.iLike]: `%${search.trim()}%` };
    }

    return MotCle.findAll({
      where,
      order: [['libelle', 'ASC']],
    });
  }

  async getById(id) {
    const motCle = await MotCle.findByPk(id, {
      include: [
        {
          model: Archive,
          as: 'archives',
          attributes: ['id_archive', 'titre', 'type_contenu', 'date_production'],
          through: { attributes: [] },
        },
      ],
    });

    if (!motCle) {
      throw ApiError.notFound(`Mot-clé avec l'identifiant ${id} introuvable`);
    }

    return motCle;
  }

  async create({ libelle }) {
    const cleanLibelle = libelle.trim().toLowerCase();

    const motExistant = await MotCle.findOne({
      where: { libelle: { [Op.iLike]: cleanLibelle } },
    });

    if (motExistant) {
      throw ApiError.conflict(`Le mot-clé "${cleanLibelle}" existe déjà`);
    }

    return MotCle.create({ libelle: cleanLibelle });
  }

  async update(id, { libelle }) {
    const motCle = await MotCle.findByPk(id);
    if (!motCle) {
      throw ApiError.notFound(`Mot-clé avec l'identifiant ${id} introuvable`);
    }

    const cleanLibelle = libelle.trim().toLowerCase();
    if (cleanLibelle !== motCle.libelle.toLowerCase()) {
      const motExistant = await MotCle.findOne({
        where: {
          libelle: { [Op.iLike]: cleanLibelle },
          id_mot_cle: { [Op.ne]: id },
        },
      });

      if (motExistant) {
        throw ApiError.conflict(`Le mot-clé "${cleanLibelle}" existe déjà`);
      }
      motCle.libelle = cleanLibelle;
      await motCle.save();
    }

    return motCle;
  }

  /**
   * Utilitaire pour créer ou récupérer automatiquement des mots-clés
   * lors de l'enregistrement ou la mise à jour d'une archive.
   *
   * @param {string[]} libelles - Ex: ['Patrimoine', 'Fianarantsoa', 'Discours']
   * @returns {Promise<MotCle[]>}
   */
  async findOrCreateMany(libelles) {
    if (!Array.isArray(libelles) || libelles.length === 0) return [];

    const instances = [];
    for (const raw of libelles) {
      if (typeof raw === 'string' && raw.trim() !== '') {
        const clean = raw.trim().toLowerCase();
        const [instance] = await MotCle.findOrCreate({
          where: { libelle: clean },
          defaults: { libelle: clean },
        });
        instances.push(instance);
      }
    }
    return instances;
  }

  /**
   * Suppression d'un mot-clé (RG30 V2).
   * Interdit si des archives (y compris supprimées logiquement) font référence à ce mot-clé.
   *
   * @param {number} id - Identifiant du mot-clé
   */
  async delete(id) {
    const motCle = await MotCle.findByPk(id);
    if (!motCle) {
      throw ApiError.notFound(`Mot-clé avec l'identifiant ${id} introuvable`);
    }

    // RG30 : Vérification que le mot-clé n'est utilisé par aucune archive
    // paranoid: false → inclut les archives soft-deleted dans le comptage
    const { ArchiveMotCle } = require('../models');
    const countUsages = await ArchiveMotCle.count({
      where: { id_mot_cle: id },
    });

    if (countUsages > 0) {
      throw ApiError.conflict(
        `Impossible de supprimer le mot-clé "${motCle.libelle}" : ` +
        `${countUsages} archive(s) y font référence. ` +
        `Retirez ce mot-clé des archives concernées avant de le supprimer.`
      );
    }

    await motCle.destroy();
    return { id_mot_cle: id, libelle: motCle.libelle };
  }
}

module.exports = new MotCleService();
