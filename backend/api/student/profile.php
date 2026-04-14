<?php
require_once __DIR__ . '/db.php';

/**
 * Student Profile API
 * GET /api/student/profile.php?id=USER_ID
 * PUT /api/student/profile.php
 * POST /api/student/profile.php
 */






// Verify student authentication
$user = requireStudent();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // GET student profile
    try {
        $student_id = isset($_GET['id']) ? intval($_GET['id']) : intval($user['user_id']);
        error_log("Student Profile - GET request for student ID: " . $student_id);
        
        // If requesting another student's profile, deny (except admin can view any)
        if (intval($student_id) !== intval($user['user_id']) && $user['role'] !== 'admin') {
            error_log("Student Profile - Access denied for user " . $user['user_id'] . " requesting " . $student_id);
            error('Access denied', 403);
        }
        
        if (!studentExists($student_id)) {
            error_log("Student Profile - Student not found: " . $student_id);
            error('Student not found', 404);
        }
        
        // Get student details
        $student = getStudentDetails($student_id);
        $student = mapFields($student);
        
        // Get payment summary
        $payments = fetchAll(
            "SELECT p.*, c.title as course_title 
             FROM payments p 
             JOIN courses c ON p.course_id = c.id 
             WHERE p.student_id = ? 
             ORDER BY p.created_at DESC",
            [$student_id],
            'i'
        );
        
        $payment_summary = [
            'total_courses' => count($student['enrolled_courses']),
            'total_fees' => 0,
            'total_paid' => 0,
            'remaining_amount' => 0,
            'payment_records' => $payments
        ];
        
        // Calculate totals
        foreach ($payments as $payment) {
            $payment_summary['total_fees'] += floatval($payment['total_fees']);
            $payment_summary['total_paid'] += floatval($payment['paid_amount']);
            $payment_summary['remaining_amount'] += floatval($payment['remaining_amount']);
        }
        
        $student['payment_summary'] = $payment_summary;
        
        error_log("Student Profile - Response: " . json_encode($student));
        success('Profile retrieved', $student);
        
    } catch (Exception $e) {
        error_log("Student Profile - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'PUT' || $_SERVER['REQUEST_METHOD'] === 'POST') {
    // UPDATE student profile - support both JSON and FormData
    try {
        $requestMethod = $_SERVER['REQUEST_METHOD'];
        error_log("Student Profile - {$requestMethod} request for student ID: " . $user['user_id']);
        
        // Handle both JSON and FormData input
        $rawInput = file_get_contents("php://input");
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        
        if (strpos($contentType, 'application/json') !== false) {
            // JSON input
            error_log("Student Profile - {$requestMethod} JSON input: " . $rawInput);
            $data = json_decode($rawInput, true);
            if ($data === null) {
                error_log("Student Profile - JSON decode error: " . json_last_error_msg());
                error('Invalid JSON format', 400);
            }
        } else {
            // FormData input
            $data = $_POST;
        }
        
        $student_id = $user['user_id'];
        
        // Allowed fields for update
        $updateableFields = ['fullName', 'phone', 'gender', 'address', 'city', 'state', 'postal_code', 'courseInterested'];
        $updates = [];
        $types = '';
        $params = [];
        
        // Process each field
        foreach ($updateableFields as $field) {
            if (isset($data[$field]) && $data[$field] !== '') {
                $updates[] = "$field = ?";
                $types .= "s";
                $params[] = trim($data[$field]);
                error_log("Student Profile - Field to update: $field = " . $data[$field]);
            }
        }
        
        // Handle password update if provided
        if (isset($data['password']) && $data['password'] !== '') {
            if (!isValidPassword($data['password'])) {
                error_log("Student Profile - Password too weak");
                error('Password must be at least 8 characters with uppercase, lowercase, and numbers', 400);
            }
            $updates[] = "password = ?";
            $types .= "s";
            $params[] = hashPassword($data['password']);
            error_log("Student Profile - Password to be updated");
        }
        
        // Handle profile photo upload if provided
        if (isset($_FILES['profile_photo']) && $_FILES['profile_photo']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Student Profile - Uploading profile photo: " . $_FILES['profile_photo']['name']);
            $upload_result = uploadImage($_FILES['profile_photo'], 'users');
            if (!$upload_result['success']) {
                error_log("Student Profile - Upload failed: " . $upload_result['error']);
                error($upload_result['error'], 400);
            }
            $updates[] = "profile_photo = ?";
            $types .= "s";
            $params[] = $upload_result['path'];
            error_log("Student Profile - Profile photo saved: " . $upload_result['path']);
        }
        
        // If no updates provided
        if (empty($updates)) {
            error_log("Student Profile - No update fields provided");
            error('At least one field is required to update profile', 400);
        }
        
        $query = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = ? AND role = 'student'";
        $types .= 'i';
        $params[] = $student_id;
        
        error_log("Student Profile - Update query: " . $query);
        
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            error_log("Student Profile - Database error: " . $conn->error);
            error('Database query error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param($types, ...$params);
        if (!$stmt->execute()) {
            error_log("Student Profile - Execute error: " . $stmt->error);
            error('Update failed: ' . $stmt->error, 500);
        }
        
        $affected = $stmt->affected_rows;
        $stmt->close();
        
        error_log("Student Profile - Update successful, affected rows: " . $affected);
        
        // Return updated profile
        $updated_student = getStudentDetails($student_id);
        $updated_student = mapFields($updated_student);
        
        success('Profile updated successfully', $updated_student);
        
    } catch (Exception $e) {
        error_log("Student Profile - Update Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}
else {
    error_log("Student Profile - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}
