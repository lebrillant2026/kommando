-- ============================================================
--  KOMMANDO — Base de données complète v2.0
--  À importer dans phpMyAdmin : Nouveau → Importer
-- ============================================================

CREATE DATABASE IF NOT EXISTS gestion_app
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE gestion_app;

-- ── 1. FONCTIONS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fonctions (
    id_fonction       INT AUTO_INCREMENT PRIMARY KEY,
    nom_fonction      VARCHAR(150) NOT NULL,
    descriptif_fonction TEXT,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 2. UTILISATEURS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS utilisateurs (
    id_utilisateur      INT AUTO_INCREMENT PRIMARY KEY,
    login_utilisateur   VARCHAR(80)  NOT NULL UNIQUE,
    nom_utilisateur     VARCHAR(100) NOT NULL,
    prenoms_utilisateur VARCHAR(150) NOT NULL,
    contacts_utilisateur VARCHAR(50),
    id_fonction         INT NULL,
    fonction_utilisateur VARCHAR(100),
    mot_de_passe        VARCHAR(255) NOT NULL,
    role                ENUM('superadmin','administrateur','editeur','utilisateur') DEFAULT 'utilisateur',
    actif               TINYINT(1) DEFAULT 1,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_fonction) REFERENCES fonctions(id_fonction) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 3. STATUTS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS statuts (
    id_statut       INT AUTO_INCREMENT PRIMARY KEY,
    libelle_statut  VARCHAR(100) NOT NULL,
    couleur         VARCHAR(20) DEFAULT '#6c757d',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 4. ZONES ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS zones (
    id_zone         INT AUTO_INCREMENT PRIMARY KEY,
    nom_zone        VARCHAR(150) NOT NULL,
    description_zone TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 5. STRUCTURES ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS structures (
    id_structure            INT AUTO_INCREMENT PRIMARY KEY,
    raison_sociale          VARCHAR(200) NOT NULL,
    forme_juridique         ENUM('SA','SARL','SAS','Public','ONG','Autre') DEFAULT 'SARL',
    registre_commerce       VARCHAR(100),
    num_compte_contribuable VARCHAR(100),
    adresse_postale         VARCHAR(255),
    id_zone                 INT NULL,
    localisation            VARCHAR(255),
    telephone_fixe          VARCHAR(50),
    telephone_mobile        VARCHAR(50),
    adresse_mail            VARCHAR(150),
    nom_interlocuteur       VARCHAR(200),
    contact_interlocuteur   VARCHAR(100),
    fonction_interlocuteur  VARCHAR(100),
    type_client             ENUM('Prospect','Client','Partenaire') DEFAULT 'Prospect',
    produits_services       TEXT,
    mode_paiement           VARCHAR(200),
    delai_paiement          VARCHAR(100),
    conditions_particulieres TEXT,
    observations            TEXT,
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_zone) REFERENCES zones(id_zone) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 6. SITES HOTELS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sites_hotels (
    id_hotel        INT AUTO_INCREMENT PRIMARY KEY,
    nom_hotel       VARCHAR(200) NOT NULL,
    nombre_etoiles  TINYINT DEFAULT 1,
    capacite_chambre INT DEFAULT 0,
    contact1        VARCHAR(80),
    contact2        VARCHAR(80),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 7. SALLES ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS salles (
    id_salle        INT AUTO_INCREMENT PRIMARY KEY,
    nom_salle       VARCHAR(100) NOT NULL,
    capacite_salle  INT DEFAULT 0,
    id_hotel        INT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_hotel) REFERENCES sites_hotels(id_hotel) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 8. DISPONIBILITE SALLES ─────────────────────────────────
CREATE TABLE IF NOT EXISTS disponibilite_salles (
    id_disponibilite INT AUTO_INCREMENT PRIMARY KEY,
    id_salle         INT NOT NULL,
    date_debut       DATE NOT NULL,
    date_fin         DATE NOT NULL,
    etat             ENUM('Libre','Reservee','Fermee pour Travaux','Hors Service') DEFAULT 'Libre',
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_salle) REFERENCES salles(id_salle) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 9. DISPONIBILITE CHAMBRE ────────────────────────────────
CREATE TABLE IF NOT EXISTS disponibilite_chambre (
    id_dispo_chambre INT AUTO_INCREMENT PRIMARY KEY,
    date_dispo       DATE NOT NULL,
    id_hotel         INT NULL,
    nb_chambres_dispo INT DEFAULT 0,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_hotel) REFERENCES sites_hotels(id_hotel) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 10. HOTELS PARTENAIRES ──────────────────────────────────
CREATE TABLE IF NOT EXISTS hotels_partenaires (
    id_hotel_partenaire  INT AUTO_INCREMENT PRIMARY KEY,
    nom_hotel_partenaire VARCHAR(200) NOT NULL,
    nombre_etoile        TINYINT DEFAULT 1,
    ville                VARCHAR(100),
    quartier             VARCHAR(150),
    nombre_de_chambre    INT DEFAULT 0,
    telephone_fixe       VARCHAR(50),
    contact1             VARCHAR(80),
    contact2             VARCHAR(80),
    adresse_mail         VARCHAR(150),
    created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 11. VENTES ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ventes (
    id_vente              INT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur        INT NULL,
    id_structure          INT NULL,
    id_statut             INT NULL,
    periode_debut         DATE NOT NULL,
    periode_fin           DATE NOT NULL,
    id_salle              INT NOT NULL,
    nom_point_focal       VARCHAR(150),
    prenom_point_focal    VARCHAR(150),
    fonction_point_focal  VARCHAR(150),
    contact1              VARCHAR(80),
    contact2              VARCHAR(80),
    adresse_mail_pf       VARCHAR(150),
    nombre_participants   INT DEFAULT 0,
    nb_chambres_dispo     INT DEFAULT 0,
    nb_personnes_reloger  INT DEFAULT 0,
    etat_vente            ENUM('A credit','Payee en partie','Soldee') DEFAULT 'A credit',
    bon_commande          ENUM('Existant','Non existant') DEFAULT 'Non existant',
    fichier_bon_commande  VARCHAR(255),
    montant_vente         DECIMAL(15,2) DEFAULT 0,
    id_hotel_partenaire   INT NULL,
    created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_utilisateur)      REFERENCES utilisateurs(id_utilisateur)     ON DELETE SET NULL,
    FOREIGN KEY (id_structure)        REFERENCES structures(id_structure)          ON DELETE SET NULL,
    FOREIGN KEY (id_statut)           REFERENCES statuts(id_statut)                ON DELETE SET NULL,
    FOREIGN KEY (id_salle)            REFERENCES salles(id_salle)                  ON DELETE CASCADE,
    FOREIGN KEY (id_hotel_partenaire) REFERENCES hotels_partenaires(id_hotel_partenaire) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 12. RENDEZ-VOUS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rendezvous (
    id_rdv               INT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur       INT NOT NULL,
    date_rdv             DATE NOT NULL,
    heure_rdv            TIME,
    nom_entreprise       VARCHAR(200) NOT NULL,
    telephone_fixe       VARCHAR(50),
    telephone_mobile     VARCHAR(50),
    nom_interlocuteur    VARCHAR(200),
    contact_interlocuteur VARCHAR(100),
    etat                 ENUM('Confirme','Non Confirme','Annule','Reporte') DEFAULT 'Non Confirme',
    nouvelle_date_rdv    DATE NULL,
    created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 13. VISITES ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visites (
    id_visite               INT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur          INT NOT NULL,
    date_visite             DATE NOT NULL,
    id_zone                 INT NULL,
    heure_visite            TIME,
    raison_sociale          VARCHAR(200) NOT NULL,
    forme_juridique         VARCHAR(100),
    registre_commerce       VARCHAR(100),
    num_compte_contribuable VARCHAR(100),
    adresse_postale         VARCHAR(255),
    localisation            VARCHAR(255),
    contact_entreprise      VARCHAR(100),
    telephone_fixe          VARCHAR(50),
    telephone_mobile        VARCHAR(50),
    adresse_mail            VARCHAR(150),
    nom_interlocuteur       VARCHAR(200),
    contact_interlocuteur   VARCHAR(100),
    fonction_interlocuteur  VARCHAR(100),
    type_client             ENUM('Prospect','Client','Partenaire') DEFAULT 'Prospect',
    produits_services       TEXT,
    mode_paiement           VARCHAR(200),
    delai_paiement          VARCHAR(100),
    conditions_particulieres TEXT,
    observations            TEXT,
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE,
    FOREIGN KEY (id_zone)        REFERENCES zones(id_zone)               ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 14. SOCIETE ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS societe (
    id_societe              INT AUTO_INCREMENT PRIMARY KEY,
    nom_societe             VARCHAR(200),
    type_societe            VARCHAR(100),
    adresse_societe         VARCHAR(255),
    localisation_societe    VARCHAR(255),
    telephone_fixe          VARCHAR(50),
    telephone_mobile        VARCHAR(50),
    centre_imposition       VARCHAR(150),
    regime_imposition       VARCHAR(150),
    compte_contribuable     VARCHAR(100),
    numero_registre_commerce VARCHAR(100),
    logo_societe            LONGTEXT,
    signature_cachet        LONGTEXT,
    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 15. FAMILLE ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS famille (
    id_famille  INT AUTO_INCREMENT PRIMARY KEY,
    nom_famille VARCHAR(150) NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 16. SOUS-FAMILLE ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sous_famille (
    id_sous_famille  INT AUTO_INCREMENT PRIMARY KEY,
    nom_sous_famille VARCHAR(150) NOT NULL,
    id_famille       INT NULL,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_famille) REFERENCES famille(id_famille) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 17. TAXE ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS taxe (
    id_taxe    INT AUTO_INCREMENT PRIMARY KEY,
    nom_taxe   VARCHAR(150) NOT NULL,
    valeur_taxe DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 18. TAXE NUITEE ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS taxe_nuitee (
    id_taxe_nuitee    INT AUTO_INCREMENT PRIMARY KEY,
    nom_taxe_nuitee   VARCHAR(150) NOT NULL,
    valeur_taxe_nuitee DECIMAL(5,2) DEFAULT 0,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 19. CATEGORIE ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categorie (
    id_categorie  INT AUTO_INCREMENT PRIMARY KEY,
    nom_categorie VARCHAR(150) NOT NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 20. PRESTATION ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prestation (
    id_prestation  INT AUTO_INCREMENT PRIMARY KEY,
    nom_prestation VARCHAR(150) NOT NULL,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 21. ARTICLE ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS article (
    id_article      INT AUTO_INCREMENT PRIMARY KEY,
    nom_article     VARCHAR(200) NOT NULL,
    id_sous_famille INT NULL,
    id_prestation   INT NULL,
    prix_vente_ht   DECIMAL(15,2) DEFAULT 0,
    prix_vente_ttc  DECIMAL(15,2) DEFAULT 0,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_sous_famille) REFERENCES sous_famille(id_sous_famille) ON DELETE SET NULL,
    FOREIGN KEY (id_prestation)   REFERENCES prestation(id_prestation)     ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 22. CHAMBRE ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chambre (
    id_chambre   INT AUTO_INCREMENT PRIMARY KEY,
    nom_chambre  VARCHAR(150) NOT NULL,
    id_categorie INT NULL,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_categorie) REFERENCES categorie(id_categorie) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 23. DROITS ACCES ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS droits_acces (
    id_droit       INT AUTO_INCREMENT PRIMARY KEY,
    id_utilisateur INT NOT NULL,
    module         VARCHAR(100) NOT NULL,
    peut_voir      TINYINT(1) DEFAULT 1,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs(id_utilisateur) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
--  COMPTE ADMINISTRATEUR PAR DÉFAUT
--  Login : admin   |   Mot de passe : Admin1234!
--  ⚠️  Changez le mot de passe après la première connexion
-- ============================================================
INSERT INTO utilisateurs (
    login_utilisateur, nom_utilisateur, prenoms_utilisateur,
    mot_de_passe, role, actif
) VALUES (
    'admin',
    'Administrateur',
    'Kommando',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'superadmin',
    1
) ON DUPLICATE KEY UPDATE id_utilisateur=id_utilisateur;

