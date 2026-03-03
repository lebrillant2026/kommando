<?php
require_once 'includes/config.php';
startSession();
// Détruire proprement la session
$_SESSION = [];
session_unset();
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000,
        $p['path'], $p['domain'], $p['secure'], $p['httponly']);
}
session_destroy();
$_base=getAppBaseUrl();
header('Location: '.$_base.'login.php');
exit;
