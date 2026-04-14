<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Enrollments Management API
 * GET - List all enrollments
 * POST - Assign course to student
 * PUT - Approve/update enrollment
 * DELETE - Reject/remove enrollment
 */





$admin = requireAdmin();

$remainingMeta = fetchOne("SHOW COLUMNS FROM payments LIKE 'remaining_amount'");
$remainingExtra = strtolower($remainingMeta['Extra'] ?? '');
$isGeneratedRemaining = strpos($remainingExtra, 'generated') !== false;

function normalizeEnrollmentStatusValue($status, $default = 'active') {
    $value = strtolower(trim((string)$status));

    if ($value === '') {
        return $default;
    }

    if (in_array($value, ['active', 'completed', 'dropped', 'pending'], true)) {
        return $value;
    }

    return null;
}

function getEnrollmentCourse($course_id) {
    return fetchOne(
        "SELECT id, title, fees FROM courses WHERE id = ?",
        [$course_id],
        'i'
    );
}

function getEnrollmentPayment($student_id, $course_id) {
    return fetchOne(
        "SELECT * FROM payments WHERE student_id = ? AND course_id = ?",
        [$student_id, $course_id],
        'ii'
    );
}

function buildEnrollmentResponse($enrollment_id) {
    return fetchOne(
        "SELECT e.*,
                u.fullName AS student_name,
                u.email,
                c.title AS course_title,
                c.fees AS default_fees,
                COALESCE(p.total_fees, c.fees, 0) AS total_fees,
                COALESCE(p.paid_amount, 0) AS paid_amount,
                COALESCE(p.remaining_amount, COALESCE(p.total_fees, c.fees, 0) - COALESCE(p.paid_amount, 0)) AS remaining_amount,
                p.payment_status
         FROM enrollments e
         JOIN users u ON e.student_id = u.id
         JOIN courses c ON e.course_id = c.id
         LEFT JOIN payments p ON p.student_id = e.student_id AND p.course_id = e.course_id
         WHERE e.id = ?",
        [$enrollment_id],
        'i'
    );
}

function getPaymentBreakdown($total_fees, $paid_amount) {
    $total_fees = floatval($total_fees);
    $paid_amount = floatval($paid_amount);
    $remaining_amount = max(0, $total_fees - $paid_amount);
    
    if ($paid_amount <= 0 && $total_fees > 0) {
        $payment_status = 'pending';
    } elseif ($remaining_amount <= 0) {
        $payment_status = 'completed';
    } else {
        $payment_status = 'partial';
    }

    return [
        'total_fees' => $total_fees,
        'paid_amount' => $paid_amount,
        'remaining_amount' => $remaining_amount,
        'payment_status' => $payment_status
    ];
}

function upsertEnrollmentPaymentRecord($student_id, $course_id, $total_fees, $isGeneratedRemaining) {
    global $conn;

    $existingPayment = getEnrollmentPayment($student_id, $course_id);
    $breakdown = getPaymentBreakdown($total_fees, $existingPayment['paid_amount'] ?? 0);

    if ($existingPayment) {
        $payment_id = intval($existingPayment['id']);

        if ($isGeneratedRemaining) {
            $stmt = $conn->prepare(
                "UPDATE payments
                 SET total_fees = ?,
                     paid_amount = ?,
                     payment_status = ?,
                     updated_at = NOW()
                 WHERE id = ?"
            );

            if (!$stmt) {
                throw new Exception('Failed to prepare payment update: ' . $conn->error);
            }

            $stmt->bind_param(
                'ddsi',
                $breakdown['total_fees'],
                $breakdown['paid_amount'],
                $breakdown['payment_status'],
                $payment_id
            );
        } else {
            $stmt = $conn->prepare(
                "UPDATE payments
                 SET total_fees = ?,
                     paid_amount = ?,
                     remaining_amount = ?,
                     payment_status = ?,
                     updated_at = NOW()
                 WHERE id = ?"
            );

            if (!$stmt) {
                throw new Exception('Failed to prepare payment update: ' . $conn->error);
            }

            $stmt->bind_param(
                'dddsi',
                $breakdown['total_fees'],
                $breakdown['paid_amount'],
                $breakdown['remaining_amount'],
                $breakdown['payment_status'],
                $payment_id
            );
        }

        if (!$stmt->execute()) {
            throw new Exception('Failed to update payment: ' . $stmt->error);
        }

        $stmt->close();
        return $payment_id;
    }

    if ($isGeneratedRemaining) {
        $stmt = $conn->prepare(
            "INSERT INTO payments (student_id, course_id, total_fees, paid_amount, payment_status, created_at)
             VALUES (?, ?, ?, ?, ?, NOW())"
        );

        if (!$stmt) {
            throw new Exception('Failed to prepare payment insert: ' . $conn->error);
        }

        $stmt->bind_param(
            'iidds',
            $student_id,
            $course_id,
            $breakdown['total_fees'],
            $breakdown['paid_amount'],
            $breakdown['payment_status']
        );
    } else {
        $stmt = $conn->prepare(
            "INSERT INTO payments (student_id, course_id, total_fees, paid_amount, remaining_amount, payment_status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW())"
        );

        if (!$stmt) {
            throw new Exception('Failed to prepare payment insert: ' . $conn->error);
        }

        $stmt->bind_param(
            'iiddds',
            $student_id,
            $course_id,
            $breakdown['total_fees'],
            $breakdown['paid_amount'],
            $breakdown['remaining_amount'],
            $breakdown['payment_status']
        );
    }

    if (!$stmt->execute()) {
        throw new Exception('Failed to create payment: ' . $stmt->error);
    }

    $payment_id = intval($conn->insert_id);
    $stmt->close();

    return $payment_id;
}

function deleteEnrollmentPaymentIfUnused($student_id, $course_id) {
    global $conn;

    $payment = getEnrollmentPayment($student_id, $course_id);
    if (!$payment) {
        return;
    }

    if (floatval($payment['paid_amount'] ?? 0) > 0) {
        return;
    }

    $stmt = $conn->prepare("DELETE FROM payments WHERE id = ?");
    if (!$stmt) {
        throw new Exception('Failed to prepare payment delete: ' . $conn->error);
    }

    $payment_id = intval($payment['id']);
    $stmt->bind_param('i', $payment_id);

    if (!$stmt->execute()) {
        throw new Exception('Failed to delete payment: ' . $stmt->error);
    }

    $stmt->close();
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $enrollments = getAllEnrollments();
        success('Enrollments retrieved', $enrollments);
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        $data = getJsonInput();

        if (empty($data['student_id']) || empty($data['course_id'])) {
            error('Student ID and Course ID are required', 400);
        }

        $student_id = intval($data['student_id']);
        $course_id = intval($data['course_id']);
        $targetStatus = normalizeEnrollmentStatusValue($data['enrollment_status'] ?? 'active', 'active');

        if (!$targetStatus) {
            error('Invalid enrollment status', 400);
        }

        if (!studentExists($student_id)) {
            error('Student not found', 404);
        }

        $course = getEnrollmentCourse($course_id);
        if (!$course) {
            error('Course not found', 404);
        }

        $totalFees = isset($data['total_fees']) ? floatval($data['total_fees']) : floatval($course['fees'] ?? 0);
        if ($totalFees < 0) {
            error('Total fees cannot be negative', 400);
        }

        $existingEnrollment = fetchOne(
            "SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?",
            [$student_id, $course_id],
            'ii'
        );

        if ($existingEnrollment) {
            $existingStatus = strtolower(trim((string)$existingEnrollment['enrollment_status']));
            if (in_array($existingStatus, ['active', 'completed'], true) && in_array($targetStatus, ['active', 'completed'], true)) {
                error('Student is already assigned to this course', 409);
            }
        }

        $conn->begin_transaction();

        if ($existingEnrollment) {
            $enrollment_id = intval($existingEnrollment['id']);
            $admissionSql = in_array($targetStatus, ['active', 'completed'], true)
                ? "CASE WHEN admission_date IS NULL THEN NOW() ELSE admission_date END"
                : "NULL";
            $completionSql = $targetStatus === 'completed'
                ? "CASE WHEN completion_date IS NULL THEN NOW() ELSE completion_date END"
                : "NULL";

            $stmt = $conn->prepare(
                "UPDATE enrollments
                 SET enrollment_status = ?,
                     admission_date = {$admissionSql},
                     completion_date = {$completionSql},
                     updated_at = NOW()
                 WHERE id = ?"
            );

            if (!$stmt) {
                throw new Exception('Failed to update enrollment: ' . $conn->error);
            }

            $stmt->bind_param('si', $targetStatus, $enrollment_id);

            if (!$stmt->execute()) {
                throw new Exception('Failed to update enrollment: ' . $stmt->error);
            }

            $stmt->close();
        } else {
            $admissionDate = in_array($targetStatus, ['active', 'completed'], true) ? date('Y-m-d H:i:s') : null;
            $completionDate = $targetStatus === 'completed' ? date('Y-m-d H:i:s') : null;

            $stmt = $conn->prepare(
                "INSERT INTO enrollments (student_id, course_id, enrollment_status, admission_date, completion_date, created_at)
                 VALUES (?, ?, ?, ?, ?, NOW())"
            );

            if (!$stmt) {
                throw new Exception('Failed to create enrollment: ' . $conn->error);
            }

            $stmt->bind_param('iisss', $student_id, $course_id, $targetStatus, $admissionDate, $completionDate);

            if (!$stmt->execute()) {
                throw new Exception('Failed to create enrollment: ' . $stmt->error);
            }

            $enrollment_id = intval($conn->insert_id);
            $stmt->close();
        }

        if (in_array($targetStatus, ['active', 'completed'], true)) {
            upsertEnrollmentPaymentRecord($student_id, $course_id, $totalFees, $isGeneratedRemaining);
        }

        syncStudentEnrollmentState($student_id);
        $conn->commit();

        $enrollment = buildEnrollmentResponse($enrollment_id);
        success('Enrollment saved successfully', $enrollment);
    } catch (Exception $e) {
        try {
            $conn->rollback();
        } catch (Exception $rollbackError) {
            error_log("Enrollments API - Rollback error: " . $rollbackError->getMessage());
        }

        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    try {
        $data = getJsonInput();

        if (empty($data['id'])) {
            error('Enrollment ID is required', 400);
        }

        $enrollment_id = intval($data['id']);
        $targetStatus = normalizeEnrollmentStatusValue($data['enrollment_status'] ?? $data['status'] ?? '', '');

        if (!$targetStatus) {
            error('Invalid enrollment status', 400);
        }

        $enrollment = fetchOne("SELECT * FROM enrollments WHERE id = ?", [$enrollment_id], 'i');
        if (!$enrollment) {
            error('Enrollment not found', 404);
        }

        $course = getEnrollmentCourse($enrollment['course_id']);
        if (!$course) {
            error('Course not found', 404);
        }

        $existingPayment = getEnrollmentPayment($enrollment['student_id'], $enrollment['course_id']);
        $defaultTotal = $existingPayment ? floatval($existingPayment['total_fees'] ?? 0) : floatval($course['fees'] ?? 0);
        $totalFees = isset($data['total_fees']) ? floatval($data['total_fees']) : $defaultTotal;

        if ($totalFees < 0) {
            error('Total fees cannot be negative', 400);
        }

        $conn->begin_transaction();

        $admissionSql = in_array($targetStatus, ['active', 'completed'], true)
            ? "CASE WHEN admission_date IS NULL THEN NOW() ELSE admission_date END"
            : "NULL";
        $completionSql = $targetStatus === 'completed'
            ? "CASE WHEN completion_date IS NULL THEN NOW() ELSE completion_date END"
            : "NULL";

        $stmt = $conn->prepare(
            "UPDATE enrollments
             SET enrollment_status = ?,
                 admission_date = {$admissionSql},
                 completion_date = {$completionSql},
                 updated_at = NOW()
             WHERE id = ?"
        );

        if (!$stmt) {
            throw new Exception('Failed to update enrollment: ' . $conn->error);
        }

        $stmt->bind_param('si', $targetStatus, $enrollment_id);

        if (!$stmt->execute()) {
            throw new Exception('Failed to update enrollment: ' . $stmt->error);
        }

        $stmt->close();

        if (in_array($targetStatus, ['active', 'completed'], true)) {
            upsertEnrollmentPaymentRecord(
                intval($enrollment['student_id']),
                intval($enrollment['course_id']),
                $totalFees,
                $isGeneratedRemaining
            );
        } elseif ($targetStatus === 'dropped') {
            deleteEnrollmentPaymentIfUnused(intval($enrollment['student_id']), intval($enrollment['course_id']));
        }

        syncStudentEnrollmentState(intval($enrollment['student_id']));
        $conn->commit();

        $updated = buildEnrollmentResponse($enrollment_id);
        success('Enrollment updated successfully', $updated);
    } catch (Exception $e) {
        try {
            $conn->rollback();
        } catch (Exception $rollbackError) {
            error_log("Enrollments API - Rollback error: " . $rollbackError->getMessage());
        }

        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    try {
        if (!isset($_GET['id'])) {
            error('Enrollment ID is required', 400);
        }

        $enrollment_id = intval($_GET['id']);
        $enrollment = fetchOne("SELECT * FROM enrollments WHERE id = ?", [$enrollment_id], 'i');

        if (!$enrollment) {
            error('Enrollment not found', 404);
        }

        $student_id = intval($enrollment['student_id']);
        $course_id = intval($enrollment['course_id']);

        $conn->begin_transaction();

        deleteEnrollmentPaymentIfUnused($student_id, $course_id);

        $stmt = $conn->prepare("DELETE FROM enrollments WHERE id = ?");
        if (!$stmt) {
            throw new Exception('Failed to delete enrollment: ' . $conn->error);
        }

        $stmt->bind_param('i', $enrollment_id);

        if (!$stmt->execute()) {
            throw new Exception('Failed to delete enrollment: ' . $stmt->error);
        }

        $stmt->close();

        syncStudentEnrollmentState($student_id);
        $conn->commit();

        success('Enrollment deleted successfully', ['id' => $enrollment_id]);
    } catch (Exception $e) {
        try {
            $conn->rollback();
        } catch (Exception $rollbackError) {
            error_log("Enrollments API - Rollback error: " . $rollbackError->getMessage());
        }

        error('Server error: ' . $e->getMessage(), 500);
    }
}

else {
    error('Method not allowed', 405);
}

?>
