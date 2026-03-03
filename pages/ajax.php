<?php
ob_start(); // Capturer tout output parasite (warnings, notices PHP)
ini_set('display_errors', 0); // Ne JAMAIS afficher les erreurs dans la réponse JSON
error_reporting(E_ALL & ~E_NOTICE & ~E_WARNING); // Logger sans afficher
header('Content-Type: application/json; charset=utf-8');
// En-têtes sécurité HTTP
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-XSS-Protection: 1; mode=block');
require_once '../includes/config.php';
startSession();

$action = trim($_POST['action'] ?? $_GET['action'] ?? '');
$entity = trim($_POST['entity'] ?? $_GET['entity'] ?? '');

// Whitelist entités et actions autorisées (anti injection de paramètres)
$ALLOWED_ENTITIES = ['fonctions','utilisateurs','statuts','zones','structures','sites_hotels','salles',
    'disponibilite_salles','disponibilite_chambre','hotels_partenaires','ventes','rendezvous','visites',
    'dashboard_stats','performances','societe','famille','sous_famille','taxe','taxe_nuitee','categorie',
    'prestation','article'];
$ALLOWED_ACTIONS  = ['list','save','delete','get','select','search','cumuls_bc','dispo_du_jour',
    'get_capacite','salles_disponibles','get_dispo_chambres','change_password','download_bc',
    'cumuls_ventes','get_bc_stats','update_photo'];
if($entity && !in_array($entity,$ALLOWED_ENTITIES)) respond(false,'Entite non autorisee.');
if($action && !in_array($action,$ALLOWED_ACTIONS))  respond(false,'Action non autorisee.');

function sanitize($conn, $val) { return $conn->real_escape_string(trim($val ?? '')); }
function respond($success, $message, $data = null) {
    ob_clean(); // Vider tout output parasite avant d'envoyer le JSON
    $r = ['success' => $success, 'message' => $message];
    if ($data !== null) $r['data'] = $data;
    echo json_encode($r, JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isLoggedIn()) $_base=getAppBaseUrl();
respond(false, 'Session expiree.', ['redirect' => $_base.'login.php']);
$conn = getConnection();
$uid  = currentUserId();

// ===================== FONCTIONS =====================
if ($entity === 'fonctions') {
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM fonctions ORDER BY nom_fonction ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_fonction']??'');
        $desc=sanitize($conn,$_POST['descriptif_fonction']??'');
        if(!$nom) respond(false,'Nom de fonction requis.');
        if($id>0) $conn->query("UPDATE fonctions SET nom_fonction='$nom',descriptif_fonction='$desc' WHERE id_fonction=$id");
        else $conn->query("INSERT INTO fonctions (nom_fonction,descriptif_fonction) VALUES ('$nom','$desc')");
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $conn->query("UPDATE utilisateurs SET id_fonction=NULL WHERE id_fonction=$id");
        $conn->query("DELETE FROM fonctions WHERE id_fonction=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM fonctions WHERE id_fonction=$id");
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_fonction,nom_fonction FROM fonctions ORDER BY nom_fonction ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== UTILISATEURS =====================
if ($entity === 'utilisateurs') {
    if (!isSuperAdmin()) respond(false, 'Acces reserve au super administrateur.');
    if ($action === 'list') {
        // Vérifier si la table fonctions existe avant le JOIN
        $hasFonctions = $conn->query("SHOW TABLES LIKE 'fonctions'")->num_rows > 0;
        $idFonFilter = intval($_GET['id_fonction'] ?? 0);
        $fonWhere = ($idFonFilter > 0) ? "AND u.id_fonction=$idFonFilter" : '';
        if ($hasFonctions) {
            $res = $conn->query("SELECT u.*,f.nom_fonction FROM utilisateurs u LEFT JOIN fonctions f ON u.id_fonction=f.id_fonction WHERE 1 $fonWhere ORDER BY u.role DESC,u.nom_utilisateur ASC");
        } else {
            $res = $conn->query("SELECT * FROM utilisateurs WHERE 1 $fonWhere ORDER BY role DESC,nom_utilisateur ASC");
        }
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0); $login=sanitize($conn,$_POST['login_utilisateur']??'');
        $nom=sanitize($conn,$_POST['nom_utilisateur']??''); $pre=sanitize($conn,$_POST['prenoms_utilisateur']??'');
        $con=sanitize($conn,$_POST['contacts_utilisateur']??''); $fon=sanitize($conn,$_POST['fonction_utilisateur']??'');
        $idFon=intval($_POST['id_fonction']??0); $idFonVal=$idFon>0?$idFon:'NULL';
        $roleU=in_array($_POST['role']??'',['superadmin','administrateur','editeur','utilisateur'])?$_POST['role']:'utilisateur';
        $actif=intval($_POST['actif']??1);
        $hasFonctions=($conn->query("SHOW TABLES LIKE 'fonctions'")->num_rows>0);
        if(!$login||!$nom||!$pre) respond(false,'Login, nom et prenoms requis.');
        if($id>0){
            $chk=$conn->query("SELECT id_utilisateur FROM utilisateurs WHERE login_utilisateur='$login' AND id_utilisateur!=$id");
            if($chk->num_rows>0) respond(false,'Login deja utilise.');
            if($hasFonctions){
                $conn->query("UPDATE utilisateurs SET login_utilisateur='$login',nom_utilisateur='$nom',prenoms_utilisateur='$pre',contacts_utilisateur='$con',fonction_utilisateur='$fon',id_fonction=$idFonVal,role='$roleU',actif=$actif WHERE id_utilisateur=$id");
            } else {
                $conn->query("UPDATE utilisateurs SET login_utilisateur='$login',nom_utilisateur='$nom',prenoms_utilisateur='$pre',contacts_utilisateur='$con',fonction_utilisateur='$fon',role='$roleU',actif=$actif WHERE id_utilisateur=$id");
            }
        } else {
            $mdp=$_POST['mot_de_passe']??'';
            if(strlen($mdp)<6) respond(false,'Mot de passe requis (min. 6 caracteres).');
            $chk=$conn->query("SELECT id_utilisateur FROM utilisateurs WHERE login_utilisateur='$login'");
            if($chk->num_rows>0) respond(false,'Login deja utilise.');
            $hash=$conn->real_escape_string(password_hash($mdp,PASSWORD_BCRYPT));
            if($hasFonctions){
                $conn->query("INSERT INTO utilisateurs (login_utilisateur,nom_utilisateur,prenoms_utilisateur,contacts_utilisateur,fonction_utilisateur,id_fonction,mot_de_passe,role,actif) VALUES ('$login','$nom','$pre','$con','$fon',$idFonVal,'$hash','$roleU',$actif)");
            } else {
                $conn->query("INSERT INTO utilisateurs (login_utilisateur,nom_utilisateur,prenoms_utilisateur,contacts_utilisateur,fonction_utilisateur,mot_de_passe,role,actif) VALUES ('$login','$nom','$pre','$con','$fon','$hash','$roleU',$actif)");
            }
        }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        if($id===1) respond(false,'Impossible de supprimer le super administrateur.');
        $conn->query("DELETE FROM utilisateurs WHERE id_utilisateur=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $hf=$conn->query("SHOW TABLES LIKE 'fonctions'")->num_rows>0;
        $q=$hf?"SELECT u.*,f.nom_fonction FROM utilisateurs u LEFT JOIN fonctions f ON u.id_fonction=f.id_fonction WHERE u.id_utilisateur=$id":"SELECT * FROM utilisateurs WHERE id_utilisateur=$id";
        $res=$conn->query($q);
        respond(true,'',$res->fetch_assoc());
    }
    if ($action === 'reset_password') {
        $id=intval($_POST['id']??0); $mdp=trim($_POST['nouveau_mdp']??'');
        if(strlen($mdp)<6) respond(false,'Minimum 6 caracteres.');
        $hash=$conn->real_escape_string(password_hash($mdp,PASSWORD_BCRYPT));
        $conn->query("UPDATE utilisateurs SET mot_de_passe='$hash' WHERE id_utilisateur=$id");
        respond(true,'Mot de passe reinitialise.');
    }
}

// ===================== PROFIL =====================
if ($entity === 'profil') {
    if ($action === 'change_password') {
        $ancien=trim($_POST['ancien_mdp']??''); $nouveau=trim($_POST['nouveau_mdp']??''); $confirm=trim($_POST['confirmer_mdp']??'');
        if(!$ancien||!$nouveau||!$confirm) respond(false,'Tous les champs sont requis.');
        if($nouveau!==$confirm) respond(false,'Les mots de passe ne correspondent pas.');
        if(strlen($nouveau)<6) respond(false,'Minimum 6 caracteres.');
        $res=$conn->query("SELECT mot_de_passe FROM utilisateurs WHERE id_utilisateur=$uid");
        $user=$res->fetch_assoc();
        if(!password_verify($ancien,$user['mot_de_passe'])) respond(false,'Ancien mot de passe incorrect.');
        $hash=$conn->real_escape_string(password_hash($nouveau,PASSWORD_BCRYPT));
        $conn->query("UPDATE utilisateurs SET mot_de_passe='$hash' WHERE id_utilisateur=$uid");
        respond(true,'Mot de passe modifie avec succes.');
    }
}

// ===================== STATUTS =====================
if ($entity === 'statuts') {
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM statuts ORDER BY id_statut ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0); $lib=sanitize($conn,$_POST['libelle_statut']??''); $col=sanitize($conn,$_POST['couleur']??'#6c757d');
        if(!$lib) respond(false,'Libelle requis.');
        if($id>0) $conn->query("UPDATE statuts SET libelle_statut='$lib',couleur='$col' WHERE id_statut=$id");
        else $conn->query("INSERT INTO statuts (libelle_statut,couleur) VALUES ('$lib','$col')");
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0); $conn->query("DELETE FROM statuts WHERE id_statut=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM statuts WHERE id_statut=$id");
        respond(true,'',$res->fetch_assoc());
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_statut,libelle_statut,couleur FROM statuts ORDER BY libelle_statut ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== ZONES =====================
if ($entity === 'zones') {
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM zones ORDER BY nom_zone ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_zone']??'');
        $desc=sanitize($conn,$_POST['description_zone']??'');
        if(!$nom) respond(false,'Nom de zone requis.');
        if($id>0) $conn->query("UPDATE zones SET nom_zone='$nom',description_zone='$desc' WHERE id_zone=$id");
        else $conn->query("INSERT INTO zones (nom_zone,description_zone) VALUES ('$nom','$desc')");
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $chk=$conn->query("SELECT COUNT(*) c FROM structures WHERE id_zone=$id")->fetch_assoc()['c'];
        if($chk>0) respond(false,'Impossible : des structures utilisent cette zone.');
        $conn->query("DELETE FROM zones WHERE id_zone=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM zones WHERE id_zone=$id");
        respond(true,'',$res->fetch_assoc());
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_zone,nom_zone FROM zones ORDER BY nom_zone ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== STRUCTURES =====================
if ($entity === 'structures') {
    if ($action === 'list') {
        $idZ  = intval($_GET['id_zone']??0);
        $tc   = sanitize($conn,$_GET['type_client']??'');
        $where=[];
        if($idZ) $where[]="s.id_zone=$idZ";
        if($tc)  $where[]="s.type_client='$tc'";
        $cond = count($where) ? 'WHERE '.implode(' AND ',$where) : '';
        $res=$conn->query("SELECT s.*,z.nom_zone FROM structures s LEFT JOIN zones z ON s.id_zone=z.id_zone $cond ORDER BY s.raison_sociale ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        $id  = intval($_POST['id']??0);
        $rs  = sanitize($conn,$_POST['raison_sociale']??'');
        $fj  = in_array($_POST['forme_juridique']??'',['SA','SARL','SAS','Public','ONG','Autre'])?$_POST['forme_juridique']:'SARL';
        $rc  = sanitize($conn,$_POST['registre_commerce']??'');
        $ncc = sanitize($conn,$_POST['num_compte_contribuable']??'');
        $ap  = sanitize($conn,$_POST['adresse_postale']??'');
        $idZ = intval($_POST['id_zone']??0); $idZVal=$idZ>0?$idZ:'NULL';
        $loc = sanitize($conn,$_POST['localisation']??'');
        $tf  = sanitize($conn,$_POST['telephone_fixe']??'');
        $tm  = sanitize($conn,$_POST['telephone_mobile']??'');
        $mail= sanitize($conn,$_POST['adresse_mail']??'');
        $inter=sanitize($conn,$_POST['nom_interlocuteur']??'');
        $conI=sanitize($conn,$_POST['contact_interlocuteur']??'');
        $fonI=sanitize($conn,$_POST['fonction_interlocuteur']??'');
        $tc  = in_array($_POST['type_client']??'',['Prospect','Client','Partenaire'])?$_POST['type_client']:'Prospect';
        $ps  = sanitize($conn,$_POST['produits_services']??'');
        $mp  = sanitize($conn,$_POST['mode_paiement']??'');
        $dp  = sanitize($conn,$_POST['delai_paiement']??'');
        $cp  = sanitize($conn,$_POST['conditions_particulieres']??'');
        $obs = sanitize($conn,$_POST['observations']??'');
        if(!$rs) respond(false,'Raison sociale requise.');
        if($id>0){
            $conn->query("UPDATE structures SET raison_sociale='$rs',forme_juridique='$fj',registre_commerce='$rc',
                num_compte_contribuable='$ncc',adresse_postale='$ap',id_zone=$idZVal,localisation='$loc',
                telephone_fixe='$tf',telephone_mobile='$tm',adresse_mail='$mail',
                nom_interlocuteur='$inter',contact_interlocuteur='$conI',fonction_interlocuteur='$fonI',
                type_client='$tc',produits_services='$ps',mode_paiement='$mp',
                delai_paiement='$dp',conditions_particulieres='$cp',observations='$obs'
                WHERE id_structure=$id");
        } else {
            $conn->query("INSERT INTO structures (raison_sociale,forme_juridique,registre_commerce,num_compte_contribuable,
                adresse_postale,id_zone,localisation,telephone_fixe,telephone_mobile,adresse_mail,
                nom_interlocuteur,contact_interlocuteur,fonction_interlocuteur,type_client,
                produits_services,mode_paiement,delai_paiement,conditions_particulieres,observations)
                VALUES ('$rs','$fj','$rc','$ncc','$ap',$idZVal,'$loc','$tf','$tm','$mail',
                        '$inter','$conI','$fonI','$tc','$ps','$mp','$dp','$cp','$obs')");
        }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $conn->query("DELETE FROM structures WHERE id_structure=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT s.*,z.nom_zone FROM structures s LEFT JOIN zones z ON s.id_zone=z.id_zone WHERE s.id_structure=$id");
        $row=$res->fetch_assoc();
        if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_structure,raison_sociale,type_client FROM structures ORDER BY raison_sociale ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== SITES HOTELS =====================
if ($entity === 'sites_hotels') {
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM sites_hotels ORDER BY nom_hotel ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_hotel']??''); $etoiles=intval($_POST['nombre_etoiles']??1);
        $cap=intval($_POST['capacite_chambre']??0); $c1=sanitize($conn,$_POST['contact1']??''); $c2=sanitize($conn,$_POST['contact2']??'');
        if(!$nom) respond(false,'Nom hotel requis.');
        if($id>0) $conn->query("UPDATE sites_hotels SET nom_hotel='$nom',nombre_etoiles=$etoiles,capacite_chambre=$cap,contact1='$c1',contact2='$c2' WHERE id_hotel=$id");
        else $conn->query("INSERT INTO sites_hotels (nom_hotel,nombre_etoiles,capacite_chambre,contact1,contact2) VALUES ('$nom',$etoiles,$cap,'$c1','$c2')");
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $chk=$conn->query("SELECT COUNT(*) c FROM salles WHERE id_hotel=$id")->fetch_assoc()['c'];
        if($chk>0) respond(false,'Impossible : des salles sont liees a cet hotel.');
        $conn->query("DELETE FROM sites_hotels WHERE id_hotel=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM sites_hotels WHERE id_hotel=$id");
        respond(true,'',$res->fetch_assoc());
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_hotel,nom_hotel,nombre_etoiles,capacite_chambre FROM sites_hotels ORDER BY nom_hotel ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== SALLES =====================
if ($entity === 'salles') {
    if ($action === 'list') {
        $hotel_filter=intval($_GET['id_hotel']??0);
        $where=$hotel_filter>0?"WHERE s.id_hotel=$hotel_filter":"";
        // Contrôle automatique de l'état de chaque salle au jour actuel
        // Si une dispo active (Reservee/Fermee/Hors Service) couvre aujourd'hui → cet état
        // Sinon → Libre
        $today=date('Y-m-d');
        $sql="SELECT s.*, h.nom_hotel, h.nombre_etoiles,
              COALESCE(
                (SELECT d.etat FROM disponibilite_salles d
                 WHERE d.id_salle = s.id_salle
                   AND d.etat IN ('Reservee','Fermee pour Travaux','Hors Service')
                   AND d.date_debut <= '$today'
                   AND d.date_fin   >= '$today'
                 ORDER BY d.date_debut DESC LIMIT 1),
                'Libre'
              ) AS etat_courant
              FROM salles s
              LEFT JOIN sites_hotels h ON s.id_hotel = h.id_hotel
              $where
              ORDER BY h.nom_hotel ASC, s.nom_salle ASC";
        $res=$conn->query($sql);
        if(!$res) respond(false,'Erreur requete: '.$conn->error);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0); $nom=sanitize($conn,$_POST['nom_salle']??'');
        $cap=intval($_POST['capacite_salle']??0); $idH=intval($_POST['id_hotel']??0); $idHVal=$idH>0?$idH:'NULL';
        if(!$nom) respond(false,'Nom salle requis.');
        if($id>0) $conn->query("UPDATE salles SET nom_salle='$nom',capacite_salle=$cap,id_hotel=$idHVal WHERE id_salle=$id");
        else $conn->query("INSERT INTO salles (nom_salle,capacite_salle,id_hotel) VALUES ('$nom',$cap,$idHVal)");
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0); $conn->query("DELETE FROM salles WHERE id_salle=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT s.*,h.nom_hotel FROM salles s LEFT JOIN sites_hotels h ON s.id_hotel=h.id_hotel WHERE s.id_salle=$id");
        respond(true,'',$res->fetch_assoc());
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT s.id_salle,s.nom_salle,s.capacite_salle,h.nom_hotel,h.id_hotel FROM salles s LEFT JOIN sites_hotels h ON s.id_hotel=h.id_hotel ORDER BY h.nom_hotel ASC,s.nom_salle ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== DISPONIBILITE SALLES =====================
if ($entity === 'disponibilite_salles') {
    if ($action === 'list') {
        $debut   = sanitize($conn,$_GET['date_debut']??'');
        $fin     = sanitize($conn,$_GET['date_fin']??'');
        $idH     = intval($_GET['id_hotel']??0);
        $filEtat = sanitize($conn,$_GET['etat']??'');
        $today   = date('Y-m-d');

        // ─────────────────────────────────────────────────────────
        // STRATÉGIE : partir de TOUTES les salles (table salles)
        // puis LEFT JOIN avec disponibilite_salles sur la période
        // demandée. Si aucun match → salle Libre par défaut.
        // ─────────────────────────────────────────────────────────
        $hotelFilter = $idH>0 ? "AND s.id_hotel=$idH" : '';

        // Condition de chevauchement de période pour la jointure
        $joinPeriode = '';
        if($debut!==''&&$fin!==''){
            $joinPeriode = "AND d.date_fin >= '$debut' AND d.date_debut <= '$fin'";
        } elseif($debut!==''){
            $joinPeriode = "AND d.date_fin >= '$debut'";
        } elseif($fin!==''){
            $joinPeriode = "AND d.date_debut <= '$fin'";
        }

        // Requête principale : TOUTES les salles + leurs réservations éventuelles
        $sql = "SELECT
                    s.id_salle,
                    s.nom_salle,
                    s.capacite_salle,
                    h.id_hotel,
                    h.nom_hotel,
                    d.id_disponibilite,
                    d.date_debut,
                    d.date_fin,
                    d.etat
                FROM salles s
                LEFT JOIN sites_hotels h ON s.id_hotel = h.id_hotel
                LEFT JOIN disponibilite_salles d
                    ON d.id_salle = s.id_salle $joinPeriode
                WHERE 1=1 $hotelFilter
                ORDER BY h.nom_hotel ASC, s.nom_salle ASC, d.date_debut ASC";

        $res = $conn->query($sql);
        if(!$res) respond(false,'Erreur requete: '.$conn->error);

        // Agréger par salle : une ligne par salle (avec le pire état de la période)
        // Si plusieurs réservations se chevauchent sur la période → afficher la plus contraignante
        $priorite = ['Hors Service'=>4,'Fermee pour Travaux'=>3,'Reservee'=>2,'Libre'=>1];
        $salles = [];
        while($row=$res->fetch_assoc()){
            $id = $row['id_salle'];
            if(!isset($salles[$id])){
                // Initialiser avec état Libre (aucun enregistrement pour cette période)
                $salles[$id] = [
                    'id_salle'        => $id,
                    'nom_salle'       => $row['nom_salle'],
                    'capacite_salle'  => $row['capacite_salle'],
                    'id_hotel'        => $row['id_hotel'],
                    'nom_hotel'       => $row['nom_hotel'],
                    'id_disponibilite'=> $row['id_disponibilite'],
                    'date_debut'      => $row['date_debut'],
                    'date_fin'        => $row['date_fin'],
                    'etat'            => $row['etat'] ?: 'Libre',
                    'etat_du_jour'    => 'Libre',
                    '_priorite'       => 0,
                ];
            }
            // Si la salle a un enregistrement de dispo pour cette période
            if($row['id_disponibilite']){
                $etat = $row['etat'] ?: 'Libre';
                $prio = $priorite[$etat] ?? 1;
                if($prio > $salles[$id]['_priorite']){
                    // Garder l'état le plus contraignant
                    $salles[$id]['id_disponibilite'] = $row['id_disponibilite'];
                    $salles[$id]['date_debut']        = $row['date_debut'];
                    $salles[$id]['date_fin']           = $row['date_fin'];
                    $salles[$id]['etat']               = $etat;
                    $salles[$id]['_priorite']          = $prio;
                }
            }
        }

        // Calcul état du jour pour chaque salle
        foreach($salles as &$salle){
            unset($salle['_priorite']);
            $dateDebut = $salle['date_debut']??'';
            $dateFin   = $salle['date_fin']??'';
            if($dateDebut && $dateFin && $today>=$dateDebut && $today<=$dateFin){
                $salle['etat_du_jour'] = $salle['etat'];
            } else {
                $salle['etat_du_jour'] = 'Libre';
            }
        }
        unset($salle);

        $rows = array_values($salles);

        // Filtre par état du jour
        if($filEtat!==''){
            $rows = array_values(array_filter($rows, function($r)use($filEtat){
                return ($r['etat_du_jour']===$filEtat);
            }));
        }

        respond(true,'',$rows);
    }
    if ($action === 'salles_disponibles') {
        $debut=sanitize($conn,$_GET['date_debut']??''); $fin=sanitize($conn,$_GET['date_fin']??'');
        $idH=intval($_GET['id_hotel']??0); $exclId=intval($_GET['excl_id']??0);
        if(!$debut||!$fin) respond(false,'Dates requises.');
        $hotelWhere=$idH?"AND s.id_hotel=$idH":''; $exclWhere=$exclId?"AND d.id_disponibilite!=$exclId":'';
        $blocked=$conn->query("SELECT DISTINCT d.id_salle FROM disponibilite_salles d WHERE d.etat IN ('Reservee','Fermee pour Travaux','Hors Service') AND d.date_debut<='$fin' AND d.date_fin>='$debut' $exclWhere");
        $blockedIds=[];
        while($row=$blocked->fetch_assoc()) $blockedIds[]=$row['id_salle'];
        $notIn=count($blockedIds)?'AND s.id_salle NOT IN ('.implode(',',$blockedIds).')':'';
        $res2=$conn->query("SELECT s.id_salle,s.nom_salle,s.capacite_salle,h.nom_hotel,h.id_hotel FROM salles s LEFT JOIN sites_hotels h ON s.id_hotel=h.id_hotel WHERE 1 $hotelWhere $notIn ORDER BY h.nom_hotel ASC,s.nom_salle ASC");
        $rows=[]; while($row=$res2->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0); $idS=intval($_POST['id_salle']??0);
        $debut=sanitize($conn,$_POST['date_debut']??''); $fin=sanitize($conn,$_POST['date_fin']??'');
        $etat=in_array($_POST['etat']??'',['Libre','Reservee','Fermee pour Travaux','Hors Service'])?$_POST['etat']:'Libre';
        if(!$idS||!$debut||!$fin) respond(false,'Salle, date debut et date fin requis.');
        if($debut>$fin) respond(false,'Date debut doit etre anterieure a la date fin.');
        if(in_array($etat,['Reservee','Fermee pour Travaux','Hors Service'])){
            $exclW=$id>0?"AND id_disponibilite!=$id":'';
            $chk=$conn->query("SELECT id_disponibilite FROM disponibilite_salles WHERE id_salle=$idS AND etat IN ('Reservee','Fermee pour Travaux','Hors Service') AND date_debut<='$fin' AND date_fin>='$debut' $exclW");
            if($chk->num_rows>0) respond(false,'Conflit : salle deja occupee ou fermee sur cette periode.');
        }
        if($id>0) $conn->query("UPDATE disponibilite_salles SET id_salle=$idS,date_debut='$debut',date_fin='$fin',etat='$etat' WHERE id_disponibilite=$id");
        else $conn->query("INSERT INTO disponibilite_salles (id_salle,date_debut,date_fin,etat) VALUES ($idS,'$debut','$fin','$etat')");
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0); $conn->query("DELETE FROM disponibilite_salles WHERE id_disponibilite=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT d.*,s.nom_salle,s.capacite_salle,h.nom_hotel,h.id_hotel FROM disponibilite_salles d LEFT JOIN salles s ON d.id_salle=s.id_salle LEFT JOIN sites_hotels h ON s.id_hotel=h.id_hotel WHERE d.id_disponibilite=$id");
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
}

// ===================== DOWNLOAD BON DE COMMANDE =====================
if ($entity === 'ventes' && $action === 'download_bc') {
    $id=intval($_GET['id']??0);
    $row=$conn->query("SELECT fichier_bon_commande FROM ventes WHERE id_vente=$id")->fetch_assoc();
    if(!$row||!$row['fichier_bon_commande']) { http_response_code(404); echo 'Fichier introuvable'; exit; }
    $path=__DIR__.'/../uploads/bons_commande/'.$row['fichier_bon_commande'];
    if(!file_exists($path)){ http_response_code(404); echo 'Fichier manquant sur le serveur'; exit; }
    header('Content-Type: application/pdf');
    header('Content-Disposition: inline; filename="bon_commande.pdf"');
    header('Content-Length: '.filesize($path));
    readfile($path); exit;
}

// ===================== CHECK DISPO CHAMBRES (AJAX ventes) =====================
if ($entity === 'ventes' && $action === 'get_dispo_chambres') {
    $idH=intval($_GET['id_hotel']??0); $debut=sanitize($conn,$_GET['debut']??''); $fin=sanitize($conn,$_GET['fin']??'');
    if(!$idH||!$debut||!$fin){ respond(true,'',['nb_chambres'=>0]); }
    $r=$conn->query("SELECT COALESCE(SUM(nb_chambres_dispo),0) as total FROM disponibilite_chambre WHERE id_hotel=$idH AND date_dispo>='$debut' AND date_dispo<='$fin'");
    $nb=intval($r->fetch_assoc()['total']??0);
    respond(true,'',['nb_chambres'=>$nb]);
}

// ===================== HOTELS PARTENAIRES =====================
if ($entity === 'hotels_partenaires') {
    if ($action === 'list') {
        $vil=sanitize($conn,$_GET['ville']??''); $qrt=sanitize($conn,$_GET['quartier']??'');
        $where=[];
        if($vil) $where[]="ville='$vil'";
        if($qrt) $where[]="quartier='$qrt'";
        $cond=count($where)?'WHERE '.implode(' AND ',$where):'';
        $res=$conn->query("SELECT * FROM hotels_partenaires $cond ORDER BY nom_hotel_partenaire ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_hotel_partenaire']??'');
        $et=intval($_POST['nombre_etoile']??1);
        $vil=sanitize($conn,$_POST['ville']??'');
        $qrt=sanitize($conn,$_POST['quartier']??'');
        $nch=intval($_POST['nombre_de_chambre']??0);
        $tf=sanitize($conn,$_POST['telephone_fixe']??'');
        $c1=sanitize($conn,$_POST['contact1']??'');
        $c2=sanitize($conn,$_POST['contact2']??'');
        $mail_hp=sanitize($conn,$_POST['adresse_mail']??'');
        if(!$nom) respond(false,'Nom hotel partenaire requis.');
        if($id>0) $conn->query("UPDATE hotels_partenaires SET nom_hotel_partenaire='$nom',nombre_etoile=$et,ville='$vil',quartier='$qrt',nombre_de_chambre=$nch,telephone_fixe='$tf',contact1='$c1',contact2='$c2',adresse_mail='$mail_hp' WHERE id_hotel_partenaire=$id");
        else $conn->query("INSERT INTO hotels_partenaires (nom_hotel_partenaire,nombre_etoile,ville,quartier,nombre_de_chambre,telephone_fixe,contact1,contact2,adresse_mail) VALUES ('$nom',$et,'$vil','$qrt',$nch,'$tf','$c1','$c2','$mail_hp')");
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $conn->query("UPDATE ventes SET id_hotel_partenaire=NULL WHERE id_hotel_partenaire=$id");
        $conn->query("DELETE FROM hotels_partenaires WHERE id_hotel_partenaire=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM hotels_partenaires WHERE id_hotel_partenaire=$id");
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_hotel_partenaire,nom_hotel_partenaire,nombre_etoile,ville,quartier FROM hotels_partenaires ORDER BY nom_hotel_partenaire ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== VENTES =====================
if ($entity === 'ventes') {
    if ($action === 'list') {
        $debut   =sanitize($conn,$_GET['date_debut']??'');
        $fin     =sanitize($conn,$_GET['date_fin']??'');
        $idH     =intval($_GET['id_hotel']??0);
        $idStatut=intval($_GET['id_statut']??0);
        $where=[];
        // Visibilité : admin voit tout, utilisateur standard voit uniquement ses ventes
        if(!isSuperAdmin()) $where[]="v.id_utilisateur=$uid";
        if($debut)    $where[]="v.periode_debut>='$debut'";
        if($fin)      $where[]="v.periode_fin<='$fin'";
        if($idH)      $where[]="h.id_hotel=$idH";
        if($idStatut) $where[]="v.id_statut=$idStatut";
        $cond=count($where)?'WHERE '.implode(' AND ',$where):'';
        $res=$conn->query("SELECT v.*,
            st.raison_sociale,
            sa.nom_salle,sa.capacite_salle,
            h.nom_hotel,h.id_hotel,
            h.capacite_chambre AS hotel_capacite_chambre,
            sta.libelle_statut,sta.couleur,
            hp.nom_hotel_partenaire,
            COALESCE((
                SELECT SUM(dc.nb_chambres_dispo)
                FROM disponibilite_chambre dc
                WHERE dc.id_hotel=h.id_hotel
                AND dc.date_dispo=v.periode_debut
            ),0) AS hotel_occupees_debut
            FROM ventes v
            LEFT JOIN structures st ON v.id_structure=st.id_structure
            LEFT JOIN salles sa ON v.id_salle=sa.id_salle
            LEFT JOIN sites_hotels h ON sa.id_hotel=h.id_hotel
            LEFT JOIN statuts sta ON v.id_statut=sta.id_statut
            LEFT JOIN hotels_partenaires hp ON v.id_hotel_partenaire=hp.id_hotel_partenaire
            $cond ORDER BY v.periode_debut DESC");
        $rows=[];
        while($row=$res->fetch_assoc()){
            // Recalculer nb_chambres_dispo et nb_personnes_reloger à la volée
            // Formule : dispo = capacité_hotel - occupées (si aucun enreg → capacité entière)
            $cap  = intval($row['hotel_capacite_chambre']??0);
            $occ  = intval($row['hotel_occupees_debut']??0);
            $dispo = max(0,$cap-$occ);
            $nbp   = intval($row['nombre_participants']??0);
            $row['nb_chambres_dispo']     = $dispo;
            $row['nb_personnes_reloger']  = max(0,$nbp-$dispo);
            $rows[]=$row;
        }
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $idSt=intval($_POST['id_structure']??0); $idStVal=$idSt>0?$idSt:'NULL';
        $idSta=intval($_POST['id_statut']??0);   $idStaVal=$idSta>0?$idSta:'NULL';
        $debut=sanitize($conn,$_POST['periode_debut']??''); $fin=sanitize($conn,$_POST['periode_fin']??'');
        $idS=intval($_POST['id_salle']??0);
        $npf=sanitize($conn,$_POST['nom_point_focal']??''); $ppf=sanitize($conn,$_POST['prenom_point_focal']??'');
        $fonPf=sanitize($conn,$_POST['fonction_point_focal']??'');
        $c1=sanitize($conn,$_POST['contact1']??''); $c2=sanitize($conn,$_POST['contact2']??'');
        $mailPf=sanitize($conn,$_POST['adresse_mail_pf']??'');
        $nbp=intval($_POST['nombre_participants']??0);
        $etatV=in_array($_POST['etat_vente']??'',['A credit','Payee en partie','Soldee'])?$_POST['etat_vente']:'A credit';
        $bc=in_array($_POST['bon_commande']??'',['Existant','Non existant'])?$_POST['bon_commande']:'Non existant';
        $montant=floatval($_POST['montant_vente']??0);
        $idHp=intval($_POST['id_hotel_partenaire']??0); $idHpVal=$idHp>0?$idHp:'NULL';
        // Récupérer la vraie disponibilité chambre = capacité_hotel − occupées
        // Cohérent avec get_capacite et recalcDcDispo (JS)
        $idHotel=intval($_POST['id_hotel']??0);
        $nbChDispo=0;
        if($idHotel && $debut){
            // Capacité totale de l'hôtel
            $rCap=$conn->query("SELECT capacite_chambre FROM sites_hotels WHERE id_hotel=$idHotel");
            $cap=intval($rCap?$rCap->fetch_assoc()['capacite_chambre']:0);
            // Chambres déjà occupées à la date de début (ou sur la période)
            $rOcc=$conn->query("SELECT COALESCE(SUM(nb_chambres_dispo),0) AS occ FROM disponibilite_chambre WHERE id_hotel=$idHotel AND date_dispo='$debut'");
            $occ=intval($rOcc?$rOcc->fetch_assoc()['occ']:0);
            // Disponibles = capacité − occupées (si aucun enreg → toutes libres = capacité)
            $nbChDispo=max(0,$cap-$occ);
        }
        // Personnes à reloger = participants − chambres disponibles (si capacité suffisante → 0)
        $nbReloger=max(0,$nbp-$nbChDispo);
        if(!$debut||!$fin||!$idS) respond(false,'Periode debut, periode fin et salle sont requis.');
        if($debut>$fin) respond(false,'La date de debut doit etre anterieure a la date de fin.');
        // Vérification conflit avec une autre vente
        $exclVente=$id>0?"AND id_vente!=$id":'';
        $chkVente=$conn->query("SELECT id_vente FROM ventes WHERE id_salle=$idS AND periode_debut<='$fin' AND periode_fin>='$debut' $exclVente");
        if($chkVente->num_rows>0) respond(false,'Salle occupee : cette salle est deja vendue sur tout ou partie de cette periode.');
        // Gestion fichier bon de commande
        $fichierBC='';
        if($bc==='Existant' && isset($_FILES['fichier_bon_commande']) && $_FILES['fichier_bon_commande']['error']===0){
            $ext=strtolower(pathinfo($_FILES['fichier_bon_commande']['name'],PATHINFO_EXTENSION));
            if($ext!=='pdf') respond(false,'Le bon de commande doit etre un fichier PDF.');
            // Vérification MIME type réel (pas seulement l'extension)
            $finfo=finfo_open(FILEINFO_MIME_TYPE);
            $mime=finfo_file($finfo,$_FILES['fichier_bon_commande']['tmp_name']);
            finfo_close($finfo);
            if($mime!=='application/pdf') respond(false,'Le fichier n est pas un PDF valide.');
            // Vérifier la taille (max 10 Mo)
            if($_FILES['fichier_bon_commande']['size']>10*1024*1024) respond(false,'Fichier trop volumineux (max 10 Mo).');
            $uploadDir=__DIR__.'/../uploads/bons_commande/';
            if(!is_dir($uploadDir)) mkdir($uploadDir,0750,true);
            // Nom aléatoire sécurisé (ne révèle pas d'infos)
            $fname='bc_'.bin2hex(random_bytes(8)).'.pdf';
            if(move_uploaded_file($_FILES['fichier_bon_commande']['tmp_name'],$uploadDir.$fname)){
                $fichierBC=$fname;
            }
        }
        // Conserver l'ancien fichier si pas de nouveau upload
        $fichierBCSql='';
        if($id>0 && !$fichierBC){
            $oldF=$conn->query("SELECT fichier_bon_commande FROM ventes WHERE id_vente=$id")->fetch_assoc();
            $fichierBC=$oldF['fichier_bon_commande']??'';
        }
        $fichierBCSanitized=sanitize($conn,$fichierBC);
        // Vérifier si la colonne fonction_point_focal existe (migration peut ne pas être faite)
        $colCheck=$conn->query("SHOW COLUMNS FROM ventes LIKE 'fonction_point_focal'");
        $hasFonction=$colCheck&&$colCheck->num_rows>0;

        if($id>0){
            if($hasFonction){
                $sql="UPDATE ventes SET id_structure=$idStVal,id_statut=$idStaVal,periode_debut='$debut',periode_fin='$fin',id_salle=$idS,
                    nom_point_focal='$npf',prenom_point_focal='$ppf',fonction_point_focal='$fonPf',contact1='$c1',contact2='$c2',adresse_mail_pf='$mailPf',nombre_participants=$nbp,
                    nb_chambres_dispo=$nbChDispo,nb_personnes_reloger=$nbReloger,etat_vente='$etatV',
                    bon_commande='$bc',fichier_bon_commande='$fichierBCSanitized',montant_vente=$montant,
                    id_hotel_partenaire=$idHpVal WHERE id_vente=$id";
            } else {
                $sql="UPDATE ventes SET id_structure=$idStVal,id_statut=$idStaVal,periode_debut='$debut',periode_fin='$fin',id_salle=$idS,
                    nom_point_focal='$npf',prenom_point_focal='$ppf',contact1='$c1',contact2='$c2',adresse_mail_pf='$mailPf',nombre_participants=$nbp,
                    nb_chambres_dispo=$nbChDispo,nb_personnes_reloger=$nbReloger,etat_vente='$etatV',
                    bon_commande='$bc',fichier_bon_commande='$fichierBCSanitized',montant_vente=$montant,
                    id_hotel_partenaire=$idHpVal WHERE id_vente=$id";
            }
            if(!$conn->query($sql)) respond(false,'Erreur mise a jour: '.$conn->error);
        } else {
            if($hasFonction){
                $sql="INSERT INTO ventes (id_utilisateur,id_structure,id_statut,periode_debut,periode_fin,id_salle,
                    nom_point_focal,prenom_point_focal,fonction_point_focal,contact1,contact2,adresse_mail_pf,nombre_participants,
                    nb_chambres_dispo,nb_personnes_reloger,etat_vente,bon_commande,fichier_bon_commande,montant_vente,id_hotel_partenaire)
                    VALUES ($uid,$idStVal,$idStaVal,'$debut','$fin',$idS,
                    '$npf','$ppf','$fonPf','$c1','$c2','$mailPf',$nbp,
                    $nbChDispo,$nbReloger,'$etatV','$bc','$fichierBCSanitized',$montant,$idHpVal)";
            } else {
                $sql="INSERT INTO ventes (id_utilisateur,id_structure,id_statut,periode_debut,periode_fin,id_salle,
                    nom_point_focal,prenom_point_focal,contact1,contact2,adresse_mail_pf,nombre_participants,
                    nb_chambres_dispo,nb_personnes_reloger,etat_vente,bon_commande,fichier_bon_commande,montant_vente,id_hotel_partenaire)
                    VALUES ($uid,$idStVal,$idStaVal,'$debut','$fin',$idS,
                    '$npf','$ppf','$c1','$c2','$mailPf',$nbp,
                    $nbChDispo,$nbReloger,'$etatV','$bc','$fichierBCSanitized',$montant,$idHpVal)";
            }
            if(!$conn->query($sql)) respond(false,'Erreur insertion: '.$conn->error);
        }
        respond(true,'Vente enregistree.',['nb_chambres_dispo'=>$nbChDispo,'nb_personnes_reloger'=>$nbReloger,'fonction_ok'=>$hasFonction]);
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0); $conn->query("DELETE FROM ventes WHERE id_vente=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT v.*,st.raison_sociale,sa.nom_salle,sa.capacite_salle,h.nom_hotel,h.id_hotel,h.id_hotel as id_hotel_site,sta.libelle_statut,sta.couleur,hp.nom_hotel_partenaire FROM ventes v LEFT JOIN structures st ON v.id_structure=st.id_structure LEFT JOIN salles sa ON v.id_salle=sa.id_salle LEFT JOIN sites_hotels h ON sa.id_hotel=h.id_hotel LEFT JOIN statuts sta ON v.id_statut=sta.id_statut LEFT JOIN hotels_partenaires hp ON v.id_hotel_partenaire=hp.id_hotel_partenaire WHERE v.id_vente=$id");
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'cumuls_bc') {
        // Filtre par utilisateur : admin voit tout, utilisateur voit uniquement ses ventes
        $userFilter = isSuperAdmin() ? '' : "AND id_utilisateur=$uid";
        // Cumul 1 : BC Existant + Soldée
        $r1=$conn->query("SELECT COALESCE(SUM(montant_vente),0) AS total FROM ventes WHERE bon_commande='Existant' AND etat_vente='Soldee' $userFilter");
        // Cumul 2 : BC Existant + Payée en partie
        $r2=$conn->query("SELECT COALESCE(SUM(montant_vente),0) AS total FROM ventes WHERE bon_commande='Existant' AND etat_vente='Payee en partie' $userFilter");
        // Cumul 3 : BC Existant + À crédit
        $r3=$conn->query("SELECT COALESCE(SUM(montant_vente),0) AS total FROM ventes WHERE bon_commande='Existant' AND etat_vente='A credit' $userFilter");
        respond(true,'',[
            'solde'  =>floatval($r1->fetch_assoc()['total']),
            'partiel'=>floatval($r2->fetch_assoc()['total']),
            'credit' =>floatval($r3->fetch_assoc()['total']),
        ]);
    }
}

// ===================== RENDEZ-VOUS =====================
if ($entity === 'rendezvous') {
    if ($action === 'list') {
        $debut=sanitize($conn,$_GET['date_debut']??''); $fin=sanitize($conn,$_GET['date_fin']??'');
        $idAgent=intval($_GET['id_agent']??0);
        $where=[];
        if(!isSuperAdmin()) $where[]="r.id_utilisateur=$uid";
        elseif($idAgent>0) $where[]="r.id_utilisateur=$idAgent";
        if($debut) $where[]="r.date_rdv>='$debut'";
        if($fin)   $where[]="r.date_rdv<='$fin'";
        $cond=count($where)?'WHERE '.implode(' AND ',$where):'';
        $res=$conn->query("SELECT r.*,u.nom_utilisateur,u.prenoms_utilisateur FROM rendezvous r LEFT JOIN utilisateurs u ON r.id_utilisateur=u.id_utilisateur $cond ORDER BY r.date_rdv DESC,r.heure_rdv DESC");
        if(!$res) respond(false,'Erreur: '.$conn->error);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0); $date=sanitize($conn,$_POST['date_rdv']??''); $heure=sanitize($conn,$_POST['heure_rdv']??'');
        $entr=sanitize($conn,$_POST['nom_entreprise']??''); $tf=sanitize($conn,$_POST['telephone_fixe']??''); $tm=sanitize($conn,$_POST['telephone_mobile']??'');
        $inter=sanitize($conn,$_POST['nom_interlocuteur']??''); $conI=sanitize($conn,$_POST['contact_interlocuteur']??'');
        $etatOk=['Confirme','Non Confirme','Annule','Reporte'];
        $etat=in_array($_POST['etat']??'',$etatOk)?$_POST['etat']:'Non Confirme';
        $nouvelleDate=sanitize($conn,$_POST['nouvelle_date_rdv']??'');
        if(!$date||!$entr) respond(false,'Date et nom entreprise requis.');
        $heureVal=$heure?"'$heure'":'NULL'; $nouvelleDateVal=($etat==='Reporte'&&$nouvelleDate)?"'$nouvelleDate'":'NULL';
        if($id>0){
            if(!isSuperAdmin()){ $chk=$conn->query("SELECT id_utilisateur FROM rendezvous WHERE id_rdv=$id")->fetch_assoc(); if(!$chk||$chk['id_utilisateur']!=$uid) respond(false,'Acces refuse.'); }
            $conn->query("UPDATE rendezvous SET date_rdv='$date',heure_rdv=$heureVal,nom_entreprise='$entr',telephone_fixe='$tf',telephone_mobile='$tm',nom_interlocuteur='$inter',contact_interlocuteur='$conI',etat='$etat',nouvelle_date_rdv=$nouvelleDateVal WHERE id_rdv=$id");
        } else {
            $conn->query("INSERT INTO rendezvous (id_utilisateur,date_rdv,heure_rdv,nom_entreprise,telephone_fixe,telephone_mobile,nom_interlocuteur,contact_interlocuteur,etat,nouvelle_date_rdv) VALUES ($uid,'$date',$heureVal,'$entr','$tf','$tm','$inter','$conI','$etat',$nouvelleDateVal)");
        }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        if(!isSuperAdmin()){ $chk=$conn->query("SELECT id_utilisateur FROM rendezvous WHERE id_rdv=$id")->fetch_assoc(); if(!$chk||$chk['id_utilisateur']!=$uid) respond(false,'Acces refuse.'); }
        $conn->query("DELETE FROM rendezvous WHERE id_rdv=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0); $res=$conn->query("SELECT * FROM rendezvous WHERE id_rdv=$id"); $row=$res->fetch_assoc();
        if(!$row) respond(false,'Introuvable.');
        if(!isSuperAdmin()&&$row['id_utilisateur']!=$uid) respond(false,'Acces refuse.');
        respond(true,'',$row);
    }
}

// ===================== VISITES =====================
if ($entity === 'visites') {
    if ($action === 'list') {
        $debut=sanitize($conn,$_GET['date_debut']??''); $fin=sanitize($conn,$_GET['date_fin']??'');
        $idZ=intval($_GET['id_zone']??0);
        $idAgent=intval($_GET['id_agent']??0);
        $where=[];
        if(!isSuperAdmin()) $where[]="v.id_utilisateur=$uid";
        elseif($idAgent>0) $where[]="v.id_utilisateur=$idAgent";
        if($debut) $where[]="v.date_visite>='$debut'";
        if($fin)   $where[]="v.date_visite<='$fin'";
        if($idZ)   $where[]="v.id_zone=$idZ";
        $cond=count($where)?'WHERE '.implode(' AND ',$where):'';
        $res=$conn->query("SELECT v.*,u.nom_utilisateur,u.prenoms_utilisateur,z.nom_zone FROM visites v LEFT JOIN utilisateurs u ON v.id_utilisateur=u.id_utilisateur LEFT JOIN zones z ON v.id_zone=z.id_zone $cond ORDER BY v.date_visite DESC");
        if(!$res) respond(false,'Erreur: '.$conn->error);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0); $dateV=sanitize($conn,$_POST['date_visite']??''); $heureV=sanitize($conn,$_POST['heure_visite']??'');
        $rs=sanitize($conn,$_POST['raison_sociale']??''); $fj=sanitize($conn,$_POST['forme_juridique']??'');
        $rc=sanitize($conn,$_POST['registre_commerce']??''); $ncc=sanitize($conn,$_POST['num_compte_contribuable']??'');
        $ap=sanitize($conn,$_POST['adresse_postale']??''); $loc=sanitize($conn,$_POST['localisation']??'');
        $ce=sanitize($conn,$_POST['contact_entreprise']??''); $tf=sanitize($conn,$_POST['telephone_fixe']??'');
        $tm=sanitize($conn,$_POST['telephone_mobile']??''); $mail=sanitize($conn,$_POST['adresse_mail']??'');
        $inter=sanitize($conn,$_POST['nom_interlocuteur']??''); $conI=sanitize($conn,$_POST['contact_interlocuteur']??'');
        $fonI=sanitize($conn,$_POST['fonction_interlocuteur']??'');
        $tc=in_array($_POST['type_client']??'',['Prospect','Client','Partenaire'])?$_POST['type_client']:'Prospect';
        $ps=sanitize($conn,$_POST['produits_services']??''); $mp=sanitize($conn,$_POST['mode_paiement']??'');
        $dp=sanitize($conn,$_POST['delai_paiement']??''); $cp=sanitize($conn,$_POST['conditions_particulieres']??'');
        $obs=sanitize($conn,$_POST['observations']??'');
        $idZ=intval($_POST['id_zone']??0); $idZVal=$idZ>0?$idZ:'NULL';
        if(!$dateV||!$rs) respond(false,'Date et raison sociale requis.');
        $heureVal=$heureV?"'$heureV'":'NULL';
        if($id>0){
            if(!isSuperAdmin()){ $chk=$conn->query("SELECT id_utilisateur FROM visites WHERE id_visite=$id")->fetch_assoc(); if(!$chk||$chk['id_utilisateur']!=$uid) respond(false,'Acces refuse.'); }
            $conn->query("UPDATE visites SET date_visite='$dateV',heure_visite=$heureVal,id_zone=$idZVal,raison_sociale='$rs',forme_juridique='$fj',registre_commerce='$rc',num_compte_contribuable='$ncc',adresse_postale='$ap',localisation='$loc',contact_entreprise='$ce',telephone_fixe='$tf',telephone_mobile='$tm',adresse_mail='$mail',nom_interlocuteur='$inter',contact_interlocuteur='$conI',fonction_interlocuteur='$fonI',type_client='$tc',produits_services='$ps',mode_paiement='$mp',delai_paiement='$dp',conditions_particulieres='$cp',observations='$obs' WHERE id_visite=$id");
        } else {
            $conn->query("INSERT INTO visites (id_utilisateur,date_visite,heure_visite,id_zone,raison_sociale,forme_juridique,registre_commerce,num_compte_contribuable,adresse_postale,localisation,contact_entreprise,telephone_fixe,telephone_mobile,adresse_mail,nom_interlocuteur,contact_interlocuteur,fonction_interlocuteur,type_client,produits_services,mode_paiement,delai_paiement,conditions_particulieres,observations) VALUES ($uid,'$dateV',$heureVal,$idZVal,'$rs','$fj','$rc','$ncc','$ap','$loc','$ce','$tf','$tm','$mail','$inter','$conI','$fonI','$tc','$ps','$mp','$dp','$cp','$obs')");
        }
        respond(true,'Visite enregistree.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        if(!isSuperAdmin()){ $chk=$conn->query("SELECT id_utilisateur FROM visites WHERE id_visite=$id")->fetch_assoc(); if(!$chk||$chk['id_utilisateur']!=$uid) respond(false,'Acces refuse.'); }
        $conn->query("DELETE FROM visites WHERE id_visite=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0); $res=$conn->query("SELECT v.*,z.nom_zone FROM visites v LEFT JOIN zones z ON v.id_zone=z.id_zone WHERE v.id_visite=$id"); $row=$res->fetch_assoc();
        if(!$row) respond(false,'Introuvable.');
        if(!isSuperAdmin()&&$row['id_utilisateur']!=$uid) respond(false,'Acces refuse.');
        respond(true,'',$row);
    }
}


// ===================== DISPONIBILITE CHAMBRE =====================
if ($entity === 'disponibilite_chambre') {
    if ($action === 'list') {
        $debut=sanitize($conn,$_GET['date_debut']??''); $fin=sanitize($conn,$_GET['date_fin']??''); $idH=intval($_GET['id_hotel']??0);
        $where=[];
        if($debut) $where[]="dc.date_dispo>='$debut'";
        if($fin)   $where[]="dc.date_dispo<='$fin'";
        if($idH)   $where[]="dc.id_hotel=$idH";
        $cond=count($where)?'WHERE '.implode(' AND ',$where):'';
        $res=$conn->query("SELECT dc.*,h.nom_hotel,h.capacite_chambre FROM disponibilite_chambre dc LEFT JOIN sites_hotels h ON dc.id_hotel=h.id_hotel $cond ORDER BY dc.date_dispo ASC,h.nom_hotel ASC");
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'save') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0);
        $date=sanitize($conn,$_POST['date_dispo']??'');
        $idH=intval($_POST['id_hotel']??0);
        $nb=intval($_POST['nb_chambres_dispo']??0);
        if(!$date||!$idH) respond(false,'Date et site hotel requis.');
        if($id>0) $conn->query("UPDATE disponibilite_chambre SET date_dispo='$date',id_hotel=$idH,nb_chambres_dispo=$nb WHERE id_dispo_chambre=$id");
        else $conn->query("INSERT INTO disponibilite_chambre (date_dispo,id_hotel,nb_chambres_dispo) VALUES ('$date',$idH,$nb)");
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $id=intval($_POST['id']??0); $conn->query("DELETE FROM disponibilite_chambre WHERE id_dispo_chambre=$id");
        respond(true,'Suppression reussie.');
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT dc.*,h.nom_hotel,h.capacite_chambre FROM disponibilite_chambre dc LEFT JOIN sites_hotels h ON dc.id_hotel=h.id_hotel WHERE dc.id_dispo_chambre=$id");
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    // Retourne la capacite_chambre d'un hotel + nb déjà enregistré pour une date
    if ($action === 'get_capacite') {
        $idH  = intval($_GET['id_hotel']??0);
        $date = sanitize($conn,$_GET['date_dispo']??'');
        $exclId = intval($_GET['excl_id']??0);
        if(!$idH) respond(false,'Hotel requis.');
        $rowH = $conn->query("SELECT capacite_chambre FROM sites_hotels WHERE id_hotel=$idH")->fetch_assoc();
        $cap  = intval($rowH['capacite_chambre']??0);
        // Chambres déjà occupées pour ce jour/hôtel (hors enregistrement en cours)
        $exclW = $exclId>0 ? "AND id_dispo_chambre!=$exclId" : '';
        $dateW = $date ? "AND date_dispo='$date'" : '';
        $rowOcc = $conn->query("SELECT COALESCE(SUM(nb_chambres_dispo),0) as occ FROM disponibilite_chambre WHERE id_hotel=$idH $dateW $exclW")->fetch_assoc();
        $occ  = intval($rowOcc['occ']??0);
        $dispo = max(0, $cap - $occ);
        respond(true,'',['capacite'=>$cap,'occupees'=>$occ,'disponibles'=>$dispo]);
    }
    // Résumé de disponibilité du jour pour tous les hôtels
    if ($action === 'dispo_du_jour') {
        $today = date('Y-m-d');
        $res = $conn->query("
            SELECT h.id_hotel, h.nom_hotel, h.nombre_etoiles, h.capacite_chambre,
                   COALESCE(SUM(dc.nb_chambres_dispo),0) AS occupees
            FROM sites_hotels h
            LEFT JOIN disponibilite_chambre dc ON dc.id_hotel=h.id_hotel AND dc.date_dispo='$today'
            GROUP BY h.id_hotel
            ORDER BY h.nom_hotel ASC
        ");
        $rows=[]; while($row=$res->fetch_assoc()){
            $cap  = intval($row['capacite_chambre']??0);
            $occ  = intval($row['occupees']??0);
            $row['disponibles'] = max(0,$cap-$occ);
            $rows[]=$row;
        }
        respond(true,'',$rows);
    }
}

// ===================== DASHBOARD STATS =====================
if ($entity === 'dashboard_stats') {
    $stats=[];
    $stats['utilisateurs']=$conn->query("SELECT COUNT(*) c FROM utilisateurs WHERE role='utilisateur'")->fetch_assoc()['c'];
    $stats['structures']=$conn->query("SELECT COUNT(*) c FROM structures")->fetch_assoc()['c'];
    $stats['hotels']=$conn->query("SELECT COUNT(*) c FROM sites_hotels")->fetch_assoc()['c'];
    $stats['salles']=$conn->query("SELECT COUNT(*) c FROM salles")->fetch_assoc()['c'];
    $stats['ventes']=$conn->query("SELECT COUNT(*) c FROM ventes")->fetch_assoc()['c'];
    $fv=isSuperAdmin()?"":"WHERE id_utilisateur=$uid";
    $stats['visites_total']=$conn->query("SELECT COUNT(*) c FROM visites $fv")->fetch_assoc()['c'];
    $frdv=isSuperAdmin()?"":"WHERE id_utilisateur=$uid";
    $stats['rdv_total']=$conn->query("SELECT COUNT(*) c FROM rendezvous $frdv")->fetch_assoc()['c'];
    $frdvm=isSuperAdmin()?"WHERE":"WHERE id_utilisateur=$uid AND";
    $stats['rdv_mois']=$conn->query("SELECT COUNT(*) c FROM rendezvous $frdvm MONTH(date_rdv)=MONTH(NOW()) AND YEAR(date_rdv)=YEAR(NOW())")->fetch_assoc()['c'];
    respond(true,'',$stats);
}


// ===================== PERFORMANCES =====================
if ($entity === 'performances') {
    if ($action === 'list') {
        if(!isSuperAdmin()) respond(false,'Acces reserve a l administrateur.');
        $debut=sanitize($conn,$_GET['date_debut']??'');
        $fin  =sanitize($conn,$_GET['date_fin']??'');

        // Vérifier si la colonne id_utilisateur existe dans ventes
        $hasIdUser = false;
        $colCheck = $conn->query("SHOW COLUMNS FROM ventes LIKE 'id_utilisateur'");
        if($colCheck && $colCheck->num_rows > 0) $hasIdUser = true;

        if(!$hasIdUser) {
            // La colonne n'existe pas encore → lancer la migration automatiquement
            $conn->query("ALTER TABLE ventes ADD COLUMN id_utilisateur INT NULL AFTER id_vente");
        }

        // Filtre période
        $whereParts = [];
        if($debut&&$fin)  { $whereParts[] = "v.periode_debut >= '$debut'"; $whereParts[] = "v.periode_debut <= '$fin'"; }
        elseif($debut)    { $whereParts[] = "v.periode_debut >= '$debut'"; }
        elseif($fin)      { $whereParts[] = "v.periode_debut <= '$fin'"; }
        $periodeWhere = count($whereParts) ? 'WHERE '.implode(' AND ',$whereParts) : '';

        // Requête de performance : agrégation par utilisateur
        // On passe par une sous-requête pour éviter les problèmes de LEFT JOIN + filtre
        $sql="SELECT
                u.id_utilisateur,
                TRIM(CONCAT(u.nom_utilisateur,' ',u.prenoms_utilisateur)) AS agent,
                u.login_utilisateur,
                COALESCE(agg.nb_ventes,0)         AS nb_ventes,
                COALESCE(agg.montant_total,0)     AS montant_total,
                COALESCE(agg.nb_confirmes,0)      AS nb_confirmes,
                COALESCE(agg.montant_confirme,0)  AS montant_confirme,
                COALESCE(agg.nb_soldees,0)        AS nb_soldees,
                COALESCE(agg.montant_solde,0)     AS montant_solde
              FROM utilisateurs u
              LEFT JOIN (
                  SELECT
                      v.id_utilisateur,
                      COUNT(v.id_vente)                                             AS nb_ventes,
                      COALESCE(SUM(v.montant_vente),0)                             AS montant_total,
                      SUM(CASE WHEN sta.libelle_statut LIKE '%onfirm%' THEN 1 ELSE 0 END) AS nb_confirmes,
                      COALESCE(SUM(CASE WHEN sta.libelle_statut LIKE '%onfirm%' THEN v.montant_vente ELSE 0 END),0) AS montant_confirme,
                      SUM(CASE WHEN v.etat_vente='Soldee' THEN 1 ELSE 0 END)       AS nb_soldees,
                      COALESCE(SUM(CASE WHEN v.etat_vente='Soldee' THEN v.montant_vente ELSE 0 END),0) AS montant_solde
                  FROM ventes v
                  LEFT JOIN statuts sta ON v.id_statut=sta.id_statut
                  $periodeWhere
                  GROUP BY v.id_utilisateur
              ) agg ON agg.id_utilisateur=u.id_utilisateur
              WHERE u.actif=1 AND u.role != 'superadmin'
              ORDER BY nb_confirmes DESC, montant_confirme DESC";

        $res=$conn->query($sql);
        if(!$res) respond(false,'Erreur SQL performances: '.$conn->error);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== RESET BASE DE DONNÉES =====================
if ($entity === 'admin' && $action === 'reset_all') {
    if(!isSuperAdmin()) respond(false,'Acces refuse.');
    $confirm1 = $_POST['confirm1'] ?? '';
    $confirm2 = $_POST['confirm2'] ?? '';
    if($confirm1 !== 'CONFIRMER' || $confirm2 !== 'REINITIALISER') {
        respond(false,'Confirmations invalides.');
    }
    // Sauvegarder le compte superadmin avant réinitialisation
    $adminRow = $conn->query("SELECT * FROM utilisateurs WHERE role='superadmin' LIMIT 1")->fetch_assoc();
    if(!$adminRow) respond(false,'Compte superadmin introuvable.');

    // Désactiver les FK temporairement
    $conn->query("SET FOREIGN_KEY_CHECKS=0");
    $tables=['ventes','rendezvous','visites','disponibilite_salles','disponibilite_chambre',
             'salles','sites_hotels','zones','structures','statuts','fonctions',
             'hotels_partenaires','utilisateurs'];
    foreach($tables as $t){ $conn->query("DELETE FROM `$t`"); $conn->query("ALTER TABLE `$t` AUTO_INCREMENT=1"); }
    $conn->query("SET FOREIGN_KEY_CHECKS=1");

    // Restaurer le compte superadmin
    $login=sanitize($conn,$adminRow['login_utilisateur']);
    $nom=sanitize($conn,$adminRow['nom_utilisateur']);
    $pre=sanitize($conn,$adminRow['prenoms_utilisateur']??'');
    $mdp=sanitize($conn,$adminRow['mot_de_passe']);
    $conn->query("INSERT INTO utilisateurs (login_utilisateur,nom_utilisateur,prenoms_utilisateur,mot_de_passe,role,actif)
                  VALUES ('$login','$nom','$pre','$mdp','superadmin',1)");
    respond(true,'Base de donnees reinitialisee. Votre compte a ete preserve.');
}


// ===================== SOCIÉTÉ =====================
if ($entity === 'societe') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT id_societe,nom_societe,type_societe,localisation_societe,telephone_fixe,telephone_mobile,centre_imposition,regime_imposition FROM societe ORDER BY nom_societe ASC");
        if(!$res) respond(false,'Table societe introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM societe WHERE id_societe=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_societe']??'');
        $type=sanitize($conn,$_POST['type_societe']??'');
        $adr=sanitize($conn,$_POST['adresse_societe']??'');
        $loc=sanitize($conn,$_POST['localisation_societe']??'');
        $tf=sanitize($conn,$_POST['telephone_fixe']??'');
        $tm=sanitize($conn,$_POST['telephone_mobile']??'');
        $ci=sanitize($conn,$_POST['centre_imposition']??'');
        $ri=sanitize($conn,$_POST['regime_imposition']??'');
        $cc=sanitize($conn,$_POST['compte_contribuable']??'');
        $nrc=sanitize($conn,$_POST['numero_registre_commerce']??'');
        $logoRaw=$_POST['logo_societe']??null;
        $sigRaw=$_POST['signature_cachet']??null;
        if(!$nom) respond(false,'Nom de la societe requis.');
        if($id>0){
            $logoSql=($logoRaw!==null)?"logo_societe='".addslashes($logoRaw)."',":'';
            $sigSql=($sigRaw!==null)?"signature_cachet='".addslashes($sigRaw)."',":'';
            $r=$conn->query("UPDATE societe SET {$logoSql}{$sigSql}nom_societe='$nom',type_societe='$type',adresse_societe='$adr',localisation_societe='$loc',telephone_fixe='$tf',telephone_mobile='$tm',centre_imposition='$ci',regime_imposition='$ri',compte_contribuable='$cc',numero_registre_commerce='$nrc' WHERE id_societe=$id");
            if(!$r) respond(false,'Erreur SQL: '.$conn->error);
        } else {
            $logoVal=$logoRaw?("'".addslashes($logoRaw)."'"):'NULL';
            $sigVal=$sigRaw?("'".addslashes($sigRaw)."'"):'NULL';
            $r=$conn->query("INSERT INTO societe (nom_societe,type_societe,adresse_societe,localisation_societe,telephone_fixe,telephone_mobile,centre_imposition,regime_imposition,compte_contribuable,numero_registre_commerce,logo_societe,signature_cachet) VALUES ('$nom','$type','$adr','$loc','$tf','$tm','$ci','$ri','$cc','$nrc',$logoVal,$sigVal)");
            if(!$r) respond(false,'Erreur SQL: '.$conn->error);
        }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        if(!$conn->query("DELETE FROM societe WHERE id_societe=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_societe,nom_societe FROM societe ORDER BY nom_societe ASC");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== FAMILLE =====================
if ($entity === 'famille') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM famille ORDER BY nom_famille ASC");
        if(!$res) respond(false,'Table famille introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM famille WHERE id_famille=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_famille']??'');
        if(!$nom) respond(false,'Nom famille requis.');
        if($id>0) { $r=$conn->query("UPDATE famille SET nom_famille='$nom' WHERE id_famille=$id"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        else { $r=$conn->query("INSERT INTO famille (nom_famille) VALUES ('$nom')"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        $conn->query("UPDATE sous_famille SET id_famille=NULL WHERE id_famille=$id");
        if(!$conn->query("DELETE FROM famille WHERE id_famille=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_famille,nom_famille FROM famille ORDER BY nom_famille ASC");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== SOUS-FAMILLE =====================
if ($entity === 'sous_famille') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT sf.*,f.nom_famille FROM sous_famille sf LEFT JOIN famille f ON sf.id_famille=f.id_famille ORDER BY f.nom_famille ASC,sf.nom_sous_famille ASC");
        if(!$res) respond(false,'Table sous_famille introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT sf.*,f.nom_famille FROM sous_famille sf LEFT JOIN famille f ON sf.id_famille=f.id_famille WHERE sf.id_sous_famille=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_sous_famille']??'');
        $idF=intval($_POST['id_famille']??0); $idFVal=$idF>0?$idF:'NULL';
        if(!$nom) respond(false,'Nom sous-famille requis.');
        if($id>0) { $r=$conn->query("UPDATE sous_famille SET nom_sous_famille='$nom',id_famille=$idFVal WHERE id_sous_famille=$id"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        else { $r=$conn->query("INSERT INTO sous_famille (nom_sous_famille,id_famille) VALUES ('$nom',$idFVal)"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        $conn->query("UPDATE article SET id_sous_famille=NULL WHERE id_sous_famille=$id");
        if(!$conn->query("DELETE FROM sous_famille WHERE id_sous_famille=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT sf.id_sous_famille,sf.nom_sous_famille,f.nom_famille FROM sous_famille sf LEFT JOIN famille f ON sf.id_famille=f.id_famille ORDER BY f.nom_famille,sf.nom_sous_famille ASC");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== TAXE =====================
if ($entity === 'taxe') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM taxe ORDER BY nom_taxe ASC");
        if(!$res) respond(false,'Table taxe introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM taxe WHERE id_taxe=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_taxe']??'');
        $val=floatval($_POST['valeur_taxe']??0);
        if(!$nom) respond(false,'Nom taxe requis.');
        if($id>0) { $r=$conn->query("UPDATE taxe SET nom_taxe='$nom',valeur_taxe=$val WHERE id_taxe=$id"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        else { $r=$conn->query("INSERT INTO taxe (nom_taxe,valeur_taxe) VALUES ('$nom',$val)"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        if(!$conn->query("DELETE FROM taxe WHERE id_taxe=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_taxe,nom_taxe,valeur_taxe FROM taxe ORDER BY nom_taxe ASC");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== TAXE NUITÉE =====================
if ($entity === 'taxe_nuitee') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM taxe_nuitee ORDER BY nom_taxe_nuitee ASC");
        if(!$res) respond(false,'Table taxe_nuitee introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM taxe_nuitee WHERE id_taxe_nuitee=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_taxe_nuitee']??'');
        $val=intval($_POST['valeur_taxe_nuitee']??0);
        if(!$nom) respond(false,'Nom taxe de nuitee requis.');
        if($id>0) { $r=$conn->query("UPDATE taxe_nuitee SET nom_taxe_nuitee='$nom',valeur_taxe_nuitee=$val WHERE id_taxe_nuitee=$id"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        else { $r=$conn->query("INSERT INTO taxe_nuitee (nom_taxe_nuitee,valeur_taxe_nuitee) VALUES ('$nom',$val)"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        if(!$conn->query("DELETE FROM taxe_nuitee WHERE id_taxe_nuitee=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_taxe_nuitee,nom_taxe_nuitee,valeur_taxe_nuitee FROM taxe_nuitee ORDER BY nom_taxe_nuitee ASC");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== CATÉGORIE =====================
if ($entity === 'categorie') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM categorie ORDER BY nom_categorie ASC");
        if(!$res) respond(false,'Table categorie introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM categorie WHERE id_categorie=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_categorie']??'');
        if(!$nom) respond(false,'Nom categorie requis.');
        if($id>0) { $r=$conn->query("UPDATE categorie SET nom_categorie='$nom' WHERE id_categorie=$id"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        else { $r=$conn->query("INSERT INTO categorie (nom_categorie) VALUES ('$nom')"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        $conn->query("UPDATE chambre SET id_categorie=NULL WHERE id_categorie=$id");
        if(!$conn->query("DELETE FROM categorie WHERE id_categorie=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_categorie,nom_categorie FROM categorie ORDER BY nom_categorie ASC");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== PRESTATION =====================
if ($entity === 'prestation') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT * FROM prestation ORDER BY nom_prestation ASC");
        if(!$res) respond(false,'Table prestation introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT * FROM prestation WHERE id_prestation=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_prestation']??'');
        if(!$nom) respond(false,'Nom prestation requis.');
        if($id>0) { $r=$conn->query("UPDATE prestation SET nom_prestation='$nom' WHERE id_prestation=$id"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        else { $r=$conn->query("INSERT INTO prestation (nom_prestation) VALUES ('$nom')"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        $conn->query("UPDATE article SET id_prestation=NULL WHERE id_prestation=$id");
        if(!$conn->query("DELETE FROM prestation WHERE id_prestation=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_prestation,nom_prestation FROM prestation ORDER BY nom_prestation ASC");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== ARTICLE =====================
if ($entity === 'article') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT a.*,sf.nom_sous_famille,f.nom_famille,p.nom_prestation FROM article a LEFT JOIN sous_famille sf ON a.id_sous_famille=sf.id_sous_famille LEFT JOIN famille f ON sf.id_famille=f.id_famille LEFT JOIN prestation p ON a.id_prestation=p.id_prestation ORDER BY a.nom_article ASC");
        if(!$res) respond(false,'Table article introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT a.*,sf.nom_sous_famille,f.nom_famille,p.nom_prestation FROM article a LEFT JOIN sous_famille sf ON a.id_sous_famille=sf.id_sous_famille LEFT JOIN famille f ON sf.id_famille=f.id_famille LEFT JOIN prestation p ON a.id_prestation=p.id_prestation WHERE a.id_article=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $nom=sanitize($conn,$_POST['nom_article']??'');
        $idSf=intval($_POST['id_sous_famille']??0); $idSfVal=$idSf>0?$idSf:'NULL';
        $idPr=intval($_POST['id_prestation']??0); $idPrVal=$idPr>0?$idPr:'NULL';
        $ht=floatval($_POST['prix_vente_ht']??0);
        $ttc=floatval($_POST['prix_vente_ttc']??0);
        if(!$nom) respond(false,'Nom article requis.');
        if($id>0) { $r=$conn->query("UPDATE article SET nom_article='$nom',id_sous_famille=$idSfVal,id_prestation=$idPrVal,prix_vente_ht=$ht,prix_vente_ttc=$ttc WHERE id_article=$id"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        else { $r=$conn->query("INSERT INTO article (nom_article,id_sous_famille,id_prestation,prix_vente_ht,prix_vente_ttc) VALUES ('$nom',$idSfVal,$idPrVal,$ht,$ttc)"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        if(!$conn->query("DELETE FROM article WHERE id_article=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT id_article,nom_article,prix_vente_ht,prix_vente_ttc FROM article ORDER BY nom_article ASC");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== CHAMBRE =====================
if ($entity === 'chambre') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    if ($action === 'list') {
        $res=$conn->query("SELECT ch.*,h.nom_hotel,c.nom_categorie FROM chambre ch LEFT JOIN sites_hotels h ON ch.id_hotel=h.id_hotel LEFT JOIN categorie c ON ch.id_categorie=c.id_categorie ORDER BY h.nom_hotel ASC,c.nom_categorie ASC");
        if(!$res) respond(false,'Table chambre introuvable. Lancez setup.php.');
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
    if ($action === 'get') {
        $id=intval($_GET['id']??0);
        $res=$conn->query("SELECT ch.*,h.nom_hotel,c.nom_categorie FROM chambre ch LEFT JOIN sites_hotels h ON ch.id_hotel=h.id_hotel LEFT JOIN categorie c ON ch.id_categorie=c.id_categorie WHERE ch.id_chambre=$id");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $row=$res->fetch_assoc(); if(!$row) respond(false,'Introuvable.');
        respond(true,'',$row);
    }
    if ($action === 'save') {
        $id=intval($_POST['id']??0);
        $idH=intval($_POST['id_hotel']??0); $idHVal=$idH>0?$idH:'NULL';
        $idCat=intval($_POST['id_categorie']??0); $idCatVal=$idCat>0?$idCat:'NULL';
        $tarif=floatval($_POST['tarif_chambre']??0);
        if($id>0) { $r=$conn->query("UPDATE chambre SET id_hotel=$idHVal,id_categorie=$idCatVal,tarif_chambre=$tarif WHERE id_chambre=$id"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        else { $r=$conn->query("INSERT INTO chambre (id_hotel,id_categorie,tarif_chambre) VALUES ($idHVal,$idCatVal,$tarif)"); if(!$r) respond(false,'Erreur SQL: '.$conn->error); }
        respond(true,'Enregistrement reussi.');
    }
    if ($action === 'delete') {
        $id=intval($_POST['id']??0);
        if(!$conn->query("DELETE FROM chambre WHERE id_chambre=$id")) respond(false,'Erreur SQL: '.$conn->error);
        respond(true,'Suppression reussie.');
    }
    if ($action === 'select') {
        $res=$conn->query("SELECT ch.id_chambre,h.nom_hotel,c.nom_categorie,ch.tarif_chambre FROM chambre ch LEFT JOIN sites_hotels h ON ch.id_hotel=h.id_hotel LEFT JOIN categorie c ON ch.id_categorie=c.id_categorie ORDER BY h.nom_hotel,c.nom_categorie");
        if(!$res) respond(true,'',[]);
        $rows=[]; while($row=$res->fetch_assoc()) $rows[]=$row;
        respond(true,'',$rows);
    }
}

// ===================== PROFORMA =====================
if ($entity === 'proforma') {
    if(!isSuperAdmin()) respond(false,'Acces reserve au super administrateur.');
    respond(true,'Module en construction.',['status'=>'construction']);
}


// ===================== DROITS D'ACCÈS =====================
if ($entity === 'droits_acces') {
    // Lecture : superadmin + administrateur ; Écriture : superadmin uniquement
    if(!isAdmin()) respond(false,'Acces reserve aux administrateurs.');

    if ($action === 'list') {
        // Retourne tous les droits groupés par rôle
        $role = sanitize($conn, $_GET['role'] ?? '');
        $where = $role ? "WHERE role='$role'" : '';
        $res = $conn->query("SELECT * FROM droits_acces $where ORDER BY role ASC, module ASC");
        if(!$res) respond(false,'Table droits_acces introuvable. Lancez setup.php.');
        $rows = []; while($row = $res->fetch_assoc()) $rows[] = $row;
        respond(true, '', $rows);
    }

    if ($action === 'save_role') {
        // Sauvegarde réservée au superadmin uniquement
        if(!isSuperAdmin()) respond(false,'Modification des droits réservée au Super Administrateur.');
        $role = sanitize($conn, $_POST['role'] ?? '');
        if(!in_array($role, ['superadmin','administrateur','editeur','utilisateur'])) respond(false, 'Rôle invalide.');
        if($role === 'superadmin') respond(false, 'Les droits du Super Admin ne peuvent pas être modifiés.');

        $droits = json_decode($_POST['droits'] ?? '[]', true);
        if(!is_array($droits) || count($droits) === 0) respond(false, 'Données droits vides ou invalides.');

        // Activer autocommit explicitement + démarrer une transaction
        $conn->autocommit(false);
        $conn->begin_transaction();
        $errors_sql = [];

        foreach($droits as $d) {
            $module = sanitize($conn, $d['module'] ?? '');
            if(!$module) continue;
            $pv = intval($d['peut_voir'] ?? 0);
            $pc = intval($d['peut_creer'] ?? 0);
            $pm = intval($d['peut_modifier'] ?? 0);
            $ps = intval($d['peut_supprimer'] ?? 0);
            $sql = "INSERT INTO droits_acces (role,module,peut_voir,peut_creer,peut_modifier,peut_supprimer)
                VALUES ('$role','$module',$pv,$pc,$pm,$ps)
                ON DUPLICATE KEY UPDATE peut_voir=$pv,peut_creer=$pc,peut_modifier=$pm,peut_supprimer=$ps";
            if(!$conn->query($sql)) {
                $errors_sql[] = "Module $module : " . $conn->error;
            }
        }

        if(!empty($errors_sql)) {
            // Annuler toutes les modifications si erreur
            $conn->rollback();
            $conn->autocommit(true);
            respond(false, 'Erreur SQL lors de la sauvegarde : ' . implode('; ', $errors_sql));
        }

        // Commit définitif en base
        if(!$conn->commit()) {
            $conn->rollback();
            $conn->autocommit(true);
            respond(false, 'Erreur lors du commit : ' . $conn->error);
        }
        $conn->autocommit(true);

        // Vérification post-save : compter les lignes sauvées pour confirmer la persistance
        $check = $conn->query("SELECT COUNT(*) AS nb FROM droits_acces WHERE role='$role'");
        $nb = $check ? intval($check->fetch_assoc()['nb']) : 0;
        if($nb === 0) respond(false, 'Sauvegarde échouée : aucune donnée en base pour ce rôle.');

        respond(true, 'Droits enregistrés (' . $nb . ' modules).', ['saved' => $nb]);
    }

    if ($action === 'get_role') {
        $role = sanitize($conn, $_GET['role'] ?? '');
        if(!in_array($role, ['superadmin','administrateur','editeur','utilisateur'])) respond(false, 'Rôle invalide.');
        $res = $conn->query("SELECT * FROM droits_acces WHERE role='$role' ORDER BY module ASC");
        if(!$res) respond(false,'Erreur SQL: '.$conn->error);
        $rows = []; while($row = $res->fetch_assoc()) $rows[] = $row;
        respond(true, '', $rows);
    }

    if ($action === 'check') {
        // Vérifier si un rôle a un droit sur un module
        $role = sanitize($conn, $_GET['role'] ?? currentUserRole());
        $module = sanitize($conn, $_GET['module'] ?? '');
        $droit = sanitize($conn, $_GET['droit'] ?? 'peut_voir');
        if(!in_array($droit, ['peut_voir','peut_creer','peut_modifier','peut_supprimer'])) respond(false, 'Droit invalide.');
        $res = $conn->query("SELECT $droit FROM droits_acces WHERE role='$role' AND module='$module'");
        if(!$res || $res->num_rows === 0) respond(true, '', ['allowed' => false]);
        $row = $res->fetch_assoc();
        respond(true, '', ['allowed' => (bool)$row[$droit]]);
    }
}


respond(false,'Action ou entite inconnue.');
