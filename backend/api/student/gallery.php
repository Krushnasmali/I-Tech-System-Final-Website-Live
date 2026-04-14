<?php
require_once __DIR__ . '/db.php';

/**
 * Student Gallery API (Read-only)
 * GET /api/student/gallery.php
 */




// Allow only GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error_log("Student Gallery - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}

try {
    error_log("Student Gallery - Fetching gallery items");
    
    $galleries = getGalleries(true);
    error_log("Student Gallery - Retrieved " . count($galleries) . " gallery items");
    
    // Add image URLs
    $galleries = array_map(function($item) {
        return mapFields($item);
    }, $galleries);
    
    error_log("Student Gallery - Response: " . json_encode($galleries));
    success('Gallery retrieved', $galleries);
    
} catch (Exception $e) {
    error_log("Student Gallery - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
