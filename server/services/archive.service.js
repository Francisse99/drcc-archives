"use strict";

/**
 * services/archive.service.js
 *
 * Cœur du système d'archivage de la DRCC Haute Matsiatra.
 *
 * RÈGLES MÉTIER (V2) :
 * - RG06 : Une archive a un titre et une catégorie obligatoires.
 * - RG08 : Association N-N avec les fichiers numériques.
 * - RG09 : Association N-N avec les supports physiques.
 * - RG11 : La date de production est facultative (nullable).
 * - RG12 : Association N-N avec les mots-clés.
 * - RG16 : Recherche multicritère (titre, date, catégorie, type de contenu, mots-clés).
 * - RG20 : Un agent avec archive.update peut modifier toute archive quel que soit son créateur.
 * - RG21 : Un agent avec archive.delete effectue une suppression logique (soft delete).
 * - RG22 : La restauration est réservée à l'ADMIN.
 * - RG29 : Un fichier numérique ne peut être supprimé définitivement que si son archive est supprimée logiquement.
 */

const { Op } = require("sequelize");
const {
  Archive,
  Categorie,
  Utilisateur,
  FichierNumerique,
  SupportPhysique,
  MotCle,
  ArchiveSupport,
  sequelize,
} = require("../models");
const motCleService = require("./motCle.service");
const ApiError = require("../utils/ApiError");

class ArchiveService {
  /**
   * Recherche et filtrage avancés d'archives avec pagination (RG16).
   * Les archives supprimées logiquement sont exclues automatiquement (paranoid: true).   */
  async getAll({
    page = 1,
    limit = 10,
    search = "",
    id_categorie,
    type_contenu,
    annee,
    date_debut,
    date_fin,
    mot_cle,
    tri_par = "date_creation",
    ordre = "DESC",
  } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const offset = (pageNum - 1) * limitNum;

    const where = {};

    // 1. Recherche plein texte sur le titre ou la description
    if (search && search.trim() !== "") {
      const term = `%${search.trim()}%`;
      where[Op.or] = [
        { titre: { [Op.iLike]: term } },
        { description: { [Op.iLike]: term } },
      ];
    }

    // 2. Filtre par catégorie
    if (id_categorie) {
      where.id_categorie = parseInt(id_categorie, 10);
    }

    // 3. Filtre par type de contenu (photo, vidéo, audio, document, autre)
    if (type_contenu && type_contenu.trim() !== "") {
      where.type_contenu = type_contenu.trim();
    }

    // 4 & 5. Filtre par date de production — combine annee + date_debut + date_fin avec Op.and
    // Chaque condition s'ajoute comme une borne supplémentaire ; aucune n'écrase l'autre.
    const dateConditions = [];

    if (annee) {
      const year = parseInt(annee, 10);
      dateConditions.push({ [Op.gte]: `${year}-01-01` });
      dateConditions.push({ [Op.lte]: `${year}-12-31` });
    }

    if (date_debut && date_debut.trim() !== '') {
      dateConditions.push({ [Op.gte]: date_debut.trim() });
    }

    if (date_fin && date_fin.trim() !== '') {
      dateConditions.push({ [Op.lte]: date_fin.trim() });
    }

    if (dateConditions.length > 0) {
      // Toute archive avec date_production NULL est exclue dès qu'un filtre de date est actif
      dateConditions.push({ [Op.ne]: null });
      where.date_production = { [Op.and]: dateConditions };
    }

    // 6. Gestion du tri autorisé
    const colonnesTriAutorisees = ["date_creation", "date_production", "titre"];
    const sortField = colonnesTriAutorisees.includes(tri_par)
      ? tri_par
      : "date_creation";
    const sortOrder = ordre.toUpperCase() === "ASC" ? "ASC" : "DESC";

    // 7. Associations incluses
    const includes = [
      {
        model: Categorie,
        as: "categorie",
        attributes: ["id_categorie", "nom"],
      },
      {
        model: Utilisateur,
        as: "enregistreePar",
        attributes: ["id_utilisateur", "nom", "prenom"],
      },
      {
        model: FichierNumerique,
        as: "fichiers",
        attributes: [
          "id_fichier",
          "nom_fichier",
          "extension",
          "mime_type",
          "taille",
        ],
      },
      {
        model: SupportPhysique,
        as: "supports",
        attributes: [
          "id_support",
          "type_support",
          "reference_support",
          "emplacement",
        ],
        through: { attributes: [] },
      },
    ];

    // Filtre par mot-clé spécifique
    const includeMotCle = {
      model: MotCle,
      as: "motsCles",
      attributes: ["id_mot_cle", "libelle"],
      through: { attributes: [] },
    };

    if (mot_cle && mot_cle.trim() !== "") {
      includeMotCle.where = {
        libelle: { [Op.iLike]: `%${mot_cle.trim().toLowerCase()}%` },
      };
    }
    includes.push(includeMotCle);

    const { count, rows } = await Archive.findAndCountAll({
      where,
      limit: limitNum,
      offset,
      order: [[sortField, sortOrder]],
      include: includes,
      distinct: true,
    });

    return {
      total: count,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(count / limitNum),
      archives: rows,
    };
  }

  /**
   * Détails complets d'une archive par son identifiant.
   * Exclut les archives supprimées logiquement (paranoid par défaut).
   */
  async getById(id) {
    const archive = await Archive.findByPk(id, {
      include: [
        {
          model: Categorie,
          as: "categorie",
          attributes: ["id_categorie", "nom", "description"],
        },
        {
          model: Utilisateur,
          as: "enregistreePar",
          attributes: ["id_utilisateur", "nom", "prenom", "login"],
        },
        {
          model: FichierNumerique,
          as: "fichiers",
          attributes: [
            "id_fichier",
            "nom_fichier",
            "extension",
            "mime_type",
            "taille",
            "date_importation",
          ],
        },
        {
          model: SupportPhysique,
          as: "supports",
          attributes: [
            "id_support",
            "type_support",
            "reference_support",
            "capacite",
            "emplacement",
          ],
          through: { attributes: [] },
        },
        {
          model: MotCle,
          as: "motsCles",
          attributes: ["id_mot_cle", "libelle"],
          through: { attributes: [] },
        },
      ],
    });

    if (!archive) {
      throw ApiError.notFound(`Archive avec l'identifiant ${id} introuvable`);
    }

    return archive;
  }

  /**
   * Création d'une nouvelle archive (RG06, RG09, RG11, RG12).
   */
  async create({
    titre,
    date_production,
    description,
    type_contenu,
    id_categorie,
    id_utilisateur,
    supports = [],
    mots_cles = [],
  }) {
    // Vérification de la catégorie
    const categorie = await Categorie.findByPk(id_categorie);
    if (!categorie) {
      throw ApiError.badRequest(
        `La catégorie avec l'identifiant ${id_categorie} n'existe pas`,
      );
    }
    if (!categorie.actif) {
      throw ApiError.badRequest(
        'Cette catégorie est désactivée et ne peut plus être attribuée à une archive.',
      );
    }

    const transaction = await sequelize.transaction();

    try {
      // 1. Création de l'archive
      const nouvelleArchive = await Archive.create(
        {
          titre: titre.trim(),
          date_production: date_production || null,
          description: description ? description.trim() : null,
          type_contenu: type_contenu.trim(),
          id_categorie,
          id_utilisateur,
        },
        { transaction },
      );

      // 2. Association des supports physiques si fournis
      if (Array.isArray(supports) && supports.length > 0) {
        await nouvelleArchive.setSupports(supports, { transaction });
      }

      // 3. Association des mots-clés par leurs identifiants (RG12)
      // Les mots-clés doivent être fournis en tant que tableau d'entiers (IDs).
      // Si un ID est introuvable, une erreur 400 est levée — les AGENTs ne peuvent pas créer de mots-clés.
      if (Array.isArray(mots_cles) && mots_cles.length > 0) {
        const instancesMotsCles = await MotCle.findAll({
          where: { id_mot_cle: mots_cles },
        });
        if (instancesMotsCles.length !== mots_cles.length) {
          const idsNonTrouves = mots_cles.filter(
            (id) =>
              !instancesMotsCles.some((m) => m.id_mot_cle === parseInt(id, 10)),
          );
          throw ApiError.badRequest(
            `Mots-clés introuvables : identifiant(s) inconnu(s) → ${idsNonTrouves.join(", ")}`,
          );
        }
        await nouvelleArchive.setMotsCles(instancesMotsCles, { transaction });
      }

      await transaction.commit();
      return this.getById(nouvelleArchive.id_archive);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Modification d'une archive existante (RG20).
   */
  async update(
    id,
    {
      titre,
      date_production,
      description,
      type_contenu,
      id_categorie,
      supports,
      mots_cles,
    },
  ) {
    const archive = await Archive.findByPk(id);
    if (!archive) {
      throw ApiError.notFound(`Archive avec l'identifiant ${id} introuvable`);
    }

    if (id_categorie && id_categorie !== archive.id_categorie) {
      const categorie = await Categorie.findByPk(id_categorie);
      if (!categorie) {
        throw ApiError.badRequest(
          `La catégorie avec l'identifiant ${id_categorie} n'existe pas`,
        );
      }
      if (!categorie.actif) {
        throw ApiError.badRequest(
          'Cette catégorie est désactivée et ne peut plus être attribuée à une archive.',
        );
      }
      archive.id_categorie = id_categorie;
    }

    if (titre) archive.titre = titre.trim();
    if (date_production !== undefined)
      archive.date_production = date_production || null;
    if (description !== undefined)
      archive.description = description ? description.trim() : null;
    if (type_contenu) archive.type_contenu = type_contenu.trim();

    const transaction = await sequelize.transaction();

    try {
      await archive.save({ transaction });

      // Mise à jour des associations de supports physiques si fournis
      if (Array.isArray(supports)) {
        await archive.setSupports(supports, { transaction });
      }

      // Mise à jour des mots-clés par leurs identifiants (RG12)
      if (Array.isArray(mots_cles)) {
        if (mots_cles.length > 0) {
          const instancesMotsCles = await MotCle.findAll({
            where: { id_mot_cle: mots_cles },
          });
          if (instancesMotsCles.length !== mots_cles.length) {
            const idsNonTrouves = mots_cles.filter(
              (id) =>
                !instancesMotsCles.some(
                  (m) => m.id_mot_cle === parseInt(id, 10),
                ),
            );
            throw ApiError.badRequest(
              `Mots-clés introuvables : identifiant(s) inconnu(s) → ${idsNonTrouves.join(", ")}`,
            );
          }
          await archive.setMotsCles(instancesMotsCles, { transaction });
        } else {
          // Tableau vide → dissociation de tous les mots-clés
          await archive.setMotsCles([], { transaction });
        }
      }

      await transaction.commit();
      return this.getById(id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Suppression logique d'une archive (soft delete, RG21).
   * Positionne deleted_at via Sequelize paranoid — aucune donnée n'est perdue (RG24).
   * Enregistre l'identifiant de l'utilisateur qui effectue la suppression (supprime_par).
   *
   * @param {number} id - Identifiant de l'archive
   * @param {number} idUtilisateur - Identifiant de l'utilisateur demandeur
   */
  async softDelete(id, idUtilisateur) {
    const archive = await Archive.findByPk(id);
    if (!archive) {
      throw ApiError.notFound(`Archive avec l'identifiant ${id} introuvable`);
    }

    const transaction = await sequelize.transaction();

    try {
      // Enregistrement de l'auteur de la suppression avant le soft delete
      archive.supprime_par = idUtilisateur;
      await archive.save({ transaction });

      // archive.destroy() avec paranoid:true positionne deleted_at au lieu de DELETE
      await archive.destroy({ transaction });

      await transaction.commit();
      return { id_archive: id, supprime_par: idUtilisateur };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Restaure une archive supprimée logiquement (RG22, ADMIN uniquement).
   * Remet deleted_at à NULL et efface supprime_par.
   *
   * @param {number} id - Identifiant de l'archive
   */
  async restore(id) {
    // paranoid: false → inclut les archives soft-deleted dans la recherche
    const archive = await Archive.findByPk(id, { paranoid: false });

    if (!archive) {
      throw ApiError.notFound(`Archive avec l'identifiant ${id} introuvable`);
    }

    if (!archive.deleted_at) {
      throw ApiError.badRequest(
        `L'archive #${id} n'est pas supprimée logiquement et ne peut pas être restaurée`,
      );
    }

    const transaction = await sequelize.transaction();

    try {
      // archive.restore() remet deleted_at à NULL
      await archive.restore({ transaction });

      // Réinitialisation de l'auteur de la suppression
      archive.supprime_par = null;
      await archive.save({ transaction });

      await transaction.commit();
      return this.getById(id);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  /**
   * Récupère la liste paginée de toutes les archives supprimées logiquement (RG21, RG22).
   * Réservé à l'ADMIN.
   */
  async getSupprimees({ page = 1, limit = 10 } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const offset = (pageNum - 1) * limitNum;

    const { count, rows } = await Archive.findAndCountAll({
      paranoid: false,
      where: {
        deleted_at: { [Op.ne]: null },
      },
      include: [
        {
          model: Categorie,
          as: "categorie",
          attributes: ["id_categorie", "nom"],
        },
        {
          model: Utilisateur,
          as: "enregistreePar",
          attributes: ["id_utilisateur", "nom", "prenom"],
        },
        {
          model: Utilisateur,
          as: "supprimePar",
          attributes: ["id_utilisateur", "nom", "prenom"],
        },
      ],
      limit: limitNum,
      offset,
      order: [["deleted_at", "DESC"]],
      distinct: true,
    });

    return {
      total: count,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(count / limitNum),
      archives: rows,
    };
  }

  /**
   * Récupère les détails d'une archive supprimée logiquement (RG21, RG22).
   * Réservé à l'ADMIN.
   *
   * @param {number} id - Identifiant de l'archive
   */
  async getSupprimeeById(id) {
    const archive = await Archive.findOne({
      paranoid: false,
      where: {
        id_archive: id,
        deleted_at: { [Op.ne]: null },
      },
      include: [
        {
          model: Categorie,
          as: "categorie",
          attributes: ["id_categorie", "nom", "description"],
        },
        {
          model: Utilisateur,
          as: "enregistreePar",
          attributes: ["id_utilisateur", "nom", "prenom", "login"],
        },
        {
          model: Utilisateur,
          as: "supprimePar",
          attributes: ["id_utilisateur", "nom", "prenom"],
        },
        {
          model: FichierNumerique,
          as: "fichiers",
          attributes: [
            "id_fichier",
            "nom_fichier",
            "extension",
            "mime_type",
            "taille",
            "date_importation",
          ],
        },
        {
          model: SupportPhysique,
          as: "supports",
          attributes: [
            "id_support",
            "type_support",
            "reference_support",
            "emplacement",
          ],
          through: { attributes: [] },
        },
        {
          model: MotCle,
          as: "motsCles",
          attributes: ["id_mot_cle", "libelle"],
          through: { attributes: [] },
        },
      ],
    });

    if (!archive) {
      throw ApiError.notFound(
        `Archive supprimée avec l'identifiant ${id} introuvable`,
      );
    }

    return archive;
  }

  /**
   * Associe un ou plusieurs supports physiques à une archive (RG09).
   */
  async addSupports(idArchive, idSupports) {
    const archive = await Archive.findByPk(idArchive);
    if (!archive) {
      throw ApiError.notFound(
        `Archive avec l'identifiant ${idArchive} introuvable`,
      );
    }

    const supportsIds = Array.isArray(idSupports) ? idSupports : [idSupports];

    // Vérifie que les supports existent
    const supportsExistants = await SupportPhysique.findAll({
      where: { id_support: supportsIds },
    });

    if (supportsExistants.length !== supportsIds.length) {
      throw ApiError.badRequest(
        "Un ou plusieurs supports spécifiés sont introuvables",
      );
    }

    await archive.addSupports(supportsExistants);
    return this.getSupports(idArchive);
  }

  /**
   * Récupère la liste des supports physiques d'une archive.
   */
  async getSupports(idArchive) {
    const archive = await Archive.findByPk(idArchive, {
      include: [
        {
          model: SupportPhysique,
          as: "supports",
          through: { attributes: [] },
        },
      ],
    });

    if (!archive) {
      throw ApiError.notFound(
        `Archive avec l'identifiant ${idArchive} introuvable`,
      );
    }

    return archive.supports;
  }

  /**
   * Dissocie un support physique d'une archive.
   */
  async removeSupport(idArchive, idSupport) {
    const association = await ArchiveSupport.findOne({
      where: {
        id_archive: idArchive,
        id_support: idSupport,
      },
    });

    if (!association) {
      throw ApiError.notFound(
        `L'archive #${idArchive} n'est pas associée au support #${idSupport}`,
      );
    }

    await association.destroy();
    return { id_archive: idArchive, id_support: idSupport };
  }
}

module.exports = new ArchiveService();
