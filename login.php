<?php
ob_start();
require_once 'includes/config.php';
startSession();
sendSecurityHeaders();

if (isLoggedIn()) { header('Location: index.php'); exit; }

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $login = trim($_POST['login'] ?? '');
    $mdp   = trim($_POST['mot_de_passe'] ?? '');

    if (!$login || !$mdp) {
        $error = 'Veuillez remplir tous les champs.';
    } else {
        // ── Rate limiting anti brute-force ──
        $rl = checkLoginRateLimit($login);
        if ($rl['blocked']) {
            $error = $rl['message'];
        } else {
            $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
            $conn->set_charset(DB_CHARSET);
            $stmt = $conn->prepare("SELECT id_utilisateur,nom_utilisateur,prenoms_utilisateur,mot_de_passe,role,actif FROM utilisateurs WHERE login_utilisateur = ?");
            $stmt->bind_param('s', $login);
            $stmt->execute();
            $result = $stmt->get_result();
            $user   = $result->fetch_assoc();

            if (!$user || !$user['actif']) {
                recordLoginFailure($login);
                $error = 'Identifiants incorrects.'; // Message générique (pas d'info sur existence)
            } elseif (!password_verify($mdp, $user['mot_de_passe'])) {
                recordLoginFailure($login);
                $error = 'Identifiants incorrects.';
            } else {
                clearLoginFailures($login);
                // ── Régénérer l'ID session après login (protection session fixation) ──
                session_regenerate_id(true);
                $_SESSION['user_id']    = intval($user['id_utilisateur']);
                $_SESSION['user_nom']   = $user['nom_utilisateur'] . ' ' . $user['prenoms_utilisateur'];
                $_SESSION['user_role']  = $user['role'];
                $_SESSION['user_login'] = $login;
                header('Location: index.php');
                exit;
            }
            $conn->close();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Connexion — Kommando</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Segoe UI', system-ui, sans-serif;
            background: linear-gradient(135deg, #1e293b 0%, #0f4c81 100%);
            min-height: 100vh; display: flex; align-items: center;
            justify-content: center; padding: 20px;
        }
        .login-card {
            background: #fff; border-radius: 16px; padding: 44px 40px;
            width: 100%; max-width: 420px;
            box-shadow: 0 25px 60px rgba(0,0,0,0.35);
        }
        .login-logo { text-align: center; margin-bottom: 32px; }
        .login-logo .icon-wrap {
            width: 72px; height: 72px;
            background: linear-gradient(135deg, #2563eb, #0f4c81);
            border-radius: 18px; display: inline-flex;
            align-items: center; justify-content: center; margin-bottom: 16px;
        }
        .login-logo .icon-wrap i { color: #fff; font-size: 2rem; }
        .login-logo h1 { font-size: 1.6rem; font-weight: 700; color: #1e293b; }
        .login-logo p  { font-size: 0.85rem; color: #64748b; margin-top: 4px; }
        .form-group { margin-bottom: 18px; }
        .form-group label {
            display: block; font-size: 0.8rem; font-weight: 600;
            color: #475569; margin-bottom: 7px;
            text-transform: uppercase; letter-spacing: 0.04em;
        }
        .input-wrap { position: relative; }
        .input-wrap i { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.9rem; }
        .input-wrap input {
            width: 100%; padding: 12px 14px 12px 38px;
            border: 1.5px solid #e2e8f0; border-radius: 8px;
            font-size: 0.9rem; outline: none;
            transition: border-color 0.2s, box-shadow 0.2s; color: #1e293b;
        }
        .input-wrap input:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
        .toggle-pw {
            position: absolute; right: 13px; top: 50%;
            transform: translateY(-50%); cursor: pointer;
            color: #94a3b8; background: none; border: none; padding: 0;
        }
        .btn-login {
            width: 100%; padding: 13px;
            background: linear-gradient(135deg, #2563eb, #1d4ed8);
            color: #fff; border: none; border-radius: 8px;
            font-size: 0.95rem; font-weight: 600; cursor: pointer;
            transition: transform 0.1s, box-shadow 0.2s; margin-top: 8px;
            display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .btn-login:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(37,99,235,0.4); }
        .alert { padding: 12px 16px; border-radius: 8px; font-size: 0.875rem; margin-bottom: 20px; display: flex; align-items: center; gap: 10px; }
        .alert-error { background: #fee2e2; color: #b91c1c; border-left: 4px solid #dc2626; }
        .footer-note { text-align: center; margin-top: 24px; font-size: 0.72rem; color: #94a3b8; line-height: 1.6; }
    </style>
</head>
<body>
<div class="login-card">
    <div class="login-logo">
        <div class="icon-wrap"><i class="fas fa-cogs"></i></div>
        <h1>Kommando</h1>
        <p>Système de gestion intégré</p>
    </div>

    <?php if ($error): ?>
    <div class="alert alert-error"><i class="fas fa-exclamation-circle"></i> <?= htmlspecialchars($error) ?></div>
    <?php endif; ?>

    <form method="POST" action="login.php" autocomplete="off">
        <input type="hidden" name="csrf_token" value="<?= generateCsrfToken() ?>">
        <div class="form-group">
            <label>Identifiant (Login)</label>
            <div class="input-wrap">
                <i class="fas fa-user"></i>
                <input type="text" name="login" placeholder="Votre login"
                       value="<?= htmlspecialchars($_POST['login'] ?? '') ?>" required autofocus autocomplete="username">
            </div>
        </div>
        <div class="form-group">
            <label>Mot de passe</label>
            <div class="input-wrap">
                <i class="fas fa-lock"></i>
                <input type="password" name="mot_de_passe" id="mdp-input" placeholder="••••••••" required autocomplete="current-password">
                <button type="button" class="toggle-pw" onclick="togglePw()">
                    <i class="fas fa-eye" id="eye-icon"></i>
                </button>
            </div>
        </div>
        <button type="submit" class="btn-login">
            <i class="fas fa-sign-in-alt"></i> Se connecter
        </button>
    </form>

    <div class="footer-note">
        &copy; 2026 Lebrillant &mdash; All rights reserved.<br>
        <span style="font-size:0.68rem;color:#cbd5e1">Accès réservé aux utilisateurs autorisés</span>
    </div>
</div>
<script>
function togglePw() {
    var inp=document.getElementById('mdp-input'), ico=document.getElementById('eye-icon');
    if(inp.type==='password'){inp.type='text';ico.className='fas fa-eye-slash';}
    else{inp.type='password';ico.className='fas fa-eye';}
}
</script>
</body>
</html>
