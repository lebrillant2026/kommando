<?php
ob_start();
require_once 'includes/config.php';
startSession();
sendSecurityHeaders();
requireLogin();
$userName  = $_SESSION['user_nom']   ?? 'Utilisateur';
$userRole  = $_SESSION['user_role']  ?? 'utilisateur';
$userLogin = $_SESSION['user_login'] ?? '';
$isAdmin   = in_array($userRole, ['superadmin','administrateur']);
$initials  = strtoupper(mb_substr($userName, 0, 2));
// Base URL dynamique pour les assets
$baseUrl   = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/';
?>
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Kommando</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
<link rel="stylesheet" href="<?= $baseUrl ?>css/style.css?v=<?= filemtime(__DIR__.'/css/style.css') ?>">
</head>
<body>

<!-- ════════════════ SIDEBAR ════════════════ -->
<nav id="sidebar">
  <div class="sidebar-brand">
    <div class="brand-icon"><i class="fas fa-cogs"></i></div>
    <div><h2>Kommando</h2><p>Gestion intégrée</p></div>
  </div>
  <div class="sidebar-user">
    <div class="avatar"><?= $initials ?></div>
    <div class="user-info">
      <div class="user-name"><?= htmlspecialchars($userName) ?></div>
      <div class="user-role"><?= $userRole==='superadmin'?'👑 Super Admin':($userRole==='administrateur'?'🛡️ Administrateur':($userRole==='editeur'?'✏️ Éditeur':'👤 Utilisateur')) ?></div>
    </div>
  </div>
  <div class="sidebar-nav">

    <div class="nav-section">Principal</div>
    <a class="nav-item active" data-page="dashboard"><i class="fas fa-tachometer-alt"></i> Tableau de bord</a>
    <a class="nav-item" data-page="rendezvous"><i class="fas fa-handshake"></i> Rendez-Vous</a>
    <a class="nav-item" data-page="visites"><i class="fas fa-map-marker-alt"></i> Visites</a>
    <?php if ($isAdmin): ?><a class="nav-item" data-page="performances"><i class="fas fa-trophy"></i> Performances</a><?php endif; ?>

    <?php if ($isAdmin): ?>
    <div class="nav-section">Commercial</div>
    <a class="nav-item" data-page="structures"><i class="fas fa-building"></i> Structures</a>
    <a class="nav-item" data-page="proforma"><i class="fas fa-file-invoice"></i> Proforma</a>
    <a class="nav-item" data-page="ventes"><i class="fas fa-euro-sign"></i> Ventes</a>

    <div class="nav-section">Référentiels</div>
    <a class="nav-item" data-page="disponibilite_salles"><i class="fas fa-calendar-check"></i> Dispo. Salles</a>
    <a class="nav-item" data-page="disponibilite_chambre"><i class="fas fa-bed"></i> Dispo. Chambres</a>
    <a class="nav-item" data-page="hotels_partenaires"><i class="fas fa-handshake"></i> Hôtels Partenaires</a>

    <!-- Menu Administration déroulant -->
    <div class="nav-dropdown">
      <div class="nav-dropdown-toggle" onclick="toggleAdminMenu(this)">
        <i class="fas fa-cogs"></i> Administration
        <i class="fas fa-chevron-down nav-chevron"></i>
      </div>
      <div class="nav-dropdown-items" id="admin-dropdown-items">
        <a class="nav-item nav-sub-item" data-page="zones"><i class="fas fa-map-marked-alt"></i> Zones</a>
        <a class="nav-item nav-sub-item" data-page="sites_hotels"><i class="fas fa-hotel"></i> Sites Hôtels</a>
        <a class="nav-item nav-sub-item" data-page="salles"><i class="fas fa-door-open"></i> Salles</a>
        <a class="nav-item nav-sub-item" data-page="statuts"><i class="fas fa-tags"></i> Statuts</a>
        <a class="nav-item nav-sub-item" data-page="fonctions"><i class="fas fa-briefcase"></i> Fonctions</a>
        <a class="nav-item nav-sub-item" data-page="utilisateurs"><i class="fas fa-users-cog"></i> Utilisateurs</a>
        <a class="nav-item nav-sub-item" data-page="societe"><i class="fas fa-landmark"></i> Société</a>
        <a class="nav-item nav-sub-item" data-page="famille"><i class="fas fa-layer-group"></i> Familles</a>
        <a class="nav-item nav-sub-item" data-page="sous_famille"><i class="fas fa-sitemap"></i> Sous-Familles</a>
        <a class="nav-item nav-sub-item" data-page="categorie"><i class="fas fa-list-alt"></i> Catégories</a>
        <a class="nav-item nav-sub-item" data-page="prestation"><i class="fas fa-concierge-bell"></i> Prestations</a>
        <a class="nav-item nav-sub-item" data-page="article"><i class="fas fa-box-open"></i> Articles</a>
        <a class="nav-item nav-sub-item" data-page="taxe"><i class="fas fa-percentage"></i> Taxes</a>
        <a class="nav-item nav-sub-item" data-page="taxe_nuitee"><i class="fas fa-moon"></i> Taxe Nuitée</a>
        <a class="nav-item nav-sub-item" data-page="chambre"><i class="fas fa-bed"></i> Chambres</a>
        <a class="nav-item nav-sub-item" data-page="droits_acces"><i class="fas fa-shield-alt"></i> Droits d'accès</a>
        <a class="nav-item nav-sub-item danger-item" onclick="openResetModal()" style="cursor:pointer"><i class="fas fa-database"></i> Réinit. BDD</a>
      </div>
    </div>
    <?php else: ?>
    <div class="nav-section">Commercial</div>
    <a class="nav-item" data-page="structures"><i class="fas fa-building"></i> Structures</a>
    <a class="nav-item" data-page="proforma"><i class="fas fa-file-invoice"></i> Proforma</a>
    <a class="nav-item" data-page="ventes"><i class="fas fa-euro-sign"></i> Ventes</a>
    <div class="nav-section">Référentiels</div>
    <a class="nav-item" data-page="disponibilite_salles"><i class="fas fa-calendar-check"></i> Dispo. Salles</a>
    <a class="nav-item" data-page="disponibilite_chambre"><i class="fas fa-bed"></i> Dispo. Chambres</a>
    <?php endif; ?>

    <div class="nav-section">Compte</div>
    <a class="nav-item" data-page="profil"><i class="fas fa-user-circle"></i> Mon Profil</a>
    <a class="nav-item danger-item" href="logout.php"><i class="fas fa-sign-out-alt"></i> Déconnexion</a>
  </div>
  <div class="sidebar-footer">&copy; 2026 Lebrillant &mdash; All rights reserved.</div>
</nav>

<!-- ════════════════ MAIN ════════════════ -->
<div id="main-content">
  <header class="topbar">
    <div><h1 id="topbar-title">Tableau de bord</h1><p id="topbar-sub">Vue d'ensemble</p></div>
    <div class="topbar-right"><span class="topbar-date"><i class="fas fa-calendar-alt"></i> <?= date('d/m/Y') ?></span></div>
  </header>

  <div class="page-content">

    <!-- ═══ DASHBOARD ═══ -->
    <div class="page active" id="page-dashboard">
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon blue"><i class="fas fa-handshake"></i></div><div class="stat-info"><h3 id="cnt-rdv">—</h3><p>Total RDV</p></div></div>
        <div class="stat-card"><div class="stat-icon green"><i class="fas fa-calendar-day"></i></div><div class="stat-info"><h3 id="cnt-rdv-mois">—</h3><p>RDV ce mois</p></div></div>
        <div class="stat-card"><div class="stat-icon purple"><i class="fas fa-map-marker-alt"></i></div><div class="stat-info"><h3 id="cnt-visites">—</h3><p>Visites</p></div></div>
        <?php if ($isAdmin): ?>
        <div class="stat-card"><div class="stat-icon teal"><i class="fas fa-building"></i></div><div class="stat-info"><h3 id="cnt-structures">—</h3><p>Structures</p></div></div>
        <div class="stat-card"><div class="stat-icon orange"><i class="fas fa-euro-sign"></i></div><div class="stat-info"><h3 id="cnt-ventes">—</h3><p>Ventes</p></div></div>
        <div class="stat-card"><div class="stat-icon pink"><i class="fas fa-hotel"></i></div><div class="stat-info"><h3 id="cnt-hotels">—</h3><p>Hôtels</p></div></div>
        <div class="stat-card"><div class="stat-icon indigo"><i class="fas fa-door-open"></i></div><div class="stat-info"><h3 id="cnt-salles">—</h3><p>Salles</p></div></div>
        <div class="stat-card"><div class="stat-icon slate"><i class="fas fa-users"></i></div><div class="stat-info"><h3 id="cnt-users">—</h3><p>Utilisateurs</p></div></div>
        <?php endif; ?>
      </div>
      <div class="card">
        <div class="card-header"><h2><i class="fas fa-info-circle"></i> Bienvenue, <?= htmlspecialchars($userName) ?></h2></div>
        <div class="card-body">
          <p style="color:#64748b;line-height:1.8"><?= $userRole==='superadmin'?'En tant que <strong>Super Administrateur</strong>, vous avez accès à tous les modules.':($userRole==='administrateur'?'En tant qu\'<strong>Administrateur</strong>, vous avez accès à tous les modules de gestion.':($userRole==='editeur'?'En tant qu\'<strong>Éditeur</strong>, vous pouvez créer et modifier dans vos modules.':'Utilisez le menu pour gérer vos <strong>Rendez-Vous</strong> et vos <strong>Visites</strong>.')) ?></p>
          <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn btn-primary nav-item" data-page="rendezvous"><i class="fas fa-handshake"></i> Rendez-Vous</button>
            <button class="btn btn-outline nav-item" data-page="visites"><i class="fas fa-map-marker-alt"></i> Visites</button>
              <button class="btn btn-success nav-item" data-page="ventes"><i class="fas fa-euro-sign"></i> Ventes</button>
          </div>
        </div>
      </div>
      <?php if($isAdmin): ?>
      <div class="card" style="margin-top:20px">
        <div class="card-header">
          <h2><i class="fas fa-trophy" style="color:#d97706"></i> Performances des Agents</h2>
          <div class="search-bar">
            <button class="btn btn-outline" onclick="printPerformances()" title="Imprimer"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="pdfPerformances()" style="color:#dc2626;border-color:#dc2626" title="Exporter PDF"><i class="fas fa-file-pdf"></i> PDF</button>

          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-calendar-day"></i> Du</label><input type="date" id="filtre-perf-debut"></div>
          <div class="filter-group"><label>Au</label><input type="date" id="filtre-perf-fin"></div>
          <button class="btn btn-primary" onclick="loadPerformances()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresPerf()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div id="perf-content" style="padding:10px 0">
          <div style="text-align:center;padding:30px;color:#94a3b8"><i class="fas fa-spinner fa-spin fa-2x"></i></div>
        </div>
      </div>
      <?php endif; ?>
    </div>

    <!-- ═══ FONCTIONS ═══ -->
    <div class="page" id="page-fonctions">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-briefcase"></i> Fonctions</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="fonctions" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('fonctions')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-fonctions">
          <thead><tr><th>#</th><th>Nom de la Fonction</th><th>Descriptif</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ UTILISATEURS ═══ -->
    <?php if ($isAdmin): ?>
    <div class="page" id="page-utilisateurs">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-users-cog"></i> Utilisateurs</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="utilisateurs" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('utilisateurs')"><i class="fas fa-user-plus"></i> Ajouter</button>
            <button class="btn btn-outline" onclick="importUtilisateursCSV()" title="Importer CSV"><i class="fas fa-file-upload"></i> Import CSV</button>
            <button class="btn btn-outline" onclick="printUtilisateurs()"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="excelUtilisateurs()" style="color:#16a34a;border-color:#16a34a"><i class="fas fa-file-excel"></i> Excel</button>
          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-briefcase"></i> Fonction</label>
            <select id="filtre-util-fonction"><option value="">Toutes les fonctions</option></select></div>
          <button class="btn btn-primary" onclick="loadUtilisateurs()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresUtilisateurs()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div class="table-wrap"><table id="tbl-utilisateurs">
          <thead><tr><th>#</th><th>Login</th><th>Nom</th><th>Prénoms</th><th>Contact</th><th>Fonction</th><th>Rôle</th><th>Statut</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ ZONES ═══ -->
    <div class="page" id="page-zones">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-map-marked-alt"></i> Zones Géographiques</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="zones" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('zones')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-zones">
          <thead><tr><th>#</th><th>Nom Zone</th><th>Description</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ STATUTS ═══ -->
    <div class="page" id="page-statuts">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-tags"></i> Statuts</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="statuts" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('statuts')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-statuts">
          <thead><tr><th>#</th><th>Libellé</th><th>Couleur</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ SITES HOTELS ═══ -->
    <div class="page" id="page-sites_hotels">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-hotel"></i> Sites Hôtels</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="sites_hotels" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('sites_hotels')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-sites_hotels">
          <thead><tr><th>#</th><th>Nom Hôtel</th><th>Étoiles</th><th>Chambres</th><th>Contact 1</th><th>Contact 2</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>
    <?php endif; ?>

    <!-- ═══ SALLES ═══ -->
    <div class="page" id="page-salles">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-door-open"></i> Salles</h2>
          <div class="search-bar">
            <select id="filtre-hotel-salles" style="padding:7px 12px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.845rem;outline:none">
              <option value="">— Tous les hôtels —</option>
            </select>
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="salles" placeholder="Rechercher..."></div>
            <?php if ($isAdmin): ?><button class="btn btn-primary" onclick="openAddForm('salles')"><i class="fas fa-plus"></i> Ajouter</button><?php endif; ?>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-salles">
          <thead><tr><th>#</th><th>Nom Salle</th><th>Capacité</th><th>Site Hôtel</th><th>État du jour</th><?php if($isAdmin): ?><th>Actions</th><?php endif; ?></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ DISPONIBILITES ═══ -->
    <div class="page" id="page-disponibilite_salles">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-calendar-check"></i> Disponibilité des Salles</h2>
          <div class="search-bar">
            <?php if ($isAdmin): ?><button class="btn btn-primary" onclick="openAddForm('disponibilite_salles')"><i class="fas fa-plus"></i> Ajouter</button><?php endif; ?>
            <button class="btn btn-outline" onclick="printDispoSalles()"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="pdfDispoSalles()" style="color:#dc2626;border-color:#dc2626"><i class="fas fa-file-pdf"></i> PDF</button>
          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-calendar-day"></i> Du</label><input type="date" id="filtre-dispo-debut"></div>
          <div class="filter-group"><label>Au</label><input type="date" id="filtre-dispo-fin"></div>
          <div class="filter-group"><label><i class="fas fa-hotel"></i> Hôtel</label>
            <select id="filtre-dispo-hotel"><option value="">Tous</option></select></div>
          <div class="filter-group"><label><i class="fas fa-traffic-light"></i> État</label>
            <select id="filtre-dispo-etat">
              <option value="">Tous</option>
              <option value="Libre">Libre</option>
              <option value="Reservee">Réservée</option>
              <option value="Fermee pour Travaux">Fermée Travaux</option>
              <option value="Hors Service">Hors Service</option>
            </select></div>
          <button class="btn btn-primary" onclick="loadDisponibilites()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresDispo()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div class="table-wrap"><table id="tbl-disponibilite_salles">
          <thead><tr><th>#</th><th>Salle</th><th>Capacité</th><th>Hôtel</th><th>Date Début</th><th>Date Fin</th><th>État</th><th>État du jour</th><?php if($isAdmin): ?><th>Actions</th><?php endif; ?></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ STRUCTURES ═══ -->
    <div class="page" id="page-structures">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-building"></i> Structures</h2>
          <div class="search-bar">
            <button class="btn btn-primary" onclick="openAddForm('structures')"><i class="fas fa-plus"></i> Ajouter</button>
            <button class="btn btn-outline" onclick="printStructures()"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="excelStructures()" style="color:#16a34a;border-color:#16a34a"><i class="fas fa-file-excel"></i> Excel</button>
          </div>
        </div>
        <!-- Filtres Structures -->
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-map-marked-alt"></i> Zone</label>
            <select id="filtre-struct-zone"><option value="">Toutes les zones</option></select></div>
          <div class="filter-group"><label><i class="fas fa-user-tag"></i> Type client</label>
            <select id="filtre-struct-tc">
              <option value="">Tous</option>
              <option value="Prospect">Prospect</option>
              <option value="Client">Client</option>
              <option value="Partenaire">Partenaire</option>
            </select></div>
          <div class="filter-group"><label><i class="fas fa-search"></i> Recherche</label>
            <input class="tbl-search" data-table="structures" placeholder="Rechercher..."></div>
          <button class="btn btn-primary" onclick="loadStructures()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresStructures()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div class="table-wrap"><table id="tbl-structures">
          <thead><tr><th>#</th><th>Raison Sociale</th><th>Forme</th><th>Zone</th><th>Localisation</th><th>Contact</th><th>Type</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ HOTELS PARTENAIRES ═══ -->
    <div class="page" id="page-hotels_partenaires">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-handshake"></i> Hôtels Partenaires</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="hotels_partenaires" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('hotels_partenaires')"><i class="fas fa-plus"></i> Ajouter</button>
            <button class="btn btn-outline" onclick="printHotelsPartenaires()"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="excelHotelsPartenaires()" style="color:#16a34a;border-color:#16a34a"><i class="fas fa-file-excel"></i> Excel</button>
          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-map-marker-alt"></i> Ville</label>
            <select id="filtre-hp-ville"><option value="">Toutes</option></select></div>
          <div class="filter-group"><label><i class="fas fa-map-pin"></i> Quartier</label>
            <select id="filtre-hp-quartier"><option value="">Tous</option></select></div>
          <button class="btn btn-primary" onclick="loadHotelsPartenaires()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresHp()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div class="table-wrap"><table id="tbl-hotels_partenaires">
          <thead><tr><th>#</th><th>Nom Hôtel</th><th>Étoiles</th><th>Ville</th><th>Quartier</th><th>Chambres</th><th>Contact</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ VENTES ═══ -->
    <div class="page" id="page-ventes">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-euro-sign"></i> Ventes</h2>
          <div class="search-bar">
            <button class="btn btn-primary" onclick="openAddForm('ventes')"><i class="fas fa-plus"></i> Nouvelle Vente</button>
            <button class="btn btn-outline" onclick="printVentes()"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="excelVentes()" style="color:#16a34a;border-color:#16a34a"><i class="fas fa-file-excel"></i> Excel</button>
          </div>
        </div>
        <!-- Filtres Ventes -->
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-calendar-day"></i> Du</label><input type="date" id="filtre-vente-debut"></div>
          <div class="filter-group"><label>Au</label><input type="date" id="filtre-vente-fin"></div>
          <div class="filter-group"><label><i class="fas fa-hotel"></i> Hôtel</label>
            <select id="filtre-vente-hotel"><option value="">Tous les hôtels</option></select></div>
          <div class="filter-group"><label><i class="fas fa-tags"></i> Statut</label>
            <select id="filtre-vente-statut"><option value="">Tous les statuts</option></select></div>
          <button class="btn btn-primary" onclick="loadVentes()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresVentes()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div class="table-wrap"><table id="tbl-ventes">
          <thead><tr><th>#</th><th>Structure</th><th>Statut</th><th>État vente</th><th>Début</th><th>Fin</th><th>Hôtel</th><th>Salle</th><th>Participants</th><th>Chambres dispo</th><th>À reloger</th><th>Hôtel partenaire</th><th>BC</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
        <!-- Cumuls ventes - bas de page -->
        <div id="ventes-cumuls-section" style="margin:18px 0 4px;background:linear-gradient(135deg,#f8fafc 0%,#f1f5f9 100%);border:1px solid #e2e8f0;border-radius:12px;padding:16px 20px">
          <div style="font-size:0.78rem;font-weight:700;color:#64748b;margin-bottom:12px;text-transform:uppercase;letter-spacing:.05em">
            <i class="fas fa-calculator" style="color:#1d4ed8;margin-right:6px"></i> Cumuls ventes — Bon de commande Existant
          </div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
            <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:10px 14px">
              <div style="font-size:0.72rem;color:#16a34a;font-weight:700;margin-bottom:4px"><i class="fas fa-check-circle"></i> Soldées</div>
              <div id="page-cum-solde" style="font-size:1.15rem;font-weight:700;color:#15803d">—</div>
            </div>
            <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:10px 14px">
              <div style="font-size:0.72rem;color:#ea580c;font-weight:700;margin-bottom:4px"><i class="fas fa-clock"></i> Payées en partie</div>
              <div id="page-cum-partiel" style="font-size:1.15rem;font-weight:700;color:#c2410c">—</div>
            </div>
            <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:10px 14px">
              <div style="font-size:0.72rem;color:#dc2626;font-weight:700;margin-bottom:4px"><i class="fas fa-credit-card"></i> À crédit</div>
              <div id="page-cum-credit" style="font-size:1.15rem;font-weight:700;color:#b91c1c">—</div>
            </div>
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 14px">
              <div style="font-size:0.72rem;color:#1d4ed8;font-weight:700;margin-bottom:4px"><i class="fas fa-sigma"></i> Total général</div>
              <div id="page-cum-total" style="font-size:1.15rem;font-weight:700;color:#1e40af">—</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ RENDEZ-VOUS ═══ -->
    <div class="page" id="page-rendezvous">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-handshake"></i> Rendez-Vous</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="rendezvous" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('rendezvous')"><i class="fas fa-plus"></i> Nouveau RDV</button>
            <button class="btn btn-outline" onclick="printRdv()"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="excelRdv()" style="color:#16a34a;border-color:#16a34a"><i class="fas fa-file-excel"></i> Excel</button>
          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-calendar-day"></i> Du</label><input type="date" id="filtre-rdv-debut"></div>
          <div class="filter-group"><label>Au</label><input type="date" id="filtre-rdv-fin"></div>
          <?php if($isAdmin): ?>
          <div class="filter-group"><label><i class="fas fa-user-tie"></i> Agent</label>
            <select id="filtre-rdv-agent"><option value="">Tous les agents</option></select></div>
          <?php endif; ?>
          <button class="btn btn-primary" onclick="loadRendezVous()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresRdv()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div class="table-wrap"><table id="tbl-rendezvous">
          <thead><tr><th>#</th><th>Date</th><th>Heure</th><th>Entreprise</th><th>Tél. Fixe</th><th>Tél. Mobile</th><th>Interlocuteur</th><th>État</th><th>Agent</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ VISITES ═══ -->
    <div class="page" id="page-visites">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-map-marker-alt"></i> Visites</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="visites" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('visites')"><i class="fas fa-plus"></i> Nouvelle Visite</button>
            <button class="btn btn-outline" onclick="printVisites()"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="csvVisites()" style="color:#0891b2;border-color:#0891b2"><i class="fas fa-file-csv"></i> CSV</button>
          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-calendar-day"></i> Du</label><input type="date" id="filtre-visite-debut"></div>
          <div class="filter-group"><label>Au</label><input type="date" id="filtre-visite-fin"></div>
          <div class="filter-group"><label><i class="fas fa-map-marked-alt"></i> Zone</label>
            <select id="filtre-visite-zone"><option value="">Toutes les zones</option></select></div>
          <?php if($isAdmin): ?>
          <div class="filter-group"><label><i class="fas fa-user-tie"></i> Agent</label>
            <select id="filtre-visite-agent"><option value="">Tous les agents</option></select></div>
          <?php endif; ?>
          <button class="btn btn-primary" onclick="loadVisites()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresVisites()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div class="table-wrap"><table id="tbl-visites">
          <thead><tr><th>#</th><th>Date</th><th>Zone</th><th>Entreprise</th><th>Localisation</th><th>Interlocuteur</th><th>Type</th><th>Agent</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>


    <!-- ═══ DISPONIBILITE CHAMBRES ═══ -->
    <div class="page" id="page-disponibilite_chambre">

      <!-- ─── BLOC DISPONIBILITÉ DU JOUR ─── -->
      <div class="card" style="margin-bottom:16px">
        <div class="card-header" style="cursor:pointer" onclick="toggleDispoDuJour()">
          <h2><i class="fas fa-calendar-day" style="color:#f59e0b"></i> Disponibilité des Chambres — <span id="dc-dispo-jour-date" style="color:#1e40af"></span></h2>
          <div style="display:flex;align-items:center;gap:10px">
            <button class="btn btn-sm btn-outline" onclick="event.stopPropagation();loadDispoDuJour()" style="font-size:0.8rem"><i class="fas fa-sync-alt"></i> Actualiser</button>
            <i class="fas fa-chevron-down" id="dc-dispo-jour-chevron" style="color:#94a3b8;transition:transform .2s"></i>
          </div>
        </div>
        <div id="dc-dispo-jour-wrap" style="padding:16px">
          <div id="dc-dispo-jour-body" style="display:grid;gap:10px">
            <p style="color:#94a3b8;text-align:center;padding:20px"><i class="fas fa-spinner fa-spin"></i> Chargement...</p>
          </div>
        </div>
      </div>

      <!-- ─── HISTORIQUE / LISTE ─── -->
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-bed"></i> Enregistrements de Chambres</h2>
          <div class="search-bar">
            <?php if ($isAdmin): ?>
            <button class="btn btn-primary" onclick="openAddForm('disponibilite_chambre')"><i class="fas fa-plus"></i> Ajouter</button>
            <?php endif; ?>
            <button class="btn btn-outline" onclick="printDispoChambre()" style="gap:6px"><i class="fas fa-print"></i> Imprimer</button>
          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-calendar-day"></i> Du</label><input type="date" id="filtre-dc-debut"></div>
          <div class="filter-group"><label>Au</label><input type="date" id="filtre-dc-fin"></div>
          <div class="filter-group"><label><i class="fas fa-hotel"></i> Site Hôtel</label>
            <select id="filtre-dc-hotel"><option value="">Tous les hôtels</option></select></div>
          <button class="btn btn-primary" onclick="loadDispoChambre()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresDispoChambre()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div class="table-wrap"><table id="tbl-disponibilite_chambre">
          <thead><tr><th>#</th><th>Date</th><th>Site Hôtel</th><th>Capacité / Occupées / Disponibles</th><?php if($isAdmin): ?><th>Actions</th><?php endif; ?></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>
    <!-- ═══ PROFIL ═══ -->
    <div class="page" id="page-profil">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start">

        <!-- Fiche utilisateur -->
        <div class="card">
          <div class="card-header"><h2><i class="fas fa-user-circle"></i> Mon Profil</h2></div>
          <div class="card-body">
            <div class="profile-avatar"><?= $initials ?></div>
            <table style="width:100%;border-collapse:collapse;font-size:0.9rem">
              <tr><td style="padding:8px;color:#64748b;width:140px">Nom complet</td><td style="padding:8px;font-weight:600"><?= htmlspecialchars($userName) ?></td></tr>
              <tr><td style="padding:8px;color:#64748b">Login</td><td style="padding:8px"><?= htmlspecialchars($userLogin) ?></td></tr>
              <tr><td style="padding:8px;color:#64748b">Rôle</td><td style="padding:8px"><?php
    if($userRole==='superadmin') echo '<span class="role-badge role-superadmin"><i class="fas fa-crown"></i> Super Administrateur</span>';
    elseif($userRole==='administrateur') echo '<span class="role-badge role-administrateur"><i class="fas fa-user-shield"></i> Administrateur</span>';
    elseif($userRole==='editeur') echo '<span class="role-badge role-editeur"><i class="fas fa-user-edit"></i> Éditeur</span>';
    else echo '<span class="role-badge role-utilisateur">Utilisateur</span>';
?></td></tr>
            </table>
            <hr class="divider">
            <button class="btn btn-warning" onclick="openChangeMdpModal()"><i class="fas fa-key"></i> Changer mon mot de passe</button>
          </div>
        </div>

        <!-- Logo & Société pour l'impression - Admin uniquement -->
        <?php if ($isAdmin): ?>
        <div class="card">
          <div class="card-header">
            <h2><i class="fas fa-print" style="color:#1d4ed8"></i> Paramètres d'impression</h2>
          </div>
          <div class="card-body">

            <!-- Aperçu en-tête document -->
            <div id="logo-preview-block" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:18px">
              <div style="font-size:0.72rem;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:10px">
                <i class="fas fa-eye"></i> Aperçu de l'en-tête
              </div>
              <div style="display:flex;align-items:center;gap:14px;padding-bottom:10px;border-bottom:3px solid #1e40af">
                <div id="logo-preview-img-wrap" style="flex-shrink:0">
                  <div id="logo-placeholder" style="width:56px;height:56px;background:#1e40af;border-radius:8px;display:flex;align-items:center;justify-content:center">
                    <span style="color:#fff;font-size:1.3rem;font-weight:800" id="logo-placeholder-initial">G</span>
                  </div>
                  <img id="logo-preview-img" src="" alt="Logo" style="display:none;height:56px;max-width:160px;object-fit:contain">
                </div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:1.05rem;font-weight:800;color:#1e293b" id="preview-societe-nom">Kommando</div>
                  <div style="font-size:0.9rem;font-weight:600;color:#1e40af;margin-top:3px">Titre du document</div>
                  <div style="font-size:0.75rem;color:#94a3b8;margin-top:2px">Sous-titre / période</div>
                </div>
                <div style="text-align:right;font-size:0.72rem;color:#94a3b8;white-space:nowrap">
                  Imprimé le<br><strong><?= date('d/m/Y') ?></strong>
                </div>
              </div>
            </div>

            <!-- Nom de la société -->
            <div style="margin-bottom:14px">
              <label style="display:block;font-size:0.82rem;font-weight:600;color:#374151;margin-bottom:6px">
                <i class="fas fa-building"></i> Nom de la société / organisation
              </label>
              <input type="text" id="input-societe-nom"
                placeholder="Ex : SARL Hôtels Excellence CI"
                style="width:100%;padding:9px 12px;border:2px solid #e2e8f0;border-radius:8px;font-size:0.9rem;transition:border-color .2s"
                oninput="previewSociete(this.value)">
            </div>

            <!-- Upload logo -->
            <div style="margin-bottom:18px">
              <label style="display:block;font-size:0.82rem;font-weight:600;color:#374151;margin-bottom:6px">
                <i class="fas fa-image"></i> Logo (PNG, JPG, SVG — recommandé 300×100 px)
              </label>
              <div id="logo-drop-zone"
                style="border:2px dashed #cbd5e1;border-radius:10px;padding:20px;text-align:center;cursor:pointer;transition:all .2s;background:#fafafa"
                onclick="document.getElementById('logo-file-input').click()"
                ondragover="event.preventDefault();this.style.borderColor='#2563eb';this.style.background='#eff6ff'"
                ondragleave="this.style.borderColor='#cbd5e1';this.style.background='#fafafa'"
                ondrop="handleLogoDrop(event)">
                <div id="logo-drop-label">
                  <i class="fas fa-cloud-upload-alt" style="font-size:1.8rem;color:#94a3b8;display:block;margin-bottom:8px"></i>
                  <span style="font-size:0.85rem;color:#64748b">Cliquez ou glissez votre logo ici</span><br>
                  <span style="font-size:0.75rem;color:#94a3b8">PNG, JPG, SVG, GIF · max 2 Mo</span>
                </div>
              </div>
              <input type="file" id="logo-file-input" accept="image/*" style="display:none" onchange="handleLogoFile(this)">
            </div>

            <!-- Boutons action -->
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <button class="btn btn-primary" onclick="applyLogoSettings()">
                <i class="fas fa-save"></i> Enregistrer
              </button>
              <button class="btn btn-secondary" onclick="removeLogo()" id="btn-remove-logo" style="display:none">
                <i class="fas fa-trash"></i> Supprimer le logo
              </button>
            </div>
            <div id="logo-save-msg" style="display:none;margin-top:12px;padding:10px 14px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;font-size:0.85rem;color:#16a34a;font-weight:600">
              <i class="fas fa-check-circle"></i> Paramètres enregistrés — apparaîtront sur tous vos documents imprimés.
            </div>

          </div>
        </div>
        <?php endif; ?>

      </div>
    </div>


    <!-- ═══ PERFORMANCES ═══ -->
    <?php if ($isAdmin): ?>
    <div class="page" id="page-performances">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-trophy" style="color:#d97706"></i> Performances des Agents</h2>
          <div class="search-bar">
            <button class="btn btn-outline" onclick="printPerformancesPage()"><i class="fas fa-print"></i> Imprimer</button>
            <button class="btn btn-outline" onclick="pdfPerformancesPage()" style="color:#dc2626;border-color:#dc2626"><i class="fas fa-file-pdf"></i> PDF</button>

          </div>
        </div>
        <div class="filters-bar">
          <div class="filter-group"><label><i class="fas fa-calendar-day"></i> Du</label><input type="date" id="filtre-perf-debut2"></div>
          <div class="filter-group"><label>Au</label><input type="date" id="filtre-perf-fin2"></div>
          <button class="btn btn-primary" onclick="loadPerformancesPage()"><i class="fas fa-search"></i> Filtrer</button>
          <button class="btn btn-secondary" onclick="resetFiltresPerfPage()"><i class="fas fa-times"></i> Réinitialiser</button>
        </div>
        <div id="perf-page-content" style="padding:10px 0">
          <div style="text-align:center;padding:40px;color:#94a3b8"><i class="fas fa-spinner fa-spin fa-2x"></i></div>
        </div>
      </div>
    </div>
    <?php endif; ?>


    <!-- ═══ PROFORMA ═══ -->
    <div class="page" id="page-proforma">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-file-invoice" style="color:#1d4ed8"></i> Proforma</h2>
        </div>
        <div class="card-body" style="text-align:center;padding:60px 20px">
          <div style="font-size:5rem;margin-bottom:20px">🚧</div>
          <h2 style="color:#1e40af;font-size:1.8rem;margin-bottom:12px">Module en construction</h2>
          <p style="color:#64748b;font-size:1rem;max-width:480px;margin:0 auto 24px">
            Ce module est actuellement en cours de développement.<br>
            Il sera disponible très prochainement.
          </p>
          <div style="display:inline-flex;align-items:center;gap:10px;background:#eff6ff;border:2px solid #bfdbfe;border-radius:12px;padding:14px 28px;color:#1d4ed8;font-weight:600">
            <i class="fas fa-tools fa-lg"></i>
            <span>Fonctionnalité à venir</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ SOCIÉTÉ ═══ -->
    <?php if ($isAdmin): ?>
    <div class="page" id="page-societe">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-landmark"></i> Société</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="societe" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('societe')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-societe">
          <thead><tr><th>#</th><th>Nom Société</th><th>Type</th><th>Localisation</th><th>Tél. Fixe</th><th>Tél. Mobile</th><th>Centre Imposition</th><th>Régime</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ FAMILLE ═══ -->
    <div class="page" id="page-famille">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-layer-group"></i> Familles</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="famille" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('famille')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-famille">
          <thead><tr><th>#</th><th>Nom Famille</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ SOUS-FAMILLE ═══ -->
    <div class="page" id="page-sous_famille">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-sitemap"></i> Sous-Familles</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="sous_famille" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('sous_famille')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-sous_famille">
          <thead><tr><th>#</th><th>Famille</th><th>Nom Sous-Famille</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ TAXE ═══ -->
    <div class="page" id="page-taxe">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-percentage"></i> Taxes</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="taxe" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('taxe')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-taxe">
          <thead><tr><th>#</th><th>Nom Taxe</th><th>Valeur (%)</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ TAXE NUITÉE ═══ -->
    <div class="page" id="page-taxe_nuitee">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-moon"></i> Taxe de Nuitée</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="taxe_nuitee" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('taxe_nuitee')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-taxe_nuitee">
          <thead><tr><th>#</th><th>Nom Taxe de Nuitée</th><th>Valeur</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ CATÉGORIE ═══ -->
    <div class="page" id="page-categorie">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-list-alt"></i> Catégories</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="categorie" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('categorie')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-categorie">
          <thead><tr><th>#</th><th>Nom Catégorie</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ PRESTATION ═══ -->
    <div class="page" id="page-prestation">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-concierge-bell"></i> Prestations</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="prestation" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('prestation')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-prestation">
          <thead><tr><th>#</th><th>Nom Prestation</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ ARTICLE ═══ -->
    <div class="page" id="page-article">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-box-open"></i> Articles</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="article" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('article')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-article">
          <thead><tr><th>#</th><th>Nom Article</th><th>Sous-Famille</th><th>Famille</th><th>Prestation</th><th>Prix HT</th><th>Prix TTC</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ CHAMBRE ═══ -->
    <div class="page" id="page-chambre">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-bed"></i> Chambres</h2>
          <div class="search-bar">
            <div class="search-wrap"><i class="fas fa-search"></i><input class="tbl-search" data-table="chambre" placeholder="Rechercher..."></div>
            <button class="btn btn-primary" onclick="openAddForm('chambre')"><i class="fas fa-plus"></i> Ajouter</button>
          </div>
        </div>
        <div class="table-wrap"><table id="tbl-chambre">
          <thead><tr><th>#</th><th>Site Hôtel</th><th>Catégorie</th><th>Tarif (FCFA)</th><th>Actions</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>
    </div>

    <!-- ═══ DROITS D'ACCÈS ═══ -->
    <div class="page" id="page-droits_acces">
      <div class="card">
        <div class="card-header">
          <h2><i class="fas fa-shield-alt" style="color:#7c3aed"></i> Droits d'accès</h2>
          <div class="search-bar" style="gap:8px">
            <span style="font-size:0.8rem;color:#64748b">Les droits sont attribués par rôle — chaque utilisateur hérite des droits de son rôle.</span>
          </div>
        </div>
        <div class="card-body" style="padding:0">
          <!-- Onglets rôles -->
          <div id="droits-tabs" style="display:flex;gap:0;border-bottom:2px solid #e2e8f0;padding:0 24px;background:#f8fafc">
            <button class="droits-tab active" data-role="utilisateur" onclick="selectDroitsTab('utilisateur',this)">
              <i class="fas fa-user"></i> Utilisateur
            </button>
            <button class="droits-tab" data-role="editeur" onclick="selectDroitsTab('editeur',this)">
              <i class="fas fa-user-edit"></i> Éditeur
            </button>
            <button class="droits-tab" data-role="administrateur" onclick="selectDroitsTab('administrateur',this)">
              <i class="fas fa-user-shield"></i> Administrateur
            </button>
            <button class="droits-tab" data-role="superadmin" onclick="selectDroitsTab('superadmin',this)">
              <i class="fas fa-crown"></i> Super Admin
            </button>
          </div>
          <!-- Zone description rôle actif -->
          <div id="droits-role-desc" style="padding:14px 24px;background:#fff;border-bottom:1px solid #e2e8f0;font-size:0.83rem;color:#475569"></div>
          <!-- Grille des droits -->
          <div style="padding:20px 24px">
            <div id="droits-loading" style="text-align:center;padding:40px;color:#94a3b8"><i class="fas fa-spinner fa-spin fa-2x"></i></div>
            <div id="droits-content" style="display:none">
              <div id="droits-grid"></div>
              <div style="margin-top:20px;text-align:right" id="droits-save-bar">
                <button id="btn-save-droits" class="btn btn-success" onclick="saveDroits()">
                  <i class="fas fa-save"></i> Enregistrer les droits
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <?php endif; ?>

  </div><!-- /page-content -->
</div><!-- /main-content -->

<!-- ═══ MODAL ═══ -->
<div class="modal-backdrop" id="modal-backdrop">
  <div class="modal-box" id="modal-box">
    <div class="modal-header">
      <h3 id="modal-title"><i class="fas fa-edit"></i> Formulaire</h3>
      <button class="btn-close" onclick="closeModal()"><i class="fas fa-times"></i></button>
    </div>
    <div class="modal-body" id="modal-body"></div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()"><i class="fas fa-times"></i> Annuler</button>
      <button class="btn btn-success" id="modal-save"><i class="fas fa-save"></i> Enregistrer</button>
    </div>
  </div>
</div>

<div id="toast-container"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js"></script>
<script>
var IS_ADMIN=<?= $isAdmin?'true':'false' ?>;
var IS_EDITEUR=<?= (isset($_SESSION['user_role'])&&$_SESSION['user_role']==='editeur')?'true':'false' ?>;
var CURRENT_ROLE=<?= json_encode($_SESSION['user_role']??'utilisateur') ?>;
</script>
<script src="<?= $baseUrl ?>js/app.js?v=<?= filemtime(__DIR__.'/js/app.js') ?>"></script>
</body>
</html>
