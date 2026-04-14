<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Payments Management API
 * GET - List payments
 * POST - Add payment record
 * PUT - Update payment
 * DELETE - Delete payment
 */





// Verify admin authentication
$admin = requireAdmin();

$remainingMeta = fetchOne("SHOW COLUMNS FROM payments LIKE 'remaining_amount'");
$remainingExtra = strtolower($remainingMeta['Extra'] ?? '');
$isGeneratedRemaining = strpos($remainingExtra, 'generated') !== false;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        error_log("Payments API - GET request");
        $payments = fetchAll(
            "SELECT p.*, u.fullName as student_name, u.email, c.title as course_title 
             FROM payments p 
             JOIN users u ON p.student_id = u.id 
             JOIN courses c ON p.course_id = c.id 
             ORDER BY p.created_at DESC"
        );
        
        error_log("Payments API - Retrieved " . count($payments) . " payments");
        success('Payments retrieved', $payments);
        
    } catch (Exception $e) {
        error_log("Payments API - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        $rawInput = file_get_contents("php://input");
        error_log("Payments API - POST Raw Input: " . $rawInput);
        
        $data = json_decode($rawInput, true);
        
        if ($data === null) {
            error_log("Payments API - JSON decode error: " . json_last_error_msg());
            error('Invalid JSON format', 400);
        }

        // Verify existing payment action
        if (isset($data['action']) && strtolower((string)$data['action']) === 'verify') {
            $payment_id = isset($data['id']) ? intval($data['id']) : 0;
            if ($payment_id <= 0) {
                error('Payment ID is required for verify action', 400);
            }

            $existingPayment = fetchOne("SELECT * FROM payments WHERE id = ?", [$payment_id], 'i');
            if (!$existingPayment) {
                error('Payment not found', 404);
            }

            $verifyStmt = $conn->prepare(
                "UPDATE payments 
                 SET paid_amount = total_fees, payment_status = 'completed', payment_date = NOW(), updated_at = NOW() 
                 WHERE id = ?"
            );

            if (!$verifyStmt) {
                error('Database error: ' . $conn->error, 500);
            }

            $verifyStmt->bind_param('i', $payment_id);

            if (!$verifyStmt->execute()) {
                error('Failed to verify payment: ' . $verifyStmt->error, 500);
            }

            $verifyStmt->close();

            $verifiedPayment = fetchOne(
                "SELECT p.*, u.fullName as student_name, u.email, c.title as course_title 
                 FROM payments p 
                 JOIN users u ON p.student_id = u.id 
                 JOIN courses c ON p.course_id = c.id 
                 WHERE p.id = ?",
                [$payment_id],
                'i'
            );

            success('Payment verified successfully', $verifiedPayment);
        }
        
        // Validate required fields
        $validation = validatePaymentData($data);
        if ($validation) {
            error_log("Payments API - Validation error: " . $validation);
            error($validation, 400);
        }
        
        $student_id = intval($data['student_id']);
        $course_id = intval($data['course_id']);
        $total_fees = floatval($data['total_fees']);
        $paid_amount = floatval($data['paid_amount']);
        
        error_log("Payments API - Creating payment - Student: $student_id, Course: $course_id, Total: $total_fees, Paid: $paid_amount");
        
        // Validate student and course exist
        if (!studentExists($student_id)) {
            error_log("Payments API - Student not found: " . $student_id);
            error('Student not found', 404);
        }
        
        if (!courseExists($course_id)) {
            error_log("Payments API - Course not found: " . $course_id);
            error('Course not found', 404);
        }
        
        // Calculate remaining
        $remaining = calculateRemaining($total_fees, $paid_amount);

        // Determine payment status
        if ($paid_amount <= 0) {
            $status = 'pending';
        } elseif ($remaining <= 0) {
            $status = 'completed';
        } else {
            $status = 'partial';
        }
        error_log("Payments API - Calculated status: $status, Remaining: $remaining");
        
        // Check if payment record already exists
        $existing = fetchOne(
            "SELECT id FROM payments WHERE student_id = ? AND course_id = ?",
            [$student_id, $course_id],
            'ii'
        );
        
        if ($existing) {
            error_log("Payments API - Payment record already exists: " . $existing['id']);
            error('Payment record already exists for this student-course combination', 409);
        }
        
        if ($isGeneratedRemaining) {
            $stmt = $conn->prepare(
                "INSERT INTO payments (student_id, course_id, total_fees, paid_amount, payment_status, created_at) 
                 VALUES (?, ?, ?, ?, ?, NOW())"
            );

            if (!$stmt) {
                error('Database error: ' . $conn->error, 500);
            }

            $stmt->bind_param('iidds', $student_id, $course_id, $total_fees, $paid_amount, $status);
        } else {
            $stmt = $conn->prepare(
                "INSERT INTO payments (student_id, course_id, total_fees, paid_amount, remaining_amount, payment_status, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, NOW())"
            );

            if (!$stmt) {
                error('Database error: ' . $conn->error, 500);
            }

            $stmt->bind_param('iiddds', $student_id, $course_id, $total_fees, $paid_amount, $remaining, $status);
        }
        
        if (!$stmt->execute()) {
            error('Failed to record payment: ' . $stmt->error, 500);
        }
        
        $payment_id = $conn->insert_id;
        $stmt->close();
        
        // Get payment details
        $payment = fetchOne(
            "SELECT p.*, u.fullName as student_name, c.title as course_title 
             FROM payments p 
             JOIN users u ON p.student_id = u.id 
             JOIN courses c ON p.course_id = c.id 
             WHERE p.id = ?",
            [$payment_id],
            'i'
        );
        
        success('Payment recorded successfully', $payment);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    try {
        $data = getJsonInput();
        
        if (empty($data['id'])) {
            error('Payment ID is required', 400);
        }
        
        $payment_id = intval($data['id']);
        
        // Verify payment exists
        $payment = fetchOne("SELECT * FROM payments WHERE id = ?", [$payment_id], 'i');
        
        if (!$payment) {
            error('Payment not found', 404);
        }
        
        // Update fields
        $total_fees = isset($data['total_fees']) ? floatval($data['total_fees']) : $payment['total_fees'];
        $paid_amount = isset($data['paid_amount']) ? floatval($data['paid_amount']) : $payment['paid_amount'];
        $transaction_id = isset($data['transaction_id']) ? $data['transaction_id'] : $payment['transaction_id'];
        $statusInput = null;

        if (isset($data['status'])) {
            $statusInput = strtolower(trim((string)$data['status']));
        } elseif (isset($data['payment_status'])) {
            $statusInput = strtolower(trim((string)$data['payment_status']));
        }

        if ($statusInput !== null) {
            if ($statusInput === 'success') {
                $statusInput = 'completed';
            }

            if ($statusInput === 'failed' || $statusInput === 'rejected') {
                $statusInput = 'pending';
            }

            if (!in_array($statusInput, ['pending', 'partial', 'completed'], true)) {
                error('Invalid payment status', 400);
            }

            if (!isset($data['paid_amount'])) {
                if ($statusInput === 'completed') {
                    $paid_amount = $total_fees;
                } elseif ($statusInput === 'pending') {
                    $paid_amount = 0;
                } elseif ($statusInput === 'partial') {
                    $paid_amount = $total_fees > 0 ? min(max(floatval($payment['paid_amount']), 0.01), $total_fees - 0.01) : 0;
                }
            }
        }
        
        // Calculate remaining
        $remaining = calculateRemaining($total_fees, $paid_amount);

        // Determine payment status
        if ($statusInput !== null) {
            $status = $statusInput;
        } elseif ($paid_amount <= 0) {
            $status = 'pending';
        } elseif ($remaining <= 0) {
            $status = 'completed';
        } else {
            $status = 'partial';
        }
        
        if ($isGeneratedRemaining) {
            $stmt = $conn->prepare(
                "UPDATE payments SET total_fees = ?, paid_amount = ?, payment_status = ?, transaction_id = ?, updated_at = NOW() 
                 WHERE id = ?"
            );

            if (!$stmt) {
                error('Database error: ' . $conn->error, 500);
            }

            $stmt->bind_param('ddssi', $total_fees, $paid_amount, $status, $transaction_id, $payment_id);
        } else {
            $stmt = $conn->prepare(
                "UPDATE payments SET total_fees = ?, paid_amount = ?, remaining_amount = ?, payment_status = ?, transaction_id = ?, updated_at = NOW() 
                 WHERE id = ?"
            );

            if (!$stmt) {
                error('Database error: ' . $conn->error, 500);
            }

            $stmt->bind_param('dddssi', $total_fees, $paid_amount, $remaining, $status, $transaction_id, $payment_id);
        }
        
        if (!$stmt->execute()) {
            error('Failed to update payment: ' . $stmt->error, 500);
        }
        
        $stmt->close();
        
        // Get updated payment
        $updated = fetchOne(
            "SELECT p.*, u.fullName as student_name, c.title as course_title 
             FROM payments p 
             JOIN users u ON p.student_id = u.id 
             JOIN courses c ON p.course_id = c.id 
             WHERE p.id = ?",
            [$payment_id],
            'i'
        );
        
        success('Payment updated successfully', $updated);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    try {
        if (!isset($_GET['id'])) {
            error('Payment ID is required', 400);
        }
        
        $payment_id = intval($_GET['id']);
        
        // Verify payment exists
        $payment = fetchOne("SELECT * FROM payments WHERE id = ?", [$payment_id], 'i');
        
        if (!$payment) {
            error('Payment not found', 404);
        }
        
        // Delete payment
        $stmt = $conn->prepare("DELETE FROM payments WHERE id = ?");
        
        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('i', $payment_id);
        
        if (!$stmt->execute()) {
            error('Failed to delete payment: ' . $stmt->error, 500);
        }
        
        $stmt->close();
        
        success('Payment deleted successfully', ['id' => $payment_id]);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
} else {
    error('Method not allowed', 405);
}

?>
