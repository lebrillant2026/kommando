<?php
// ============================================================
// setup_admin.php — Réinitialisation du compte administrateur
// SUPPRIMER CE FICHIER APRÈS UTILISATION
// ============================================================
require_once 'includes/config.php';

$conn = getConnection();

// Définir le mot de passe ici
$nouveauMotDePasse = 'Admin1234!';
$hash = password_hash($nouveauMotDePasse, PASSWORD_BCRYPT);

// Vérifier si l'admin existe déjà
$check = $conn->query("SELECT id_utilisateur FROM utilisateurs WHERE login_utilisateur='admin'");

if ($check->num_rows > 0) {
    // Mettre à jour le mot de passe
    $stmt = $conn->prepare("UPDATE utilisateurs SET mot_de_passe=?, role='superadmin', actif=1 WHERE login_utilisateur='admin'");
    $stmt->bind_param('s', $hash);
    $stmt->execute();
    echo "<p style='color:green;font-size:1.2rem'>✅ Mot de passe admin mis à jour avec succès.</p>";
} else {
    // Créer le compte admin
    $stmt = $conn->prepare("INSERT INTO utilisateurs (login_utilisateur, nom_utilisateur, prenoms_utilisateur, mot_de_passe, role, actif) VALUES ('admin','Administrateur','Kommando',?,'superadmin',1)");
    $stmt->bind_param('s', $hash);
    $stmt->execute();
    echo "<p style='color:green;font-size:1.2rem'>✅ Compte admin créé avec succès.</p>";
}

echo "<p><strong>Login :</strong> admin</p>";
echo "<p><strong>Mot de passe :</strong> Admin1234!</p>";
echo "<p style='color:red;margin-top:20px'><strong>⚠️ SUPPRIMEZ CE FICHIER maintenant : C:\\xampp\\htdocs\\kommando\\setup_admin.php</strong></p>";
echo "<p><a href='login.php'>→ Aller à la connexion</a></p>";
?>
