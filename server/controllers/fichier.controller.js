'use strict';

/**
 * controllers/fichier.controller.js
 */

const fichierService = require('../services/fichier.service');
const asyncHandler = require('../utils/asyncHandler');

class FichierController {
  uploadFiles = asyncHandler(async (req, res) => {
    // Multer peut fournir un tableau via req.files ou un fichier unique via req.file
    const uploadedFiles = req.files || (req.file ? [req.file] : []);
    const resultats = await fichierService.addFilesToArchive(req.params.id, uploadedFiles);

    res.status(201).json({
      success: true,
      message: `${resultats.length} fichier(s) importé(s) et associé(s) à l'archive avec succès`,
      data: { fichiers: resultats },
    });
  });

  getArchiveFiles = asyncHandler(async (req, res) => {
    const fichiers = await fichierService.getFilesByArchive(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Liste des fichiers de l\'archive récupérée avec succès',
      data: { fichiers },
    });
  });

  getById = asyncHandler(async (req, res) => {
    const fichier = await fichierService.getFileById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Métadonnées du fichier récupérées avec succès',
      data: { fichier },
    });
  });

  download = asyncHandler(async (req, res) => {
    const { absolutePath, nomOriginal } = await fichierService.getFilePathForDownload(req.params.id);

    // Déclenche le téléchargement du fichier avec son nom d'origine
    res.download(absolutePath, nomOriginal, (err) => {
      if (err && !res.headersSent) {
        res.status(500).json({
          success: false,
          message: 'Erreur lors du transfert du fichier',
        });
      }
    });
  });

  delete = asyncHandler(async (req, res) => {
    const resultat = await fichierService.deleteFile(req.params.id);

    res.status(200).json({
      success: true,
      message: `Fichier "${resultat.nom_fichier}" supprimé avec succès`,
      data: resultat,
    });
  });
}

module.exports = new FichierController();
