<?php
require_once __DIR__ . '/db.php';

/**
 * Student Registration API
 * POST /api/student/register.php
 */






// Allow only POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    error('Method not allowed', 405);
}

try {
    $data = $_POST;
    
    // Validate required fields
    $required = ['fullName', 'email', 'password', 'phone', 'gender', 'address', 'city', 'state', 'postal_code'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            error_log("Student Register - Missing field: " . $field);
            error("$field is required", 400);
        }
    }
    
    $fullName = trim($data['fullName']);
    $email = strtolower(trim($data['email']));
    $password = $data['password'];
    $phone = trim(preg_replace('/[^0-9]/', '', $data['phone']));
    $gender = trim($data['gender']);
    $address = trim($data['address']);
    $city = trim($data['city']);
    $state = trim($data['state']);
    $postal_code = trim($data['postal_code']);
    $courseInterested = isset($data['courseInterested']) ? trim($data['courseInterested']) : null;
    $courseId = null;
    $courseData = null;
    $enrollmentStatus = 'not-enrolled';
    
    error_log("Student Register - Processed data: Name=$fullName, Email=$email, Phone=$phone");
    
    // Validate email format
    if (!isValidEmail($email)) {
        error_log("Student Register - Invalid email format: " . $email);
        error('Invalid email format', 400);
    }
    
    // Validate phone (10 digits)
    if (!isValidPhone($phone)) {
        error_log("Student Register - Invalid phone: " . $phone);
        error('Phone must be 10 digits', 400);
    }
    
    // Validate password strength
    if (!isValidPassword($password)) {
        error_log("Student Register - Password too weak");
        error('Password must be at least 8 characters with uppercase, lowercase, and numbers', 400);
    }
    
    // Check if email already exists
    $existing = fetchOne("SELECT id FROM users WHERE email = ?", [$email], 's');
    if ($existing) {
        error_log("Student Register - Email already exists: " . $email);
        error('Email already registered', 409);
    }

    if ($courseInterested !== null && $courseInterested !== '') {
        if (!ctype_digit((string)$courseInterested) || intval($courseInterested) <= 0) {
            error('Invalid course selection', 400);
        }

        $courseId = intval($courseInterested);
        $courseData = fetchOne(
            "SELECT id, title, fees FROM courses WHERE id = ?",
            [$courseId],
            'i'
        );

        if (!$courseData) {
            error('Selected course not found', 404);
        }

        $courseInterested = (string)$courseId;
        $enrollmentStatus = 'enrolled';
    }
    
    // Hash password
    $password_hash = hashPassword($password);
    error_log("Student Register - Password hashed successfully");
    
    // Handle profile photo upload
    $profile_photo = null;
    if (isset($_FILES['profile_photo']) && $_FILES['profile_photo']['error'] !== UPLOAD_ERR_NO_FILE) {
        error_log("Student Register - Uploading profile photo: " . $_FILES['profile_photo']['name']);
        $upload_result = uploadImage($_FILES['profile_photo'], 'users');
        if (!$upload_result['success']) {
            error_log("Student Register - Upload failed: " . $upload_result['error']);
            error($upload_result['error'], 400);
        }
        $profile_photo = $upload_result['path'];
        error_log("Student Register - Profile photo saved: " . $profile_photo);
    } else {
        error_log("Student Register - No profile photo provided");
    }
    
    $student_id = null;

    try {
        $conn->begin_transaction();

        // Insert student user
        $stmt = $conn->prepare(
            "INSERT INTO users (fullName, email, password, phone, gender, address, city, state, postal_code, profile_photo, courseInterested, role, enrollmentStatus, created_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'student', ?, NOW())"
        );

        if (!$stmt) {
            throw new Exception('Database error: ' . $conn->error);
        }

        $stmt->bind_param(
            'ssssssssssss',
            $fullName,
            $email,
            $password_hash,
            $phone,
            $gender,
            $address,
            $city,
            $state,
            $postal_code,
            $profile_photo,
            $courseInterested,
            $enrollmentStatus
        );

        if (!$stmt->execute()) {
            throw new Exception('Registration failed: ' . $stmt->error);
        }

        $student_id = $conn->insert_id;
        $stmt->close();
        error_log("Student Register - User created with ID: " . $student_id);

        if ($courseId !== null && $courseData) {
            $enrollStmt = $conn->prepare(
                "INSERT INTO enrollments (student_id, course_id, enrollment_status, admission_date, created_at) 
                 VALUES (?, ?, 'active', NOW(), NOW())"
            );

            if (!$enrollStmt) {
                throw new Exception('Enrollment creation failed: ' . $conn->error);
            }

            $enrollStmt->bind_param('ii', $student_id, $courseId);

            if (!$enrollStmt->execute()) {
                throw new Exception('Enrollment creation failed: ' . $enrollStmt->error);
            }

            $enrollStmt->close();

            $totalFees = floatval($courseData['fees'] ?? 0);
            if ($totalFees < 0) {
                $totalFees = 0;
            }

            $paidAmount = 0.0;
            $remainingAmount = $totalFees;
            $paymentStatus = 'pending';

            $remainingMeta = fetchOne("SHOW COLUMNS FROM payments LIKE 'remaining_amount'");
            $remainingExtra = strtolower($remainingMeta['Extra'] ?? '');
            $isGeneratedRemaining = strpos($remainingExtra, 'generated') !== false;

            if ($isGeneratedRemaining) {
                $paymentStmt = $conn->prepare(
                    "INSERT INTO payments (student_id, course_id, total_fees, paid_amount, payment_status, created_at) 
                     VALUES (?, ?, ?, ?, ?, NOW())"
                );

                if (!$paymentStmt) {
                    throw new Exception('Payment initialization failed: ' . $conn->error);
                }

                $paymentStmt->bind_param(
                    'iidds',
                    $student_id,
                    $courseId,
                    $totalFees,
                    $paidAmount,
                    $paymentStatus
                );
            } else {
                $paymentStmt = $conn->prepare(
                    "INSERT INTO payments (student_id, course_id, total_fees, paid_amount, remaining_amount, payment_status, created_at) 
                     VALUES (?, ?, ?, ?, ?, ?, NOW())"
                );

                if (!$paymentStmt) {
                    throw new Exception('Payment initialization failed: ' . $conn->error);
                }

                $paymentStmt->bind_param(
                    'iiddds',
                    $student_id,
                    $courseId,
                    $totalFees,
                    $paidAmount,
                    $remainingAmount,
                    $paymentStatus
                );
            }

            if (!$paymentStmt->execute()) {
                throw new Exception('Payment initialization failed: ' . $paymentStmt->error);
            }

            $paymentStmt->close();
            error_log("Student Register - Enrollment and payment initialized for course ID: " . $courseId);
        }

        $conn->commit();
    } catch (Exception $e) {
        $conn->rollback();
        error_log("Student Register - Transaction failed: " . $e->getMessage());
        throw $e;
    }
    
    // Generate token
    $token = generateToken($student_id, $email, 'student');
    error_log("Student Register - Token generated for user ID: " . $student_id);
    
    // Return response
    $response = [
        'student_id' => intval($student_id),
        'fullName' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'courseInterested' => $courseInterested,
        'enrollmentStatus' => $enrollmentStatus,
        'enrolled_course_title' => $courseData['title'] ?? null,
        'role' => 'student',
        'token' => $token,
        'profile_photo_url' => buildImageUrl($profile_photo)
    ];
    
    error_log("Student Register - Response: " . json_encode($response));
    success('Registration successful', $response);
    
} catch (Exception $e) {
    error_log("Student Register - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
