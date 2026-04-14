<?php
require_once __DIR__ . '/db.php';

/**
 * Student Banners API (Read-only)
 * GET /api/student/banners.php
 */




// Allow only GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error_log("Student Banners - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}

try {
    error_log("Student Banners - Fetching banners");
    
    $banners = fetchAll(
        "SELECT * FROM banners WHERE active = 1 ORDER BY created_at DESC"
    );
    
    error_log("Student Banners - Retrieved " . count($banners) . " banners");
    
    // Add image URLs
    $banners = array_map(function($banner) {
        return mapFields($banner);
    }, $banners);
    
    error_log("Student Banners - Response: " . json_encode($banners));
    success('Banners retrieved', $banners);
    
} catch (Exception $e) {
    error_log("Student Banners - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
