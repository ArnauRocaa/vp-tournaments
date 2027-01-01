<?php
declare(strict_types=1);

define('BASE_PATH', dirname(__DIR__));

require BASE_PATH . '/app/Core/Autoload.php';
require BASE_PATH . '/app/Helpers/functions.php';

use App\Core\Router;
use App\Core\Environment;

ini_set('log_errors', '1');
ini_set('display_errors', '0');
try {
    Environment::load(BASE_PATH . '/.env');
    $app = require BASE_PATH . '/config/app.php';
} catch (Throwable $exception) {
    error_log('Application configuration failed: ' . $exception->getMessage());
    http_response_code(500);
    exit('Servicio no disponible.');
}

ini_set('display_errors', $app['debug'] ? '1' : '0');
date_default_timezone_set($app['timezone']);

$scriptDirectory = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));
$baseUrl = rtrim($scriptDirectory, '/.');
define('BASE_URL', $baseUrl === '' ? '' : $baseUrl);

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (BASE_URL !== '' && str_starts_with($requestPath, BASE_URL)) {
    $requestPath = substr($requestPath, strlen(BASE_URL)) ?: '/';
}

$remoteAddress = $_SERVER['REMOTE_ADDR'] ?? '';
$trustedProxies = $app['trusted_proxies'];
$forwardedProtocol = strtolower(trim(explode(',', (string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''))[0]));
$isTrustedProxy = is_string($remoteAddress) && in_array($remoteAddress, $trustedProxies, true);
$secureRequest = (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off')
    || ($isTrustedProxy && $forwardedProtocol === 'https');

ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.use_cookies', '1');
ini_set('session.use_trans_sid', '0');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => BASE_URL === '' ? '/' : BASE_URL,
    'httponly' => true,
    'secure' => $secureRequest,
    'samesite' => 'Lax',
]);
session_start();

$now = time();
$adminUserId = $_SESSION['admin_user_id'] ?? null;
$adminStartedAt = (int) ($_SESSION['_admin_session_started_at'] ?? 0);
$adminLastActivity = (int) ($_SESSION['_admin_last_activity'] ?? 0);
if ($adminUserId !== null && (
    $adminStartedAt === 0
    || $adminLastActivity === 0
    || $now - $adminLastActivity > 1800
    || $now - $adminStartedAt > 43200
)) {
    $language = $_SESSION['public_language'] ?? null;
    $_SESSION = [];
    if (is_string($language) && in_array($language, ['ca', 'es', 'en'], true)) {
        $_SESSION['public_language'] = $language;
    }
    session_regenerate_id(true);
}

$headers = [
    'X-Content-Type-Options' => 'nosniff',
    'Referrer-Policy' => 'strict-origin-when-cross-origin',
    'X-Frame-Options' => 'DENY',
    'Permissions-Policy' => 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy' => "default-src 'self'; base-uri 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://images.unsplash.com; connect-src 'self'",
];
foreach ($headers as $name => $value) {
    header($name . ': ' . $value);
}
if ($secureRequest) {
    header('Strict-Transport-Security: max-age=31536000');
}
if ($requestPath === '/admin' || str_starts_with($requestPath, '/admin/')) {
    header('Cache-Control: no-store, private, max-age=0');
    header('Pragma: no-cache');
}

set_exception_handler(static function (Throwable $exception) use ($app): void {
    error_log('Unhandled application exception: ' . $exception->getMessage());
    http_response_code(500);
    echo $app['debug']
        ? e($exception->getMessage())
        : 'Servicio no disponible.';
});

$router = new Router();
require BASE_PATH . '/routes/web.php';

$router->dispatch($_SERVER['REQUEST_METHOD'] ?? 'GET', $requestPath);
