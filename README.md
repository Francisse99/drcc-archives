# Plateforme de Gestion et d'Archivage Numérique — DRCC Haute Matsiatra

> **Projet de fin d'études — Licence 3 Informatique**  
> **Institution** : École Nationale d'Informatique (ENI) — Fianarantsoa, Madagascar  
> **Bénéficiaire** : Direction Régionale de la Communication et de la Culture (DRCC) — Région Haute Matsiatra  

---

## 1. Présentation et Contexte

La **Direction Régionale de la Communication et de la Culture (DRCC) de la Haute Matsiatra** conserve un volume important d'archives audiovisuelles et documentaires (reportages, photographies historiques, discours officiels, enregistrements audio, décrets et documents administratifs).

### Problématique
Historiquement, ces archives étaient stockées de façon fragmentée sur des supports physiques hétérogènes (disques durs externes, CD, DVD, clés USB) classés manuellement par année. Cette situation engendrait :
- Des temps de recherche excessifs pour retrouver un contenu spécifique.
- L'absence d'inventaire centralisé et de localisation physique des supports.
- Des risques majeurs de dégradation ou de perte définitive des données en cas de défaillance matérielle.
- L'absence de sécurisation des accès et de traçabilité des modifications.

### Objectif
Cette application web fournit une solution centralisée pour :
1. Référencer et numériser les archives avec indexation multicritère.
2. Localiser précisément les supports physiques externes (armoires, étagères, références d'inventaire).
3. Téléverser, stocker de manière sécurisée et télécharger les fichiers numériques.
4. Restreindre et tracer les accès selon deux profils d'utilisateurs (**ADMIN** et **AGENT**).
5. Fournir des statistiques décisionnelles en temps réel sur l'état du fonds d'archives.

*Note de portée métier : Conformément au cahier des charges, la plateforme est dédiée au service communication ; les archives ne sont rattachées à aucun service administratif.*

---

## 2. Technologies Utilisées

| Composant | Technologie | Description / Rôle |
| :--- | :--- | :--- |
| **Environnement** | Node.js (v18+) | Moteur d'exécution JavaScript côté serveur |
| **Framework Web** | Express.js 5 | Routage HTTP et gestion des requêtes/réponses REST |
| **Base de Données** | PostgreSQL (v16+) | Système de gestion de base de données relationnelle |
| **ORM** | Sequelize 6 | Mappage objet-relationnel, migrations et seeders |
| **Authentification** | JSON Web Token (JWT) | Sécurisation stateless des échanges API (`jsonwebtoken`) |
| **Hachage** | bcryptjs | Hachage unidirectionnel salé (coût = 12) |
| **Sécurité HTTP** | Helmet & CORS | En-têtes HTTP sécurisés et contrôle d'origine restreint |
| **Validation** | express-validator | Validation et assainissement stricts des requêtes HTTP |
| **Stockage Fichiers** | Multer | Gestion de l'importation multipart et stockage disque sécurisé |
| **Journalisation** | Morgan | Logs des requêtes HTTP en environnement de développement |
| **Documentation** | Swagger / OpenAPI 3.0 | Interface interactive de documentation (`swagger-ui-express`) |

---

## 3. Architecture du Backend

Le backend adopte une **architecture en couches modulaire** respectant le principe de responsabilité unique (*Separation of Concerns*) :

```text
server/
├── config/                  # Configuration Sequelize et pool de connexion PostgreSQL
│   ├── config.js            # Définition des environnements (lit les variables .env)
│   └── database.js          # Instance Sequelize unique partagée
├── controllers/             # Réception HTTP, extraction des paramètres et réponses JSON
├── docs/                    # Spécification OpenAPI 3.0 (swagger.json)
├── middlewares/             # Authentification JWT, contrôle RBAC, validation, upload, erreurs
├── migrations/              # 9 scripts de migrations ordonnés créant le schéma relationnel
├── models/                  # 9 modèles Sequelize et déclarations des associations
├── routes/                  # Déclaration des endpoints REST et validation express-validator
├── scripts/                 # Scripts d'administration sécurisés (ex: init-admin.js)
├── seeders/                 # Données initiales idempotentes (rôles ADMIN et AGENT)
├── services/                # Logique métier pure et interactions avec la base de données
├── storage/                 # Dossier local de stockage sécurisé des fichiers numériques
├── tests/                   # Suites de tests automatisés (unitaires et intégration E2E)
├── utils/                   # Classes d'erreurs (ApiError), asyncHandler, generateToken
├── app.js                   # Configuration Express, middlewares globaux et montage des routes
├── server.js                # Point d'entrée : vérification DB et démarrage du serveur HTTP
├── package.json             # Dépendances et scripts npm
└── .env.example             # Modèle des variables d'environnement
```

---

## 4. Modèle Relationnel (PostgreSQL)

La base de données comporte **exactement neuf tables**, créées et versionnées via migrations Sequelize :

```mermaid
erDiagram
    roles ||--o{ utilisateurs : "possede"
    utilisateurs ||--o{ archives : "enregistre"
    categories ||--o{ archives : "classe"
    archives ||--o{ fichiers_numeriques : "contient"
    archives ||--o{ archive_supports : "lie"
    supports_physiques ||--o{ archive_supports : "conserve"
    archives ||--o{ archive_mots_cles : "indexe"
    mots_cles ||--o{ archive_mots_cles : "qualifie"

    roles {
        int id_role PK
        string nom UK
    }
    utilisateurs {
        int id_utilisateur PK
        string nom
        string prenom
        string email UK
        string login UK
        text mot_de_passe_hash
        int id_role FK
        boolean actif
    }
    categories {
        int id_categorie PK
        string nom UK
        text description
        boolean actif
    }
    archives {
        int id_archive PK
        string titre
        date date_production
        text description
        string type_contenu
        int id_categorie FK
        int id_utilisateur FK
    }
    fichiers_numeriques {
        int id_fichier PK
        int id_archive FK
        string nom_fichier
        string extension
        string mime_type
        bigint taille
        text chemin_stockage
        timestamp date_importation
    }
    supports_physiques {
        int id_support PK
        string type_support
        string reference_support UK
        string capacite
        text emplacement
    }
    mots_cles {
        int id_mot_cle PK
        string libelle UK
    }
```

---

## 5. Prérequis

Avant d'installer et d'exécuter le projet, assurez-vous d'avoir installé sur votre machine :

- **Node.js** : version 18.x ou supérieure (vérifier avec `node -v`).
- **npm** : version 9.x ou supérieure (vérifier avec `npm -v`).
- **PostgreSQL** : version 14.x ou supérieure (vérifier avec `psql --version`).

---

## 6. Guide d'Installation Pas à Pas

### Étape 1 : Accéder au dossier backend

Ouvrez un terminal et positionnez-vous dans le répertoire `server` :

```bash
cd server
```

### Étape 2 : Installer les dépendances

Installez l'ensemble des paquets requis via npm :

```bash
npm install
```

### Étape 3 : Configurer les variables d'environnement (`.env`)

Copiez le fichier d'exemple `.env.example` pour générer votre fichier `.env` :

```bash
# Sous Windows PowerShell :
Copy-Item .env.example .env

# Sous Linux / macOS :
cp .env.example .env
```

Éditez le fichier `.env` en renseignant vos paramètres locaux de connexion PostgreSQL :

```env
# Connexion PostgreSQL
DB_HOST=localhost
DB_PORT=4432
DB_NAME=drcc_archives
DB_USER=drcc_user
DB_PASSWORD=votre_mot_de_passe

# Serveur Express
PORT=3000
NODE_ENV=development

# Clé secrète JWT (chaîne longue et aléatoire)
JWT_SECRET=votre_cle_secrete_aleatoire_tres_longue_drcc
JWT_EXPIRES_IN=24h

# Origine Frontend autorisée (CORS)
CLIENT_URL=http://localhost:5173

# Stockage local des fichiers numériques
STORAGE_PATH=./storage
MAX_FILE_SIZE=104857600
```

### Étape 4 : Création de la base de données PostgreSQL

Si la base `drcc_archives` n'est pas encore créée dans votre instance PostgreSQL :

```sql
CREATE DATABASE drcc_archives WITH OWNER drcc_user;
```

### Étape 5 : Exécuter les migrations Sequelize

Exécutez les 9 migrations ordonnées pour créer la structure des tables :

```bash
npm run db:migrate
```

*Pour annuler la dernière migration si nécessaire : `npm run db:migrate:undo`.*

### Étape 6 : Exécuter les seeders (Données initiales)

Insérez les rôles système obligatoires (`ADMIN` et `AGENT`) :

```bash
npm run db:seed
```

### Étape 7 : Initialiser le premier compte administrateur

Exécutez le script d'initialisation interactif et sécurisé :

```bash
npm run admin:init
```

Le terminal vous invite à saisir :
1. **Login** [admin.drcc] *(appuyez sur Entrée ou personnalisez)*
2. **Nom** [Administrateur]
3. **Prénom** [DRCC]
4. **Email (facultatif)**
5. **Mot de passe** *(saisie masquée sans écho à l'écran)*
6. **Confirmation du mot de passe** *(saisie masquée)*

Le mot de passe est haché avec `bcrypt` (coût 12) et l'administrateur est enregistré en base. La connexion PostgreSQL est ensuite fermée proprement.

---

## 7. Démarrage du Serveur

### Mode Développement (avec rechargement automatique)
```bash
npm run dev
```

### Mode Production
```bash
npm start
```

Le serveur démarre et affiche dans la console :
```text
✅  Connexion PostgreSQL établie avec succès
─────────────────────────────────────────
🚀  Serveur DRCC démarré
    URL       : http://localhost:3000
    Santé     : http://localhost:3000/api/v1/health
    Swagger   : http://localhost:3000/api-docs
    Env       : development
─────────────────────────────────────────
```

---

## 8. Documentation Interactive Swagger / OpenAPI

La documentation interactive complète conforme à la spécification OpenAPI 3.0 est directement servie par l'application :

👉 **URL de consultation locale** : **[http://localhost:3000/api-docs](http://localhost:3000/api-docs)**  
*(Également accessible via `http://localhost:3000/api/v1/docs`)*

### Comment tester l'API directement depuis Swagger :
1. Ouvrez `http://localhost:3000/api-docs` dans votre navigateur.
2. Dépliez la section **Authentification** et la route `POST /auth/login`.
3. Cliquez sur **Try it out**, saisissez vos identifiants d'administrateur et cliquez sur **Execute**.
4. Copiez la valeur du `token` retournée dans la réponse JSON.
5. Remontez tout en haut de la page Swagger et cliquez sur le bouton vert **Authorize**.
6. Collez votre token dans le champ **Value** et cliquez sur **Authorize**.
7. Toutes les routes protégées peuvent désormais être exécutées directement depuis l'interface !

---

## 9. Répertoire Exhaustif des Endpoints REST (`/api/v1`)

### Format standard des réponses JSON

**Succès (HTTP 200 / 201)** :
```json
{
  "success": true,
  "message": "Opération effectuée avec succès",
  "data": {}
}
```

**Erreur (HTTP 400 / 401 / 403 / 404 / 409 / 500)** :
```json
{
  "success": false,
  "message": "Description de l'erreur",
  "errors": [
    { "champ": "titre", "message": "Le titre de l'archive est obligatoire (RG06)" }
  ]
}
```

### Table des Routes

| Module | Méthode | Endpoint | Protection | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Santé** | `GET` | `/health` | Public | Vérification de l'état du serveur |
| **Auth** | `POST` | `/auth/login` | Public | Authentification et obtention du JWT |
| | `GET` | `/auth/me` | Bearer | Profil complet de l'utilisateur connecté |
| | `POST` | `/auth/logout` | Bearer | Déconnexion (suppression token côté client) |
| **Rôles** | `GET` | `/roles` | Bearer | Liste des rôles système |
| **Utilisateurs** | `GET` | `/utilisateurs` | ADMIN | Liste paginée avec recherche |
| | `GET` | `/utilisateurs/:id` | ADMIN | Détails d'un utilisateur |
| | `POST` | `/utilisateurs` | ADMIN | Créer un compte utilisateur |
| | `PUT` | `/utilisateurs/:id` | ADMIN | Modifier un compte utilisateur |
| | `PATCH` | `/utilisateurs/:id/actif` | ADMIN | Activer ou suspendre un compte (RG14, RG27) |
| **Catégories** | `GET` | `/categories` | Bearer | Liste des catégories |
| | `GET` | `/categories/:id` | Bearer | Détails d'une catégorie et archives |
| | `POST` | `/categories` | ADMIN | Créer une catégorie |
| | `PUT` | `/categories/:id` | ADMIN | Modifier une catégorie |
| | `PATCH` | `/categories/:id/actif` | ADMIN | Activer / Désactiver une catégorie |
| | `DELETE` | `/categories/:id` | ADMIN | Supprimer (bloqué si archives liées - RG13) |
| **Supports** | `GET` | `/supports` | Bearer | Liste des supports et emplacements (RG09, RG10) |
| | `GET` | `/supports/:id` | Bearer | Détails d'un support physique |
| | `POST` | `/supports` | ADMIN | Référencer un support (CD, HDD, etc.) |
| | `PUT` | `/supports/:id` | ADMIN | Modifier les informations de localisation |
| | `DELETE` | `/supports/:id` | ADMIN | Supprimer (bloqué si archives liées) |
| **Mots-clés** | `GET` | `/mots-cles` | Bearer | Référentiel des mots-clés |
| | `GET` | `/mots-cles/:id` | Bearer | Détails d'un mot-clé |
| | `POST` | `/mots-cles` | ADMIN | Créer un mot-clé (normalisé) |
| | `PUT` | `/mots-cles/:id` | ADMIN | Modifier un mot-clé |
| **Archives** | `GET` | `/archives` | `archive.read` | Recherche multicritère, filtres et pagination |
| | `GET` | `/archives/:id` | `archive.read` | Détails complets (fichiers, supports, tags) |
| | `POST` | `/archives` | `archive.create` | Enregistrer une archive (RG06, RG11) |
| | `PUT` | `/archives/:id` | `archive.update` | Modifier une archive (RG20) |
| | `POST` | `/archives/:id/fichiers` | `archive.create` | Téléverser des fichiers numériques (RG08) |
| | `GET` | `/archives/:id/fichiers` | `archive.read` | Lister les fichiers d'une archive |
| | `POST` | `/archives/:id/supports` | `archive.update` | Associer des supports physiques (RG09, RG10) |
| | `GET` | `/archives/:id/supports` | `archive.read` | Lister les supports associés à l'archive |
| | `DELETE` | `/archives/:id/supports/:idSupport` | `archive.update` | Dissocier un support physique |
| **Fichiers** | `GET` | `/fichiers/:id` | `archive.read` | Métadonnées d'un fichier numérique |
| | `GET` | `/fichiers/:id/telecharger` | `archive.read` | Téléchargement sécurisé en streaming |
| | `DELETE` | `/fichiers/:id` | ADMIN | Supprimer un fichier (disque et base) (RG23, RG29) |
| **Statistiques**| `GET` | `/statistiques` | Bearer | Métriques calculées dynamiquement (RG15) |

---

## 10. Exécution des Tests d'Intégration

Le projet inclut une suite complète de tests de bout en bout validant les règles métier, la sécurité RBAC, les téléchargements et la persistance :

```bash
node tests/integration.test.js
```

Le test s'exécute de manière autonome, vérifie l'intégrité de toutes les routes HTTP, et nettoie automatiquement ses données de test après exécution.

---

## 11. Développement Futur : Frontend React

> **État actuel du projet** : Le présent livrable concerne **exclusivement le backend API REST**. L'application cliente frontend n'a pas encore été développée et fera l'objet de la phase suivante.

Dans la prochaine phase du projet, une application monopage (**SPA React avec Vite**) sera conçue pour consommer cette API. Elle implémentera :
- Les interfaces de connexion et de gestion de session JWT.
- Le tableau de bord statistique pour les agents de la DRCC.
- Les formulaires d'enregistrement d'archives avec téléversement par glisser-déposer (*drag-and-drop*).
- Le moteur de recherche filtrable avec prévisualisation des photographies, vidéos et documents.
