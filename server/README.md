# DRCC Archives — Backend API V2

API REST officielle de la plateforme d'archivage numérique de la **Direction Régionale de la Communication et de la Culture (DRCC) Haute Matsiatra**.

---

## Stack technique

| Composant | Version |
|-----------|---------|
| Node.js | 18+ |
| Express | 5.x |
| Sequelize | 6.x |
| PostgreSQL | 14+ |
| JWT (jsonwebtoken) | — |
| Multer (upload fichiers) | — |
| bcryptjs | — |
| express-validator | — |
| Swagger UI | — |

---

## Architecture

```
server/
├── migrations/        # Migrations Sequelize (20241101000001–20241116000003)
├── models/            # 11 modèles Sequelize
├── middlewares/       # authenticate, authorize, requirePermission, upload, validation
├── services/          # Logique métier (archive, auth, categorie, fichier, motCle, permission, statistique, support, utilisateur)
├── controllers/       # Contrôleurs Express
├── routes/            # Routeurs Express
├── seeders/           # Seeders idempotents (rôles, permissions)
├── docs/              # swagger.json
└── tests/             # integration.test.js (75 tests)
```

---

## Base de données — 11 tables

```mermaid
erDiagram
    roles ||--o{ utilisateurs : "id_role"
    utilisateurs ||--o{ archives : "id_utilisateur"
    utilisateurs ||--o{ utilisateur_permissions : "id_utilisateur"
    permissions ||--o{ utilisateur_permissions : "id_permission"
    categories ||--o{ archives : "id_categorie"
    archives ||--o{ fichiers_numeriques : "id_archive"
    archives }o--o{ supports_physiques : "archive_supports"
    archives }o--o{ mots_cles : "archive_mots_cles"

    roles { int id_role PK; varchar nom }
    utilisateurs { int id_utilisateur PK; varchar login; varchar nom; varchar prenom; varchar email; varchar mot_de_passe_hash; int id_role FK; bool actif }
    permissions { int id_permission PK; varchar code UK; varchar nom; text description }
    utilisateur_permissions { int id_utilisateur FK; int id_permission FK; int accorde_par FK; timestamp date_attribution }
    categories { int id_categorie PK; varchar nom UK; text description; bool actif }
    archives { int id_archive PK; varchar titre; varchar type_contenu; date date_production; text description; int id_categorie FK; int id_utilisateur FK; timestamp date_creation; timestamp date_modification; timestamp deleted_at; int supprime_par FK }
    fichiers_numeriques { int id_fichier PK; varchar nom_fichier; varchar extension; varchar mime_type; int taille; varchar chemin_stockage; timestamp date_importation; int id_archive FK }
    supports_physiques { int id_support PK; varchar type_support; varchar reference_support UK; varchar capacite; varchar emplacement }
    mots_cles { int id_mot_cle PK; varchar libelle UK }
    archive_supports { int id_archive FK; int id_support FK }
    archive_mots_cles { int id_archive FK; int id_mot_cle FK }
```

---

## Rôles et permissions (V2)

### Rôles
- **ADMIN** : dispose de **tous les droits** implicitement — aucune permission individuelle (RG31).
- **AGENT** : droits limités aux permissions individuelles attribuées par l'ADMIN.

### Permissions individuelles des AGENTs (RG16, RG17)

| Code | Description |
|------|-------------|
| `archive.read` | Consulter les archives et les fichiers |
| `archive.create` | Créer des archives et importer des fichiers |
| `archive.update` | Modifier n'importe quelle archive |
| `archive.delete` | Effectuer une suppression logique |

**Prérequis (RG19) :** `archive.read` est obligatoire pour `archive.create`, `archive.update` et `archive.delete`.

---

## Règles métier V2 (référentiel officiel)

| Code | Règle |
|------|-------|
| RG06 | Une archive a un titre et une catégorie obligatoires |
| RG08 | Une archive peut avoir plusieurs fichiers numériques |
| RG09 | Une archive peut avoir plusieurs supports physiques |
| RG10 | Une archive est référencée sur un support physique, numérique, ou les deux |
| RG11 | `date_production` est facultative |
| RG12 | Une archive peut avoir plusieurs mots-clés |
| RG13 | Une catégorie associée à des archives ne peut pas être supprimée |
| RG14 | Un compte désactivé ne peut pas accéder à la plateforme |
| RG15 | Les statistiques sont accessibles à tout utilisateur authentifié |
| RG16 | Les permissions sont prédéfinies, identifiées par un code unique |
| RG17 | Un Agent peut posséder plusieurs permissions |
| RG18 | Seul l'ADMIN attribue, modifie ou retire les permissions des Agents |
| RG19 | `archive.read` est obligatoire pour `archive.create`, `archive.update`, `archive.delete` |
| RG20 | Un Agent avec `archive.update` peut modifier toute archive, quel que soit son créateur |
| RG21 | Un Agent avec `archive.delete` effectue une suppression logique |
| RG22 | La restauration est réservée à l'ADMIN |
| RG23 | La suppression définitive des fichiers numériques est réservée à l'ADMIN |
| RG24 | La suppression logique ne supprime ni fichiers ni associations supports |
| RG25 | Un Agent ne peut pas modifier ses propres permissions ni celles d'autrui |
| RG26 | Toute opération protégée est vérifiée côté serveur |
| RG27 | Un compte désactivé est bloqué quel que soit ses permissions |
| RG28 | Retirer `archive.read` retire aussi `create`, `update` et `delete` |
| RG29 | Un fichier est supprimable définitivement seulement si son archive est soft-deleted + par l'ADMIN |
| RG30 | Un mot-clé associé à des archives ne peut pas être supprimé (y compris soft-deleted) |
| RG31 | Aucune permission individuelle n'est attribuée à un ADMIN |

---

## Installation et démarrage

### Prérequis
- Node.js 18+
- PostgreSQL 14+ avec une base `drcc_archives` et un utilisateur `drcc_user`
- Fichier `.env` correctement configuré

### Variables d'environnement (`.env`)

```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=drcc_archives
DB_USER=drcc_user
DB_PASSWORD=drcc_project
JWT_SECRET=votre_secret_jwt
JWT_EXPIRES_IN=8h
STORAGE_PATH=./storage
```

### Procédure de démarrage

```bash
# 1. Installer les dépendances
npm install

# 2. Appliquer les migrations (ordre garanti par horodatage)
npm run db:migrate

# 3. Exécuter les seeders (idempotents)
npm run db:seed

# 4. Créer le compte administrateur initial
npm run admin:init

# 5. Démarrer en développement
npm run dev

# 6. Démarrer en production
npm start
```

---

## Endpoints API V2

> Base URL : `http://localhost:5000/api/v1`  
> Documentation Swagger : `http://localhost:5000/api-docs`

### Authentification
| Méthode | Route | Accès | Description |
|---------|-------|-------|-------------|
| POST | `/auth/login` | Public | Connexion |
| GET | `/auth/me` | Authentifié | Profil connecté |

### Utilisateurs (ADMIN uniquement)
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/utilisateurs` | Liste paginée |
| POST | `/utilisateurs` | Créer un compte |
| GET | `/utilisateurs/:id` | Détail |
| PUT | `/utilisateurs/:id` | Modifier |
| PATCH | `/utilisateurs/:id/actif` | Activer/désactiver |
| GET | `/utilisateurs/:id/permissions` | Consulter les permissions d'un agent |
| PUT | `/utilisateurs/:id/permissions` | Remplacer les permissions d'un agent |

### Permissions
| Méthode | Route | Accès | Description |
|---------|-------|-------|-------------|
| GET | `/permissions` | ADMIN | Référentiel de permissions |

### Archives
| Méthode | Route | Accès | Description |
|---------|-------|-------|-------------|
| GET | `/archives` | `archive.read` | Recherche et pagination |
| POST | `/archives` | `archive.create` | Créer (RG06, RG11) |
| GET | `/archives/:id` | `archive.read` | Détails |
| PUT | `/archives/:id` | `archive.update` | Modifier (RG20) |
| DELETE | `/archives/:id` | `archive.delete` | Soft delete (RG21) |
| GET | `/archives/supprimees` | ADMIN | Liste soft-deleted (RG22) |
| GET | `/archives/supprimees/:id` | ADMIN | Détails soft-deleted |
| PATCH | `/archives/:id/restaurer` | ADMIN | Restaurer (RG22) |
| POST | `/archives/:id/fichiers` | `archive.create` | Importer fichiers (RG08) |
| GET | `/archives/:id/fichiers` | `archive.read` | Lister fichiers |
| POST | `/archives/:id/supports` | `archive.update` | Associer supports (RG09) |
| GET | `/archives/:id/supports` | `archive.read` | Lister supports |
| DELETE | `/archives/:id/supports/:idSup` | `archive.update` | Dissocier support |

### Fichiers numériques
| Méthode | Route | Accès | Description |
|---------|-------|-------|-------------|
| GET | `/fichiers/:id` | `archive.read` | Métadonnées |
| GET | `/fichiers/:id/telecharger` | `archive.read` | Télécharger |
| DELETE | `/fichiers/:id` | ADMIN | Supprimer définitivement (RG23, RG29) |

### Catégories
| Méthode | Route | Accès | Description |
|---------|-------|-------|-------------|
| GET | `/categories` | Authentifié | Liste |
| POST | `/categories` | ADMIN | Créer |
| PUT | `/categories/:id` | ADMIN | Modifier |
| PATCH | `/categories/:id/actif` | ADMIN | Activer/désactiver |
| DELETE | `/categories/:id` | ADMIN | Supprimer (RG13) |

### Supports physiques
| Méthode | Route | Accès | Description |
|---------|-------|-------|-------------|
| GET | `/supports` | Authentifié | Liste |
| POST | `/supports` | ADMIN | Créer |
| PUT | `/supports/:id` | ADMIN | Modifier |
| DELETE | `/supports/:id` | ADMIN | Supprimer |

### Mots-clés
| Méthode | Route | Accès | Description |
|---------|-------|-------|-------------|
| GET | `/mots-cles` | Authentifié | Liste |
| GET | `/mots-cles/:id` | Authentifié | Détails |
| POST | `/mots-cles` | ADMIN | Créer |
| PUT | `/mots-cles/:id` | ADMIN | Modifier |
| DELETE | `/mots-cles/:id` | ADMIN | Supprimer (RG30) |

### Statistiques
| Méthode | Route | Accès | Description |
|---------|-------|-------|-------------|
| GET | `/statistiques` | Authentifié | Tableau de bord (RG15) |

---

## Tests d'intégration

```bash
# Depuis le dossier server/
node tests/integration.test.js
```

**Résultat attendu : 135 / 135 tests ✅**

Les tests couvrent :
- Authentification JWT et sécurité
- RBAC (rôles) et permissions individuelles (V2)
- CRUD catégories, supports, mots-clés
- Création, modification, suppression logique et restauration d'archives
- Import, téléchargement et suppression définitive de fichiers
- RG02, RG05, RG06, RG08–RG31

---

## Migrations

| Fichier | Description |
|---------|-------------|
| `20241101000001-create-roles.js` | Table `roles` |
| `20241101000002-create-utilisateurs.js` | Table `utilisateurs` |
| `20241101000003-create-categories.js` | Table `categories` |
| `20241101000004-create-archives.js` | Table `archives` (V1) |
| `20241101000005-create-fichiers-numeriques.js` | Table `fichiers_numeriques` |
| `20241101000006-create-supports-physiques.js` | Table `supports_physiques` |
| `20241101000007-create-mots-cles.js` | Table `mots_cles` |
| `20241101000008-create-archive-supports.js` | Table de jonction `archive_supports` |
| `20241101000009-create-archive-mots-cles.js` | Table de jonction `archive_mots_cles` |
| `20241116000001-add-permissions.js` | Tables `permissions` et `utilisateur_permissions` (V2) |
| `20241116000002-add-soft-delete-archives.js` | Colonnes `deleted_at`, `supprime_par`, `date_creation`, `date_modification` (V2) |
| `20241116000003-rename-timestamps-archives.js` | Renommage des colonnes timestamps |

---

## Suppression logique (soft delete)

Les archives ne sont jamais supprimées physiquement. Quand un agent avec `archive.delete` supprime une archive :
- `deleted_at` est positionné (timestamp)
- `supprime_par` est renseigné (ID de l'auteur)
- Les fichiers et associations restent intacts (RG24)
- L'archive disparaît de tous les GET normaux (paranoid Sequelize)

L'ADMIN peut :
- Lister les archives soft-deleted : `GET /archives/supprimees`
- Restaurer : `PATCH /archives/:id/restaurer`
- Supprimer définitivement les fichiers d'une archive soft-deleted : `DELETE /fichiers/:id` (RG23, RG29)
