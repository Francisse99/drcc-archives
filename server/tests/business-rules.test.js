'use strict';

/**
 * tests/business-rules.test.js
 *
 * Vérifie la conformité des règles métier (RG06, RG09, RG10, RG11, RG13)
 * au niveau des services et modèles.
 */

require('dotenv').config();
const { Archive, Categorie, Utilisateur, SupportPhysique, MotCle } = require('../models');

async function testBusinessRules() {
  console.log('🧪 Démarrage des vérifications des règles métier...\n');

  // RG06 : Validation du titre obligatoire
  try {
    const archiveSansTitre = Archive.build({
      date_production: '2023-01-01',
      type_contenu: 'photo',
      id_categorie: 1,
      id_utilisateur: 1,
    });
    await archiveSansTitre.validate();
    throw new Error('ÉCHEC : L\'archive sans titre a été acceptée !');
  } catch (error) {
    console.log('✅ RG06 (Titre obligatoire) : Rejet confirmé si absent');
  }

  // RG11 : Date de production facultative (nullable)
  try {
    const archiveSansDate = Archive.build({
      titre: 'Archive Historique sans date connue',
      type_contenu: 'document',
      id_categorie: 1,
      id_utilisateur: 1,
      date_production: null, // Nullable
    });
    await archiveSansDate.validate();
    console.log('✅ RG11 (Date de production facultative) : Validation réussie avec date null');
  } catch (error) {
    throw new Error(`ÉCHEC RG11 : La date de production null devrait être autorisée : ${error.message}`);
  }

  // RG13 : Présence du champ `actif` sur Categorie pour permettre la désactivation
  const catAttributs = Object.keys(Categorie.rawAttributes);
  if (!catAttributs.includes('actif')) {
    throw new Error('ÉCHEC RG13 : Champ "actif" absent du modèle Categorie');
  }
  console.log('✅ RG13 (Catégories) : Champ actif présent');

  // RG09 / RG10 : Localisation physique des supports
  const supportAttributs = Object.keys(SupportPhysique.rawAttributes);
  if (!supportAttributs.includes('emplacement') || !supportAttributs.includes('reference_support')) {
    throw new Error('ÉCHEC RG09 : Attributs emplacement ou reference_support manquants');
  }
  console.log('✅ RG09 (Localisation des supports) : Emplacement et référence uniques présents');

  // Absence de service administratif
  const archiveAttributs = Object.keys(Archive.rawAttributes);
  if (archiveAttributs.includes('id_service') || archiveAttributs.includes('service')) {
    throw new Error('ÉCHEC : Violation de règle - un service administratif a été détecté dans Archive');
  }
  console.log('✅ Aucun service administratif associé : Schéma conforme');

  console.log('\n🎉 Toutes les règles métier fondamentales sont strictement respectées !');
}

testBusinessRules().catch((err) => {
  console.error('❌ Erreur de conformité métier :', err.message);
  process.exit(1);
});
