<?php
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

?>
