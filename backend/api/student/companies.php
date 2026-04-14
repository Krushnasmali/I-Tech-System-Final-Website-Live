<?php
require_once __DIR__ . '/db.php';

/**
 * Student Companies API (Read-only)
 */




if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error_log("Student Companies - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}

try {
    error_log("Student Companies - Fetching companies");
    
    $companies = getCompanies(true);
    error_log("Student Companies - Retrieved " . count($companies) . " companies");
    
    $companies = array_map(function($item) { return mapFields($item); }, $companies);
    
    error_log("Student Companies - Response: " . json_encode($companies));
    success('Companies retrieved', $companies);
} catch (Exception $e) {
    error_log("Student Companies - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
