"use strict";

/**
 * services/fichier.service.js
 *
 * Logique de gestion des fichiers numériques associés aux archives.
 * Les fichiers physiques sont conservés dans un répertoire dédié et leurs métadonnées en base.
 *
 * RÈGLES MÉTIER :
 * - RG08 : Une archive peut avoir plusieurs fichiers numériques.
 * - RG23 : La suppression définitive des fichiers numériques est réservée à l'ADMIN.
 * - RG24 : La suppression logique d'une archive ne supprime ni les fichiers ni les associations.
 * - RG26 : Toute opération protégée est vérifiée côté serveur.
 * - RG29 : Un fichier n'est supprimable définitivement que si son archive est supprimée
 *          logiquement et que l'opération est faite par l'ADMIN.
 */

const path = require("path");
const fs = require("fs");
const { FichierNumerique, Archive, sequelize } = require("../models");
const ApiError = require("../utils/ApiError");

class FichierService {
  /**
   * Enregistre un ou plusieurs fichiers uploadés pour une archive donnée.
   *
   * Si l'une des insertions en base échoue, la transaction est annulée
   * ET tous les fichiers déjà écrits sur le disque dans cette session sont supprimés.
   *
   * @param {number} idArchive
   * @param {Express.Multer.File[]} uploadedFiles
   */
  async addFilesToArchive(idArchive, uploadedFiles) {
    // Vérification préalable de l'archive (paranoid par défaut → archive active uniquement)
    const archive = await Archive.findByPk(idArchive);
    if (!archive) {
      // Nettoyage disque si l'archive n'existe pas
      this._nettoyerFichiersDisque(uploadedFiles);
      throw ApiError.notFound(
        `Archive avec l'identifiant ${idArchive} introuvable`,
      );
    }

    if (!uploadedFiles || uploadedFiles.length === 0) {
      throw ApiError.badRequest(
        "Aucun fichier n'a été fourni pour l'importation",
      );
    }

    const transaction = await sequelize.transaction();
    const fichiersEcrits = []; // Suivi pour nettoyage en cas d'erreur

    try {
      const createdRecords = [];

      for (const file of uploadedFiles) {
        fichiersEcrits.push(file.path); // Chemin absolu posé par Multer
        const ext = path
          .extname(file.originalname)
          .toLowerCase()
          .replace(".", "");

        const record = await FichierNumerique.create(
          {
            id_archive: idArchive,
            nom_fichier: file.originalname,
            extension: ext || null,
            mime_type: file.mimetype || null,
            taille: file.size,
            // Stockage du nom relatif uniquement (sécurité, RG26)
            chemin_stockage: file.filename,
            date_importation: new Date(),
          },
          { transaction },
        );

        createdRecords.push(record);
      }

      await transaction.commit();
      return createdRecords;
    } catch (error) {
      await transaction.rollback();
      // Nettoyage de tous les fichiers écrits sur le disque lors de cette session en cas d'erreur
      this._nettoyerFichiersDisque(uploadedFiles);
      throw error;
    }
  }

  /**
   * Supprime les fichiers physiques du disque (utilitaire interne).
   * Ne lève pas d'erreur si un fichier est déjà absent.
   */
  _nettoyerFichiersDisque(files) {
    if (!files || files.length === 0) return;
    files.forEach((f) => {
      const p = f.path || f;
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch (e) {
        console.error(
          `Nettoyage disque — impossible de supprimer ${p} : ${e.message}`,
        );
      }
    });
  }

  /**
   * Récupère tous les fichiers rattachés à une archive active.
   * Retourne 404 si l'archive est supprimée logiquement.
   */
  async getFilesByArchive(idArchive) {
    // paranoid par défaut → archive active uniquement
    const archive = await Archive.findByPk(idArchive);
    if (!archive) {
      throw ApiError.notFound(
        `Archive avec l'identifiant ${idArchive} introuvable`,
      );
    }

    return FichierNumerique.findAll({
      where: { id_archive: idArchive },
      attributes: [
        "id_fichier",
        "id_archive",
        "nom_fichier",
        "extension",
        "mime_type",
        "taille",
        "date_importation",
        "created_at",
      ],
      order: [["date_importation", "DESC"]],
    });
  }

  /**
   * Récupère les métadonnées d'un fichier.
   * Retourne 404 si l'archive parente est supprimée logiquement.
   * Ajoute le champ `disponible` (existence physique sur le disque).
   */
  async getFileById(idFichier) {
    const fichier = await FichierNumerique.findByPk(idFichier, {
      attributes: [
        "id_fichier",
        "id_archive",
        "nom_fichier",
        "extension",
        "mime_type",
        "taille",
        "date_importation",
        "created_at",
        "chemin_stockage",
      ],
      include: [
        {
          model: Archive,
          as: "archive",
          attributes: ["id_archive", "titre", "type_contenu"],
        },
      ],
    });

    if (!fichier) {
      throw ApiError.notFound(
        `Fichier avec l'identifiant ${idFichier} introuvable`,
      );
    }

    // Vérifier que l'archive parente n'est pas supprimée logiquement
    // La jointure Sequelize au-dessus utilise paranoid par défaut, donc archive sera null si soft-deleted
    if (!fichier.archive) {
      throw ApiError.notFound(
        `Le fichier #${idFichier} appartient à une archive supprimée logiquement. Accès non autorisé.`,
      );
    }

    // Indicateur de disponibilité physique sur le disque
    const defaultStorage =
      process.env.NODE_ENV === "test" ? "./storage_test" : "./storage";
    const storageDir = path.resolve(process.env.STORAGE_PATH || defaultStorage);
    const absolutePath = path.join(storageDir, fichier.chemin_stockage);
    const disponible = fs.existsSync(absolutePath);

    // On exclut chemin_stockage de la réponse JSON (sécurité) mais on expose `disponible`
    const result = fichier.toJSON();
    delete result.chemin_stockage;
    result.disponible = disponible;

    return result;
  }

  /**
   * Prépare le téléchargement sécurisé du fichier physique.
   *
   * Retourne 404 si l'archive parente est supprimée logiquement.
   * Message explicite si le fichier est absent du disque.
   */
  async getFilePathForDownload(idFichier) {
    const fichier = await FichierNumerique.findByPk(idFichier, {
      include: [
        {
          model: Archive,
          as: "archive",
          attributes: ["id_archive", "titre"],
          // paranoid par défaut → null si archive soft-deleted
        },
      ],
    });

    if (!fichier) {
      throw ApiError.notFound(
        `Fichier numérique #${idFichier} introuvable en base de données`,
      );
    }

    // Refuser l'accès si l'archive parente est supprimée logiquement
    if (!fichier.archive) {
      throw ApiError.notFound(
        `Le fichier #${idFichier} appartient à une archive supprimée logiquement. Téléchargement non autorisé.`,
      );
    }

    const defaultStorage =
      process.env.NODE_ENV === "test" ? "./storage_test" : "./storage";
    const storageDir = path.resolve(process.env.STORAGE_PATH || defaultStorage);
    const absolutePath = path.join(storageDir, fichier.chemin_stockage);

    // Message explicite avec le nom du fichier
    if (!fs.existsSync(absolutePath)) {
      throw ApiError.notFound(
        `Le fichier physique "${fichier.nom_fichier}" est introuvable sur le support de stockage du serveur. ` +
          `Il est possible qu'il ait été déplacé ou supprimé manuellement. Contactez l'administrateur.`,
      );
    }

    return {
      absolutePath,
      nomOriginal: fichier.nom_fichier,
      mimeType: fichier.mime_type,
    };
  }

  /**
   * Supprime définitivement un fichier numérique et son fichier physique.
   *
   * RG23 : Réservé à l'ADMIN (vérifié dans le routeur).
   * RG29 : Interdit si l'archive parente est encore active.
   * Ne pas échouer si le fichier physique est déjà absent du disque.
   */
  async deleteFile(idFichier) {
    const fichier = await FichierNumerique.findByPk(idFichier);
    if (!fichier) {
      throw ApiError.notFound(
        `Fichier avec l'identifiant ${idFichier} introuvable`,
      );
    }

    // RG29 : Vérification que l'archive parente est supprimée logiquement
    // paranoid: false → recherche aussi parmi les archives soft-deleted
    const archiveParente = await Archive.findByPk(fichier.id_archive, {
      paranoid: false,
    });

    if (archiveParente && archiveParente.deleted_at === null) {
      throw ApiError.conflict(
        `Impossible de supprimer définitivement le fichier "${fichier.nom_fichier}" : ` +
          `son archive parente (#${fichier.id_archive}) est encore active. ` +
          `Supprimez d'abord l'archive avant de pouvoir supprimer définitivement ses fichiers.`,
      );
    }

    const defaultStorage =
      process.env.NODE_ENV === "test" ? "./storage_test" : "./storage";
    const storageDir = path.resolve(process.env.STORAGE_PATH || defaultStorage);
    const absolutePath = path.join(storageDir, fichier.chemin_stockage);

    // Suppression physique si présent — ne pas échouer si déjà absent
    if (fs.existsSync(absolutePath)) {
      try {
        fs.unlinkSync(absolutePath);
      } catch (err) {
        // Loggé mais non bloquant : la ligne BDD sera quand même supprimée
        console.error(
          `Suppression physique partielle du fichier ${idFichier} : ${err.message}`,
        );
      }
    }

    // Suppression de la ligne en base dans tous les cas
    await fichier.destroy();
    return { id_fichier: idFichier, nom_fichier: fichier.nom_fichier };
  }
}

module.exports = new FichierService();
