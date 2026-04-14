<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Course Logos Management API
 * DELETE ?id=X - Delete course logo
 */






// Verify admin authentication
requireAdmin();

$requestMethod = $_SERVER['REQUEST_METHOD'];
if ($requestMethod === 'POST' && isset($_POST['_method'])) {
    $overrideMethod = strtoupper(trim($_POST['_method']));
    if (in_array($overrideMethod, ['PUT', 'DELETE'])) {
        $requestMethod = $overrideMethod;
    }
}

// ===========================
// DELETE - Delete course logo
// ===========================
if ($requestMethod === 'DELETE') {
    try {
        error_log("Course Logos - DELETE request");
        
        $rawInput = file_get_contents("php://input");
        $deletePayload = json_decode($rawInput, true);
        
        $logo_id = isset($_GET['id']) ? intval($_GET['id']) : intval($deletePayload['id'] ?? 0);

        if ($logo_id <= 0) {
            error_log("Course Logos - Logo ID is required");
            error('Logo ID is required', 400);
        }

        error_log("Course Logos - Deleting logo ID: $logo_id");
        
        // Find existing logo
        $logoRecord = fetchOne("SELECT * FROM course_logos WHERE id = ?", [$logo_id], 'i');
        
        if (!$logoRecord) {
            error_log("Course Logos - Logo not found, ID: $logo_id");
            error('Logo not found', 404);
        }
        
        // Delete image file safely
        if (!empty($logoRecord['logo'])) {
            error_log("Course Logos - Deleting logo file: " . $logoRecord['logo']);
            deleteImage($logoRecord['logo']);
        }
        
        // Delete from database
        $stmt = $conn->prepare("DELETE FROM course_logos WHERE id = ?");
        
        if (!$stmt) {
            error_log("Course Logos - Database error: " . $conn->error);
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('i', $logo_id);
        
        if (!$stmt->execute()) {
            error_log("Course Logos - Failed to delete: " . $stmt->error);
            error('Failed to delete logo: ' . $stmt->error, 500);
        }
        
        $stmt->close();
        
        success('Course logo deleted successfully', ['id' => $logo_id]);
        
    } catch (Exception $e) {
        error_log("Course Logos - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
} else {
    error('Method not allowed', 405);
}

?>
