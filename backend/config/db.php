<?php
/**
 * Database Configuration and Connection
 * MySQL via XAMPP using MySQLi
 */

// Start session if not already started
if (php_sapi_name() !== 'cli' && session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Ensure headers are sent via headers.php
require_once __DIR__ . '/../includes/headers.php';

// Require constants
require_once __DIR__ . '/constants.php';

// Configure Error Logging
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/../logs/php_errors.log');

// Global Exception & Error Handler — ensures JSON output on unexpected crashes
set_exception_handler(function ($e) {
    http_response_code(500);
    error_log('Uncaught Exception: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    echo json_encode([
        'status' => 'error',
        'message' => 'Internal server error',
        'code' => 500
    ], JSON_UNESCAPED_SLASHES);
    exit();
});
set_error_handler(function ($severity, $message, $file, $line) {
    if (!(error_reporting() & $severity)) return false;
    throw new ErrorException($message, 0, $severity, $file, $line);
});

// Load environment variables from nearest backend .env if present.
$envPaths = [
    __DIR__ . '/../.env',
    dirname(__DIR__) . '/.env',
    dirname(__DIR__, 2) . '/.env',
];
foreach ($envPaths as $envPath) {
    if (!file_exists($envPath)) {
        continue;
    }

    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0)
            continue;
        if (strpos($line, '=') === false)
            continue;
        list($name, $value) = explode('=', $line, 2);
        putenv(trim($name) . '=' . trim($value));
    }
    break;
}

// (duplicate constants require removed — already loaded on line 16)

// ===========================
// DATABASE CONFIGURATION
// ===========================
define('DB_HOST', getenv('DB_HOST') !== false ? getenv('DB_HOST') : 'localhost');
define('DB_USER', getenv('DB_USER') !== false ? getenv('DB_USER') : 'root');
define('DB_PASS', getenv('DB_PASS') !== false ? getenv('DB_PASS') : '');
define('DB_NAME', getenv('DB_NAME') !== false ? getenv('DB_NAME') : 'itech_db');
define('DB_PORT', getenv('DB_PORT') !== false ? (int) getenv('DB_PORT') : 3306);
define('DB_SSL_MODE', strtoupper(getenv('DB_SSL_MODE') !== false ? getenv('DB_SSL_MODE') : 'REQUIRED'));



// API Response Status
define('STATUS_SUCCESS', 'success');
define('STATUS_ERROR', 'error');

// ===========================
// CREATE DATABASE CONNECTION
// ===========================
$conn = mysqli_init();

if (!$conn) {
    http_response_code(500);
    die(json_encode([
        'status' => STATUS_ERROR,
        'message' => 'Database Connection Failed',
        'error' => 'The server is currently unavailable. Please try again later.'
    ]));
}

$flags = 0;
if (DB_SSL_MODE === 'REQUIRED') {
    mysqli_ssl_set($conn, null, null, null, null, null);
    $flags = MYSQLI_CLIENT_SSL;
}

$connected = @mysqli_real_connect($conn, DB_HOST, DB_USER, DB_PASS, DB_NAME, DB_PORT, null, $flags);

// Check connection
if (!$connected || $conn->connect_error) {
    http_response_code(500);
    die(json_encode([
        'status' => STATUS_ERROR,
        'message' => 'Database Connection Failed',
        'error' => 'The server is currently unavailable. Please try again later.'
    ]));
}

// Set charset to UTF-8
$conn->set_charset("utf8mb4");

// CORS HEADERS HAVE BEEN MOVED TO /includes/headers.php

// ===========================
// RESPONSE HELPER FUNCTIONS
// ===========================

/**
 * Send JSON response and exit
 */
function respond($status, $messageOrError = '', $data = null, $statusCode = 200)
{
    http_response_code($statusCode);
    $response = [
        'status' => $status,
        'message' => $messageOrError
    ];

    if ($status === STATUS_ERROR) {
        $response['code'] = $statusCode;
    }

    if ($data !== null) {
        $response['data'] = $data;
    }

    echo json_encode($response, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit();
}

/**
 * Send success response
 */
function success($message = 'Success', $data = null)
{
    respond(STATUS_SUCCESS, $message, $data, 200);
}

/**
 * Send error response
 */
function error($message = 'Error', $statusCode = 400, $data = null)
{
    respond(STATUS_ERROR, $message, $data, $statusCode);
}

// ===========================
// REQUEST DATA HELPER FUNCTIONS
// ===========================

/**
 * Get JSON input data (POST/PUT)
 */
function getJsonInput()
{
    $json = file_get_contents('php://input');
    return json_decode($json, true) ?? [];
}

/**
 * Get form data from $_POST or $_GET
 */
function getRequestData()
{
    if ($_SERVER['REQUEST_METHOD'] === 'POST' || $_SERVER['REQUEST_METHOD'] === 'PUT') {
        return $_POST;
    }
    return $_GET;
}

/**
 * Get specific value from request safely
 */
function getParam($key, $default = null, $method = 'auto')
{
    if ($method === 'auto') {
        $method = ($_SERVER['REQUEST_METHOD'] === 'POST' || $_SERVER['REQUEST_METHOD'] === 'PUT') ? 'POST' : 'GET';
    }

    if ($method === 'POST') {
        return $_POST[$key] ?? $default;
    } elseif ($method === 'GET') {
        return $_GET[$key] ?? $default;
    }

    return $default;
}

/**
 * Get query parameter from URL
 */
function getQueryParam($key, $default = null)
{
    return $_GET[$key] ?? $default;
}

// ===========================
// VALIDATION HELPER FUNCTIONS
// ===========================

/**
 * Validate email format
 */
function isValidEmail($email)
{
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

/**
 * Validate password strength
 * Min 8 chars, at least 1 uppercase, 1 lowercase, 1 number
 */
function isValidPassword($password)
{
    return preg_match('/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/', $password);
}

/**
 * Validate phone number (10 digits for India)
 */
function isValidPhone($phone)
{
    return preg_match('/^[0-9]{10}$/', preg_replace('/[^0-9]/', '', $phone));
}

/**
 * Sanitize string input
 */
function sanitize($input)
{
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

/**
 * Validate required fields
 */
function validateRequired($data, $fields)
{
    foreach ($fields as $field) {
        if (!isset($data[$field]) || (is_string($data[$field]) && trim($data[$field]) === '')) {
            return "Field '{$field}' is required";
        }
    }
    return null;
}

// ===========================
// PASSWORD FUNCTIONS
// ===========================

/**
 * Hash password using bcrypt
 */
function hashPassword($password)
{
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]);
}

/**
 * Verify password
 */
function verifyPassword($password, $hash)
{
    return password_verify($password, $hash);
}

// ===========================
// DATABASE HELPER FUNCTIONS
// ===========================

/**
 * Execute prepared statement safely
 */
function executeQuery($query, $params = null, $types = null)
{
    global $conn;

    $stmt = $conn->prepare($query);
    if (!$stmt) {
        return ['success' => false, 'error' => 'Database error: ' . $conn->error];
    }

    if ($params && $types) {
        $stmt->bind_param($types, ...$params);
    }

    if (!$stmt->execute()) {
        return ['success' => false, 'error' => 'Query execution failed: ' . $stmt->error];
    }

    return ['success' => true, 'stmt' => $stmt];
}

/**
 * Fetch single row as associative array
 */
function fetchOne($query, $params = null, $types = null)
{
    $result = executeQuery($query, $params, $types);
    if (!$result['success']) {
        return null;
    }

    $stmt = $result['stmt'];
    $resultSet = $stmt->get_result();
    $row = $resultSet->fetch_assoc();
    $stmt->close();

    return $row;
}

/**
 * Fetch all rows as associative array
 */
function fetchAll($query, $params = null, $types = null)
{
    $result = executeQuery($query, $params, $types);
    if (!$result['success']) {
        return [];
    }

    $stmt = $result['stmt'];
    $resultSet = $stmt->get_result();
    $rows = [];

    while ($row = $resultSet->fetch_assoc()) {
        $rows[] = $row;
    }

    $stmt->close();
    return $rows;
}

/**
 * Insert record and return insert ID
 */
function insertRecord($table, $data)
{
    global $conn;

    $cols = implode(',', array_keys($data));
    $placeholders = implode(',', array_fill(0, count($data), '?'));
    $query = "INSERT INTO $table ($cols) VALUES ($placeholders)";

    $stmt = $conn->prepare($query);
    if (!$stmt) {
        return ['success' => false, 'error' => $conn->error];
    }

    $types = str_repeat('s', count($data));
    $values = array_values($data);
    $stmt->bind_param($types, ...$values);

    if (!$stmt->execute()) {
        return ['success' => false, 'error' => $stmt->error];
    }

    $insertId = $conn->insert_id;
    $stmt->close();

    return ['success' => true, 'id' => $insertId];
}

/**
 * Update record
 */
function updateRecord($table, $data, $where, $whereValues)
{
    global $conn;

    $sets = array_keys($data);
    $setClause = implode('=?,', $sets) . '=?';
    $query = "UPDATE $table SET $setClause WHERE $where";

    $stmt = $conn->prepare($query);
    if (!$stmt) {
        return ['success' => false, 'error' => $conn->error];
    }

    $types = str_repeat('s', count($data) + count((array) $whereValues));
    $values = array_merge(array_values($data), (array) $whereValues);
    $stmt->bind_param($types, ...$values);

    if (!$stmt->execute()) {
        return ['success' => false, 'error' => $stmt->error];
    }

    $stmt->close();
    return ['success' => true];
}

/**
 * Delete record
 */
function deleteRecord($table, $where, $whereValues)
{
    global $conn;

    $query = "DELETE FROM $table WHERE $where";
    $stmt = $conn->prepare($query);
    if (!$stmt) {
        return ['success' => false, 'error' => $conn->error];
    }

    $types = is_array($whereValues) ? str_repeat('s', count($whereValues)) : 's';
    if (is_array($whereValues)) {
        $stmt->bind_param($types, ...$whereValues);
    } else {
        $stmt->bind_param($types, $whereValues);
    }

    if (!$stmt->execute()) {
        return ['success' => false, 'error' => $stmt->error];
    }

    $stmt->close();
    return ['success' => true];
}

// ===========================
// RATE LIMITING
// ===========================

/**
 * Check rate limit for actions
 */
function checkRateLimit($key, $maxAttempts = 5, $timeWindow = 300)
{
    $sessionKey = "ratelimit_$key";

    if (!isset($_SESSION[$sessionKey])) {
        $_SESSION[$sessionKey] = ['attempts' => 0, 'timestamp' => time()];
    }

    $current = $_SESSION[$sessionKey];
    $now = time();

    // Reset if time window expired
    if ($now - $current['timestamp'] > $timeWindow) {
        $_SESSION[$sessionKey] = ['attempts' => 1, 'timestamp' => $now];
        return true;
    }

    // Check if max attempts exceeded
    if ($current['attempts'] >= $maxAttempts) {
        return false;
    }

    // Increment attempts
    $_SESSION[$sessionKey]['attempts']++;
    return true;
}

// ===========================
// FIELD MAPPING
// ===========================

/**
 * Map database fields to API fields
 */
function mapFields($data, $type = null)
{
    if (!is_array($data)) {
        return $data;
    }

    $mapped = $data;

    // Add image URL if path exists
    if (isset($mapped['image']) && !empty($mapped['image'])) {
        $mapped['image_url'] = (strpos($mapped['image'], 'http') === 0) ? $mapped['image'] : BASE_URL . ltrim($mapped['image'], '/');
    }

    if (isset($mapped['logo']) && !empty($mapped['logo'])) {
        $mapped['logo_url'] = (strpos($mapped['logo'], 'http') === 0) ? $mapped['logo'] : BASE_URL . ltrim($mapped['logo'], '/');
    }

    if (isset($mapped['profile_photo']) && !empty($mapped['profile_photo'])) {
        $mapped['profile_photo_url'] = (strpos($mapped['profile_photo'], 'http') === 0) ? $mapped['profile_photo'] : BASE_URL . ltrim($mapped['profile_photo'], '/');
    }

    if (isset($mapped['detail_image']) && !empty($mapped['detail_image'])) {
        $mapped['detail_image_url'] = (strpos($mapped['detail_image'], 'http') === 0) ? $mapped['detail_image'] : BASE_URL . ltrim($mapped['detail_image'], '/');
    }

    return $mapped;
}

/**
 * Build full image URL from a relative path
 */
function buildImageUrl($path) {
    if (empty($path)) {
        return null;
    }
    if (strpos($path, 'http') === 0) {
        return $path;
    }
    return BASE_URL . ltrim($path, '/');
}

?>