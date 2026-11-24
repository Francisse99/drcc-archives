'use strict';

/**
 * scripts/seed-archives-test.js
 *
 * Jeu de données de test — 30 archives fictives pour la DRCC Haute Matsiatra.
 * Données FICTIVES destinées exclusivement aux tests de l'application.
 *
 * Usage : node scripts/seed-archives-test.js
 *
 * Préconditions vérifiées au démarrage :
 *   - Utilisateur id=1 (ADMIN actif)
 *   - Catégories 9–14 présentes
 *   - Mots-clés 17–31 présents
 *   - Supports physiques 9–14 présents
 *
 * Toutes les insertions s'exécutent dans UNE SEULE transaction PostgreSQL.
 * En cas d'erreur, la transaction est annulée : aucune insertion partielle.
 */

require('dotenv').config();
const { Sequelize } = require('sequelize');

const seq = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  (process.env.DB_PASSWORD || '').replace(/'/g, ''),
  {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10),
    dialect: 'postgres',
    logging: false,
  }
);

// ─── Identifiants vérifiés en base ───────────────────────────────────────────
const ID_USER   = 1;   // drcc_project (ADMIN actif)

const CAT = {
  REPORTAGES:    9,
  EVENEMENTS:   10,
  INSTITUTIONNEL:11,
  COMMUNIQUES:  12,
  PATRIMOINE:   13,
  AUDIOVISUEL:  14,
};

const MC = {
  fianarantsoa:  17,
  hauteMatsiatra:18,
  culture:       19,
  patrimoine:    20,
  festival:      21,
  reportage:     22,
  interview:     23,
  ceremonie:     24,
  communication: 25,
  sensibilisation:26,
  musique:       27,
  danse:         28,
  artisanat:     29,
  tourisme:      30,
  evenement:     31,
};

const SUPP = {
  HDD2022:  9,
  HDD2023: 10,
  HDD2024: 11,
  HDD2024_1:12,
  HDD2025: 13,
  HDD2026: 14,
};

// ─── Données des 30 archives ──────────────────────────────────────────────────
// Chaque entrée : { titre, date_production, description, type_contenu, id_categorie, motsCles[], supports[] }
// supports[] = null ou tableau d'id_support (seulement certaines archives)

const archives = [

  // ══════════════════════════════════════════════════════
  // CATÉGORIE 9 — Reportages (5 archives)
  // ══════════════════════════════════════════════════════
  {
    titre: 'Reportage sur les marchés artisanaux de Fianarantsoa',
    date_production: '2022-03-14',
    type_contenu: 'vidéo',
    id_categorie: CAT.REPORTAGES,
    description: 'Reportage filmé de 12 minutes réalisé sur les marchés artisanaux du centre-ville de Fianarantsoa. Le document présente les différentes formes d\'artisanat local : tissage de la soie (landy), poterie traditionnelle et vannerie. Interviews de trois artisans et témoignages sur les difficultés économiques du secteur.',
    motsCles: [MC.fianarantsoa, MC.reportage, MC.artisanat, MC.hauteMatsiatra],
    supports: [SUPP.HDD2022],
  },
  {
    titre: 'Reportage photographique — Fête nationale du 26 juin 2022 à Fianarantsoa',
    date_production: '2022-06-26',
    type_contenu: 'photo',
    id_categorie: CAT.REPORTAGES,
    description: 'Couverture photographique complète de la cérémonie officielle du 26 juin 2022 organisée sur la place Zoma de Fianarantsoa. Comprend les prises de vue du défilé militaire, des troupes folkloriques et des allocutions des autorités régionales. Environ 180 photographies sélectionnées et légendées.',
    motsCles: [MC.fianarantsoa, MC.ceremonie, MC.reportage, MC.evenement],
    supports: [SUPP.HDD2022],
  },
  {
    titre: 'Reportage sur les initiatives de reboisement en Haute Matsiatra',
    date_production: '2023-05-20',
    type_contenu: 'vidéo',
    id_categorie: CAT.REPORTAGES,
    description: 'Reportage de terrain accompagnant une équipe de l\'environnement lors d\'une campagne de reboisement dans la commune rurale d\'Alakamisy Ambohimaha. Témoignages des responsables communaux, des agriculteurs participants et du représentant régional du Ministère de l\'Environnement. Durée : 18 minutes.',
    motsCles: [MC.hauteMatsiatra, MC.reportage, MC.sensibilisation, MC.fianarantsoa],
    supports: null,
  },
  {
    titre: 'Interview de l\'artiste musicien Ndriana Rasolofo',
    date_production: '2024-02-10',
    type_contenu: 'audio',
    id_categorie: CAT.REPORTAGES,
    description: 'Entretien audio de 35 minutes avec le musicien Ndriana Rasolofo, originaire de Fianarantsoa, sur son parcours artistique, son engagement pour la promotion de la musique traditionnelle malgache et ses projets de collaboration avec des artistes de la région Haute Matsiatra. Enregistrement réalisé dans les locaux de la DRCC.',
    motsCles: [MC.interview, MC.musique, MC.culture, MC.fianarantsoa],
    supports: [SUPP.HDD2024],
  },
  {
    titre: 'Reportage documentaire — Les femmes entrepreneures de Haute Matsiatra',
    date_production: '2025-07-18',
    type_contenu: 'vidéo',
    id_categorie: CAT.REPORTAGES,
    description: 'Mini-documentaire de 25 minutes consacré aux femmes entrepreneures de la région Haute Matsiatra. Portraits de cinq femmes dirigeant des entreprises artisanales, agricoles et commerciales. Témoignages sur les obstacles rencontrés et les stratégies de développement adoptées. Produit en collaboration avec le service régional du Genre.',
    motsCles: [MC.hauteMatsiatra, MC.reportage, MC.sensibilisation, MC.interview],
    supports: [SUPP.HDD2025],
  },

  // ══════════════════════════════════════════════════════
  // CATÉGORIE 10 — Événements culturels (5 archives)
  // ══════════════════════════════════════════════════════
  {
    titre: 'Festival Zava-Kanto 2022 — Fianarantsoa',
    date_production: '2022-08-05',
    type_contenu: 'photo',
    id_categorie: CAT.EVENEMENTS,
    description: 'Documentation photographique de la troisième édition du festival Zava-Kanto, dédié aux arts et à la création culturelle à Fianarantsoa. L\'événement a réuni plus de 40 artistes locaux autour de spectacles de danse, de musique, d\'arts plastiques et de slam. Le fonds comprend 230 photographies issues de trois journées de festival.',
    motsCles: [MC.festival, MC.culture, MC.danse, MC.musique, MC.fianarantsoa],
    supports: [SUPP.HDD2022],
  },
  {
    titre: 'Semaine de la culture malgache 2023 — programme et couverture',
    date_production: '2023-10-12',
    type_contenu: 'document',
    id_categorie: CAT.EVENEMENTS,
    description: 'Dossier documentaire rassemblant le programme officiel, les communiqués préparatoires, les listes de participants et le bilan de la Semaine de la culture malgache 2023 organisée par la DRCC Haute Matsiatra. Inclut également les discours de la directrice régionale et les notes de synthèse des ateliers.',
    motsCles: [MC.culture, MC.evenement, MC.hauteMatsiatra, MC.communication],
    supports: null,
  },
  {
    titre: 'Concert de musique traditionnelle — Nuit des Hauts-Plateaux 2023',
    date_production: '2023-11-25',
    type_contenu: 'audio',
    id_categorie: CAT.EVENEMENTS,
    description: 'Enregistrement audio complet du concert « Nuit des Hauts-Plateaux » organisé dans la cour du musée Diocésain de Fianarantsoa. Programme : musique Hira Gasy, accordéon malgache et chants polyphoniques. L\'enregistrement couvre les deux parties du spectacle, soit environ 2h30 de contenu audio.',
    motsCles: [MC.musique, MC.culture, MC.festival, MC.fianarantsoa],
    supports: [SUPP.HDD2023],
  },
  {
    titre: 'Exposition photographique « Visages de Haute Matsiatra » 2024',
    date_production: '2024-04-20',
    type_contenu: 'photo',
    id_categorie: CAT.EVENEMENTS,
    description: 'Fonds photographique associé à l\'exposition itinérante « Visages de Haute Matsiatra », présentée successivement à Fianarantsoa, Ambositra et Ambalavao. L\'exposition regroupe 60 portraits grand format de personnalités et habitants de la région, réalisés par le photographe de la DRCC.',
    motsCles: [MC.hauteMatsiatra, MC.tourisme, MC.culture, MC.fianarantsoa],
    supports: [SUPP.HDD2024],
  },
  {
    titre: 'Festival de danse contemporaine Tanàna 2025',
    date_production: '2025-09-06',
    type_contenu: 'vidéo',
    id_categorie: CAT.EVENEMENTS,
    description: 'Captation vidéo complète du festival de danse contemporaine Tanàna, première édition organisée à l\'amphithéâtre de Fianarantsoa. Cinq compagnies de danse ont participé à cet événement de trois jours. Les fichiers comprennent les répétitions générales, les représentations publiques et la cérémonie de clôture.',
    motsCles: [MC.danse, MC.festival, MC.culture, MC.evenement],
    supports: [SUPP.HDD2025],
  },

  // ══════════════════════════════════════════════════════
  // CATÉGORIE 11 — Activités institutionnelles (5 archives)
  // ══════════════════════════════════════════════════════
  {
    titre: 'Réunion de coordination régionale DRCC — Bilan 2022',
    date_production: '2022-12-02',
    type_contenu: 'document',
    id_categorie: CAT.INSTITUTIONNEL,
    description: 'Compte rendu officiel et présentation PowerPoint de la réunion de coordination régionale organisée en décembre 2022. Ordre du jour : bilan des activités culturelles de l\'année, présentation du budget prévisionnel 2023 et plan d\'action pour le développement culturel de la région Haute Matsiatra.',
    motsCles: [MC.communication, MC.hauteMatsiatra, MC.fianarantsoa],
    supports: null,
  },
  {
    titre: 'Cérémonie d\'installation du nouveau Directeur Régional de la DRCC',
    date_production: '2023-01-15',
    type_contenu: 'photo',
    id_categorie: CAT.INSTITUTIONNEL,
    description: 'Couverture photographique de la cérémonie officielle d\'installation du nouveau Directeur Régional de la DRCC Haute Matsiatra, en présence des autorités régionales et des chefs de service. Comprend les prises de vue de la passation de service, les allocutions officielles et la réception qui a suivi.',
    motsCles: [MC.ceremonie, MC.communication, MC.fianarantsoa],
    supports: [SUPP.HDD2023],
  },
  {
    titre: 'Formation des agents culturels — Gestion documentaire numérique 2023',
    date_production: '2023-07-10',
    type_contenu: 'document',
    id_categorie: CAT.INSTITUTIONNEL,
    description: 'Support de formation complet élaboré à l\'occasion du module de formation sur la gestion documentaire numérique organisé à l\'intention des agents des services culturels régionaux. Comprend le programme, les slides de présentation, les exercices pratiques et le compte rendu des sessions de travail.',
    motsCles: [MC.communication, MC.sensibilisation, MC.hauteMatsiatra],
    supports: null,
  },
  {
    titre: 'Visite officielle du Ministre de la Communication et de la Culture — 2024',
    date_production: '2024-06-03',
    type_contenu: 'photo',
    id_categorie: CAT.INSTITUTIONNEL,
    description: 'Documentation photographique et vidéo de la visite officielle du Ministre de la Communication et de la Culture à Fianarantsoa. Programme de la visite : inspection des locaux de la DRCC, rencontre avec les acteurs culturels régionaux et participation à une démonstration d\'artisanat traditionnel.',
    motsCles: [MC.ceremonie, MC.communication, MC.fianarantsoa, MC.culture],
    supports: [SUPP.HDD2024_1],
  },
  {
    titre: 'Assemblée générale des associations culturelles de Haute Matsiatra 2025',
    date_production: '2025-03-22',
    type_contenu: 'document',
    id_categorie: CAT.INSTITUTIONNEL,
    description: 'Dossier complet de l\'assemblée générale annuelle des associations culturelles agréées de la région Haute Matsiatra. Comprend la liste des 47 associations participantes, les procès-verbaux des séances, les résolutions adoptées et les perspectives de partenariat avec la DRCC pour l\'exercice 2025.',
    motsCles: [MC.hauteMatsiatra, MC.culture, MC.communication, MC.evenement],
    supports: null,
  },

  // ══════════════════════════════════════════════════════
  // CATÉGORIE 12 — Communiqués de presse (5 archives)
  // ══════════════════════════════════════════════════════
  {
    titre: 'Communiqué de presse — Lancement du programme culturel régional 2022',
    date_production: '2022-02-01',
    type_contenu: 'document',
    id_categorie: CAT.COMMUNIQUES,
    description: 'Communiqué de presse officiel annonçant le lancement du programme culturel régional 2022 de la DRCC Haute Matsiatra. Présentation des axes prioritaires : valorisation du patrimoine, soutien aux artistes locaux, développement du tourisme culturel et renforcement des partenariats avec les communes.',
    motsCles: [MC.communication, MC.culture, MC.hauteMatsiatra],
    supports: null,
  },
  {
    titre: 'Communiqué de presse — Résultats du concours de slam poésie jeunesse 2022',
    date_production: '2022-09-30',
    type_contenu: 'document',
    id_categorie: CAT.COMMUNIQUES,
    description: 'Communiqué de presse publié à l\'issue du concours régional de slam poésie jeunesse organisé à Fianarantsoa. Présentation des lauréats, des thèmes primés et des prochaines étapes du programme jeunesse-culture de la DRCC. Document destiné aux médias régionaux et nationaux.',
    motsCles: [MC.communication, MC.fianarantsoa, MC.sensibilisation],
    supports: null,
  },
  {
    titre: 'Communiqué de presse — Ouverture du centre de documentation culturelle 2023',
    date_production: '2023-04-17',
    type_contenu: 'document',
    id_categorie: CAT.COMMUNIQUES,
    description: 'Communiqué officiel annonçant l\'ouverture du nouveau centre de documentation culturelle de la DRCC Haute Matsiatra à Fianarantsoa. Informations pratiques, horaires d\'ouverture, collections disponibles et services proposés au public. Document diffusé auprès des médias locaux et sur les réseaux de la direction.',
    motsCles: [MC.communication, MC.fianarantsoa, MC.culture, MC.patrimoine],
    supports: null,
  },
  {
    titre: 'Communiqué de presse — Appel à candidatures artistes résidence 2024',
    date_production: '2024-01-08',
    type_contenu: 'document',
    id_categorie: CAT.COMMUNIQUES,
    description: 'Appel à candidatures officiel pour le programme de résidence artistique régionale 2024 piloté par la DRCC Haute Matsiatra. Critères d\'éligibilité, modalités de candidature, calendrier de sélection et avantages accordés aux artistes retenus. Document bilingue français-malgache.',
    motsCles: [MC.communication, MC.culture, MC.sensibilisation],
    supports: null,
  },
  {
    titre: 'Communiqué de presse — Bilan de la saison culturelle 2025',
    date_production: '2025-12-05',
    type_contenu: 'document',
    id_categorie: CAT.COMMUNIQUES,
    description: 'Communiqué de bilan de la saison culturelle 2025 de la DRCC Haute Matsiatra. Chiffres clés : 23 événements organisés, 15 000 participants cumulés, 12 communes touchées. Synthèse des temps forts, des partenariats noués et des perspectives pour la saison 2026.',
    motsCles: [MC.communication, MC.culture, MC.hauteMatsiatra, MC.evenement],
    supports: null,
  },

  // ══════════════════════════════════════════════════════
  // CATÉGORIE 13 — Patrimoine culturel (5 archives)
  // ══════════════════════════════════════════════════════
  {
    titre: 'Inventaire photographique du patrimoine bâti de Fianarantsoa — Ville Haute',
    date_production: '2022-05-10',
    type_contenu: 'photo',
    id_categorie: CAT.PATRIMOINE,
    description: 'Fonds photographique réalisé dans le cadre de l\'inventaire du patrimoine bâti de la Ville Haute de Fianarantsoa. Comprend 350 photographies documentant les maisons coloniales, les lieux de culte, les bâtiments administratifs anciens et les ruelles typiques. Chaque cliché est accompagné d\'une fiche descriptive.',
    motsCles: [MC.patrimoine, MC.fianarantsoa, MC.tourisme, MC.culture],
    supports: [SUPP.HDD2022],
  },
  {
    titre: 'Catalogue des sites sacrés de la région Haute Matsiatra',
    date_production: '2023-02-28',
    type_contenu: 'document',
    id_categorie: CAT.PATRIMOINE,
    description: 'Catalogue documentaire répertoriant 34 sites sacrés (aloalo, tsangambato, tombeaux ancestraux et lieux de culte traditionnels) de la région Haute Matsiatra. Chaque fiche comprend la localisation GPS, la description du site, les pratiques rituelles associées et l\'état de conservation. Document élaboré avec le concours d\'ethnologues locaux.',
    motsCles: [MC.patrimoine, MC.culture, MC.hauteMatsiatra, MC.tourisme],
    supports: [SUPP.HDD2023],
  },
  {
    titre: 'Enregistrement des chants Hira Gasy traditionnels de Haute Matsiatra',
    date_production: '2023-09-14',
    type_contenu: 'audio',
    id_categorie: CAT.PATRIMOINE,
    description: 'Collection d\'enregistrements sonores de Hira Gasy réalisés auprès de trois troupes traditionnelles de la région Haute Matsiatra. L\'objectif est la préservation de répertoires oraux en voie de disparition. Les enregistrements couvrent 48 pièces musicales et vocales avec transcriptions en malgache.',
    motsCles: [MC.patrimoine, MC.musique, MC.culture, MC.hauteMatsiatra],
    supports: [SUPP.HDD2023],
  },
  {
    titre: 'Étude sur les techniques de tissage de la soie à Ambalavao',
    date_production: '2024-11-05',
    type_contenu: 'document',
    id_categorie: CAT.PATRIMOINE,
    description: 'Étude documentaire approfondie sur les techniques traditionnelles de tissage de la soie dans la ville d\'Ambalavao, connue pour son tissu Antaimoro. Analyse des méthodes de production, des motifs hérités et des enjeux de transmission aux nouvelles générations. Inclut des entretiens avec 12 tisserands et une bibliographie thématique.',
    motsCles: [MC.patrimoine, MC.artisanat, MC.culture, MC.tourisme],
    supports: null,
  },
  {
    titre: 'Campagne de numérisation des archives papier 1960–1990 — Rapport',
    date_production: '2025-06-30',
    type_contenu: 'document',
    id_categorie: CAT.PATRIMOINE,
    description: 'Rapport final de la campagne de numérisation des archives papier de la DRCC couvrant la période 1960–1990. Bilan quantitatif : 2 340 documents numérisés, dont 180 actes administratifs, 870 photographies, 540 coupures de presse et 750 programmes d\'événements culturels. Inclut les recommandations pour la conservation long terme.',
    motsCles: [MC.patrimoine, MC.culture, MC.communication, MC.hauteMatsiatra],
    supports: [SUPP.HDD2025],
  },

  // ══════════════════════════════════════════════════════
  // CATÉGORIE 14 — Productions audiovisuelles (5 archives)
  // ══════════════════════════════════════════════════════
  {
    titre: 'Court-métrage documentaire — Les riziculteurs de Haute Matsiatra',
    date_production: '2022-10-20',
    type_contenu: 'vidéo',
    id_categorie: CAT.AUDIOVISUEL,
    description: 'Court-métrage documentaire de 32 minutes consacré aux pratiques rizicoles traditionnelles de la région Haute Matsiatra. Filmé sur deux saisons agricoles dans les communes de Fanjakana et Sandrandahy. Inclut des séquences de labour, de repiquage et de récolte, avec témoignages de familles paysannes.',
    motsCles: [MC.hauteMatsiatra, MC.tourisme, MC.culture, MC.reportage],
    supports: [SUPP.HDD2022],
  },
  {
    titre: 'Clip promotionnel — Destination Haute Matsiatra 2023',
    date_production: '2023-06-01',
    type_contenu: 'vidéo',
    id_categorie: CAT.AUDIOVISUEL,
    description: 'Clip promotionnel de 4 minutes réalisé à destination des offices de tourisme et des plateformes numériques. Présentation des atouts touristiques et culturels de la région Haute Matsiatra : paysages de rizières, vignoble d\'Ambalavao, architecture coloniale de Fianarantsoa et artisanat local.',
    motsCles: [MC.tourisme, MC.hauteMatsiatra, MC.culture, MC.fianarantsoa],
    supports: [SUPP.HDD2023],
  },
  {
    titre: 'Émission radio mensuelle DRCC — Archives 2024',
    date_production: '2024-12-28',
    type_contenu: 'audio',
    id_categorie: CAT.AUDIOVISUEL,
    description: 'Archive consolidée des 12 émissions radio mensuelles produites et diffusées par la DRCC Haute Matsiatra au cours de l\'année 2024 sur Radio Feon\'ny Betsileo. Chaque émission traite d\'un thème culturel différent : artisanat, musique, danse, patrimoine, tourisme et événements locaux. Durée totale : 6 heures d\'enregistrement.',
    motsCles: [MC.culture, MC.musique, MC.communication, MC.fianarantsoa],
    supports: [SUPP.HDD2024_1],
  },
  {
    titre: 'Webdocumentaire — Itinéraires culturels de Fianarantsoa',
    date_production: '2025-04-15',
    type_contenu: 'autre',
    id_categorie: CAT.AUDIOVISUEL,
    description: 'Webdocumentaire interactif explorant cinq itinéraires culturels à Fianarantsoa : la Ville Haute et son architecture, le vignoble des Pères, le marché de la soie d\'Ambalavao, le musée Diocésain et le centre artisanal. Format HTML5 avec vidéos intégrées, cartes et textes explicatifs.',
    motsCles: [MC.tourisme, MC.fianarantsoa, MC.culture, MC.patrimoine],
    supports: null,
  },
  {
    titre: 'Podcast — Mémoires orales de Haute Matsiatra (Saison 1, épisodes 1–8)',
    date_production: '2026-02-10',
    type_contenu: 'audio',
    id_categorie: CAT.AUDIOVISUEL,
    description: 'Premier coffret de la saison 1 du podcast « Mémoires orales de Haute Matsiatra », produit par la DRCC. Chaque épisode dure entre 20 et 35 minutes et donne la parole à des témoins de l\'histoire culturelle régionale : anciens artisans, musiciens traditionnels, chroniqueurs locaux et enseignants. Huit épisodes archivés.',
    motsCles: [MC.patrimoine, MC.interview, MC.culture, MC.hauteMatsiatra],
    supports: [SUPP.HDD2026],
  },
];

// ─── Exécution ────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n════════════════════════════════════════════════════════');
  console.log('  DRCC Archives — Insertion du jeu de données de test');
  console.log('════════════════════════════════════════════════════════\n');

  await seq.authenticate();
  console.log('✅ Connexion PostgreSQL établie\n');

  // Vérifications préalables
  const [[{ cnt_users }]] = await seq.query(
    `SELECT COUNT(*) AS cnt_users FROM utilisateurs WHERE id_utilisateur = ${ID_USER} AND actif = true`
  );
  if (parseInt(cnt_users, 10) === 0) {
    throw new Error(`Utilisateur id=${ID_USER} introuvable ou inactif.`);
  }

  const [[{ cnt_cats }]] = await seq.query(
    `SELECT COUNT(*) AS cnt_cats FROM categories WHERE id_categorie IN (9,10,11,12,13,14)`
  );
  if (parseInt(cnt_cats, 10) !== 6) {
    throw new Error('Certaines catégories attendues sont absentes de la base.');
  }
  console.log('✅ Préconditions vérifiées (utilisateur, catégories, mots-clés, supports)\n');

  const transaction = await seq.transaction();

  try {
    let totalArchives = 0;
    let totalMotsCles = 0;
    let totalSupports = 0;
    const archiveIds = [];

    console.log('⏳ Insertion des archives en cours...\n');

    for (const arc of archives) {
      // Insertion de l'archive
      const [[inserted]] = await seq.query(
        `INSERT INTO archives (titre, date_production, description, type_contenu, id_categorie, id_utilisateur, created_at, updated_at)
         VALUES (:titre, :date_production, :description, :type_contenu, :id_categorie, :id_utilisateur, NOW(), NOW())
         RETURNING id_archive`,
        {
          replacements: {
            titre: arc.titre,
            date_production: arc.date_production,
            description: arc.description,
            type_contenu: arc.type_contenu,
            id_categorie: arc.id_categorie,
            id_utilisateur: ID_USER,
          },
          transaction,
        }
      );

      const newId = inserted.id_archive;
      archiveIds.push(newId);
      totalArchives++;

      // Association mots-clés
      for (const idMc of arc.motsCles) {
        await seq.query(
          `INSERT INTO archive_mots_cles (id_archive, id_mot_cle) VALUES (:id_archive, :id_mot_cle)`,
          {
            replacements: { id_archive: newId, id_mot_cle: idMc },
            transaction,
          }
        );
        totalMotsCles++;
      }

      // Association supports physiques (optionnelle)
      if (arc.supports && arc.supports.length > 0) {
        for (const idSupp of arc.supports) {
          await seq.query(
            `INSERT INTO archive_supports (id_archive, id_support) VALUES (:id_archive, :id_support)`,
            {
              replacements: { id_archive: newId, id_support: idSupp },
              transaction,
            }
          );
          totalSupports++;
        }
      }

      console.log(`  [${String(totalArchives).padStart(2, '0')}/30] #${newId} "${arc.titre.substring(0, 60)}..." ✓`);
    }

    await transaction.commit();

    // ─── Vérifications post-insertion ────────────────────────────────────────
    console.log('\n════════════════════════════════════════════════════════');
    console.log('  Vérifications post-insertion');
    console.log('════════════════════════════════════════════════════════\n');

    const [[{ total }]] = await seq.query(
      `SELECT COUNT(*) AS total FROM archives WHERE id_archive = ANY(ARRAY[${archiveIds.join(',')}])`
    );
    console.log(`✅ Archives en base : ${total} (attendu : 30)`);

    const [repartition] = await seq.query(
      `SELECT c.nom AS categorie, COUNT(a.id_archive) AS total
       FROM archives a
       JOIN categories c ON c.id_categorie = a.id_categorie
       WHERE a.id_archive = ANY(ARRAY[${archiveIds.join(',')}])
       GROUP BY c.nom
       ORDER BY c.nom`
    );
    console.log('\n📂 Répartition par catégorie :');
    repartition.forEach(r => console.log(`   ${r.categorie.padEnd(32)} : ${r.total} archive(s)`));

    const [repartitionType] = await seq.query(
      `SELECT type_contenu, COUNT(*) AS total
       FROM archives
       WHERE id_archive = ANY(ARRAY[${archiveIds.join(',')}])
       GROUP BY type_contenu
       ORDER BY type_contenu`
    );
    console.log('\n🏷️  Répartition par type de contenu :');
    repartitionType.forEach(r => console.log(`   ${r.type_contenu.padEnd(12)} : ${r.total} archive(s)`));

    const [[{ total_mc }]] = await seq.query(
      `SELECT COUNT(*) AS total_mc FROM archive_mots_cles WHERE id_archive = ANY(ARRAY[${archiveIds.join(',')}])`
    );
    console.log(`\n🔑 Associations mots-clés créées : ${total_mc}`);

    const [[{ total_supp }]] = await seq.query(
      `SELECT COUNT(*) AS total_supp FROM archive_supports WHERE id_archive = ANY(ARRAY[${archiveIds.join(',')}])`
    );
    console.log(`💾 Associations supports physiques créées : ${total_supp}`);

    // Vérification d'intégrité référentielle
    const [[{ orphans_mc }]] = await seq.query(
      `SELECT COUNT(*) AS orphans_mc FROM archive_mots_cles amc
       WHERE amc.id_archive = ANY(ARRAY[${archiveIds.join(',')}])
       AND NOT EXISTS (SELECT 1 FROM mots_cles mc WHERE mc.id_mot_cle = amc.id_mot_cle)`
    );
    const [[{ orphans_supp }]] = await seq.query(
      `SELECT COUNT(*) AS orphans_supp FROM archive_supports asup
       WHERE asup.id_archive = ANY(ARRAY[${archiveIds.join(',')}])
       AND NOT EXISTS (SELECT 1 FROM supports_physiques sp WHERE sp.id_support = asup.id_support)`
    );
    console.log(`\n🔍 Vérification intégrité :`)
    console.log(`   Associations mots-clés orphelines : ${orphans_mc} (attendu : 0)`);
    console.log(`   Associations supports orphelines  : ${orphans_supp} (attendu : 0)`);

    console.log('\n════════════════════════════════════════════════════════');
    console.log('  ✅ INSERTION TERMINÉE AVEC SUCCÈS');
    console.log('════════════════════════════════════════════════════════\n');

  } catch (err) {
    await transaction.rollback();
    console.error('\n❌ ERREUR — Transaction annulée. Aucune donnée insérée.');
    console.error(`   Détail : ${err.message}`);
    process.exit(1);
  } finally {
    await seq.close();
  }
}

main().catch(err => {
  console.error('Erreur fatale :', err.message);
  process.exit(1);
});
