<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Profile API
 */






// Verify admin authentication
$user = requireAdmin();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // GET admin profile
    try {
        error_log("Admin Profile - GET request for admin ID: " . $user['user_id']);
        
        // Fetch admin profile
        $stmt = $conn->prepare("SELECT id, fullName, email, role, created_at, last_login FROM users WHERE id = ? AND role = 'admin'");
        if (!$stmt) {
            error_log("Admin Profile - Database error: " . $conn->error);
            error('Database query error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('i', $user['user_id']);
        $stmt->execute();
        $result = $stmt->get_result();
        $admin = $result->fetch_assoc();
        $stmt->close();
        
        if (!$admin) {
            error_log("Admin Profile - Admin profile not found for ID: " . $user['user_id']);
            error('Admin profile not found', 404);
        }
        success('Admin profile retrieved', $admin);
        
    } catch (Exception $e) {
        error_log("Admin Profile - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    // UPDATE admin profile - support both JSON and FormData
    try {
        error_log("Admin Profile - PUT request for admin ID: " . $user['user_id']);
        
        // Handle both JSON and FormData input
        $rawInput = file_get_contents("php://input");
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        
        if (strpos($contentType, 'application/json') !== false) {
            // JSON input
            error_log("Admin Profile - PUT JSON input: " . $rawInput);
            $data = json_decode($rawInput, true);
            if ($data === null) {
                error_log("Admin Profile - JSON decode error: " . json_last_error_msg());
                error('Invalid JSON format', 400);
            }
        } else {
            // FormData input
            $data = $_POST;
        }
        
        $id = $user['user_id'];
        $email = isset($data['email']) ? trim($data['email']) : null;
        $password = isset($data['password']) ? trim($data['password']) : null;
        
        error_log("Admin Profile - Data received - Email: $email, Password: " . ($password ? '***' : 'empty'));
        
        if (!$email && !$password) {
            error_log("Admin Profile - No update fields provided");
            error('Email or password is required to update profile', 400);
        }
        
        $updates = [];
        $types = '';
        $params = [];
        
        if ($email) {
            if (!isValidEmail($email)) {
                error_log("Admin Profile - Invalid email format: " . $email);
                error('Invalid email format', 400);
            }
            $updates[] = "email = ?";
            $types .= "s";
            $params[] = $email;
            error_log("Admin Profile - Email to be updated: " . $email);
        }
        
        if ($password) {
            if (strlen($password) < 8) {
                error_log("Admin Profile - Password too short");
                error('Password should be at least 8 characters', 400);
            }
            $updates[] = "password = ?";
            $types .= "s";
            $params[] = hashPassword($password);
            error_log("Admin Profile - Password to be updated");
        }
        
        $query = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = ? AND role = 'admin'";
        $types .= 'i';
        $params[] = $id;
        
        error_log("Admin Profile - Update query: " . $query);
        
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            error_log("Admin Profile - Database error: " . $conn->error);
            error('Database query error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param($types, ...$params);
        if (!$stmt->execute()) {
            error_log("Admin Profile - Execute error: " . $stmt->error);
            error('Update failed: ' . $stmt->error, 500);
        }
        
        $affected = $stmt->affected_rows;
        $stmt->close();
        
        error_log("Admin Profile - Update successful, affected rows: " . $affected);
        success('Admin profile updated successfully', ['affected_rows' => $affected]);
        
    } catch (Exception $e) {
        error_log("Admin Profile - PUT Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}
else {
    error_log("Admin Profile - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}
