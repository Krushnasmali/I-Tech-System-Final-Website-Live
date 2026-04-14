<?php

/**
 * Unified DB and Helpers for Plesk Production 
 * Contains: Headers, Constants, DB, Auth, Helpers, Uploads
 */


// ======== START FROM includes\headers.php ========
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

// ======== END OF includes\headers.php ========


// ======== START FROM config\constants.php ========
$envBaseUrl = getenv('BASE_URL');
if ($envBaseUrl !== false && trim($envBaseUrl) !== '') {
    define("BASE_URL", rtrim($envBaseUrl, '/') . '/');
} else {
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    define("BASE_URL", $scheme . '://' . $host . '/');
}

// ======== END OF config\constants.php ========


// ======== START FROM config\db.php ========
/**
 * Database Configuration and Connection
 * MySQL via XAMPP using MySQLi
 */

// Start session if not already started
if (php_sapi_name() !== 'cli' && session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Ensure headers are sent via headers.php
// internal require removed

// Require constants
// internal require removed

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
        $mapped['image_url'] = buildImageUrl($mapped['image']);
    }

    if (isset($mapped['logo']) && !empty($mapped['logo'])) {
        $mapped['logo_url'] = buildImageUrl($mapped['logo']);
    }

    if (isset($mapped['profile_photo']) && !empty($mapped['profile_photo'])) {
        $mapped['profile_photo_url'] = buildImageUrl($mapped['profile_photo']);
    }

    if (isset($mapped['detail_image']) && !empty($mapped['detail_image'])) {
        $mapped['detail_image_url'] = buildImageUrl($mapped['detail_image']);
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

    $value = trim((string) $path);

    if (preg_match('/^https?:\/\//i', $value)) {
        $host = strtolower((string) parse_url($value, PHP_URL_HOST));
        if (in_array($host, ['localhost', '127.0.0.1', '::1'], true)) {
            $parsedPath = (string) parse_url($value, PHP_URL_PATH);
            $uploadsPos = stripos($parsedPath, '/uploads/');
            if ($uploadsPos !== false) {
                $parsedPath = substr($parsedPath, $uploadsPos + 1);
            }
            return BASE_URL . ltrim($parsedPath, '/');
        }
        return $value;
    }

    return BASE_URL . ltrim($value, '/');
}

// ======== END OF config\db.php ========


// ======== START FROM includes\auth.php ========
/**
 * Authentication and Authorization Functions
 */

/**
 * Generate real JWT token
 */
function generateJWT($tokenData, $secret) {
    if (!isset($tokenData['iat'])) $tokenData['iat'] = time();
    if (!isset($tokenData['exp'])) $tokenData['exp'] = time() + (86400 * 30);
    
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    $payload = json_encode($tokenData);
    
    $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
    $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($payload));
    
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $secret, true);
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
    
    return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
}

/**
 * Generate JWT-like token (simple implementation for session-based)
 * For production, use a proper JWT library
 */
function generateToken($user_id, $email, $role) {
    $tokenData = [
        'user_id' => $user_id,
        'email' => $email,
        'role' => $role,
        'iat' => time(),
        'exp' => time() + (86400 * 30) // 30 days
    ];
    $secret = getenv('JWT_SECRET') ?: 'fallback-super-secret-key-for-itech';
    return generateJWT($tokenData, $secret);
}

/**
 * Verify authentication token
 */
function verifyToken($token) {
    if (!$token) {
        return ['valid' => false, 'error' => 'Token not provided'];
    }
    
    $secret = getenv('JWT_SECRET') ?: 'fallback-super-secret-key-for-itech';
    $parts = explode('.', $token);
    if (count($parts) !== 3) return ['valid' => false, 'error' => 'Invalid token format'];
    
    list($base64UrlHeader, $base64UrlPayload, $base64UrlSignature) = $parts;
    
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $secret, true);
    $expectedSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
    
    if (!hash_equals($expectedSignature, $base64UrlSignature)) {
        return ['valid' => false, 'error' => 'Invalid token signature'];
    }
    
    $payload = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $base64UrlPayload)), true);
    if (!$payload) return ['valid' => false, 'error' => 'Invalid token payload'];
    
    if (isset($payload['exp']) && time() > $payload['exp']) {
        return ['valid' => false, 'error' => 'Token expired'];
    }
    
    return ['valid' => true, 'data' => $payload];
}

/**
 * Get token from Authorization header
 */
function getTokenFromHeader() {
    $headers = getallheaders();
    
    // Some servers might capitalize it differently, let's normalize
    $authHeader = null;
    if (isset($headers['Authorization'])) {
        $authHeader = $headers['Authorization'];
    } elseif (isset($headers['authorization'])) {
        $authHeader = $headers['authorization'];
    } elseif (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'];
    }
    
    if (!$authHeader) {
        return null;
    }
    
    if (strpos($authHeader, 'Bearer ') === 0) {
        return substr($authHeader, 7);
    }
    
    return null;
}

/**
 * Require admin authentication
 * @return array User data on success
 */
function requireAdmin() {
    $token = getTokenFromHeader();
    
    if (!$token) {
        error('Authorization token required', 401);
    }
    
    $verification = verifyToken($token);
    
    if (!$verification['valid']) {
        error($verification['error'], 401);
    }
    
    $userData = $verification['data'];
    
    if ($userData['role'] !== 'admin') {
        error('Admin access required', 403);
    }
    
    return $userData;
}

/**
 * Require student authentication
 * @return array User data on success
 */
function requireStudent() {
    $token = getTokenFromHeader();
    
    if (!$token) {
        error('Authorization token required', 401);
    }
    
    $verification = verifyToken($token);
    
    if (!$verification['valid']) {
        error($verification['error'], 401);
    }
    
    $userData = $verification['data'];
    
    if ($userData['role'] !== 'student' && $userData['role'] !== 'admin') {
        error('Student or admin access required', 403);
    }
    
    return $userData;
}

/**
 * Require authentication (admin or student)
 */
function requireAuth() {
    $token = getTokenFromHeader();
    
    if (!$token) {
        error('Authorization token required', 401);
    }
    
    $verification = verifyToken($token);
    
    if (!$verification['valid']) {
        error($verification['error'], 401);
    }
    
    return $verification['data'];
}

/**
 * Get current user from token
 */
function getCurrentUser() {
    $token = getTokenFromHeader();
    
    if (!$token) {
        return null;
    }
    
    $verification = verifyToken($token);
    
    if (!$verification['valid']) {
        return null;
    }
    
    return $verification['data'];
}

/**
 * Logout user by invalidate logic (stateless JWT can't be easily invalidated, client drops it)
 */
function invalidateToken($token) {
    return true; // JWT is stateless
}

/**
 * Check if user is admin
 */
function isAdmin($user_data) {
    return isset($user_data['role']) && $user_data['role'] === 'admin';
}

/**
 * Check if user is student
 */
function isStudent($user_data) {
    return isset($user_data['role']) && $user_data['role'] === 'student';
}

// ======== END OF includes\auth.php ========


// ======== START FROM includes\helpers.php ========
/**
 * Helper Functions for API
 * Additional utilities beyond core db functions
 */

/**
 * Validate course exists
 */
function courseExists($course_id) {
    global $conn;
    
    $stmt = $conn->prepare("SELECT id FROM courses WHERE id = ?");
    $stmt->bind_param('i', $course_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $exists = $result->num_rows > 0;
    $stmt->close();
    
    return $exists;
}

/**
 * Get course details
 */
function getCourseDetails($course_id) {
    $course = fetchOne(
        "SELECT * FROM courses WHERE id = ?",
        [$course_id],
        'i'
    );
    
    if ($course) {
        $course = mapFields($course);
    }
    
    return $course;
}

/**
 * Get course topics
 */
function getCourseTopics($course_id) {
    $topics = fetchAll(
        "SELECT * FROM course_topics WHERE course_id = ? ORDER BY topic_order ASC",
        [$course_id],
        'i'
    );

    return array_map(function($topic) {
        $topic['course_id'] = isset($topic['course_id']) ? intval($topic['course_id']) : null;
        $topic['topic_order'] = isset($topic['topic_order']) ? intval($topic['topic_order']) : 0;
        $topic['title'] = $topic['topic_title'] ?? '';
        $topic['description'] = $topic['topic_description'] ?? '';
        $topic['order'] = $topic['topic_order'];
        return $topic;
    }, $topics);
}

/**
 * Get course logos
 */
function getCourseLogos($course_id) {
    $logos = fetchAll(
        "SELECT id, logo FROM course_logos WHERE course_id = ?",
        [$course_id],
        'i'
    );

    $formatted = [];

    foreach ($logos as $logo) {
        if (!empty($logo['logo'])) {
            $formatted[] = [
                'id' => intval($logo['id']),
                'image_url' => buildImageUrl($logo['logo'])
            ];
        }
    }

    error_log("Logos count for course $course_id: " . count($formatted));

    return $formatted;
}

/**
 * Validate student exists
 */
function studentExists($student_id) {
    global $conn;
    
    $stmt = $conn->prepare("SELECT id FROM users WHERE id = ? AND role = 'student'");
    $stmt->bind_param('i', $student_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $exists = $result->num_rows > 0;
    $stmt->close();
    
    return $exists;
}

/**
 * Get student details with enrollment info
 */
function getStudentDetails($student_id) {
    global $conn;
    
    $student = fetchOne(
        "SELECT * FROM users WHERE id = ? AND role = 'student'",
        [$student_id],
        'i'
    );
    
    if (!$student) {
        return null;
    }
    
    $student = mapFields($student);
    
    // Get enrolled courses
    $enrollments = fetchAll(
        "SELECT
            e.id,
            e.student_id,
            e.course_id,
            CASE
                WHEN e.enrollment_status IS NULL OR TRIM(e.enrollment_status) = '' THEN 'pending'
                ELSE e.enrollment_status
            END AS enrollment_status,
            e.admission_date,
            e.completion_date,
            e.created_at,
            e.updated_at,
            c.id AS course_id,
            c.title,
            c.duration,
            c.fees,
            c.description
         FROM enrollments e
         JOIN courses c ON e.course_id = c.id
         WHERE e.student_id = ?",
        [$student_id],
        'i'
    );
    
    $student['enrolled_courses'] = $enrollments ?: [];
    
    return $student;
}

/**
 * Get student payment details for a course
 */
function getPaymentDetails($student_id, $course_id) {
    return fetchOne(
        "SELECT * FROM payments WHERE student_id = ? AND course_id = ?",
        [$student_id, $course_id],
        'ii'
    );
}

/**
 * Calculate remaining payment
 */
function calculateRemaining($total, $paid) {
    return floatval($total) - floatval($paid);
}

/**
 * Determine payment status
 */
function getPaymentStatus($remaining) {
    $remaining = floatval($remaining);
    
    if ($remaining <= 0) {
        return 'completed';
    } else {
        return 'partial';
    }
}

/**
 * Check if student enrolled in course
 */
function isEnrolled($student_id, $course_id) {
    global $conn;
    
    $stmt = $conn->prepare(
        "SELECT id FROM enrollments 
         WHERE student_id = ? AND course_id = ? AND enrollment_status = 'active'"
    );
    $stmt->bind_param('ii', $student_id, $course_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $enrolled = $result->num_rows > 0;
    $stmt->close();
    
    return $enrolled;
}

/**
 * Get all enrollments for admin
 */
function getAllEnrollments() {
    return fetchAll(
        "SELECT
            e.id,
            e.student_id,
            e.course_id,
            CASE
                WHEN e.enrollment_status IS NULL OR TRIM(e.enrollment_status) = '' THEN 'pending'
                ELSE e.enrollment_status
            END AS enrollment_status,
            e.admission_date,
            e.completion_date,
            e.created_at,
            e.updated_at,
            u.fullName AS student_name,
            u.email,
            c.title AS course_title,
            c.fees AS default_fees,
            c.fees AS fees,
            COALESCE(p.total_fees, c.fees, 0) AS total_fees,
            COALESCE(p.paid_amount, 0) AS paid_amount,
            COALESCE(
                p.remaining_amount,
                COALESCE(p.total_fees, c.fees, 0) - COALESCE(p.paid_amount, 0)
            ) AS remaining_amount,
            COALESCE(p.payment_status, 'pending') AS payment_status
         FROM enrollments e
         JOIN users u ON e.student_id = u.id
         JOIN courses c ON e.course_id = c.id
         LEFT JOIN (
            SELECT p1.*
            FROM payments p1
            INNER JOIN (
                SELECT student_id, course_id, MAX(id) AS latest_id
                FROM payments
                GROUP BY student_id, course_id
            ) latest_payment
                ON latest_payment.latest_id = p1.id
         ) p ON p.student_id = e.student_id AND p.course_id = e.course_id
         ORDER BY e.created_at DESC"
    );
}

/**
 * Get student enrollments
 */
function getStudentEnrollments($student_id) {
    return fetchAll(
        "SELECT
            e.id,
            e.student_id,
            e.course_id,
            CASE
                WHEN e.enrollment_status IS NULL OR TRIM(e.enrollment_status) = '' THEN 'pending'
                ELSE e.enrollment_status
            END AS enrollment_status,
            e.admission_date,
            e.completion_date,
            e.created_at,
            e.updated_at,
            c.id AS course_id,
            c.title,
            c.duration,
            c.fees
         FROM enrollments e
         JOIN courses c ON e.course_id = c.id
         WHERE e.student_id = ?
         ORDER BY e.created_at DESC",
        [$student_id],
        'i'
    );
}

/**
 * Get course enrollment count
 */
function getCourseEnrollmentCount($course_id) {
    $result = fetchOne(
        "SELECT COUNT(*) as count FROM enrollments 
         WHERE course_id = ? AND enrollment_status = 'active'",
        [$course_id],
        'i'
    );
    
    return intval($result['count'] ?? 0);
}

/**
 * Get all active courses
 */
function getActiveCourses() {
    return fetchAll("SELECT * FROM courses ORDER BY created_at DESC");
}

/**
 * Get galleries
 */
function getGalleries($active_only = true) {
    $query = "SELECT * FROM gallery";
    
    if ($active_only) {
        $query .= " WHERE active = 1";
    }
    
    $query .= " ORDER BY sort_order ASC";
    
    return fetchAll($query);
}

/**
 * Get companies
 */
function getCompanies($active_only = true) {
    $query = "SELECT * FROM companies";
    
    if ($active_only) {
        $query .= " WHERE active = 1";
    }
    
    $query .= " ORDER BY sort_order ASC";
    
    return fetchAll($query);
}

/**
 * Get life at I-Tech
 */
function getLifeAtITech($active_only = true) {
    $query = "SELECT * FROM life_at_itech";
    
    if ($active_only) {
        $query .= " WHERE active = 1";
    }
    
    $query .= " ORDER BY sort_order ASC";
    
    return fetchAll($query);
}

/**
 * Get active banners
 */
function getActiveBanners() {
    return fetchAll("SELECT * FROM banners WHERE active = 1 ORDER BY created_at DESC");
}

/**
 * Format user response (remove sensitive data)
 */
function formatUserResponse($user) {
    unset($user['password']);
    return $user;
}

/**
 * Format multiple users
 */
function formatUsersResponse($users) {
    return array_map(function($user) {
        return formatUserResponse($user);
    }, $users);
}

/**
 * Validate course data
 */
function validateCourseData($data) {
    $required = ['title', 'duration', 'fees'];
    
    foreach ($required as $field) {
        if (!isset($data[$field]) || (is_string($data[$field]) && trim($data[$field]) === '')) {
            return "Field '{$field}' is required";
        }
    }
    
    if (!is_numeric($data['fees']) || floatval($data['fees']) <= 0) {
        return "Fees must be a positive number";
    }
    
    return null;
}

/**
 * Validate enrollment data
 */
function validateEnrollmentData($data) {
    $required = ['student_id', 'course_id'];
    
    foreach ($required as $field) {
        if (!isset($data[$field]) || (is_string($data[$field]) && trim($data[$field]) === '')) {
            return "Field '{$field}' is required";
        }
    }
    
    if (!is_numeric($data['student_id']) || intval($data['student_id']) <= 0) {
        return "Invalid student ID";
    }
    
    if (!is_numeric($data['course_id']) || intval($data['course_id']) <= 0) {
        return "Invalid course ID";
    }
    
    return null;
}

/**
 * Validate payment data
 */
function validatePaymentData($data) {
    $required = ['student_id', 'course_id', 'total_fees', 'paid_amount'];
    
    foreach ($required as $field) {
        if (!isset($data[$field])) {
            return "Field '{$field}' is required";
        }
    }
    
    if (!is_numeric($data['total_fees']) || floatval($data['total_fees']) <= 0) {
        return "Total fees must be a positive number";
    }
    
    if (!is_numeric($data['paid_amount']) || floatval($data['paid_amount']) < 0) {
        return "Paid amount must be a non-negative number";
    }
    
    return null;
}
/**
 * Sync student enrollment state based on enrollments table
 */
function syncStudentEnrollmentState($student_id) {
    global $conn;
    
    // Get all enrollments for this student (active, completed, pending)
    $stmt = $conn->prepare("SELECT course_id, enrollment_status FROM enrollments WHERE student_id = ?");
    $stmt->bind_param('i', $student_id);
    $stmt->execute();
    $res = $stmt->get_result();
    
    $courseIds = [];
    $statuses = [];
    while ($row = $res->fetch_assoc()) {
        $courseIds[] = $row['course_id'];
        $status = strtolower(trim((string)($row['enrollment_status'] ?? '')));
        if ($status === '') {
            $status = 'pending';
        }
        $statuses[] = $status;
    }
    $stmt->close();
    
    // Determine overall status
    $overallStatus = 'not-enrolled';
    if (in_array('active', $statuses) || in_array('completed', $statuses)) {
        $overallStatus = 'enrolled';
    } elseif (in_array('pending', $statuses)) {
        $overallStatus = 'pending';
    }
    
    $courseInterested = implode(',', array_unique($courseIds));
    
    $updateStmt = $conn->prepare("UPDATE users SET courseInterested = ?, enrollmentStatus = ?, updated_at = NOW() WHERE id = ?");
    $updateStmt->bind_param('ssi', $courseInterested, $overallStatus, $student_id);
    $updateStmt->execute();
    $updateStmt->close();
    
    return [
        'courseInterested' => $courseInterested,
        'enrollmentStatus' => $overallStatus
    ];
}

// ======== END OF includes\helpers.php ========


// ======== START FROM includes\upload.php ========
/**
 * Image Upload Utility Functions
 * Handles file uploads with validation and security
 */

// ===========================
// CONFIGURATION
// ===========================
define('ALLOWED_IMAGE_TYPES', ['jpg', 'jpeg', 'png']);
define('MAX_IMAGE_SIZE', 5 * 1024 * 1024); // 5MB
define('UPLOAD_DIR_USERS', __DIR__ . '/../uploads/users/');
define('UPLOAD_DIR_COURSES', __DIR__ . '/../uploads/courses/');
define('UPLOAD_DIR_BANNERS', __DIR__ . '/../uploads/banners/');
define('UPLOAD_DIR_GALLERY', __DIR__ . '/../uploads/gallery/');
define('UPLOAD_DIR_COMPANIES', __DIR__ . '/../uploads/companies/');

// ===========================
// INITIALIZATION
// ===========================

/**
 * Initialize all upload directories
 */
function initializeUploadDirs() {
    $dirs = [
        UPLOAD_DIR_USERS,
        UPLOAD_DIR_COURSES,
        UPLOAD_DIR_BANNERS,
        UPLOAD_DIR_GALLERY,
        UPLOAD_DIR_COMPANIES
    ];
    
    foreach ($dirs as $dir) {
        if (!is_dir($dir)) {
            if (!mkdir($dir, 0755, true)) {
                return ['success' => false, 'error' => "Failed to create directory: $dir"];
            }
        }
        
        // Verify directory is writable
        if (!is_writable($dir)) {
            return ['success' => false, 'error' => "Directory not writable: $dir"];
        }
    }
    
    return ['success' => true];
}

// Initialize directories on include
initializeUploadDirs();

// ===========================
// FILE VALIDATION
// ===========================

/**
 * Generate unique filename with original extension
 */
function generateUniqueFilename($original_name) {
    $ext = strtolower(pathinfo($original_name, PATHINFO_EXTENSION));
    $timestamp = time();
    $random = bin2hex(random_bytes(8));
    return "{$timestamp}_{$random}.{$ext}";
}

/**
 * Validate uploaded image file
 */
function validateImageFile($file) {
    // Check if file was uploaded
    if (!isset($file) || $file['error'] === UPLOAD_ERR_NO_FILE) {
        return ['valid' => false, 'error' => 'No file uploaded'];
    }
    
    // Check for upload errors
    if ($file['error'] !== UPLOAD_ERR_OK) {
        $errors = [
            UPLOAD_ERR_INI_SIZE => 'File exceeds php.ini upload_max_filesize',
            UPLOAD_ERR_FORM_SIZE => 'File exceeds form MAX_FILE_SIZE',
            UPLOAD_ERR_PARTIAL => 'File was only partially uploaded',
            UPLOAD_ERR_NO_TMP_DIR => 'Missing temporary folder',
            UPLOAD_ERR_CANT_WRITE => 'Failed to write file to disk',
            UPLOAD_ERR_EXTENSION => 'File upload stopped by extension'
        ];
        $message = $errors[$file['error']] ?? 'Unknown upload error';
        return ['valid' => false, 'error' => $message];
    }
    
    // Check file size
    if ($file['size'] > MAX_IMAGE_SIZE) {
        $max_mb = MAX_IMAGE_SIZE / (1024 * 1024);
        return ['valid' => false, 'error' => "File size exceeds {$max_mb}MB limit"];
    }
    
    if ($file['size'] == 0) {
        return ['valid' => false, 'error' => 'File is empty'];
    }
    
    // Check file extension
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, ALLOWED_IMAGE_TYPES)) {
        $allowed = implode(', ', array_map('strtoupper', ALLOWED_IMAGE_TYPES));
        return ['valid' => false, 'error' => "Only $allowed files allowed"];
    }
    
    // Verify MIME type
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);
    
    $allowed_mimes = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png'
    ];
    
    if (!isset($allowed_mimes[$mime])) {
        return ['valid' => false, 'error' => 'Invalid image file or corrupted'];
    }
    
    return ['valid' => true];
}

// ===========================
// FILE UPLOAD
// ===========================

/**
 * Upload image to specified directory
 * 
 * @param array $file $_FILES['image']
 * @param string $directory Directory key (users, courses, banners, gallery, companies)
 * @return array ['success' => bool, 'path' => string or 'error' => string]
 */
function uploadImage($file, $directory = 'courses') {
    // Validate file
    $validation = validateImageFile($file);
    if (!$validation['valid']) {
        return ['success' => false, 'error' => $validation['error']];
    }
    
    // Get upload directory
    $upload_dir = getUploadDir($directory);
    if (!$upload_dir) {
        return ['success' => false, 'error' => 'Invalid upload directory'];
    }
    
    // Generate unique filename
    $filename = generateUniqueFilename($file['name']);
    $filepath = $upload_dir . $filename;
    
    // Move uploaded file
    if (!move_uploaded_file($file['tmp_name'], $filepath)) {
        return ['success' => false, 'error' => 'Failed to save file'];
    }
    
    // Set proper permissions
    chmod($filepath, 0644);
    
    // Return relative path for storage in database
    $relativePath = 'uploads/' . basename($upload_dir) . '/' . $filename;
    
    return [
        'success' => true,
        'path' => $relativePath,
        'filename' => $filename,
        'url' => BASE_URL . ltrim($relativePath, '/')
    ];
}

/**
 * Get upload directory path by key
 */
function getUploadDir($directory) {
    $dirs = [
        'users' => UPLOAD_DIR_USERS,
        'courses' => UPLOAD_DIR_COURSES,
        'banners' => UPLOAD_DIR_BANNERS,
        'gallery' => UPLOAD_DIR_GALLERY,
        'companies' => UPLOAD_DIR_COMPANIES
    ];
    
    return $dirs[$directory] ?? null;
}

/**
 * Get upload directory URL prefix by key
 */
function getUploadUrlPrefix($directory) {
    $prefixes = [
        'users' => 'uploads/users',
        'courses' => 'uploads/courses',
        'banners' => 'uploads/banners',
        'gallery' => 'uploads/gallery',
        'companies' => 'uploads/companies'
    ];
    
    return $prefixes[$directory] ?? null;
}

// ===========================
// FILE DELETION
// ===========================

/**
 * Delete image file
 * 
 * @param string $relativePath Relative path like 'uploads/courses/12345.jpg'
 * @return array ['success' => bool, 'error' => string (if error)]
 */
function deleteImage($relativePath) {
    if (empty($relativePath)) {
        return ['success' => false, 'error' => 'No file path provided'];
    }
    
    // Build absolute path
    $absolutePath = __DIR__ . '/../' . $relativePath;
    
    // Security: Ensure path is within uploads directory
    $realPath = realpath($absolutePath);
    $uploadsPath = realpath(__DIR__ . '/../uploads');
    
    if (!$realPath || strpos($realPath, $uploadsPath) !== 0) {
        return ['success' => false, 'error' => 'Invalid file path'];
    }
    
    // Delete file if exists
    if (file_exists($realPath)) {
        if (!unlink($realPath)) {
            return ['success' => false, 'error' => 'Failed to delete file'];
        }
    }
    
    return ['success' => true];
}

/**
 * Delete multiple images
 */
function deleteImages($paths) {
    $results = [];
    foreach ($paths as $path) {
        $results[] = deleteImage($path);
    }
    return $results;
}

// ===========================
// UTILITY FUNCTIONS
// ===========================

/**
 * Check if image exists
 */
function imageExists($relativePath) {
    if (empty($relativePath)) {
        return false;
    }
    
    $absolutePath = __DIR__ . '/../' . $relativePath;
    return file_exists($absolutePath);
}

/**
 * Get image file size
 */
function uploadGetImageSize($relativePath) {
    if (!imageExists($relativePath)) {
        return 0;
    }
    
    $absolutePath = __DIR__ . '/../' . $relativePath;
    return filesize($absolutePath);
}

/**
 * Get image dimensions
 */
function uploadGetImageDimensions($relativePath) {
    if (!imageExists($relativePath)) {
        return null;
    }
    
    $absolutePath = __DIR__ . '/../' . $relativePath;
    $imageSize = getimagesize($absolutePath);
    
    if ($imageSize === false) {
        return null;
    }
    
    return [
        'width' => $imageSize[0],
        'height' => $imageSize[1],
        'mime' => $imageSize['mime']
    ];
}

/**
 * Replace old image with new one
 */
function replaceImage($oldPath, $newFile, $directory) {
    // Delete old image if it exists
    if (!empty($oldPath)) {
        deleteImage($oldPath);
    }
    
    // Upload new image
    return uploadImage($newFile, $directory);
}

// ======== END OF includes\upload.php ========


?>
