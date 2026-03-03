<?php
// ═══════════════════════════════════════════
//  CONFIGURATION — Kommando
//  ⚠️  Modifier les identifiants BDD avant mise en ligne
// ═══════════════════════════════════════════

// ── Base de données ──────────────────────────────────────
// PRODUCTION : remplacer root/'' par un utilisateur dédié avec droits limités
define('DB_HOST',    'localhost');
define('DB_USER',    'root');        // ⚠️ À changer en prod (ex: kommando_user)
define('DB_PASS',    '');            // ⚠️ À changer en prod (mot de passe fort)
define('DB_NAME',    'gestion_app');
define('DB_CHARSET', 'utf8mb4');

// ── Sécurité session ─────────────────────────────────────
define('SESSION_LIFETIME', 3600);   // 1 heure d'inactivité → déconnexion
define('SESSION_NAME', 'KOMMANDO_SESS');

// ── Rate limiting login (anti brute-force) ───────────────
define('LOGIN_MAX_ATTEMPTS', 5);    // Tentatives max avant blocage
define('LOGIN_LOCKOUT_SECONDS', 900); // 15 minutes de blocage

// ── Environnement ────────────────────────────────────────
// Mettre à true sur HTTPS en production
define('IS_PRODUCTION', false);     // ⚠️ Passer à true en prod (active HTTPS flags)

// ════════════════════════════════════════════════════════
function getConnection() {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    if ($conn->connect_error) {
        http_response_code(500);
        // Ne pas exposer le détail de l'erreur MySQL en prod
        $msg = IS_PRODUCTION ? 'Erreur serveur, veuillez réessayer.' : 'Erreur MySQL : ' . $conn->connect_error;
        die(json_encode(['success' => false, 'message' => $msg]));
    }
    $conn->set_charset(DB_CHARSET);
    return $conn;
}

function startSession() {
    if (session_status() !== PHP_SESSION_NONE) return;
    // ── Flags sécurité session ──
    session_name(SESSION_NAME);
    $secure   = IS_PRODUCTION;   // Cookie uniquement sur HTTPS en prod
    $httponly = true;             // Inaccessible via JavaScript
    $samesite = 'Strict';        // Protection CSRF
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => '',
        'secure'   => $secure,
        'httponly' => $httponly,
        'samesite' => $samesite,
    ]);
    session_start();
    // Timeout d'inactivité
    if (isset($_SESSION['last_activity']) && (time() - $_SESSION['last_activity']) > SESSION_LIFETIME) {
        session_unset();
        session_destroy();
        session_start();
    }
    $_SESSION['last_activity'] = time();
}

function sendSecurityHeaders() {
    // Ne pas envoyer de headers si output déjà commencé
    if (headers_sent()) return;
    // ── En-têtes HTTP sécurité ──
    header('X-Content-Type-Options: nosniff');
    header('X-XSS-Protection: 1; mode=block');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    // CSP uniquement en production (évite de bloquer CDN en dev local)
    if (IS_PRODUCTION) {
        header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; font-src 'self' data: https://cdnjs.cloudflare.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'");
        header('X-Frame-Options: DENY');
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
}

// ── Rate limiting login (stockage fichier, simple et efficace) ──
function checkLoginRateLimit($login) {
    $file = sys_get_temp_dir() . '/kommando_rl_' . md5($login) . '.json';
    $now  = time();
    $data = file_exists($file) ? json_decode(file_get_contents($file), true) : ['attempts'=>0,'first'=>$now,'locked_until'=>0];

    if ($now < ($data['locked_until'] ?? 0)) {
        $wait = ceil(($data['locked_until'] - $now) / 60);
        return ['blocked' => true, 'message' => "Trop de tentatives. Réessayez dans {$wait} minute(s)."];
    }
    // Reset si fenêtre expirée
    if (($now - ($data['first'] ?? $now)) > LOGIN_LOCKOUT_SECONDS) {
        $data = ['attempts'=>0,'first'=>$now,'locked_until'=>0];
    }
    return ['blocked' => false, 'data' => $data, 'file' => $file, 'now' => $now];
}

function recordLoginFailure($login) {
    $rl = checkLoginRateLimit($login);
    if ($rl['blocked']) return;
    $data = $rl['data']; $file = $rl['file']; $now = $rl['now'];
    $data['attempts']++;
    if ($data['attempts'] >= LOGIN_MAX_ATTEMPTS) {
        $data['locked_until'] = $now + LOGIN_LOCKOUT_SECONDS;
    }
    file_put_contents($file, json_encode($data), LOCK_EX);
}

function clearLoginFailures($login) {
    $file = sys_get_temp_dir() . '/kommando_rl_' . md5($login) . '.json';
    if (file_exists($file)) unlink($file);
}

function generateCsrfToken() {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verifyCsrfToken($token) {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token ?? '');
}

function isLoggedIn() {
    startSession();
    return isset($_SESSION['user_id']) && !empty($_SESSION['user_id']);
}

function isSuperAdmin() {
    startSession();
    return isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'superadmin';
}

function isAdmin() {
    startSession();
    return isset($_SESSION['user_role']) && in_array($_SESSION['user_role'], ['superadmin','administrateur']);
}

function getAppBaseUrl() {
    // Détecte automatiquement le dossier de l'application (ex: /kommando/)
    // Fonctionne peu importe le nom du dossier sur le serveur
    $script = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');
    // Ex: /kommando/index.php → /kommando/
    // Ex: /kommando/pages/ajax.php → /kommando/
    $parts = explode('/', trim($script, '/'));
    $folder = $parts[0] ?? '';
    return ($folder ? '/' . $folder . '/' : '/');
}

function requireLogin() {
    if (!isLoggedIn()) {
        $base = getAppBaseUrl();
        header('Location: ' . $base . 'login.php');
        exit;
    }
}

function requireAdmin() {
    requireLogin();
    if (!isSuperAdmin()) {
        $base = getAppBaseUrl();
        header('Location: ' . $base . 'index.php?error=access_denied');
        exit;
    }
}

function currentUserId() {
    startSession();
    return intval($_SESSION['user_id'] ?? 0);
}

function currentUserRole() {
    startSession();
    return $_SESSION['user_role'] ?? 'utilisateur';
}
