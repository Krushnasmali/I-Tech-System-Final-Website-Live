<?php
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

?>
