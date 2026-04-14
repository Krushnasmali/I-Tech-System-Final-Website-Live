<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Students Management API
 */





// Verify admin authentication
$admin = requireAdmin();

error_log("Students API - Request method: " . $_SERVER['REQUEST_METHOD']);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Get all students
    try {
        error_log("Students API - GET request");
        
        $filter = isset($_GET['filter']) ? trim($_GET['filter']) : (isset($_GET['status']) ? trim($_GET['status']) : 'all');
        $filter = strtolower($filter);
        if ($filter === 'not enrolled') {
            $filter = 'not-enrolled';
        }

        $search = isset($_GET['search']) ? trim($_GET['search']) : null;
        error_log("Students API - Filter: $filter, Search: $search");
        
        // Validate filter values
        $validFilters = ['all', 'enrolled', 'not-enrolled', 'pending'];
        if (!in_array($filter, $validFilters)) {
            error_log("Students API - Invalid filter: $filter");
            error('Invalid filter value', 400);
        }
        
                $query = "SELECT
                                        u.id,
                                        u.fullName,
                                        u.email,
                                        u.phone,
                                        u.courseInterested,
                                        u.enrollmentStatus,
                                        u.admission_date,
                                        u.created_at,
                                        COALESCE(enrolled.enrolled_course_ids, '') AS enrolled_course_ids
                                    FROM users u
                                    LEFT JOIN (
                                        SELECT
                                                e.student_id,
                                                GROUP_CONCAT(DISTINCT e.course_id ORDER BY e.course_id ASC) AS enrolled_course_ids
                                        FROM enrollments e
                                        WHERE e.enrollment_status IN ('active', 'completed')
                                        GROUP BY e.student_id
                                    ) enrolled ON enrolled.student_id = u.id
                                    WHERE u.role = 'student'";
        
        // Apply filter
        if ($filter === 'enrolled') {
            $query .= " AND u.enrollmentStatus = 'enrolled'";
        } elseif ($filter === 'not-enrolled') {
            $query .= " AND u.enrollmentStatus = 'not-enrolled'";
        } elseif ($filter === 'pending') {
            $query .= " AND u.enrollmentStatus = 'pending'";
        }
        
        // Apply search
        if ($search && strlen($search) >= 2) {
            $query .= " AND (u.fullName LIKE ? OR u.email LIKE ?)";
        }
        
        $query .= " ORDER BY u.created_at DESC LIMIT 1000";
        
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            error('Database query error: ' . $conn->error);
        }

        if ($search && strlen($search) >= 2) {
            $searchParam = '%' . $search . '%';
            $stmt->bind_param('ss', $searchParam, $searchParam);
        }
        
        $stmt->execute();
        $result = $stmt->get_result();
        $students = [];
        
        while ($row = $result->fetch_assoc()) {
            $students[] = mapFields($row, 'student');
        }
        
        error_log("Students API - Retrieved " . count($students) . " students");
        success('Students retrieved', $students);
        
    } catch (Exception $e) {
        error_log("Students API - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    } finally {
        if (isset($stmt)) $stmt->close();
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    // Update student fields
    try {
        error_log("Students API - PUT request");

        $rawInput = file_get_contents("php://input");
        $data = json_decode($rawInput, true);
        
        if (empty($data) || !isset($data['id'])) {
            error_log("Students API - Missing required fields");
            error('ID is required', 400);
        }
        
        $id = intval($data['id']);
        error_log("Students API - Updating student ID: $id");

        $student = fetchOne(
            "SELECT id, fullName, email, phone, courseInterested, enrollmentStatus, admission_date, created_at FROM users WHERE id = ? AND role = 'student'",
            [$id],
            'i'
        );

        if (!$student) {
            error_log("Students API - Student not found: $id");
            error('Student not found', 404);
        }

        $updates = [];
        $params = [];
        $types = '';

        $fullName = isset($data['fullName']) ? trim($data['fullName']) : (isset($data['name']) ? trim($data['name']) : null);
        if ($fullName !== null) {
            if ($fullName === '') {
                error('Name cannot be empty', 400);
            }
            $updates[] = "fullName = ?";
            $params[] = $fullName;
            $types .= 's';
        }

        if (isset($data['email'])) {
            $email = strtolower(trim($data['email']));
            if (!isValidEmail($email)) {
                error('Invalid email format', 400);
            }

            $existing = fetchOne(
                "SELECT id FROM users WHERE email = ? AND id != ?",
                [$email, $id],
                'si'
            );

            if ($existing) {
                error('Email already in use by another account', 409);
            }

            $updates[] = "email = ?";
            $params[] = $email;
            $types .= 's';
        }

        $phone = isset($data['phone']) ? trim($data['phone']) : (isset($data['contact']) ? trim($data['contact']) : null);
        if ($phone !== null) {
            $updates[] = "phone = ?";
            $params[] = $phone;
            $types .= 's';
        }

        if (array_key_exists('courseInterested', $data)) {
            $courseInterested = $data['courseInterested'];
            if (is_array($courseInterested)) {
                $courseInterested = implode(',', array_map('trim', $courseInterested));
            } else {
                $courseInterested = trim((string)$courseInterested);
            }

            $updates[] = "courseInterested = ?";
            $params[] = $courseInterested;
            $types .= 's';
        }

        if (isset($data['enrollmentStatus']) || isset($data['enrollment_status'])) {
            $statusRaw = isset($data['enrollmentStatus']) ? $data['enrollmentStatus'] : $data['enrollment_status'];
            $status = strtolower(trim((string)$statusRaw));
            if ($status === 'not enrolled') {
                $status = 'not-enrolled';
            }
        
            if (!in_array($status, ['enrolled', 'not-enrolled', 'pending'])) {
                error_log("Students API - Invalid status: $status");
                error('Invalid enrollment status', 400);
            }

            $updates[] = "enrollmentStatus = ?";
            $params[] = $status;
            $types .= 's';

            if ($status === 'enrolled' && empty($student['admission_date'])) {
                $updates[] = "admission_date = NOW()";
            }
        }

        if (count($updates) === 0) {
            error('No valid fields provided for update', 400);
        }

        $query = "UPDATE users SET " . implode(', ', $updates) . ", updated_at = NOW() WHERE id = ? AND role = 'student'";
        $params[] = $id;
        $types .= 'i';

        $stmt = $conn->prepare($query);
        if (!$stmt) {
            error('Database query error: ' . $conn->error);
        }

        $stmt->bind_param($types, ...$params);
        $stmt->execute();

        $updatedStudent = fetchOne(
            "SELECT id, fullName, email, phone, courseInterested, enrollmentStatus, admission_date, created_at FROM users WHERE id = ? AND role = 'student'",
            [$id],
            'i'
        );

        success('Student updated successfully', mapFields($updatedStudent, 'student'));
        
    } catch (Exception $e) {
        error_log("Students API - PUT Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    } finally {
        if (isset($stmt)) $stmt->close();
    }
}

else {
    error('Method not allowed', 405);
}

