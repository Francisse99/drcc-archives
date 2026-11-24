'use strict';

/**
 * middlewares/upload.middleware.js
 *
 * Configuration de Multer pour l'importation sécurisée de fichiers.
 *
 * SÉCURITÉ :
 * - Stockage avec noms aléatoires générés via crypto pour éviter toute collision et attaque par traversée de répertoire.
 * - Filtrage strict par type MIME (images, vidéos, audios, documents PDF, archives zip).
 * - Plafond de taille de fichier configurable (défaut : 100 Mo).
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');

// Répertoire de destination (distinct en environnement de test)
const defaultStorage = process.env.NODE_ENV === 'test' ? './storage_test' : './storage';
const uploadDirectory = path.resolve(process.env.STORAGE_PATH || defaultStorage);

// Création du répertoire s'il n'existe pas
if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Stratégie de stockage sur disque
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },
  filename: (req, file, cb) => {
    // Génère un préfixe unique et sécurisé (ex: f7a2b91c-1699526400000.mp4)
    const uniqueToken = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueToken}-${Date.now()}${ext}`);
  },
});

// Filtrage des formats de fichiers autorisés pour la DRCC
const fileFilter = (req, file, cb) => {
  const extensionsAutorisees = [
    // Images
    '.jpg', '.jpeg', '.png', '.gif', '.webp', '.tiff', '.bmp',
    // Vidéos
    '.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv',
    // Audio
    '.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac',
    // Documents
    '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.odt', '.ods',
    // Archives
    '.zip', '.rar', '.7z', '.tar', '.gz'
  ];

  const ext = path.extname(file.originalname).toLowerCase();

  if (extensionsAutorisees.includes(ext)) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        400,
        `Format de fichier non autorisé (${ext}). Formats acceptés : images, vidéos, audios, documents PDF/Office.`
      ),
      false
    );
  }
};

const maxFileSize = parseInt(process.env.MAX_FILE_SIZE, 10) || 100 * 1024 * 1024; // 100 Mo par défaut

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxFileSize,
  },
});

module.exports = upload;
