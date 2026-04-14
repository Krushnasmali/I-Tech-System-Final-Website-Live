<?php
/**
 * Central API Router
 * 
 * Handles routing for /api/admin/*.php and /api/student/*.php
 * Supports clean URLs via .htaccess (e.g., /api/student/courses)
 */

// Automatically include shared headers (CORS, JSON, Preflight)
require_once __DIR__ . '/../includes/headers.php';

// Get the route from the URL parameter (provided by clean URLs in .htaccess)
// Default to $_GET['route'] if not using clean URLs
$route = $_GET['route'] ?? '';

// Sanitize the route path (allow only alphanumeric, slash, dash, and underscore)
$clean_route = preg_replace('/[^a-zA-Z0-9\/\-_]/', '', trim($route, '/'));

// If no route is specified
if (empty($clean_route)) {
    http_response_code(400);
    echo json_encode([
        "status" => 0,
        "error" => "No route specified"
    ], JSON_PRETTY_PRINT);
    exit;
}

// Split the route into parts
$parts = explode('/', $clean_route);

// Security Check: We require at least [module]/[endpoint]
if (count($parts) < 2) {
    http_response_code(404);
    echo json_encode([
        "status" => 0,
        "error" => "Invalid route"
    ], JSON_PRETTY_PRINT);
    exit;
}

$module = $parts[0]; // e.g., 'admin' or 'student'
$endpoint = $parts[1]; // e.g., 'courses', 'login'

// Security: Allow only authorized subdirectories
$allowed_modules = ['admin', 'student'];
if (!in_array($module, $allowed_modules)) {
    http_response_code(404);
    echo json_encode([
        "status" => 0,
        "error" => "Invalid route"
    ], JSON_PRETTY_PRINT);
    exit;
}

// Construct the full absolute path to the target PHP file
// Use __DIR__ to ensure it's relative to the physical location of index.php
$target_file = __DIR__ . '/' . $module . '/' . $endpoint . '.php';

// Final check: Does the physical API file exist?
if (file_exists($target_file)) {
    /**
     * CRITICAL FOR COMPATIBILITY:
     * Existing API files use relative paths like "../../config/db.php".
     * Since we are including them from /api/index.php, those paths would break
     * if we don't first Change Directory to the target file's folder.
     */
    chdir(dirname($target_file));

    // Execute the actual API logic
    require_once basename($target_file);
} else {
    // Route not found in the file system
    http_response_code(404);
    echo json_encode([
        "status" => 0,
        "error" => "Invalid route"
    ], JSON_PRETTY_PRINT);
    exit;


}
