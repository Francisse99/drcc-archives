
CREATE TABLE roles (
    id_role INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE utilisateurs (
    id_utilisateur INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    login VARCHAR(100) NOT NULL UNIQUE,
    mot_de_passe_hash TEXT NOT NULL,
    id_role INTEGER NOT NULL REFERENCES roles(id_role),
    actif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE categories (
    id_categorie INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    actif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE archives (
    id_archive INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titre VARCHAR(255) NOT NULL,
    date_production DATE,
    description TEXT,
    type_contenu VARCHAR(50) NOT NULL,
    id_categorie INTEGER NOT NULL REFERENCES categories(id_categorie),
    id_utilisateur INTEGER NOT NULL REFERENCES utilisateurs(id_utilisateur),
    date_enregistrement TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE fichiers_numeriques (
    id_fichier INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_archive INTEGER NOT NULL REFERENCES archives(id_archive)
        ON DELETE CASCADE,
    nom_fichier VARCHAR(255) NOT NULL,
    extension VARCHAR(20),
    taille BIGINT NOT NULL CHECK (taille >= 0),
    chemin_stockage TEXT NOT NULL,
    date_importation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE supports_physiques (
    id_support INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type_support VARCHAR(50) NOT NULL,
    reference_support VARCHAR(255) NOT NULL UNIQUE,
    capacite VARCHAR(100),
    emplacement TEXT NOT NULL
);

CREATE TABLE archive_supports (
    id_archive INTEGER NOT NULL REFERENCES archives(id_archive)
        ON DELETE CASCADE,
    id_support INTEGER NOT NULL REFERENCES supports_physiques(id_support)
        ON DELETE RESTRICT,
    PRIMARY KEY (id_archive, id_support)
);

CREATE INDEX idx_archives_titre ON archives(titre);
CREATE INDEX idx_archives_date_production ON archives(date_production);
CREATE INDEX idx_archives_categorie ON archives(id_categorie);
CREATE INDEX idx_fichiers_archive ON fichiers_numeriques(id_archive);
