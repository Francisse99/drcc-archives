'use strict';

/**
 * services/support.service.js
 *
 * RÈGLE MÉTIER :
 * - RG09 : Une archive peut avoir plusieurs supports physiques.
 * - RG10 : Une archive est référencée sur un support physique, numérique, ou les deux.
 * - Le système ne lit pas automatiquement les CD/HDD mais référence leurs métadonnées.
 */

const { Op } = require('sequelize');
const { SupportPhysique, Archive, ArchiveSupport } = require('../models');
const ApiError = require('../utils/ApiError');

class SupportService {
  async getAll({ search = '', type_support } = {}) {
    const where = {};

    if (type_support && type_support.trim() !== '') {
      where.type_support = { [Op.iLike]: `%${type_support.trim()}%` };
    }

    if (search && search.trim() !== '') {
      const term = `%${search.trim()}%`;
      where[Op.or] = [
        { reference_support: { [Op.iLike]: term } },
        { type_support: { [Op.iLike]: term } },
        { emplacement: { [Op.iLike]: term } },
      ];
    }

    return SupportPhysique.findAll({
      where,
      order: [['reference_support', 'ASC']],
    });
  }

  async getById(id) {
    const support = await SupportPhysique.findByPk(id, {
      include: [
        {
          model: Archive,
          as: 'archives',
          attributes: ['id_archive', 'titre', 'type_contenu', 'date_production', 'created_at'],
          through: { attributes: [] },
        },
      ],
    });

    if (!support) {
      throw ApiError.notFound(`Support physique avec l'identifiant ${id} introuvable`);
    }

    return support;
  }

  async create({ type_support, reference_support, capacite, emplacement }) {
    const refExistante = await SupportPhysique.findOne({
      where: { reference_support: reference_support.trim() },
    });

    if (refExistante) {
      throw ApiError.conflict(`La référence de support "${reference_support}" est déjà enregistrée`);
    }

    return SupportPhysique.create({
      type_support: type_support.trim(),
      reference_support: reference_support.trim(),
      capacite: capacite ? capacite.trim() : null,
      emplacement: emplacement.trim(),
    });
  }

  async update(id, { type_support, reference_support, capacite, emplacement }) {
    const support = await SupportPhysique.findByPk(id);
    if (!support) {
      throw ApiError.notFound(`Support physique avec l'identifiant ${id} introuvable`);
    }

    if (reference_support && reference_support.trim() !== support.reference_support) {
      const refExistante = await SupportPhysique.findOne({
        where: {
          reference_support: reference_support.trim(),
          id_support: { [Op.ne]: id },
        },
      });

      if (refExistante) {
        throw ApiError.conflict(`La référence de support "${reference_support}" existe déjà`);
      }
      support.reference_support = reference_support.trim();
    }

    if (type_support) support.type_support = type_support.trim();
    if (capacite !== undefined) support.capacite = capacite ? capacite.trim() : null;
    if (emplacement) support.emplacement = emplacement.trim();

    await support.save();
    return support;
  }

  async delete(id) {
    const support = await SupportPhysique.findByPk(id);
    if (!support) {
      throw ApiError.notFound(`Support physique avec l'identifiant ${id} introuvable`);
    }

    // Compte les associations y compris pour les archives supprimées logiquement (paranoid: false)
    // Un support lié à une archive active ou supprimée logiquement ne peut pas être supprimé
    const nbArchives = await ArchiveSupport.count({ where: { id_support: id } });
    if (nbArchives > 0) {
      throw ApiError.conflict(
        `Impossible de supprimer ce support : ${nbArchives} archive(s) y sont actuellement associées.`
      );
    }

    await support.destroy();
    return { id, reference_support: support.reference_support };
  }
}

module.exports = new SupportService();
