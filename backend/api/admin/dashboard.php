<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Dashboard Statistics API
 * GET /api/admin/dashboard.php
 */





// Verify admin authentication
$admin = requireAdmin();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error_log("Dashboard - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}

try {
    error_log("Dashboard - Fetching statistics");
    
    // Get total students count
    $studentsResult = $conn->query("SELECT COUNT(*) as count FROM users WHERE role = 'student'");
    $totalStudents = $studentsResult->fetch_assoc()['count'];
    error_log("Dashboard - Total students: " . $totalStudents);
    
    // Get enrolled students count
    $enrolledResult = $conn->query("SELECT COUNT(*) as count FROM users WHERE role = 'student' AND enrollmentStatus = 'enrolled'");
    $enrolledStudents = $enrolledResult ? $enrolledResult->fetch_assoc()['count'] : 0;
    error_log("Dashboard - Enrolled students: " . $enrolledStudents);
    
    $notEnrolledStudents = $totalStudents - $enrolledStudents;
    error_log("Dashboard - Not enrolled students: " . $notEnrolledStudents);
    
    // Get total courses count
    $coursesResult = $conn->query("SELECT COUNT(*) as count FROM courses");
    $totalCourses = $coursesResult->fetch_assoc()['count'];
    error_log("Dashboard - Total courses: " . $totalCourses);
    
    // Get total banners count
    $bannersResult = $conn->query("SELECT COUNT(*) as count FROM banners");
    $totalBanners = $bannersResult->fetch_assoc()['count'];
    error_log("Dashboard - Total banners: " . $totalBanners);
    
    $stats = [
        'totalStudents' => (int)$totalStudents,
        'enrolledStudents' => (int)$enrolledStudents,
        'notEnrolledStudents' => (int)$notEnrolledStudents,
        'totalCourses' => (int)$totalCourses,
        'totalBanners' => (int)$totalBanners,
        'timestamp' => date('Y-m-d H:i:s')
    ];
    
    error_log("Dashboard - Stats response: " . json_encode($stats));
    success('Dashboard stats retrieved', $stats);
    
} catch (Exception $e) {
    error_log("Dashboard - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}
?>
