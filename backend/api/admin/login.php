<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Login API
 * POST /api/admin/login.php
 */




// Allow only POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    error('Method not allowed', 405);
}

$rawInput = file_get_contents("php://input");
error_log("Admin Login - Attempt for: " . ($data['email'] ?? 'unknown'));

$data = json_decode($rawInput, true);

// Handle cases where data might be null (malformed JSON)
if ($data === null) {
    error_log("Admin Login - JSON Decode Error: " . json_last_error_msg());
    error('Invalid JSON format', 400);
}

// Validate required fields
if (empty($data['email']) || empty($data['password'])) {
    error_log("Admin Login - Missing fields - Email: " . ($data['email'] ?? 'empty') . ", Password: " . ($data['password'] ?? 'empty'));
    error('Email and password are required', 400);
}

$email = strtolower(trim($data['email']));
$password = $data['password'];
error_log("Admin Login - Processing login for: " . $email);

// Validate email format
if (!isValidEmail($email)) {
    error_log("Admin Login - Invalid email format: " . $email);
    error('Invalid email format', 400);
}

// Rate limiting (max 5 attempts per 5 minutes)
if (!checkRateLimit('login_' . strtolower($email), 5, 300)) {
    error('Too many login attempts. Please try again later', 429);
}

try {
    // Find admin user
    $stmt = $conn->prepare("
        SELECT id, fullName, email, password, role, created_at, last_login 
        FROM users 
        WHERE email = ? AND role = 'admin'
    ");
    
    if (!$stmt) {
        error_log("Admin Login - Database error: " . $conn->error);
        error('Database error: ' . $conn->error, 500);
    }
    
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        error_log("Admin Login - User not found: " . $email);
        error('Invalid email or password', 401);
    }
    
    $user = $result->fetch_assoc();
    $stmt->close();
    
    // Verify password
    if (!verifyPassword($password, $user['password'])) {
        error_log("Admin Login - Password verification failed for: " . $email);
        error('Invalid email or password', 401);
    }
    
    error_log("Admin Login - Password verified successfully");
    
    // Update last login
    $now = date('Y-m-d H:i:s');
    $update_stmt = $conn->prepare("UPDATE users SET last_login = ? WHERE id = ?");
    $update_stmt->bind_param('si', $now, $user['id']);
    $update_stmt->execute();
    $update_stmt->close();
    
    // Generate token
    $token = generateToken($user['id'], $user['email'], $user['role']);
    error_log("Admin Login - Token generated for user ID: " . $user['id']);
    
    // Return response (without password)
    $response = [
        'user_id' => intval($user['id']),
        'fullName' => $user['fullName'],
        'email' => $user['email'],
        'role' => $user['role'],
        'token' => $token,
        'last_login' => $user['last_login']
    ];
    
    error_log("Admin Login - Response: " . json_encode($response));
    success('Login successful', $response);
    
} catch (Exception $e) {
    error_log("Admin Login - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>