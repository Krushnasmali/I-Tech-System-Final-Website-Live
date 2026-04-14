<?php
require_once __DIR__ . '/db.php';

/**
 * Student Contact API
 * POST /api/student/contact.php
 */




if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    error('Method not allowed', 405);
}

try {
    $data = getJsonInput();

    if (empty($data) && !empty($_POST)) {
        $data = $_POST;
    }

    $full_name = trim((string)($data['name'] ?? $data['full_name'] ?? ''));
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $phone = trim((string)($data['phone'] ?? ''));
    $subject = trim((string)($data['subject'] ?? ''));
    $message = trim((string)($data['message'] ?? ''));

    if ($full_name === '' || $email === '' || $subject === '' || $message === '') {
        error('Name, email, subject, and message are required', 400);
    }

    if (!isValidEmail($email)) {
        error('Invalid email format', 400);
    }

    if ($phone === '') {
        $phone = null;
    }

    $student_id = null;
    $currentUser = getCurrentUser();

    if ($currentUser && ($currentUser['role'] ?? '') === 'student') {
        $student_id = intval($currentUser['user_id'] ?? 0);
        if ($student_id <= 0) {
            $student_id = null;
        }
    }

    if ($student_id !== null) {
        $stmt = $conn->prepare(
            "INSERT INTO contact_messages (student_id, full_name, email, phone, subject, message, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, 'new', NOW(), NOW())"
        );

        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }

        $stmt->bind_param('isssss', $student_id, $full_name, $email, $phone, $subject, $message);
    } else {
        $stmt = $conn->prepare(
            "INSERT INTO contact_messages (full_name, email, phone, subject, message, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'new', NOW(), NOW())"
        );

        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }

        $stmt->bind_param('sssss', $full_name, $email, $phone, $subject, $message);
    }

    if (!$stmt->execute()) {
        error('Failed to submit contact message: ' . $stmt->error, 500);
    }

    $message_id = intval($conn->insert_id);
    $stmt->close();

    $created = fetchOne(
        "SELECT id, student_id, full_name, email, phone, subject, message, status, created_at
         FROM contact_messages
         WHERE id = ?",
        [$message_id],
        'i'
    );

    success('Message sent successfully', $created);
} catch (Exception $e) {
    error('Server error: ' . $e->getMessage(), 500);
}

?>