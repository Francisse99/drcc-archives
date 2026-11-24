'use strict';

/**
 * scripts/init-admin.js
 *
 * Initialise de manière sécurisée et interactive le premier compte administrateur du système.
 *
 * AMÉLIORATIONS DE SÉCURITÉ ET DE ROBUSTESSE :
 * - Saisie interactive masquée du mot de passe (aucune trace dans l'historique shell / ps / logs).
 * - Double saisie (confirmation) pour prévenir les fautes de frappe involontaires.
 * - Vérification de l'existence préalable d'un compte avec le rôle ADMIN pour empêcher
 *   la création involontaire de plusieurs comptes administrateurs lors de l'initialisation.
 * - Fermeture garantie de la connexion Sequelize via un bloc finally { await sequelize.close() }.
 * - Aucun process.exit() prématuré pour laisser le cycle d'arrêt et le pool de connexions se clore proprement.
 * - Vérification préalable du rôle ADMIN en base et du champ mot_de_passe_hash du modèle.
 */

require('dotenv').config();
const readline = require('readline');
const { Writable } = require('stream');
const bcrypt = require('bcryptjs');
const { Utilisateur, Role, sequelize } = require('../models');

/**
 * Pose une question dans le terminal avec une valeur par défaut facultative.
 *
 * @param {string} questionText - Texte de l'invite
 * @param {string} defaultValue - Valeur par défaut si l'utilisateur appuie sur Entrée
 * @returns {Promise<string>}
 */
function ask(questionText, defaultValue = '') {
  const prompt = defaultValue ? `${questionText} [${defaultValue}]: ` : `${questionText}: `;
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      rl.close();
      const trimmed = answer.trim();
      resolve(trimmed !== '' ? trimmed : defaultValue);
    });
  });
}

/**
 * Pose une question dans le terminal avec masquage de la saisie (pour les mots de passe).
 * Aucun caractère n'est affiché à l'écran, protégeant des regards indiscrets.
 *
 * @param {string} questionText - Texte de l'invite
 * @returns {Promise<string>}
 */
function askHidden(questionText) {
  return new Promise((resolve) => {
    let muted = false;

    // Flux de sortie personnalisé permettant de couper l'écho console
    const mutableStdout = new Writable({
      write(chunk, encoding, callback) {
        if (!muted) {
          process.stdout.write(chunk, encoding);
        }
        callback();
      },
    });

    const rl = readline.createInterface({
      input: process.stdin,
      output: mutableStdout,
      terminal: true,
    });

    process.stdout.write(`${questionText}: `);
    muted = true;

    rl.question('', (answer) => {
      muted = false;
      process.stdout.write('\n');
      rl.close();
      resolve(answer);
    });
  });
}

async function initAdmin() {
  let exitCode = 0;

  try {
    console.log('───────────────────────────────────────────────────────');
    console.log('🏛️  DRCC Haute Matsiatra — Initialisation Administrateur');
    console.log('───────────────────────────────────────────────────────\n');

    // 1. Vérification de la connexion à la base de données
    await sequelize.authenticate();
    console.log('✅ Connexion à PostgreSQL validée');

    // 2. Vérification de la structure du modèle Utilisateur
    if (!Utilisateur.rawAttributes.mot_de_passe_hash) {
      console.error('❌ Le modèle Utilisateur ne comporte pas l\'attribut "mot_de_passe_hash".');
      exitCode = 1;
      return;
    }

    // 3. Vérification de l'existence du rôle ADMIN
    const roleAdmin = await Role.findOne({ where: { nom: 'ADMIN' } });
    if (!roleAdmin) {
      console.error('❌ Le rôle ADMIN est introuvable dans la table "roles".');
      console.error('   Veuillez exécuter les seeders au préalable : npm run db:seed');
      exitCode = 1;
      return;
    }
    console.log(`✅ Rôle ADMIN détecté (ID: ${roleAdmin.id_role})`);

    // 4. RÈGLE CRITIQUE : Vérification de l'existence d'un compte ADMIN déjà enregistré
    const adminExistant = await Utilisateur.findOne({
      where: { id_role: roleAdmin.id_role },
      attributes: ['id_utilisateur', 'login', 'nom', 'prenom', 'email', 'created_at'],
    });

    if (adminExistant) {
      console.log('\n⚠️  UN COMPTE ADMINISTRATEUR EXISTE DÉJÀ DANS LA BASE :');
      console.log(`   - ID          : ${adminExistant.id_utilisateur}`);
      console.log(`   - Login       : ${adminExistant.login}`);
      console.log(`   - Nom complet : ${adminExistant.prenom} ${adminExistant.nom}`);
      console.log(`   - Email       : ${adminExistant.email || 'Non renseigné'}`);
      console.log(`   - Créé le     : ${adminExistant.created_at}`);
      console.log('\nℹ️  Pour préserver l\'intégrité du système, l\'initialisation est ignorée.');
      console.log('   Si vous souhaitez ajouter d\'autres utilisateurs, utilisez l\'API dédiée (/api/v1/utilisateurs).');
      exitCode = 0;
      return;
    }

    console.log('\n📝 Aucun administrateur trouvé. Veuillez saisir les informations du compte :\n');

    // 5. Saisie interactive des informations du compte
    const login = await ask('Login de connexion', process.env.ADMIN_LOGIN || 'admin.drcc');

    // Vérifier l'unicité du login
    const loginExistant = await Utilisateur.findOne({ where: { login } });
    if (loginExistant) {
      console.error(`❌ Un utilisateur avec le login "${login}" existe déjà.`);
      exitCode = 1;
      return;
    }

    const nom = await ask('Nom de famille', process.env.ADMIN_NOM || 'Administrateur');
    const prenom = await ask('Prénom', process.env.ADMIN_PRENOM || 'DRCC');
    const email = await ask('Adresse email (facultatif)', process.env.ADMIN_EMAIL || '');

    // Vérifier l'unicité de l'email si renseigné
    if (email) {
      const emailExistant = await Utilisateur.findOne({ where: { email } });
      if (emailExistant) {
        console.error(`❌ Un utilisateur avec l'email "${email}" existe déjà.`);
        exitCode = 1;
        return;
      }
    }

    // 6. Saisie masquée et sécurisée du mot de passe
    let rawPassword = process.env.ADMIN_PASSWORD;

    if (!rawPassword) {
      console.log('\n🔒 Saisie sécurisée du mot de passe (les caractères ne s\'affichent pas) :');
      rawPassword = await askHidden('Mot de passe');
      const confirmationPassword = await askHidden('Confirmez le mot de passe');

      if (rawPassword !== confirmationPassword) {
        console.error('\n❌ Les deux mots de passe saisis ne correspondent pas.');
        exitCode = 1;
        return;
      }
    } else {
      console.log('ℹ️ Mot de passe récupéré depuis la variable d\'environnement ADMIN_PASSWORD');
    }

    if (!rawPassword || rawPassword.length < 8) {
      console.error('❌ Le mot de passe doit comporter au moins 8 caractères.');
      exitCode = 1;
      return;
    }

    // 7. Hachage sécurisé avec bcrypt (coût = 12)
    console.log('\n⏳ Hachage sécurisé du mot de passe...');
    const saltRounds = 12;
    const mot_de_passe_hash = await bcrypt.hash(rawPassword, saltRounds);

    // 8. Création du compte administrateur en base de données
    const nouvelAdmin = await Utilisateur.create({
      nom,
      prenom,
      email: email || null,
      login,
      mot_de_passe_hash,
      id_role: roleAdmin.id_role,
      actif: true,
    });

    console.log('───────────────────────────────────────────────────────');
    console.log('🎉 Compte Administrateur initialisé avec succès !');
    console.log(`   ID          : ${nouvelAdmin.id_utilisateur}`);
    console.log(`   Login       : ${nouvelAdmin.login}`);
    console.log(`   Nom complet : ${nouvelAdmin.prenom} ${nouvelAdmin.nom}`);
    console.log(`   Email       : ${nouvelAdmin.email || 'N/A'}`);
    console.log(`   Rôle        : ADMIN (ID ${roleAdmin.id_role})`);
    console.log(`   Statut      : Actif`);
    console.log('───────────────────────────────────────────────────────');
    console.log('⚠️  Conservez ces identifiants dans un gestionnaire de mots de passe.');

  } catch (error) {
    console.error('\n❌ Une erreur inattendue est survenue lors de l\'initialisation :', error.message);
    exitCode = 1;
  } finally {
    // 9. Fermeture propre de la connexion Sequelize et libération du pool
    try {
      await sequelize.close();
      console.log('\n🔌 Connexion à la base de données fermée proprement.');
    } catch (closeError) {
      console.error('Erreur lors de la fermeture de la connexion :', closeError.message);
    }

    // Définit le code de statut de sortie Node.js sans interrompre brutalement les flux
    process.exitCode = exitCode;
  }
}

initAdmin();
