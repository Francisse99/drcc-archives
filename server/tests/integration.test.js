'use strict';

/**
 * tests/integration.test.js
 *
 * Suite complète de tests d'intégration de bout en bout (End-to-End HTTP).
 * Couvre l'ensemble des exigences de la Phase 7 — V2 (permissions individuelles + soft delete).
 *
 * FONCTIONNEMENT :
 * - Démarre l'application Express sur un port dynamique sans conflit.
 * - Effectue de véritables requêtes HTTP via l'API standard fetch.
 * - Teste le cycle de vie complet de toutes les ressources et les règles métier.
 * - Nettoie proprement toutes les données créées pendant le test.
 */

require('dotenv').config();

// ─── GARDE-FOU ENVIRONNEMENT & BASE DE DONNÉES DE TEST ────────────────────────
const env = process.env.NODE_ENV;
const dbConfig = require('../config/config')[env] || {};
const dbName = dbConfig.database || process.env.DB_NAME_TEST;

if (env !== 'test' || !dbName || !dbName.endsWith('_test')) {
  console.error('\n🛑 ERREUR DE SÉCURITÉ : La suite de tests d\'intégration doit être exécutée avec NODE_ENV=test et une base de données se terminant par "_test".');
  console.error(`   NODE_ENV actuel : "${env}"`);
  console.error(`   Base ciblée     : "${dbName}"`);
  console.error('   Les tests ne doivent JAMAIS s\'exécuter sur la base de développement.\n');
  process.exit(1);
}

// Configuration du stockage de test distinct
process.env.STORAGE_PATH = process.env.STORAGE_PATH_TEST || './storage_test';

// Options d'affichage pour la suite de tests
const isQuiet = process.env.TEST_QUIET === '1';
const isSummaryOnly = process.env.TEST_SUMMARY_ONLY === '1';

// Masquer les messages d'erreur attendus [Erreur 4xx] en mode TEST_QUIET ou TEST_SUMMARY_ONLY
if (isQuiet || isSummaryOnly) {
  const origConsoleError = console.error;
  console.error = (...args) => {
    const msg = args.map((a) => (typeof a === 'string' ? a : (a?.message || ''))).join(' ');
    if (msg.includes('[Erreur 4')) {
      return;
    }
    origConsoleError(...args);
  };
}

const http = require('http');
const path = require('path');
const fs = require('fs');
const app = require('../app');
const {
  Utilisateur,
  Role,
  Categorie,
  SupportPhysique,
  MotCle,
  Archive,
  FichierNumerique,
  ArchiveSupport,
  ArchiveMotCle,
  Permission,
  UtilisateurPermission,
  sequelize,
} = require('../models');

// Utilitaires de test
let server;
let baseUrl;
let tokenAdmin;
let tokenAgent;
let idUtilisateurAgent;
let idCategorieTest;
let idSupportTest;
let idArchiveTest;
let idFichierTest;
let idMotCle1;
let idMotCle2;

// Suffixe unique généré pour ce run de test (garantit l'isolation)
const RUN_ID = Date.now();
const LIBELLE_MOT1 = `patrimoine-${RUN_ID}`;
const LIBELLE_MOT2 = `fianar-${RUN_ID}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Initialise l'environnement de test au début de la suite :
 * 1. Vide le répertoire de stockage de test.
 * 2. Crée ou réinitialise le compte administrateur de test.
 */
async function setupTestEnv() {
  const storageDir = path.resolve(process.env.STORAGE_PATH || './storage_test');
  if (fs.existsSync(storageDir)) {
    const files = fs.readdirSync(storageDir);
    for (const file of files) {
      try {
        fs.unlinkSync(path.join(storageDir, file));
      } catch (err) {}
    }
  } else {
    fs.mkdirSync(storageDir, { recursive: true });
  }

  const bcrypt = require('bcryptjs');
  const adminHash = await bcrypt.hash('AdminTest2026!', 10);
  let admin = await Utilisateur.findOne({ where: { id_role: 1, login: 'admin.drcc' } });
  if (!admin) {
    admin = await Utilisateur.create({
      nom: 'Administrateur',
      prenom: 'Test',
      email: 'admin.test@communication.gov.mg',
      login: 'admin.drcc',
      mot_de_passe_hash: adminHash,
      id_role: 1,
      actif: true,
    });
  } else {
    admin.actif = true;
    admin.id_role = 1;
    admin.mot_de_passe_hash = adminHash;
    await admin.save();
  }
}

async function startTestServer() {
  return new Promise((resolve) => {
    // Port 0 permet au système d'attribuer automatiquement un port libre
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      if (!isQuiet && !isSummaryOnly) {
        console.log(`🌐 Serveur de test démarré sur ${baseUrl}\n`);
      }
      resolve();
    });
  });
}

async function closeTestServer() {
  return new Promise((resolve) => {
    if (server) {
      server.close(() => {
        if (!isQuiet && !isSummaryOnly) {
          console.log('🛑 Serveur de test arrêté.');
        }
        resolve();
      });
    } else {
      resolve();
    }
  });
}

// Fonction utilitaire pour envoyer des requêtes JSON
async function apiRequest(endpoint, { method = 'GET', body = null, token = null, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (token) {
    reqHeaders['Authorization'] = `Bearer ${token}`;
  }
  if (body && !(body instanceof FormData)) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  const options = {
    method,
    headers: reqHeaders,
  };

  if (body) {
    options.body = body instanceof FormData ? body : JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${endpoint}`, options);
  let data;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  return { status: response.status, data, headers: response.headers };
}

// Nettoyage final des données de test (respect strict de l'ordre des FK)
async function cleanupTestData() {
  if (!isQuiet && !isSummaryOnly) {
    console.log(`\n🧹 Nettoyage des données de test (RUN_ID: ${RUN_ID})...`);
  }
  try {
    const { Op } = require('sequelize');

    // Identifier toutes les archives créées lors de ce run (actives ou soft-deleted)
    const testArchives = await Archive.findAll({
      paranoid: false,
      where: {
        [Op.or]: [
          { titre: { [Op.like]: `%${RUN_ID}%` } },
          ...(idArchiveTest ? [{ id_archive: idArchiveTest }] : []),
        ],
      },
    });
    const archiveIds = testArchives.map((a) => a.id_archive);

    if (archiveIds.length > 0) {
      // 1. archive_mots_cles
      await ArchiveMotCle.destroy({ where: { id_archive: archiveIds } });

      // 2. archive_supports
      await ArchiveSupport.destroy({ where: { id_archive: archiveIds } });

      // 3. fichiers_numeriques et leurs fichiers sur disque
      const storageDir = path.resolve(process.env.STORAGE_PATH || './storage_test');
      const fichiers = await FichierNumerique.findAll({
        where: { id_archive: archiveIds },
      });
      for (const f of fichiers) {
        if (f.chemin_stockage) {
          const filePath = path.join(storageDir, f.chemin_stockage);
          if (fs.existsSync(filePath)) {
            try {
              fs.unlinkSync(filePath);
            } catch (e) {}
          }
        }
      }
      await FichierNumerique.destroy({ where: { id_archive: archiveIds } });

      // 4. archives (avec force: true et paranoid: false, y compris supprimées logiquement)
      await Archive.destroy({
        where: { id_archive: archiveIds },
        force: true,
        paranoid: false,
      });
    }

    // 5. utilisateur_permissions (utilisateurs de test marqués par RUN_ID)
    const testUsers = await Utilisateur.findAll({
      where: {
        [Op.or]: [
          { login: { [Op.like]: `%${RUN_ID}%` } },
          ...(idUtilisateurAgent ? [{ id_utilisateur: idUtilisateurAgent }] : []),
        ],
      },
    });
    const userIds = testUsers.map((u) => u.id_utilisateur);

    if (userIds.length > 0) {
      const { UtilisateurPermission } = require('../models');
      await UtilisateurPermission.destroy({ where: { id_utilisateur: userIds } });
    }

    // 6. mots_cles (marqués par RUN_ID)
    await MotCle.destroy({
      where: {
        [Op.or]: [
          { libelle: { [Op.like]: `%${RUN_ID}%` } },
          { id_mot_cle: [idMotCle1, idMotCle2].filter(Boolean) },
        ],
      },
    });

    // 7. supports_physiques (marqués par RUN_ID)
    await SupportPhysique.destroy({
      where: {
        [Op.or]: [
          { reference_support: { [Op.like]: `%${RUN_ID}%` } },
          ...(idSupportTest ? [{ id_support: idSupportTest }] : []),
        ],
      },
    });

    // 8. categories (marquées par RUN_ID)
    await Categorie.destroy({
      where: {
        [Op.or]: [
          { nom: { [Op.like]: `%${RUN_ID}%` } },
          ...(idCategorieTest ? [{ id_categorie: idCategorieTest }] : []),
        ],
      },
    });

    // 9. utilisateurs de test (marqués par RUN_ID, ne jamais supprimer l'admin principal)
    if (userIds.length > 0) {
      await Utilisateur.destroy({
        where: {
          id_utilisateur: userIds,
          login: { [Op.ne]: 'admin.drcc' },
        },
      });
    }

    if (!isQuiet && !isSummaryOnly) {
      console.log('✅ Nettoyage terminé.');
    }
  } catch (err) {
    console.error('Erreur lors du nettoyage :', err.message);
  }
}

/**
 * Affiche le tableau de synthèse aligné des sections de tests exécutées.
 */
function printSummaryTable(sections, totalTests, passedTests, failedTests) {
  const headerSection = 'Section';
  const headerTests = 'Tests';
  const headerPassed = 'Réussis';
  const headerFailed = 'Échecs';

  let maxSectionLen = Math.max(
    headerSection.length,
    'TOTAL'.length,
    ...sections.map((s) => s.name.length)
  );

  const colSec = maxSectionLen + 2;
  const colTests = Math.max(headerTests.length, String(totalTests).length) + 2;
  const colPassed = Math.max(headerPassed.length, String(passedTests).length) + 2;
  const colFailed = Math.max(headerFailed.length, String(failedTests).length) + 2;

  const topBorder = `┌${'─'.repeat(colSec)}┬${'─'.repeat(colTests)}┬${'─'.repeat(colPassed)}┬${'─'.repeat(colFailed)}┐`;
  const midBorder = `├${'─'.repeat(colSec)}┼${'─'.repeat(colTests)}┼${'─'.repeat(colPassed)}┼${'─'.repeat(colFailed)}┤`;
  const botBorder = `└${'─'.repeat(colSec)}┴${'─'.repeat(colTests)}┴${'─'.repeat(colPassed)}┴${'─'.repeat(colFailed)}┘`;

  const formatRow = (sec, tests, passed, failed) => {
    const s = ` ${sec}`.padEnd(colSec);
    const t = `${tests} `.padStart(colTests);
    const p = `${passed} `.padStart(colPassed);
    const f = `${failed} `.padStart(colFailed);
    return `│${s}│${t}│${p}│${f}│`;
  };

  console.log('\n📊 TABLEAU DE SYNTHÈSE DES TESTS');
  console.log(topBorder);
  console.log(formatRow(headerSection, headerTests, headerPassed, headerFailed));
  console.log(midBorder);

  for (const s of sections) {
    console.log(formatRow(s.name, s.total, s.passed, s.failed));
  }

  console.log(midBorder);
  console.log(formatRow('TOTAL', totalTests, passedTests, failedTests));
  console.log(botBorder);
}

async function runTests() {
  if (!isQuiet && !isSummaryOnly) {
    console.log('════════════════════════════════════════════════════════');
    console.log(`🧪 BANC D'ESSAI D'INTÉGRATION BACKEND — DRCC ARCHIVES V2 (RUN_ID: ${RUN_ID})`);
    console.log('════════════════════════════════════════════════════════\n');
  }

  await setupTestEnv();
  await startTestServer();

  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;
  let testFailed = false;
  let executionError = null;

  const sections = [];
  let currentSection = null;

  function startSection(name) {
    currentSection = {
      name,
      total: 0,
      passed: 0,
      failed: 0,
    };
    sections.push(currentSection);
    if (!isSummaryOnly) {
      console.log(`\n📌 ${name}`);
    }
  }

  function assert(condition, testName) {
    totalTests++;
    if (currentSection) {
      currentSection.total++;
    }
    if (condition) {
      passedTests++;
      if (currentSection) {
        currentSection.passed++;
      }
      if (!isSummaryOnly) {
        console.log(`  ✅ [PASS] ${testName}`);
      }
    } else {
      failedTests++;
      if (currentSection) {
        currentSection.failed++;
      }
      testFailed = true;
      console.error(`  ❌ [FAIL] ${testName}`);
      throw new Error(`Test échoué : ${testName}`);
    }
  }

  try {
    // ─── SECTION 1 : AUTHENTIFICATION & SÉCURITÉ ────────────────────────────
    startSection('1. TESTS AUTHENTIFICATION & SÉCURITÉ JWT');

    // 1.1 Connexion avec mauvais mot de passe
    const resBadPass = await apiRequest('/auth/login', {
      method: 'POST',
      body: { login: 'admin.drcc', mot_de_passe: 'MauvaisMotDePasse!' },
    });
    assert(resBadPass.status === 401, 'Rejet d\'identifiants erronés (HTTP 401)');

    // 1.2 Récupération d'un admin existant pour le test
    const adminUser = await Utilisateur.findOne({
      where: { id_role: 1, actif: true },
    });

    if (!adminUser) {
      throw new Error('Aucun compte ADMIN trouvé en base pour les tests d\'intégration');
    }

    // On génère un token direct pour l'admin de test pour garantir l'indépendance du mot de passe
    const generateToken = require('../utils/generateToken');
    tokenAdmin = generateToken({
      id_utilisateur: adminUser.id_utilisateur,
      login: adminUser.login,
      role: 'ADMIN',
    });
    assert(Boolean(tokenAdmin), 'Génération token administrateur');

    // 1.3 Test /auth/me avec token admin
    const resMe = await apiRequest('/auth/me', { token: tokenAdmin });
    assert(resMe.status === 200, 'Accès à /auth/me avec JWT (HTTP 200)');
    assert(resMe.data.data.utilisateur.login === adminUser.login, 'Profil connecté correspond au token');
    assert(!('mot_de_passe_hash' in resMe.data.data.utilisateur), 'mot_de_passe_hash exclu de la réponse (Sécurité)');

    // 1.4 Test accès sans token (Rejet 401)
    const resNoAuth = await apiRequest('/archives');
    assert(resNoAuth.status === 401, 'Rejet d\'accès sans token Authorization (HTTP 401)');

    // 1.5 Test accès avec faux token
    const resFakeAuth = await apiRequest('/archives', { token: 'token_falsifie_invalide' });
    assert(resFakeAuth.status === 401, 'Rejet d\'accès avec token falsifié (HTTP 401)');

    // ─── SECTION 2 : GESTION DES UTILISATEURS & RBAC ────────────────────────
    startSection('2. TESTS UTILISATEURS & CONTRÔLE D\'ACCÈS PAR RÔLE (RBAC)');

    // 2.1 Création d'un utilisateur AGENT par l'ADMIN
    const agentLogin = `agent.test.${RUN_ID}`;
    const resCreateAgent = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Rasoa',
        prenom: 'Marie',
        email: `${agentLogin}@communication.gov.mg`,
        login: agentLogin,
        mot_de_passe: 'AgentSecurise2026!',
        id_role: 2, // AGENT
        actif: true,
      },
    });
    assert(resCreateAgent.status === 201, 'Création d\'un AGENT par l\'ADMIN (HTTP 201)');
    idUtilisateurAgent = resCreateAgent.data.data.utilisateur.id_utilisateur;

    // 2.2 Connexion de l'AGENT créé
    const resLoginAgent = await apiRequest('/auth/login', {
      method: 'POST',
      body: { login: agentLogin, mot_de_passe: 'AgentSecurise2026!' },
    });
    assert(resLoginAgent.status === 200, 'Connexion réussie de l\'AGENT créé (HTTP 200)');
    tokenAgent = resLoginAgent.data.data.token;
    assert(Boolean(tokenAgent), 'Token JWT AGENT obtenu');

    // 2.3 RÈGLE CRITIQUE : L'AGENT tente d'accéder à /utilisateurs (Rejet 403)
    const resAgentUsers = await apiRequest('/utilisateurs', { token: tokenAgent });
    assert(resAgentUsers.status === 403, 'Blocage de l\'AGENT sur route réservée ADMIN (HTTP 403)');

    // 2.4 RÈGLE DE SÉCURITÉ : L'ADMIN ne peut pas désactiver son propre compte
    const resSelfDisable = await apiRequest(`/utilisateurs/${adminUser.id_utilisateur}/actif`, {
      method: 'PATCH',
      token: tokenAdmin,
      body: { actif: false },
    });
    assert(resSelfDisable.status === 400, 'Blocage auto-désactivation du compte administrateur (HTTP 400)');

    // 2.5 RÈGLE DE SÉCURITÉ : L'ADMIN ne peut pas modifier son propre rôle
    const resSelfRole = await apiRequest(`/utilisateurs/${adminUser.id_utilisateur}`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { id_role: 2 },
    });
    assert(resSelfRole.status === 400, 'Blocage auto-rétrogradation de rôle administrateur (HTTP 400)');

    // 2.6 Création d'un utilisateur sans prénom (HTTP 201)
    const userNoPrenomLogin = `user.noprenom.${RUN_ID}`;
    const resCreateNoPrenom = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Andria',
        login: userNoPrenomLogin,
        mot_de_passe: 'MotDePasse123!',
        id_role: 2,
      },
    });
    assert(resCreateNoPrenom.status === 201, 'Création d\'un utilisateur sans prénom (HTTP 201)');
    assert(resCreateNoPrenom.data.data.utilisateur.prenom === null, 'Le prénom enregistré est bien null');

    // 2.7 Création de deux utilisateurs sans email (pas de conflit, HTTP 201 pour les deux)
    const userNoEmail1 = `user.noemail1.${RUN_ID}`;
    const userNoEmail2 = `user.noemail2.${RUN_ID}`;
    const resNoEmail1 = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Rabe',
        prenom: 'Soa',
        login: userNoEmail1,
        mot_de_passe: 'MotDePasse123!',
        id_role: 2,
        email: '',
      },
    });
    assert(resNoEmail1.status === 201, 'Création premier utilisateur sans email (HTTP 201)');
    assert(resNoEmail1.data.data.utilisateur.email === null, 'L\'email est bien null');

    const resNoEmail2 = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Ranaivo',
        login: userNoEmail2,
        mot_de_passe: 'MotDePasse123!',
        id_role: 2,
      },
    });
    assert(resNoEmail2.status === 201, 'Création deuxième utilisateur sans email sans conflit (HTTP 201)');
    assert(resNoEmail2.data.data.utilisateur.email === null, 'L\'email est bien null');

    // 2.8 Doublon d'email renseigné (Rejet HTTP 409)
    const userDupEmailLogin = `user.dupemail.${RUN_ID}`;
    const resDupEmail = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Doublon',
        login: userDupEmailLogin,
        mot_de_passe: 'MotDePasse123!',
        id_role: 2,
        email: `${agentLogin}@communication.gov.mg`,
      },
    });
    assert(resDupEmail.status === 409, 'Rejet en cas de doublon d\'email renseigné (HTTP 409)');

    // ─── SECTION 2-BIS : PERMISSIONS INDIVIDUELLES V2 ────────────────────────
    startSection('2-BIS. TESTS PERMISSIONS INDIVIDUELLES (V2 — RG16, RG17, RG18, RG19, RG28, RG31)');

    // 2-BIS.1 : L'AGENT sans permissions ne peut pas consulter les archives (HTTP 403)
    const resAgentNoRead = await apiRequest('/archives', { token: tokenAgent });
    assert(resAgentNoRead.status === 403, 'AGENT sans permission archive.read bloqué sur GET /archives (HTTP 403)');

    // 2-BIS.2 : Lecture du référentiel de permissions (ADMIN)
    const resPermissions = await apiRequest('/permissions', { token: tokenAdmin });
    assert(resPermissions.status === 200, 'Consultation du référentiel de permissions par l\'ADMIN (HTTP 200)');
    assert(resPermissions.data.data.permissions.length === 4, 'Le référentiel contient bien 4 permissions');
    const permsList = resPermissions.data.data.permissions;
    const descMap = Object.fromEntries(permsList.map((p) => [p.code, p.description]));
    assert(
      descMap['archive.read'] === 'Permet de consulter, rechercher et télécharger les archives et leurs fichiers numériques.',
      'archive.read description conforme'
    );
    assert(
      descMap['archive.create'] === "Permet d'enregistrer une nouvelle archive et d'importer des fichiers numériques.",
      'archive.create description conforme'
    );
    assert(
      descMap['archive.update'] === 'Permet de modifier une archive existante et de gérer ses supports physiques.',
      'archive.update description conforme'
    );
    assert(
      descMap['archive.delete'] === "Permet de supprimer une archive. Elle reste récupérable par l'administrateur.",
      'archive.delete description conforme sans jargon'
    );
    for (const perm of permsList) {
      assert(
        !/RG\d+/i.test(perm.description),
        `La description de la permission ${perm.code} ne contient pas de référence RGxx`
      );
      assert(
        !/soft[- ]?delete/i.test(perm.description),
        `La description de la permission ${perm.code} ne contient pas de terme technique soft delete`
      );
    }

    // 2-BIS.3 : Refus d'attribuer archive.create sans archive.read (RG19)
    const resPermRG19 = await apiRequest(`/utilisateurs/${idUtilisateurAgent}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { permissions: ['archive.create'] }, // read manquant → RG19
    });
    assert(resPermRG19.status === 400, 'Refus attribution archive.create sans archive.read (HTTP 400 — RG19)');

    // 2-BIS.4 : Refus d'attribuer des permissions à un ADMIN (RG31)
    const resPermRG24 = await apiRequest(`/utilisateurs/${adminUser.id_utilisateur}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { permissions: ['archive.read'] },
    });
    assert(resPermRG24.status === 400, 'Refus attribution permissions à un ADMIN (HTTP 400 — RG31)');

    // 2-BIS.5 : Attribution valide des 4 permissions à l'AGENT
    const resGivePerms = await apiRequest(`/utilisateurs/${idUtilisateurAgent}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { permissions: ['archive.read', 'archive.create', 'archive.update', 'archive.delete'] },
    });
    assert(resGivePerms.status === 200, 'Attribution de 4 permissions à l\'AGENT (HTTP 200)');
    const agentPermsData = resGivePerms.data.data.utilisateur;
    assert(agentPermsData.permissions.length === 4, 'L\'AGENT possède bien 4 permissions après attribution');

    // Regénérer le token agent pour inclure les nouvelles permissions dans les requêtes suivantes
    const resLoginAgent2 = await apiRequest('/auth/login', {
      method: 'POST',
      body: { login: agentLogin, mot_de_passe: 'AgentSecurise2026!' },
    });
    tokenAgent = resLoginAgent2.data.data.token;

    // 2-BIS.6 : L'AGENT avec archive.read peut maintenant consulter les archives (HTTP 200)
    const resAgentWithRead = await apiRequest('/archives', { token: tokenAgent });
    assert(resAgentWithRead.status === 200, 'AGENT avec archive.read accède à GET /archives (HTTP 200)');

    // ─── SECTION 3 : CATÉGORIES (CRUD & RG13) ────────────────────────────────
    startSection('3. TESTS CATÉGORIES (CRUD & RÈGLE RG13)');

    const nomCatTest = `Catégorie Test ${RUN_ID}`;
    const resCreateCat = await apiRequest('/categories', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: nomCatTest,
        description: 'Catégorie dédiée aux tests d\'intégration',
      },
    });
    assert(resCreateCat.status === 201, 'Création d\'une catégorie (HTTP 201)');
    idCategorieTest = resCreateCat.data.data.categorie.id_categorie;

    // Test détection doublon de catégorie
    const resDoublonCat = await apiRequest('/categories', {
      method: 'POST',
      token: tokenAdmin,
      body: { nom: nomCatTest },
    });
    assert(resDoublonCat.status === 409, 'Rejet doublon de catégorie (HTTP 409 Conflit)');

    // Liste des catégories accessible à l'AGENT
    const resListCat = await apiRequest('/categories', { token: tokenAgent });
    assert(resListCat.status === 200, 'Consultation des catégories par l\'AGENT (HTTP 200)');

    // ─── SECTION 3-BIS : CATÉGORIES DÉSACTIVÉES ──────────────────────────────
    startSection('3-BIS. TESTS CATÉGORIES DÉSACTIVÉES');

    // 3-BIS.1 : Créer une catégorie active → créer une archive avec → 201
    const nomCatBis = `CatBisActive-${RUN_ID}`;
    const resCatBisCreate = await apiRequest('/categories', {
      method: 'POST',
      token: tokenAdmin,
      body: { nom: nomCatBis, description: 'Pour test 3-BIS' },
    });
    assert(resCatBisCreate.status === 201, '3-BIS.1 Création catégorie active (HTTP 201)');
    const idCatBis = resCatBisCreate.data.data.categorie.id_categorie;

    const resArchiveCatActive = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `ArchiveCatBisActive-${RUN_ID}`,
        type_contenu: 'document',
        id_categorie: idCatBis,
      },
    });
    assert(resArchiveCatActive.status === 201, '3-BIS.1 Archive avec catégorie active (HTTP 201)');
    const idArchiveCatBis = resArchiveCatActive.data.data.archive.id_archive;

    // 3-BIS.2 : Désactiver la catégorie → créer une archive avec → 400
    const resToggleOff = await apiRequest(`/categories/${idCatBis}/actif`, {
      method: 'PATCH',
      token: tokenAdmin,
      body: { actif: false },
    });
    assert(resToggleOff.status === 200, '3-BIS.2 Désactivation catégorie (HTTP 200)');

    const resArchiveCatDesactivee = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `ArchiveCatBisDesactivee-${RUN_ID}`,
        type_contenu: 'document',
        id_categorie: idCatBis,
      },
    });
    assert(
      resArchiveCatDesactivee.status === 400,
      '3-BIS.2 Rejet création archive avec catégorie désactivée (HTTP 400)',
    );
    assert(
      resArchiveCatDesactivee.data?.message?.includes('désactivée'),
      '3-BIS.2 Message d\'erreur mentionne "désactivée"',
    );

    // 3-BIS.3 : Modifier l'archive existante SANS changer de catégorie → 200
    const resUpdateKeepCat = await apiRequest(`/archives/${idArchiveCatBis}`, {
      method: 'PUT',
      token: tokenAdmin,
      body: {
        titre: `ArchiveCatBisActive-Updated-${RUN_ID}`,
        id_categorie: idCatBis,
      },
    });
    assert(
      resUpdateKeepCat.status === 200,
      '3-BIS.3 Modification archive gardant sa catégorie désactivée (HTTP 200)',
    );

    // 3-BIS.4 : Modifier l'archive en changeant VERS la catégorie désactivée → 400
    // Créer une autre catégorie active pour l'archive intermédiaire
    const nomCatTierce = `CatBisTierce-${RUN_ID}`;
    const resCatTierce = await apiRequest('/categories', {
      method: 'POST',
      token: tokenAdmin,
      body: { nom: nomCatTierce },
    });
    assert(resCatTierce.status === 201, '3-BIS.4 Création catégorie tierce active (HTTP 201)');
    const idCatTierce = resCatTierce.data.data.categorie.id_categorie;

    // Déplacer l'archive vers catégorie tierce (active) → 200
    const resMoveToTierce = await apiRequest(`/archives/${idArchiveCatBis}`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { id_categorie: idCatTierce },
    });
    assert(resMoveToTierce.status === 200, '3-BIS.4 Déplacement vers catégorie active (HTTP 200)');

    // Essayer de déplacer vers catégorie désactivée → 400
    const resMoveToDesactivee = await apiRequest(`/archives/${idArchiveCatBis}`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { id_categorie: idCatBis },
    });
    assert(
      resMoveToDesactivee.status === 400,
      '3-BIS.4 Rejet déplacement vers catégorie désactivée (HTTP 400)',
    );

    // 3-BIS.5 : GET /categories?actif=true → catégorie désactivée absente
    const resActiveOnly = await apiRequest('/categories?actif=true', { token: tokenAdmin });
    assert(resActiveOnly.status === 200, '3-BIS.5 GET /categories?actif=true (HTTP 200)');
    const activeCatIds = (resActiveOnly.data.data?.categories || []).map((c) => c.id_categorie);
    assert(!activeCatIds.includes(idCatBis), '3-BIS.5 Catégorie désactivée absente de actif=true');

    // 3-BIS.6 : GET /categories?actif=false → catégorie désactivée présente, active absente
    const resInactiveOnly = await apiRequest('/categories?actif=false', { token: tokenAdmin });
    assert(resInactiveOnly.status === 200, '3-BIS.6 GET /categories?actif=false (HTTP 200)');
    const inactiveCatIds = (resInactiveOnly.data.data?.categories || []).map((c) => c.id_categorie);
    assert(inactiveCatIds.includes(idCatBis), '3-BIS.6 Catégorie désactivée présente dans actif=false');
    assert(!inactiveCatIds.includes(idCategorieTest), '3-BIS.6 Catégorie active absente de actif=false');

    // 3-BIS.7 : GET /categories (sans paramètre) → les deux présentes
    const resAllCats = await apiRequest('/categories', { token: tokenAdmin });
    assert(resAllCats.status === 200, '3-BIS.7 GET /categories sans paramètre (HTTP 200)');
    const allCatIds = (resAllCats.data.data?.categories || []).map((c) => c.id_categorie);
    assert(allCatIds.includes(idCatBis), '3-BIS.7 Catégorie désactivée présente sans filtre');
    assert(allCatIds.includes(idCategorieTest), '3-BIS.7 Catégorie active présente sans filtre');

    // 3-BIS.8 : GET /categories?actif=invalide → 400
    const resInvalidParam = await apiRequest('/categories?actif=invalide', { token: tokenAdmin });
    assert(resInvalidParam.status === 400, '3-BIS.8 Paramètre actif invalide rejeté (HTTP 400)');

    // 3-BIS.9 : Réactiver la catégorie → créer une archive → 201
    const resToggleOn = await apiRequest(`/categories/${idCatBis}/actif`, {
      method: 'PATCH',
      token: tokenAdmin,
      body: { actif: true },
    });
    assert(resToggleOn.status === 200, '3-BIS.9 Réactivation catégorie (HTTP 200)');

    const resArchiveAfterReactivation = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `ArchiveCatBisReactivee-${RUN_ID}`,
        type_contenu: 'document',
        id_categorie: idCatBis,
      },
    });
    assert(
      resArchiveAfterReactivation.status === 201,
      '3-BIS.9 Archive créée après réactivation catégorie (HTTP 201)',
    );

    // ─── SECTION 4 : SUPPORTS PHYSIQUES (CRUD & RG26) ────────────────────────
    startSection('4. TESTS SUPPORTS PHYSIQUES (CRUD & RG26)');

    const refSupport = `HDD-TEST-${RUN_ID}`;
    // POST /supports est réservé à l'ADMIN (RG26)
    const resCreateSupportAdmin = await apiRequest('/supports', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        type_support: 'Disque dur externe',
        reference_support: refSupport,
        capacite: '2 To',
        emplacement: 'Armoire Archives A, Rayon 3',
      },
    });
    assert(resCreateSupportAdmin.status === 201, 'Création d\'un support physique par l\'ADMIN (HTTP 201)');
    idSupportTest = resCreateSupportAdmin.data.data.support.id_support;

    // Un AGENT ne peut pas créer de support physique (RG26)
    const resAgentCreateSupport = await apiRequest('/supports', {
      method: 'POST',
      token: tokenAgent,
      body: {
        type_support: 'CD',
        reference_support: `HDD-AGENT-${RUN_ID}`,
        emplacement: 'Bureautique',
      },
    });
    assert(resAgentCreateSupport.status === 403, 'Blocage de l\'AGENT sur route réservée ADMIN (HTTP 403 — RG26)');

    // Test doublon de référence support (ADMIN)
    const resDoublonSupport = await apiRequest('/supports', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        type_support: 'CD',
        reference_support: refSupport,
        emplacement: 'Bureautique',
      },
    });
    assert(resDoublonSupport.status === 409, 'Rejet référence support physique dupliquée (HTTP 409)');

    // ─── SECTION 5 : MOTS-CLÉS ───────────────────────────────────────────────
    startSection('5. TESTS MOTS-CLÉS');

    // V2 : POST /mots-cles est réservé à l'ADMIN
    const resCreateMot = await apiRequest('/mots-cles', {
      method: 'POST',
      token: tokenAdmin,
      body: { libelle: LIBELLE_MOT1 },
    });
    assert(resCreateMot.status === 201, 'Création d\'un mot-clé normalisé par l\'ADMIN (HTTP 201)');
    idMotCle1 = resCreateMot.data.data.motCle.id_mot_cle;

    // Création d'un second mot-clé pour les tests d'archives
    const resCreateMot2 = await apiRequest('/mots-cles', {
      method: 'POST',
      token: tokenAdmin,
      body: { libelle: LIBELLE_MOT2 },
    });
    assert(resCreateMot2.status === 201, 'Création d\'un second mot-clé par l\'ADMIN (HTTP 201)');
    idMotCle2 = resCreateMot2.data.data.motCle.id_mot_cle;

    // V2 : Un AGENT ne peut pas créer de mot-clé directement (ADMIN uniquement, RG26)
    const resAgentMotCle = await apiRequest('/mots-cles', {
      method: 'POST',
      token: tokenAgent,
      body: { libelle: `motcle-agent-${RUN_ID}` },
    });
    assert(resAgentMotCle.status === 403, 'Création mot-clé par AGENT bloquée (HTTP 403 — RG26)');

    // Rejet si un ID de mot-clé est inconnu (RG12)
    const resMotCleInconnu = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `Archive avec mot-clé invalide ${RUN_ID}`,
        type_contenu: 'document',
        id_categorie: idCategorieTest,
        mots_cles: [999999],
      },
    });
    assert(resMotCleInconnu.status === 400, 'Rejet d\'un ID mot-clé inconnu lors de la création d\'archive (HTTP 400 — RG12)');

    // ─── SECTION 6 : ARCHIVES (CRÉATION, MODIFICATION & RECHERCHE) ────────────
    startSection('6. TESTS GESTION DES ARCHIVES (RG06, RG11, RG16, RG20)');

    // 6.1 Rejet si titre absent (RG06)
    const resNoTitle = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        type_contenu: 'photo',
        id_categorie: idCategorieTest,
      },
    });
    assert(resNoTitle.status === 400, 'Rejet d\'une archive sans titre (HTTP 400 — RG06)');

    // 6.2 Création valide d'archive avec date_production nulle (RG11) et mots-clés par IDs (RG12)
    const resCreateArchive = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `Visite officielle DRCC Fianarantsoa Test ${RUN_ID}`,
        type_contenu: 'photo',
        id_categorie: idCategorieTest,
        date_production: null, // Nullable conforme RG11
        description: 'Reportage photo pour test d\'intégration',
        supports: [idSupportTest],
        mots_cles: [idMotCle1, idMotCle2],
      },
    });
    assert(resCreateArchive.status === 201, 'Création archive complète (HTTP 201 — RG06, RG11, RG12)');
    idArchiveTest = resCreateArchive.data.data.archive.id_archive;

    // 6.3 RG20 : L'AGENT (avec archive.update) modifie l'archive créée par l'ADMIN
    const resUpdateByAgent = await apiRequest(`/archives/${idArchiveTest}`, {
      method: 'PUT',
      token: tokenAgent,
      body: {
        titre: `Visite officielle DRCC Fianarantsoa Test (Mis à jour) ${RUN_ID}`,
        description: 'Description enrichie par l\'agent',
      },
    });
    assert(resUpdateByAgent.status === 200, 'Modification de l\'archive par un AGENT avec archive.update (HTTP 200 — RG20)');

    // 6.4 Recherche multicritère et pagination
    const resSearch = await apiRequest(`/archives?search=Fianarantsoa&id_categorie=${idCategorieTest}&page=1&limit=5`, {
      token: tokenAgent,
    });
    assert(resSearch.status === 200, 'Recherche multicritère avec pagination (HTTP 200)');
    assert(resSearch.data.data.archives.length >= 1, 'L\'archive recherchée figure dans les résultats');
    assert(resSearch.data.data.page === 1, 'Pagination : page 1 validée');

    // ─── SECTION 6-BIS : FILTRE PAR DATE DE PRODUCTION (RG16) ────────────────
    startSection('6-BIS. TESTS FILTRE DATE DE PRODUCTION (RG16 — annee, date_debut, date_fin)');

    // Création de 3 archives de test avec dates précises (isolées par RUN_ID)
    // Titres sans espaces pour éviter l'encodage URL ambigu (+ vs %20)
    const resArch2022 = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `ArchiveDateTest2022-${RUN_ID}`,
        type_contenu: 'document',
        id_categorie: idCategorieTest,
        date_production: '2022-03-10',
      },
    });
    assert(resArch2022.status === 201, 'Création archive 2022-03-10 (HTTP 201)');
    const idArch2022 = resArch2022.data.data.archive.id_archive;

    const resArch2024 = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `ArchiveDateTest2024-${RUN_ID}`,
        type_contenu: 'photo',
        id_categorie: idCategorieTest,
        date_production: '2024-06-03',
      },
    });
    assert(resArch2024.status === 201, 'Création archive 2024-06-03 (HTTP 201)');
    const idArch2024 = resArch2024.data.data.archive.id_archive;

    const resArchNull = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `ArchiveDateTestSansDate-${RUN_ID}`,
        type_contenu: 'audio',
        id_categorie: idCategorieTest,
        date_production: null,
      },
    });
    assert(resArchNull.status === 201, 'Création archive sans date_production (HTTP 201)');
    const idArchNull = resArchNull.data.data.archive.id_archive;

    // Sous-chaîne commune aux 3 titres : "ArchiveDateTest" + RUN_ID
    // ArchiveDateTest2022-RUN_ID, ArchiveDateTest2024-RUN_ID, ArchiveDateTestSansDate-RUN_ID
    // → chaque recherche utilise le titre exact de l'archive ciblée

    // 6-BIS.1 : annee=2022 → seule l'archive de 2022
    const resAnnee2022 = await apiRequest(`/archives?annee=2022&search=ArchiveDateTest2022-${RUN_ID}`, {
      token: tokenAdmin,
    });
    assert(resAnnee2022.status === 200, 'Filtre annee=2022 (HTTP 200)');
    assert(
      resAnnee2022.data.data.archives.every((a) => a.id_archive === idArch2022),
      'annee=2022 : seule l\'archive de 2022 est retournée'
    );
    assert(
      resAnnee2022.data.data.archives.some((a) => a.id_archive === idArch2022),
      'annee=2022 : l\'archive de 2022 est bien présente'
    );
    assert(
      !resAnnee2022.data.data.archives.some((a) => a.id_archive === idArch2024),
      'annee=2022 : l\'archive de 2024 est absente'
    );
    assert(
      !resAnnee2022.data.data.archives.some((a) => a.id_archive === idArchNull),
      'annee=2022 : l\'archive sans date est absente'
    );

    // 6-BIS.2 : annee=2024 → seule l'archive de 2024
    const resAnnee2024 = await apiRequest(`/archives?annee=2024&search=ArchiveDateTest2024-${RUN_ID}`, {
      token: tokenAdmin,
    });
    assert(resAnnee2024.status === 200, 'Filtre annee=2024 (HTTP 200)');
    assert(
      resAnnee2024.data.data.archives.some((a) => a.id_archive === idArch2024),
      'annee=2024 : l\'archive de 2024 est présente'
    );
    assert(
      !resAnnee2024.data.data.archives.some((a) => a.id_archive === idArch2022),
      'annee=2024 : l\'archive de 2022 est absente'
    );

    // 6-BIS.3 : annee=2022 + date_debut=2024-01-01 → intersection vide, 0 résultat
    // On n'utilise pas search pour éviter de dépendre d'un titre : on vérifie juste que les IDs connus sont absents
    const resIntersectionVide = await apiRequest(
      `/archives?annee=2022&date_debut=2024-01-01&search=ArchiveDateTest2022-${RUN_ID}`,
      { token: tokenAdmin }
    );
    assert(resIntersectionVide.status === 200, 'Intersection vide (annee=2022 + date_debut=2024-01-01) → HTTP 200 sans erreur');
    assert(
      resIntersectionVide.data.data.archives.length === 0,
      'Intersection vide : aucun résultat retourné'
    );

    // 6-BIS.4 : annee=2024 + date_debut=2024-01-01 + date_fin=2024-12-31 → archive de 2024
    const resAnneePlusPeriode = await apiRequest(
      `/archives?annee=2024&date_debut=2024-01-01&date_fin=2024-12-31&search=ArchiveDateTest2024-${RUN_ID}`,
      { token: tokenAdmin }
    );
    assert(resAnneePlusPeriode.status === 200, 'annee=2024 + période 2024 (HTTP 200)');
    assert(
      resAnneePlusPeriode.data.data.archives.some((a) => a.id_archive === idArch2024),
      'annee=2024 + période : l\'archive de 2024 est présente'
    );
    assert(
      !resAnneePlusPeriode.data.data.archives.some((a) => a.id_archive === idArch2022),
      'annee=2024 + période : l\'archive de 2022 est absente'
    );

    // 6-BIS.5a : date_debut seule → borne inclusive (archives ≥ 2024-01-01)
    const resDateDebut = await apiRequest(
      `/archives?date_debut=2024-01-01&search=ArchiveDateTest2024-${RUN_ID}`,
      { token: tokenAdmin }
    );
    assert(resDateDebut.status === 200, 'date_debut seule (HTTP 200)');
    assert(
      resDateDebut.data.data.archives.some((a) => a.id_archive === idArch2024),
      'date_debut=2024-01-01 : l\'archive de 2024-06-03 est incluse'
    );
    assert(
      !resDateDebut.data.data.archives.some((a) => a.id_archive === idArch2022),
      'date_debut=2024-01-01 : l\'archive de 2022 est exclue'
    );

    // 6-BIS.5b : date_fin seule → borne inclusive (archives ≤ 2022-12-31)
    const resDateFin = await apiRequest(
      `/archives?date_fin=2022-12-31&search=ArchiveDateTest2022-${RUN_ID}`,
      { token: tokenAdmin }
    );
    assert(resDateFin.status === 200, 'date_fin seule (HTTP 200)');
    assert(
      resDateFin.data.data.archives.some((a) => a.id_archive === idArch2022),
      'date_fin=2022-12-31 : l\'archive de 2022-03-10 est incluse'
    );
    assert(
      !resDateFin.data.data.archives.some((a) => a.id_archive === idArch2024),
      'date_fin=2022-12-31 : l\'archive de 2024 est exclue'
    );

    // 6-BIS.6 : archive sans date → exclue quand filtre actif, présente sans filtre
    const resSansFiltre = await apiRequest(
      `/archives?search=ArchiveDateTestSansDate-${RUN_ID}`,
      { token: tokenAdmin }
    );
    assert(resSansFiltre.status === 200, 'Sans filtre de date (HTTP 200)');
    assert(
      resSansFiltre.data.data.archives.some((a) => a.id_archive === idArchNull),
      'Archive sans date présente sans filtre de date'
    );

    const resAvecFiltre = await apiRequest(
      `/archives?annee=2022&search=ArchiveDateTestSansDate-${RUN_ID}`,
      { token: tokenAdmin }
    );
    assert(resAvecFiltre.status === 200, 'Avec filtre annee=2022 (HTTP 200)');
    assert(
      !resAvecFiltre.data.data.archives.some((a) => a.id_archive === idArchNull),
      'Archive sans date exclue quand filtre d\'année actif'
    );

    // 6-BIS.7a : annee invalide → 400
    const resAnneeInvalide = await apiRequest('/archives?annee=abcd', { token: tokenAdmin });
    assert(resAnneeInvalide.status === 400, 'annee=abcd → rejet HTTP 400');

    // 6-BIS.7b : date_debut > date_fin → 400
    const resDateIncoh = await apiRequest(
      '/archives?date_debut=2024-12-31&date_fin=2022-01-01',
      { token: tokenAdmin }
    );
    assert(resDateIncoh.status === 400, 'date_debut > date_fin → rejet HTTP 400');

    // 6-BIS.8 : combinaison avec catégorie, type, mot-clé + année (critères cumulatifs)
    const resCombine = await apiRequest(
      `/archives?annee=2024&type_contenu=photo&id_categorie=${idCategorieTest}&search=ArchiveDateTest2024-${RUN_ID}`,
      { token: tokenAdmin }
    );
    assert(resCombine.status === 200, 'Combinaison annee + type + catégorie (HTTP 200)');
    assert(
      resCombine.data.data.archives.every((a) =>
        a.type_contenu === 'photo' &&
        a.id_categorie === idCategorieTest &&
        a.id_archive !== idArch2022
      ),
      'Critères cumulatifs : toutes les archives respectent type=photo + catégorie + année=2024'
    );

    // ─── SECTION 7 : FICHIERS NUMÉRIQUES (UPLOAD, TÉLÉCHARGEMENT & SUPPRESSION) ───
    startSection('7. TESTS FICHIERS NUMÉRIQUES & COHÉRENCE DISQUE / BASE (RG08)');

    // 7.1 Préparation d'un fichier réel pour upload multipart
    const storageDir = path.resolve(process.env.STORAGE_PATH || './storage_test');
    const contenuTest = 'Contenu textuel d\'archive DRCC Haute Matsiatra pour test d\'intégrité';
    const fakeFileName = `document-test-${RUN_ID}.txt`;

    const formData = new FormData();
    const blob = new Blob([contenuTest], { type: 'text/plain' });
    formData.append('fichiers', blob, fakeFileName);

    const resUpload = await apiRequest(`/archives/${idArchiveTest}/fichiers`, {
      method: 'POST',
      token: tokenAgent, // AGENT a archive.create → peut importer des fichiers
      body: formData,
    });
    assert(resUpload.status === 201, 'Importation de fichier numérique via Multer (HTTP 201 — RG08)');
    const fichierCree = resUpload.data.data.fichiers[0];
    idFichierTest = fichierCree.id_fichier;

    // 7.2 Vérification de la présence physique du fichier sur le disque
    const cheminPhysique = path.join(storageDir, fichierCree.chemin_stockage);
    assert(fs.existsSync(cheminPhysique), 'Cohérence disque : Le fichier physique existe bien sur le stockage');

    // 7.3 Téléchargement sécurisé du fichier
    const resDownload = await fetch(`${baseUrl}/fichiers/${idFichierTest}/telecharger`, {
      headers: { Authorization: `Bearer ${tokenAgent}` },
    });
    assert(resDownload.status === 200, 'Téléchargement sécurisé du fichier numérique (HTTP 200)');
    const contenuTelecharge = await resDownload.text();
    assert(contenuTelecharge === contenuTest, 'Intégrité du contenu téléchargé bit à bit');

    // 7.4 RG29 : L'ADMIN tente de supprimer le fichier alors que l'archive n'est PAS soft-deleted → 409
    const resDeleteFichierBloque = await apiRequest(`/fichiers/${idFichierTest}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resDeleteFichierBloque.status === 409, 'Blocage suppression fichier : archive active non supprimée logiquement (HTTP 409 — RG29)');
    // Le fichier doit toujours exister
    assert(fs.existsSync(cheminPhysique), 'Cohérence disque : fichier préservé après refus RG29');

    // ─── SECTION 7-BIS : CONTRÔLE RBAC — SUPPRESSION FICHIER RÉSERVÉE ADMIN ──
    startSection('7-BIS. TESTS RBAC — DELETE /fichiers/:id RÉSERVÉ À L\'ADMIN (RG23)');

    // 7-BIS.1 : Re-upload d'un fichier pour les tests RBAC suivants
    const formData2 = new FormData();
    const blob2 = new Blob(['Contenu test RBAC suppression'], { type: 'text/plain' });
    formData2.append('fichiers', blob2, `rbac-delete-test-${RUN_ID}.txt`);

    const resUpload2 = await apiRequest(`/archives/${idArchiveTest}/fichiers`, {
      method: 'POST',
      token: tokenAgent,
      body: formData2,
    });
    assert(resUpload2.status === 201, 'Upload d\'un fichier de test RBAC par l\'AGENT (HTTP 201)');
    const fichierRbac = resUpload2.data.data.fichiers[0];
    const idFichierRbac = fichierRbac.id_fichier;
    const cheminFichierRbac = path.join(storageDir, fichierRbac.chemin_stockage);

    // 7-BIS.2 : RÈGLE CRITIQUE — L'AGENT tente de supprimer un fichier → HTTP 403 (RG23)
    const resAgentDelete = await apiRequest(`/fichiers/${idFichierRbac}`, {
      method: 'DELETE',
      token: tokenAgent,
    });
    assert(resAgentDelete.status === 403, 'Blocage AGENT sur DELETE /fichiers/:id (HTTP 403 — RG23)');

    // 7-BIS.3 : Vérification que le fichier est intact après le refus 403 (disque + BDD)
    assert(
      fs.existsSync(cheminFichierRbac),
      'Intégrité disque : fichier physique préservé après refus 403 de l\'AGENT'
    );
    const fichierEnBase = await FichierNumerique.findByPk(idFichierRbac);
    assert(
      fichierEnBase !== null,
      'Intégrité BDD : enregistrement FichierNumerique préservé après refus 403 de l\'AGENT'
    );

    // 7-BIS.4 : L'AGENT peut toujours télécharger le fichier (non affecté par la restriction)
    const resAgentDownload = await fetch(`${baseUrl}/fichiers/${idFichierRbac}/telecharger`, {
      headers: { Authorization: `Bearer ${tokenAgent}` },
    });
    assert(resAgentDownload.status === 200, 'L\'AGENT conserve l\'accès au téléchargement (HTTP 200 — non affecté)');

    // 7-BIS.5 : L'AGENT peut toujours modifier une archive (permissions d'édition non affectées)
    const resAgentPutArchive = await apiRequest(`/archives/${idArchiveTest}`, {
      method: 'PUT',
      token: tokenAgent,
      body: { titre: `Visite officielle DRCC (vérification RBAC) ${RUN_ID}`, description: 'Test RG20 post-restriction' },
    });
    assert(resAgentPutArchive.status === 200, 'L\'AGENT conserve la modification d\'archive (HTTP 200 — RG20)');

    // 7-BIS.6 : V2 — DELETE /archives/:id existe maintenant (soft delete, RG21)
    // L'AGENT avec archive.delete peut soft-delete l'archive
    const resSoftDeleteByAgent = await apiRequest(`/archives/${idArchiveTest}`, {
      method: 'DELETE',
      token: tokenAgent,
    });
    assert(resSoftDeleteByAgent.status === 200, 'Suppression logique (soft delete) de l\'archive par l\'AGENT (HTTP 200 — RG21)');

    // 7-BIS.6a : L'archive n'est plus visible dans la liste courante
    const resArchiveDisparu = await apiRequest(`/archives/${idArchiveTest}`, { token: tokenAgent });
    assert(resArchiveDisparu.status === 404, 'Archive soft-deleted invisible dans GET /archives/:id (HTTP 404)');

    // 7-BIS.6b : L'ADMIN peut la voir dans /supprimees
    const resSupprimees = await apiRequest('/archives/supprimees', { token: tokenAdmin });
    assert(resSupprimees.status === 200, 'Liste des archives supprimées accessible à l\'ADMIN (HTTP 200)');
    const archiveTrouvee = resSupprimees.data.data.archives.find((a) => a.id_archive === idArchiveTest);
    assert(Boolean(archiveTrouvee), 'L\'archive soft-deleted figure dans /archives/supprimees');

    // 7-BIS.6c : Maintenant que l'archive est soft-deleted → l'ADMIN peut supprimer ses fichiers (RG29)
    const resDeleteFichierOk = await apiRequest(`/fichiers/${idFichierTest}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resDeleteFichierOk.status === 200, 'Suppression définitive du fichier après soft delete de l\'archive (HTTP 200 — RG29)');
    assert(!fs.existsSync(cheminPhysique), 'Cohérence disque : Le fichier physique a été supprimé du disque');

    // 7-BIS.6d : Suppression aussi du fichier RBAC
    const resAdminDeleteRbac = await apiRequest(`/fichiers/${idFichierRbac}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resAdminDeleteRbac.status === 200, 'L\'ADMIN supprime le fichier RBAC avec succès (HTTP 200)');
    assert(
      !fs.existsSync(cheminFichierRbac),
      'Intégrité disque : fichier physique supprimé par l\'ADMIN après refus AGENT'
    );

    // 7-BIS.7 : Restauration de l'archive (RG22, ADMIN uniquement)
    const resRestore = await apiRequest(`/archives/${idArchiveTest}/restaurer`, {
      method: 'PATCH',
      token: tokenAdmin,
    });
    assert(resRestore.status === 200, 'Restauration de l\'archive par l\'ADMIN (HTTP 200 — RG22)');

    // L'archive doit être à nouveau visible
    const resArchiveRestauree = await apiRequest(`/archives/${idArchiveTest}`, { token: tokenAgent });
    assert(resArchiveRestauree.status === 200, 'Archive restaurée à nouveau accessible (HTTP 200)');

    // ─── SECTION 8 : VÉRIFICATION RG13 (CATÉGORIE PROTÉGÉE) ─────────────────
    startSection('8. TEST PROTECTION RG13 (CATÉGORIE UTILISÉE NON SUPPRIMABLE)');

    // Tentative de suppression de la catégorie alors que l'archive y est attachée
    const resDeleteCatProtect = await apiRequest(`/categories/${idCategorieTest}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resDeleteCatProtect.status === 409, 'Blocage suppression catégorie rattachée à des archives (HTTP 409 — RG13)');

    // ─── SECTION 8-BIS : TESTS COMPLÉMENTAIRES V2 ───────────────────────────
    startSection('8-BIS. TESTS COMPLÉMENTAIRES V2');

    // supprime_par est renseigné après soft delete, effacé après restauration
    const archiveDb = await Archive.findOne({
      paranoid: false,
      where: { id_archive: idArchiveTest },
    });
    // Rappel : l'archive a été restaurée juste avant
    assert(archiveDb !== null, 'Archive retrouvable en base après restauration');
    assert(archiveDb.supprime_par === null, 'supprime_par réinitialisé à null après restauration (RG22)');

    // Nouveau soft delete pour vérifier que supprime_par est bien renseigné
    const resSoftDelete2 = await apiRequest(`/archives/${idArchiveTest}`, {
      method: 'DELETE',
      token: tokenAgent,
    });
    assert(resSoftDelete2.status === 200, 'Deuxième soft delete par l\'AGENT (HTTP 200)');

    const archiveSupprimeeBis = await Archive.findOne({
      paranoid: false,
      where: { id_archive: idArchiveTest },
    });
    assert(
      archiveSupprimeeBis.supprime_par === idUtilisateurAgent,
      `supprime_par = idAgent (${idUtilisateurAgent}) après soft delete (RG21)`
    );

    // Restaurer pour la suite
    const resRestoreBis = await apiRequest(`/archives/${idArchiveTest}/restaurer`, {
      method: 'PATCH',
      token: tokenAdmin,
    });
    assert(resRestoreBis.status === 200, 'Restauration de l\'archive après vérification (HTTP 200)');

    // accorde_par est correctement renseigné dans utilisateur_permissions
    const { UtilisateurPermission } = require('../models');
    const permsAgent = await UtilisateurPermission.findAll({
      where: { id_utilisateur: idUtilisateurAgent },
    });
    const adminUser2 = await require('../models').Utilisateur.findOne({ where: { id_role: 1, actif: true } });
    assert(permsAgent.length === 4, 'L\'agent possède bien 4 lignes dans utilisateur_permissions');
    const toutesAccordees = permsAgent.every((p) => p.accorde_par === adminUser2.id_utilisateur);
    assert(toutesAccordees, `Toutes les permissions ont accorde_par = adminId (${adminUser2.id_utilisateur}) (RG18)`);

    // Les statistiques excluent les archives soft-deleted
    // Soft delete d'une archive temporaire pour vérifier l'exclusion
    const resStatsAvant = await apiRequest('/statistiques', { token: tokenAgent });
    const totalAvant = resStatsAvant.data.data.statistiques.totaux.archives;

    const resArchiveTmp = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `Archive temporaire stat-test ${RUN_ID}`,
        type_contenu: 'document',
        id_categorie: idCategorieTest,
      },
    });
    assert(resArchiveTmp.status === 201, 'Création archive temporaire pour test stats (HTTP 201)');
    const idArchiveTmp = resArchiveTmp.data.data.archive.id_archive;

    const resStatsApresCreation = await apiRequest('/statistiques', { token: tokenAgent });
    const totalApresCreation = resStatsApresCreation.data.data.statistiques.totaux.archives;
    assert(totalApresCreation === totalAvant + 1, 'Compteur archives augmente de 1 après création');

    // Soft delete de l'archive temporaire
    await apiRequest(`/archives/${idArchiveTmp}`, { method: 'DELETE', token: tokenAdmin });

    const resStatsApresSuppression = await apiRequest('/statistiques', { token: tokenAgent });
    const totalApresSuppression = resStatsApresSuppression.data.data.statistiques.totaux.archives;
    assert(
      totalApresSuppression === totalAvant,
      'Les statistiques excluent les archives supprimées logiquement (RG21)'
    );

    // Nettoyage de l'archive temporaire en base
    await Archive.destroy({ where: { id_archive: idArchiveTmp }, force: true });

    // Consultation détail archive restaurée
    const resDetailArchive = await apiRequest(`/archives/${idArchiveTest}`, { token: tokenAgent });
    assert(resDetailArchive.status === 200, 'Consultation détail archive restaurée (HTTP 200)');

    // Un compte désactivé ne peut plus accéder à la plateforme (RG14 / RG27)
    // Désactivation de l'agent en base directement
    await require('../models').Utilisateur.update(
      { actif: false },
      { where: { id_utilisateur: idUtilisateurAgent } }
    );

    const resAgentDesactive = await apiRequest('/archives', { token: tokenAgent });
    assert(resAgentDesactive.status === 403, 'Compte désactivé bloqué sur chaque requête (HTTP 403 — RG14 / RG27)');

    // Réactiver pour le nettoyage propre
    await require('../models').Utilisateur.update(
      { actif: true },
      { where: { id_utilisateur: idUtilisateurAgent } }
    );

    // ─── SECTION 9 : STATISTIQUES DÉCISIONNELLES ────────────────────────────
    startSection('9. TEST STATISTIQUES DÉCISIONNELLES (RG15)');

    const resStats = await apiRequest('/statistiques', { token: tokenAgent });
    assert(resStats.status === 200, 'Consultation des statistiques agrégées (HTTP 200 — RG15)');
    assert(typeof resStats.data.data.statistiques.totaux.archives === 'number', 'Statistique : total archives calculé');
    assert(Array.isArray(resStats.data.data.statistiques.repartitions.parCategorie), 'Statistique : répartition par catégorie');

    // ─── SECTION 10 : TESTS SPÉCIFIQUES RÉSILIENCE, FICHIERS & STATISTIQUES ──
    startSection('10. TESTS SPÉCIFIQUES — RÉSILIENCE, FICHIERS & STATISTIQUES');

    // 10.1 Statistiques : réversibilité complète des indicateurs après suppression logique
    const resStatsInit = await apiRequest('/statistiques', { token: tokenAdmin });
    assert(resStatsInit.status === 200, 'Lecture initiale des statistiques globales');
    const statsInitiales = resStatsInit.data.data.statistiques;

    const resArchStat = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `Archive statistiques réversibilité ${RUN_ID}`,
        type_contenu: 'audio',
        id_categorie: idCategorieTest,
        date_production: '2025-06-15',
        supports: [idSupportTest],
      },
    });
    assert(resArchStat.status === 201, 'Création d\'une archive avec support pour test de statistiques');
    const idArchStat = resArchStat.data.data.archive.id_archive;

    const formStatFile = new FormData();
    const blobStatFile = new Blob(['Données audio de test pour statistiques ' + RUN_ID], { type: 'audio/mp3' });
    formStatFile.append('fichiers', blobStatFile, `audio-stat-${RUN_ID}.mp3`);
    const resUploadStatFile = await apiRequest(`/archives/${idArchStat}/fichiers`, {
      method: 'POST',
      token: tokenAdmin,
      body: formStatFile,
    });
    assert(resUploadStatFile.status === 201, 'Ajout d\'un fichier numérique à l\'archive de test statistiques');
    const fichierStat = resUploadStatFile.data.data.fichiers[0];
    const idFichierStat = fichierStat.id_fichier;

    // Relève des indicateurs avec archive active : ils doivent avoir augmenté
    const resStatsActives = await apiRequest('/statistiques', { token: tokenAdmin });
    const statsActives = resStatsActives.data.data.statistiques;
    assert(
      statsActives.totaux.archives === statsInitiales.totaux.archives + 1 &&
      statsActives.totaux.fichiersNumeriques === statsInitiales.totaux.fichiersNumeriques + 1 &&
      statsActives.totaux.volumeTotalOctets > statsInitiales.totaux.volumeTotalOctets,
      'Incrémentation des compteurs d\'archives, fichiers et volume dans les statistiques'
    );

    // Suppression logique de l'archive
    const resSoftDelStat = await apiRequest(`/archives/${idArchStat}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resSoftDelStat.status === 200, 'Suppression logique de l\'archive de test statistiques');

    // Relève après suppression logique : TOUS les indicateurs doivent revenir à leur valeur initiale
    const resStatsApres = await apiRequest('/statistiques', { token: tokenAdmin });
    const statsApres = resStatsApres.data.data.statistiques;

    const totauxRevenus = (
      statsApres.totaux.archives === statsInitiales.totaux.archives &&
      statsApres.totaux.fichiersNumeriques === statsInitiales.totaux.fichiersNumeriques &&
      statsApres.totaux.volumeTotalOctets === statsInitiales.totaux.volumeTotalOctets &&
      statsApres.totaux.supportsPhysiques === statsInitiales.totaux.supportsPhysiques
    );
    assert(
      totauxRevenus,
      'Tous les totaux (archives, fichiers, volume, supports) reviennent à leur valeur initiale après suppression logique'
    );

    const repartitionsRevenues = (
      JSON.stringify(statsApres.repartitions.parCategorie) === JSON.stringify(statsInitiales.repartitions.parCategorie) &&
      JSON.stringify(statsApres.repartitions.parTypeContenu) === JSON.stringify(statsInitiales.repartitions.parTypeContenu) &&
      JSON.stringify(statsApres.repartitions.parAnneeProduction) === JSON.stringify(statsInitiales.repartitions.parAnneeProduction) &&
      JSON.stringify(statsApres.repartitions.parAnneeEnregistrement) === JSON.stringify(statsInitiales.repartitions.parAnneeEnregistrement) &&
      JSON.stringify(statsApres.repartitions.parTypeSupport) === JSON.stringify(statsInitiales.repartitions.parTypeSupport)
    );
    assert(
      repartitionsRevenues,
      'Toutes les répartitions (catégorie, année, type, supports) reviennent à leur valeur initiale après suppression logique'
    );

    // 10.2 GET /fichiers/:id et GET /fichiers/:id/telecharger retournent 404 si l'archive est supprimée logiquement
    const resGetFichier404 = await apiRequest(`/fichiers/${idFichierStat}`, { token: tokenAdmin });
    assert(
      resGetFichier404.status === 404,
      'Consultation des métadonnées d\'un fichier d\'une archive supprimée logiquement retourne HTTP 404'
    );

    const resDlFichier404 = await apiRequest(`/fichiers/${idFichierStat}/telecharger`, { token: tokenAdmin });
    assert(
      resDlFichier404.status === 404,
      'Téléchargement d\'un fichier d\'une archive supprimée logiquement retourne HTTP 404'
    );

    // 10.3 Suppression définitive (ADMIN) d'un fichier dont le fichier physique n'existe plus sur le disque
    const storageDirTest = path.resolve(process.env.STORAGE_PATH || './storage_test');
    const cheminPhysiqueStat = path.join(storageDirTest, fichierStat.chemin_stockage);
    if (fs.existsSync(cheminPhysiqueStat)) {
      fs.unlinkSync(cheminPhysiqueStat);
    }
    assert(!fs.existsSync(cheminPhysiqueStat), 'Fichier physique supprimé manuellement avant l\'appel de suppression');

    const resDelFichierSansDisque = await apiRequest(`/fichiers/${idFichierStat}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(
      resDelFichierSansDisque.status === 200,
      'Suppression définitive réussie en base pour un fichier absent du disque'
    );

    const fichierEnBaseSupprime = await FichierNumerique.findByPk(idFichierStat);
    assert(fichierEnBaseSupprime === null, 'Enregistrement FichierNumerique bien supprimé de la base de données');

    const archiveConservee = await Archive.findByPk(idArchStat, { paranoid: false });
    assert(archiveConservee !== null, 'Archive parente conservée en base de données après suppression du fichier');

    // 10.4 Échec d'import (type de fichier refusé) : aucun enregistrement partiel en base et aucun fichier résiduel sur disque
    const countFichiersAvantEchec = await FichierNumerique.count();
    const countDisqueAvantEchec = fs.readdirSync(storageDirTest).length;

    const formRefuse = new FormData();
    const blobRefuse = new Blob(['echo "script interdit"'], { type: 'application/x-sh' });
    formRefuse.append('fichiers', blobRefuse, `script-invalide-${RUN_ID}.sh`);

    const resImportRefuse = await apiRequest(`/archives/${idArchiveTest}/fichiers`, {
      method: 'POST',
      token: tokenAdmin,
      body: formRefuse,
    });
    assert(resImportRefuse.status === 400, 'Rejet d\'un import avec type de fichier non autorisé (HTTP 400)');

    const countFichiersApresEchec = await FichierNumerique.count();
    assert(
      countFichiersApresEchec === countFichiersAvantEchec,
      'Aucun enregistrement partiel créé en base lors d\'un échec d\'import'
    );

    const countDisqueApresEchec = fs.readdirSync(storageDirTest).length;
    assert(
      countDisqueApresEchec === countDisqueAvantEchec,
      'Aucun fichier résiduel écrit sur le disque lors d\'un échec d\'import'
    );

    // 10.5 Indicateur disponible (true/false) et rejet explicite 404 du téléchargement si fichier absent
    const formDispo = new FormData();
    const blobDispo = new Blob(['Contenu vérification disponibilité ' + RUN_ID], { type: 'text/plain' });
    formDispo.append('fichiers', blobDispo, `dispo-test-${RUN_ID}.txt`);

    const resUploadDispo = await apiRequest(`/archives/${idArchiveTest}/fichiers`, {
      method: 'POST',
      token: tokenAdmin,
      body: formDispo,
    });
    assert(resUploadDispo.status === 201, 'Importation d\'un fichier valide pour le test de disponibilité');
    const fDispo = resUploadDispo.data.data.fichiers[0];
    const idFDispo = fDispo.id_fichier;
    const cheminFDispo = path.join(storageDirTest, fDispo.chemin_stockage);

    const resGetDispoTrue = await apiRequest(`/fichiers/${idFDispo}`, { token: tokenAdmin });
    assert(
      resGetDispoTrue.status === 200 && resGetDispoTrue.data.data.fichier.disponible === true,
      'L\'indicateur disponible vaut true lorsque le fichier physique est présent sur le disque'
    );

    const resDlDispoOk = await fetch(`${baseUrl}/fichiers/${idFDispo}/telecharger`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert(resDlDispoOk.status === 200, 'Téléchargement réussi du fichier physique présent (HTTP 200)');

    // Suppression manuelle du fichier physique sur le disque
    if (fs.existsSync(cheminFDispo)) {
      fs.unlinkSync(cheminFDispo);
    }
    assert(!fs.existsSync(cheminFDispo), 'Fichier physique supprimé manuellement du support de stockage');

    const resGetDispoFalse = await apiRequest(`/fichiers/${idFDispo}`, { token: tokenAdmin });
    assert(
      resGetDispoFalse.status === 200 && resGetDispoFalse.data.data.fichier.disponible === false,
      'L\'indicateur disponible vaut false après suppression manuelle du fichier physique sur le disque'
    );

    const resDlAbsent = await apiRequest(`/fichiers/${idFDispo}/telecharger`, { token: tokenAdmin });
    assert(
      resDlAbsent.status === 404 &&
      resDlAbsent.data.message &&
      resDlAbsent.data.message.includes(fDispo.nom_fichier),
      'Téléchargement du fichier absent retourne HTTP 404 avec un message explicite mentionnant le nom du fichier'
    );

    // ─── SECTION 11 : PERMISSIONS ET PROTECTIONS COMPLÉMENTAIRES ─────────────────
    startSection('11. TESTS PERMISSIONS ET PROTECTIONS COMPLÉMENTAIRES');

    // 11.1 Agent avec uniquement archive.read (RG19, RG26)
    const resCreateAgentReadOnly = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'LectureSeule',
        prenom: 'Agent',
        login: `agent-ro-${RUN_ID}`,
        mot_de_passe: 'AgentPass123!',
        id_role: 2,
      },
    });
    const idAgentReadOnly = resCreateAgentReadOnly.data.data.utilisateur.id_utilisateur;

    await apiRequest(`/utilisateurs/${idAgentReadOnly}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { permissions: ['archive.read'] },
    });

    const resLoginReadOnly = await apiRequest('/auth/login', {
      method: 'POST',
      body: { login: `agent-ro-${RUN_ID}`, mot_de_passe: 'AgentPass123!' },
    });
    const tokenReadOnly = resLoginReadOnly.data.data.token;

    const resPostRo = await apiRequest('/archives', {
      method: 'POST',
      token: tokenReadOnly,
      body: {
        titre: `Archive tentative écriture RO ${RUN_ID}`,
        id_categorie: idCategorieTest,
        type_contenu: 'document',
      },
    });
    assert(resPostRo.status === 403, 'Agent avec archive.read seul bloqué sur création d\'archive (HTTP 403 — RG19, RG26)');

    const resPutRo = await apiRequest(`/archives/${idArchiveTest}`, {
      method: 'PUT',
      token: tokenReadOnly,
      body: { titre: `Modification interdite ${RUN_ID}` },
    });
    assert(resPutRo.status === 403, 'Agent avec archive.read seul bloqué sur modification d\'archive (HTTP 403 — RG19, RG26)');

    const resDeleteRo = await apiRequest(`/archives/${idArchiveTest}`, {
      method: 'DELETE',
      token: tokenReadOnly,
    });
    assert(resDeleteRo.status === 403, 'Agent avec archive.read seul bloqué sur suppression logique (HTTP 403 — RG19, RG26)');

    const formRo = new FormData();
    formRo.append('fichiers', new Blob(['test RO']), 'ro.txt');
    const resPostFichiersRo = await apiRequest(`/archives/${idArchiveTest}/fichiers`, {
      method: 'POST',
      token: tokenReadOnly,
      body: formRo,
    });
    assert(resPostFichiersRo.status === 403, 'Agent avec archive.read seul bloqué sur import de fichiers (HTTP 403 — RG19, RG26)');

    // 11.2 Agent avec read + create seulement vs Agent avec read + update seulement
    const resCreateAgentCreate = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Createur',
        prenom: 'Agent',
        login: `agent-create-${RUN_ID}`,
        mot_de_passe: 'AgentPass123!',
        id_role: 2,
      },
    });
    const idAgentCreate = resCreateAgentCreate.data.data.utilisateur.id_utilisateur;
    await apiRequest(`/utilisateurs/${idAgentCreate}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { permissions: ['archive.read', 'archive.create'] },
    });
    const resLoginCreate = await apiRequest('/auth/login', {
      method: 'POST',
      body: { login: `agent-create-${RUN_ID}`, mot_de_passe: 'AgentPass123!' },
    });
    const tokenCreate = resLoginCreate.data.data.token;

    const resPostCreate = await apiRequest('/archives', {
      method: 'POST',
      token: tokenCreate,
      body: {
        titre: `Archive par agent create ${RUN_ID}`,
        id_categorie: idCategorieTest,
        type_contenu: 'document',
      },
    });
    assert(resPostCreate.status === 201, 'Agent avec read et create autorise la création d\'archive (HTTP 201)');
    const idArchiveCreee = resPostCreate.data.data.archive.id_archive;

    const resPutCreate = await apiRequest(`/archives/${idArchiveCreee}`, {
      method: 'PUT',
      token: tokenCreate,
      body: { titre: `Titre modifié ${RUN_ID}` },
    });
    assert(resPutCreate.status === 403, 'Agent sans archive.update bloqué sur modification d\'archive (HTTP 403 — RG26)');

    const resDelCreate = await apiRequest(`/archives/${idArchiveCreee}`, {
      method: 'DELETE',
      token: tokenCreate,
    });
    assert(resDelCreate.status === 403, 'Agent sans archive.delete bloqué sur suppression d\'archive (HTTP 403 — RG26)');

    const resCreateAgentUpdate = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Editeur',
        prenom: 'Agent',
        login: `agent-update-${RUN_ID}`,
        mot_de_passe: 'AgentPass123!',
        id_role: 2,
      },
    });
    const idAgentUpdate = resCreateAgentUpdate.data.data.utilisateur.id_utilisateur;
    await apiRequest(`/utilisateurs/${idAgentUpdate}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { permissions: ['archive.read', 'archive.update'] },
    });
    const resLoginUpdate = await apiRequest('/auth/login', {
      method: 'POST',
      body: { login: `agent-update-${RUN_ID}`, mot_de_passe: 'AgentPass123!' },
    });
    const tokenUpdate = resLoginUpdate.data.data.token;

    const resPutUpdate = await apiRequest(`/archives/${idArchiveCreee}`, {
      method: 'PUT',
      token: tokenUpdate,
      body: { titre: `Archive modifiée par agent update ${RUN_ID}` },
    });
    assert(resPutUpdate.status === 200, 'Agent avec read et update modifie une archive existante quel que soit son créateur (HTTP 200 — RG20)');

    const resPostUpdate = await apiRequest('/archives', {
      method: 'POST',
      token: tokenUpdate,
      body: {
        titre: `Archive tentative create par update ${RUN_ID}`,
        id_categorie: idCategorieTest,
        type_contenu: 'document',
      },
    });
    assert(resPostUpdate.status === 403, 'Agent sans archive.create bloqué sur création d\'archive (HTTP 403 — RG26)');

    // 11.3 RG28 : Retrait et cohérence des permissions
    const resCreateAgentCascade = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Cascade',
        prenom: 'Agent',
        login: `agent-cascade-${RUN_ID}`,
        mot_de_passe: 'AgentPass123!',
        id_role: 2,
      },
    });
    const idAgentCascade = resCreateAgentCascade.data.data.utilisateur.id_utilisateur;

    const resSet4Perms = await apiRequest(`/utilisateurs/${idAgentCascade}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: {
        permissions: ['archive.read', 'archive.create', 'archive.update', 'archive.delete'],
      },
    });
    assert(resSet4Perms.status === 200, 'Attribution initiale des 4 permissions à l\'agent (HTTP 200)');

    const resSetWithoutRead = await apiRequest(`/utilisateurs/${idAgentCascade}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: {
        permissions: ['archive.create', 'archive.update'],
      },
    });
    assert(resSetWithoutRead.status === 400, 'Rejet d\'une liste de permissions dépendantes sans archive.read (HTTP 400 — RG19)');

    const resSetReadOnly = await apiRequest(`/utilisateurs/${idAgentCascade}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: {
        permissions: ['archive.read'],
      },
    });
    assert(resSetReadOnly.status === 200, 'Attribution de archive.read seul retirant les permissions dépendantes (HTTP 200 — RG28)');

    const userCascadeDb = await Utilisateur.findByPk(idAgentCascade, {
      include: [{ model: Permission, as: 'permissions' }],
    });
    assert(
      userCascadeDb.permissions.length === 1 && userCascadeDb.permissions[0].code === 'archive.read',
      'Cohérence base : seule la permission archive.read subsiste après retrait (RG28)'
    );

    // 11.4 RG25 : Un Agent ne peut pas gérer ses propres permissions ni celles d'autrui
    const resSelfPutPerm = await apiRequest(`/utilisateurs/${idAgentReadOnly}/permissions`, {
      method: 'PUT',
      token: tokenReadOnly,
      body: { permissions: ['archive.read', 'archive.create'] },
    });
    assert(resSelfPutPerm.status === 403, 'Agent bloqué sur modification de ses propres permissions (HTTP 403 — RG25)');

    const resOtherPutPerm = await apiRequest(`/utilisateurs/${idAgentCascade}/permissions`, {
      method: 'PUT',
      token: tokenReadOnly,
      body: { permissions: ['archive.read'] },
    });
    assert(resOtherPutPerm.status === 403, 'Agent bloqué sur modification des permissions d\'un tiers (HTTP 403 — RG25)');

    const resSelfGetPerm = await apiRequest(`/utilisateurs/${idAgentReadOnly}/permissions`, {
      token: tokenReadOnly,
    });
    assert(resSelfGetPerm.status === 403, 'Agent bloqué sur consultation de ses propres permissions via route ADMIN (HTTP 403 — RG25)');

    const resOtherGetPerm = await apiRequest(`/utilisateurs/${idAgentCascade}/permissions`, {
      token: tokenReadOnly,
    });
    assert(resOtherGetPerm.status === 403, 'Agent bloqué sur consultation des permissions d\'un tiers (HTTP 403 — RG25)');

    // 11.5 Accès aux archives supprimées et restauration réservés à l'ADMIN (RG22)
    const resGetSupprimeesAgent = await apiRequest('/archives/supprimees', {
      token: tokenReadOnly,
    });
    assert(resGetSupprimeesAgent.status === 403, 'Refus d\'accès AGENT sur la liste des archives supprimées logiquement (HTTP 403 — RG22)');

    const resGetSupprimeeByIdAgent = await apiRequest(`/archives/supprimees/${idArchiveTest}`, {
      token: tokenReadOnly,
    });
    assert(resGetSupprimeeByIdAgent.status === 403, 'Refus d\'accès AGENT sur le détail d\'une archive supprimée logiquement (HTTP 403 — RG22)');

    const resRestoreAgent = await apiRequest(`/archives/${idArchiveTest}/restaurer`, {
      method: 'PATCH',
      token: tokenReadOnly,
    });
    assert(resRestoreAgent.status === 403, 'Refus d\'accès AGENT sur la restauration d\'archive (HTTP 403 — RG22)');

    // 11.6 RG30 : Suppression de mot-clé
    const resCreateTagRG30 = await apiRequest('/mots-cles', {
      method: 'POST',
      token: tokenAdmin,
      body: { libelle: `tag-rg30-${RUN_ID}` },
    });
    const idMotCleRG30 = resCreateTagRG30.data.data.motCle.id_mot_cle;

    const resCreateArchiveRG30 = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `Archive liée au mot-clé ${RUN_ID}`,
        id_categorie: idCategorieTest,
        type_contenu: 'document',
        mots_cles: [idMotCleRG30],
      },
    });
    const idArchiveRG30 = resCreateArchiveRG30.data.data.archive.id_archive;

    const resDelTagAgent = await apiRequest(`/mots-cles/${idMotCleRG30}`, {
      method: 'DELETE',
      token: tokenReadOnly,
    });
    assert(resDelTagAgent.status === 403, 'Suppression de mot-clé interdite à un AGENT (HTTP 403 — RG26)');

    const resDelTagActive = await apiRequest(`/mots-cles/${idMotCleRG30}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resDelTagActive.status === 409, 'Refus de suppression d\'un mot-clé lié à une archive active (HTTP 409 — RG30)');

    await apiRequest(`/archives/${idArchiveRG30}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });

    const resDelTagSoftDeleted = await apiRequest(`/mots-cles/${idMotCleRG30}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resDelTagSoftDeleted.status === 409, 'Refus de suppression d\'un mot-clé lié à une archive supprimée logiquement (HTTP 409 — RG30)');

    const resCreateTagLibre = await apiRequest('/mots-cles', {
      method: 'POST',
      token: tokenAdmin,
      body: { libelle: `tag-libre-${RUN_ID}` },
    });
    const idMotCleLibre = resCreateTagLibre.data.data.motCle.id_mot_cle;

    const resDelTagLibre = await apiRequest(`/mots-cles/${idMotCleLibre}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resDelTagLibre.status === 200, 'Suppression d\'un mot-clé non utilisé autorisée pour l\'ADMIN (HTTP 200)');

    // 11.7 Supports et catégories (RG13) liés à une archive supprimée logiquement
    const resCreateSupCompl = await apiRequest('/supports', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        type_support: 'Disque dur',
        reference_support: `HDD-COMPL-${RUN_ID}`,
        emplacement: 'Armoire D, Rayon 2',
      },
    });
    const idSupportCompl = resCreateSupCompl.data.data.support.id_support;

    const resArchiveSupCompl = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `Archive liée au support ${RUN_ID}`,
        id_categorie: idCategorieTest,
        type_contenu: 'document',
        supports: [idSupportCompl],
      },
    });
    const idArchiveSupCompl = resArchiveSupCompl.data.data.archive.id_archive;

    const resDelSupAgent = await apiRequest(`/supports/${idSupportCompl}`, {
      method: 'DELETE',
      token: tokenReadOnly,
    });
    assert(resDelSupAgent.status === 403, 'Suppression de support interdite à un AGENT (HTTP 403 — RG26)');

    await apiRequest(`/archives/${idArchiveSupCompl}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });

    const resDelSupSoftDeleted = await apiRequest(`/supports/${idSupportCompl}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resDelSupSoftDeleted.status === 409, 'Refus de suppression d\'un support lié à une archive supprimée logiquement (HTTP 409)');

    const resCreateCatCompl = await apiRequest('/categories', {
      method: 'POST',
      token: tokenAdmin,
      body: { nom: `Cat-Compl-${RUN_ID}`, description: 'Test RG13 soft delete' },
    });
    const idCatCompl = resCreateCatCompl.data.data.categorie.id_categorie;

    const resArchiveCatCompl = await apiRequest('/archives', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        titre: `Archive de catégorie protégée ${RUN_ID}`,
        id_categorie: idCatCompl,
        type_contenu: 'document',
      },
    });
    const idArchiveCatCompl = resArchiveCatCompl.data.data.archive.id_archive;

    const resDelCatAgent = await apiRequest(`/categories/${idCatCompl}`, {
      method: 'DELETE',
      token: tokenReadOnly,
    });
    assert(resDelCatAgent.status === 403, 'Suppression de catégorie interdite à un AGENT (HTTP 403 — RG26)');

    await apiRequest(`/archives/${idArchiveCatCompl}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });

    const resDelCatSoftDeleted = await apiRequest(`/categories/${idCatCompl}`, {
      method: 'DELETE',
      token: tokenAdmin,
    });
    assert(resDelCatSoftDeleted.status === 409, 'Refus de suppression d\'une catégorie liée à une archive supprimée logiquement (HTTP 409 — RG13)');

    // 11.8 Recherche : archive supprimée logiquement masquée pour l'Agent puis visible après restauration
    const searchTitre = `Archive de catégorie protégée ${RUN_ID}`;
    const resSearchSoftDeleted = await apiRequest(`/archives?search=${encodeURIComponent(searchTitre)}`, {
      token: tokenReadOnly,
    });
    assert(resSearchSoftDeleted.status === 200, 'Recherche d\'archive exécutée avec succès par l\'AGENT (HTTP 200)');
    const archiveTrouveeSoftDeleted = (resSearchSoftDeleted.data.data.archives || []).find(
      (a) => a.id_archive === idArchiveCatCompl
    );
    assert(!archiveTrouveeSoftDeleted, 'L\'archive supprimée logiquement est invisible dans les résultats de recherche');

    const resRestoreCatArchive = await apiRequest(`/archives/${idArchiveCatCompl}/restaurer`, {
      method: 'PATCH',
      token: tokenAdmin,
    });
    assert(resRestoreCatArchive.status === 200, 'Restauration de l\'archive par l\'ADMIN (HTTP 200 — RG22)');

    const resSearchRestored = await apiRequest(`/archives?search=${encodeURIComponent(searchTitre)}`, {
      token: tokenReadOnly,
    });
    assert(resSearchRestored.status === 200, 'Recherche après restauration exécutée avec succès (HTTP 200)');
    const archiveTrouveeRestored = (resSearchRestored.data.data.archives || []).find(
      (a) => a.id_archive === idArchiveCatCompl
    );
    assert(Boolean(archiveTrouveeRestored), 'L\'archive restaurée réapparaît immédiatement dans les résultats de recherche');

    // 11.9 Compte désactivé puis réactivé par l'ADMIN avec le même token (RG14 / RG27)
    const resCreateAgentCycle = await apiRequest('/utilisateurs', {
      method: 'POST',
      token: tokenAdmin,
      body: {
        nom: 'Cycle',
        prenom: 'Agent',
        login: `agent-cycle-${RUN_ID}`,
        mot_de_passe: 'AgentPass123!',
        id_role: 2,
      },
    });
    const idAgentCycle = resCreateAgentCycle.data.data.utilisateur.id_utilisateur;

    await apiRequest(`/utilisateurs/${idAgentCycle}/permissions`, {
      method: 'PUT',
      token: tokenAdmin,
      body: { permissions: ['archive.read'] },
    });

    const resLoginCycle = await apiRequest('/auth/login', {
      method: 'POST',
      body: { login: `agent-cycle-${RUN_ID}`, mot_de_passe: 'AgentPass123!' },
    });
    const tokenCycle = resLoginCycle.data.data.token;

    const resAccessInitial = await apiRequest('/archives', { token: tokenCycle });
    assert(resAccessInitial.status === 200, 'Accès initial autorisé avec token valide (HTTP 200)');

    const resDeact = await apiRequest(`/utilisateurs/${idAgentCycle}/actif`, {
      method: 'PATCH',
      token: tokenAdmin,
      body: { actif: false },
    });
    assert(resDeact.status === 200, 'Désactivation du compte utilisateur par l\'ADMIN (HTTP 200)');

    const resAccessBlocked = await apiRequest('/archives', { token: tokenCycle });
    assert(resAccessBlocked.status === 403, 'Accès immédiatement bloqué sur compte désactivé avec le même token (HTTP 403 — RG14 / RG27)');

    const resReact = await apiRequest(`/utilisateurs/${idAgentCycle}/actif`, {
      method: 'PATCH',
      token: tokenAdmin,
      body: { actif: true },
    });
    assert(resReact.status === 200, 'Réactivation du compte utilisateur par l\'ADMIN (HTTP 200)');

    const resAccessRestored = await apiRequest('/archives', { token: tokenCycle });
    assert(resAccessRestored.status === 200, 'Accès rétabli avec le même token après réactivation du compte (HTTP 200 — RG14 / RG27)');

  } catch (error) {
    executionError = error;
    testFailed = true;
    if (currentSection && currentSection.failed === 0) {
      currentSection.failed++;
      currentSection.total++;
      totalTests++;
      failedTests++;
    }
  }

  // ─── TABLEAU DE SYNTHÈSE & BILAN (après les sections et avant le nettoyage) ─
  printSummaryTable(sections, totalTests, passedTests, failedTests);

  if (failedTests === 0) {
    console.log('\n════════════════════════════════════════════════════════');
    console.log(`🎉 BILAN : ${passedTests} / ${totalTests} TESTS RÉUSSIS AVEC SUCCÈS (100%) !`);
    console.log('════════════════════════════════════════════════════════');
  } else {
    const pct = totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(1) : 0;
    console.log('\n════════════════════════════════════════════════════════');
    console.log(`❌ BILAN : ${passedTests} / ${totalTests} TESTS RÉUSSIS (${pct}%) — ${failedTests} ÉCHEC(S)`);
    console.log('════════════════════════════════════════════════════════');
  }

  // ─── NETTOYAGE DES DONNÉES ET FERMETURE ─────────────────────────────────────
  try {
    await cleanupTestData();
  } catch (cleanErr) {
    console.error('Erreur lors du nettoyage :', cleanErr.message);
  }

  try {
    await closeTestServer();
  } catch (serverErr) {
    console.error('Erreur lors de la fermeture du serveur :', serverErr.message);
  }

  try {
    await sequelize.close();
    if (!isQuiet && !isSummaryOnly) {
      console.log('🔌 Connexion Sequelize fermée proprement.');
    }
  } catch (closeErr) {
    console.error('Erreur lors de la fermeture Sequelize :', closeErr.message);
  }

  if (testFailed || executionError || failedTests > 0) {
    if (executionError) {
      console.error('\n❌ ERREUR DURANT L\'EXÉCUTION DES TESTS :', executionError.message);
    }
    process.exit(1);
  }
}

runTests()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
