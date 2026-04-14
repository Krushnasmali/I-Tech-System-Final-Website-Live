<?php
require_once __DIR__ . '/db.php';

/**
 * Student Course Enrollment API
 * POST /api/student/enroll.php
 */





// Verify student authentication
$user = requireStudent();

if (($user['role'] ?? '') !== 'student') {
    error('Student access required', 403);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    error('Method not allowed', 405);
}

try {
    $data = getJsonInput();
    if (empty($data) && !empty($_POST)) {
        $data = $_POST;
    }

    if (!isset($data['course_id']) || trim((string)$data['course_id']) === '') {
        error('course_id is required', 400);
    }

    $student_id = intval($user['user_id']);
    $course_id = intval($data['course_id']);

    if ($course_id <= 0) {
        error('Invalid course ID', 400);
    }

    if (!studentExists($student_id)) {
        error('Student not found', 404);
    }

    $course = fetchOne(
        "SELECT id, title, fees FROM courses WHERE id = ?",
        [$course_id],
        'i'
    );

    if (!$course) {
        error('Course not found', 404);
    }

    $existingEnrollment = fetchOne(
        "SELECT id, enrollment_status FROM enrollments WHERE student_id = ? AND course_id = ?",
        [$student_id, $course_id],
        'ii'
    );

    if ($existingEnrollment) {
        $existingStatus = strtolower(trim((string)$existingEnrollment['enrollment_status']));
        if ($existingStatus === 'active' || $existingStatus === 'completed') {
            error('You are already enrolled in this course', 409);
        }

        if ($existingStatus === 'pending') {
            error('Your enrollment request is already pending admin approval', 409);
        }
    }

    $enrollment_id = null;

    $conn->begin_transaction();

    if ($existingEnrollment) {
        $updateEnrollmentStmt = $conn->prepare(
            "UPDATE enrollments
             SET enrollment_status = 'pending',
                 admission_date = NULL,
                 completion_date = NULL,
                 updated_at = NOW()
             WHERE id = ?"
        );

        if (!$updateEnrollmentStmt) {
            throw new Exception('Enrollment update failed: ' . $conn->error);
        }

        $existingEnrollmentId = intval($existingEnrollment['id']);
        $updateEnrollmentStmt->bind_param('i', $existingEnrollmentId);

        if (!$updateEnrollmentStmt->execute()) {
            throw new Exception('Enrollment update failed: ' . $updateEnrollmentStmt->error);
        }

        $updateEnrollmentStmt->close();
        $enrollment_id = $existingEnrollmentId;
    } else {
        $insertEnrollmentStmt = $conn->prepare(
            "INSERT INTO enrollments (student_id, course_id, enrollment_status, admission_date, created_at)
             VALUES (?, ?, 'pending', NULL, NOW())"
        );

        if (!$insertEnrollmentStmt) {
            throw new Exception('Enrollment creation failed: ' . $conn->error);
        }

        $insertEnrollmentStmt->bind_param('ii', $student_id, $course_id);

        if (!$insertEnrollmentStmt->execute()) {
            throw new Exception('Enrollment creation failed: ' . $insertEnrollmentStmt->error);
        }

        $enrollment_id = intval($conn->insert_id);
        $insertEnrollmentStmt->close();
    }

    $syncedState = syncStudentEnrollmentState($student_id);

    $conn->commit();

    $enrollment = fetchOne(
        "SELECT e.*, c.title AS course_title, c.fees
         FROM enrollments e
         JOIN courses c ON e.course_id = c.id
         WHERE e.id = ?",
        [$enrollment_id],
        'i'
    );

    $response = [
        'student_id' => $student_id,
        'course_id' => $course_id,
        'course_title' => $course['title'],
        'courseInterested' => $syncedState['courseInterested'] ?? '',
        'enrollment' => $enrollment,
        'enrollmentStatus' => $syncedState['enrollmentStatus'] ?? 'pending'
    ];

    success('Enrollment request submitted successfully', $response);
} catch (Exception $e) {
    if ($conn) {
        try {
            $conn->rollback();
        } catch (Exception $rollbackError) {
            error_log("Student Enroll - Rollback exception: " . $rollbackError->getMessage());
        }
    }

    error_log("Student Enroll - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
