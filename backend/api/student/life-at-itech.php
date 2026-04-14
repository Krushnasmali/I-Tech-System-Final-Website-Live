<?php
require_once __DIR__ . '/db.php';

/**
 * Student Life at I-Tech API (Read-only)
 */




if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error_log("Student Life at I-Tech - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}

try {
    error_log("Student Life at I-Tech - Fetching items");
    
    $life = getLifeAtITech(true);
    error_log("Student Life at I-Tech - Retrieved " . count($life) . " items");
    
    $life = array_map(function($item) { return mapFields($item); }, $life);
    
    error_log("Student Life at I-Tech - Response: " . json_encode($life));
    success('Life at I-Tech retrieved', $life);
} catch (Exception $e) {
    error_log("Student Life at I-Tech - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
