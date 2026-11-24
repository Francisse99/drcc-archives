'use strict';

/**
 * tests/auth-logic.test.js
 *
 * Vérifie le comportement des composants d'authentification de manière isolée.
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const generateToken = require('../utils/generateToken');
const { Utilisateur } = require('../models');
const authorize = require('../middlewares/role.middleware');

async function runAuthTests() {
  console.log('🧪 Début des tests du module d\'authentification...\n');

  // Test 1 : Hachage et comparaison bcrypt
  const plainPassword = 'MonMotDePasseSecret123!';
  const hash = await bcrypt.hash(plainPassword, 10);
  const isValid = await bcrypt.compare(plainPassword, hash);
  const isInvalid = await bcrypt.compare('MauvaisMotDePasse', hash);

  if (!isValid || isInvalid) {
    throw new Error('Échec du test de hachage bcrypt');
  }
  console.log('✅ 1. Hachage et comparaison bcrypt : SUCCÈS');

  // Test 2 : Génération et vérification JWT
  const payload = { id_utilisateur: 42, login: 'testeur', role: 'ADMIN' };
  const token = generateToken(payload);
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  if (decoded.id_utilisateur !== 42 || decoded.role !== 'ADMIN') {
    throw new Error('Échec du décodage du token JWT');
  }
  console.log('✅ 2. Génération et vérification du token JWT : SUCCÈS');

  // Test 3 : Exclusion systématique de mot_de_passe_hash
  const instance = Utilisateur.build({
    id_utilisateur: 1,
    nom: 'Rakoto',
    prenom: 'Jean',
    login: 'r.jean',
    mot_de_passe_hash: hash,
    id_role: 2,
    actif: true,
  });

  const jsonReponse = instance.toJSON();
  if ('mot_de_passe_hash' in jsonReponse) {
    throw new Error('FAILLE DE SÉCURITÉ : mot_de_passe_hash est présent dans toJSON() !');
  }
  console.log('✅ 3. Masquage strict du hash de mot de passe (toJSON) : SUCCÈS');

  // Test 4 : Contrôle du middleware RBAC (authorize)
  const middlewareAdmin = authorize('ADMIN');
  let nextAppele = false;
  let erreurRecue = null;

  // Cas autorisé
  middlewareAdmin(
    { user: { role: { nom: 'ADMIN' } } },
    {},
    (err) => {
      if (err) erreurRecue = err;
      else nextAppele = true;
    }
  );

  if (!nextAppele || erreurRecue) {
    throw new Error('Le rôle ADMIN aurait dû être autorisé');
  }

  // Cas refusé (agent sur route admin)
  nextAppele = false;
  erreurRecue = null;
  middlewareAdmin(
    { user: { role: { nom: 'AGENT' } } },
    {},
    (err) => {
      if (err) erreurRecue = err;
      else nextAppele = true;
    }
  );

  if (nextAppele || !erreurRecue || erreurRecue.statusCode !== 403) {
    throw new Error('Le rôle AGENT aurait dû être bloqué avec une erreur 403');
  }
  console.log('✅ 4. Contrôle d\'accès par rôle (RBAC) : SUCCÈS');

  console.log('\n🎉 Tous les tests unitaires du module d\'authentification sont passés avec succès !');
}

runAuthTests().catch((err) => {
  console.error('❌ Échec des tests :', err.message);
  process.exit(1);
});
