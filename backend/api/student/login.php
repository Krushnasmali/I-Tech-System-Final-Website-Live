<?php
require_once __DIR__ . '/db.php';

/**
 * Student Login API
 * POST /api/student/login.php
 */





if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    error('Method not allowed', 405);
}

try {
    $rawInput = file_get_contents("php://input");
    error_log("Student Login - Attempt for: " . ($data['email'] ?? 'unknown'));
    
    $data = json_decode($rawInput, true);
    
    // Handle cases where data might be null (malformed JSON)
    if ($data === null) {
        error_log("Student Login - JSON Decode Error: " . json_last_error_msg());
        error('Invalid JSON format', 400);
    }
    
    // Validate required fields
    if (empty($data['email']) || empty($data['password'])) {
        error_log("Student Login - Missing fields - Email: " . ($data['email'] ?? 'empty') . ", Password: " . ($data['password'] ?? 'empty'));
        error('Email and password are required', 400);
    }
    
    $email = strtolower(trim($data['email']));
    $password = $data['password'];
    error_log("Student Login - Processing login for: " . $email);
    
    // Validate email format
    if (!isValidEmail($email)) {
        error_log("Student Login - Invalid email format: " . $email);
        error('Invalid email format', 400);
    }
    
    // Rate limiting
    if (!checkRateLimit('login_' . $email, 5, 300)) {
        error('Too many login attempts. Please try again later', 429);
    }
    
    // Find student user
    $stmt = $conn->prepare(
        "SELECT id, fullName, email, password, phone, city, state, postal_code, profile_photo, courseInterested, enrollmentStatus, role, created_at, last_login 
         FROM users 
         WHERE email = ? AND role = 'student'"
    );
    
    if (!$stmt) {
        error('Database error: ' . $conn->error, 500);
    }
    
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        error_log("Student Login - User not found: " . $email);
        error('Invalid email or password', 401);
    }
    
    $user = $result->fetch_assoc();
    $stmt->close();
    
    // Verify password
    if (!verifyPassword($password, $user['password'])) {
        error_log("Student Login - Password verification failed for: " . $email);
        error('Invalid email or password', 401);
    }
    
    error_log("Student Login - Password verified successfully");
    
    // Update last login
    $now = date('Y-m-d H:i:s');
    $update_stmt = $conn->prepare("UPDATE users SET last_login = ? WHERE id = ?");
    $update_stmt->bind_param('si', $now, $user['id']);
    $update_stmt->execute();
    $update_stmt->close();
    
    // Generate token
    $token = generateToken($user['id'], $user['email'], $user['role']);
    error_log("Student Login - Token generated for user ID: " . $user['id']);

    $enrolledCourses = getStudentEnrollments(intval($user['id']));
    
    // Return response
    $response = [
        'user_id' => intval($user['id']),
        'fullName' => $user['fullName'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'city' => $user['city'],
        'state' => $user['state'],
        'postal_code' => $user['postal_code'],
        'courseInterested' => $user['courseInterested'],
        'profile_photo_url' => buildImageUrl($user['profile_photo']),
        'enrollmentStatus' => $user['enrollmentStatus'],
        'enrolled_courses' => $enrolledCourses,
        'role' => $user['role'],
        'token' => $token,
        'last_login' => $user['last_login']
    ];
    
    error_log("Student Login - Response: " . json_encode($response));
    success('Login successful', $response);
    
} catch (Exception $e) {
    error_log("Student Login - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
