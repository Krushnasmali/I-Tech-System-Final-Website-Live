<?php
/**
 * Shared API Headers (CORS, JSON, Security)
 */

// Set JSON response header for all requests
header("Content-Type: application/json; charset=utf-8");

// Strict Security Headers
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-XSS-Protection: 1; mode=block');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Permissions-Policy: camera=(), microphone=(), geolocation=()");

// ===========================
// CORS HEADERS
// ===========================
if (php_sapi_name() !== 'cli') {
    // Reflect incoming origin so credentials requests are accepted by browsers.
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
    header("Access-Control-Allow-Origin: " . $origin);
    header("Access-Control-Allow-Credentials: true");
    header("Vary: Origin");
    header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
}

// ===========================
// PREFLIGHT HANDLING
// ===========================
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}
