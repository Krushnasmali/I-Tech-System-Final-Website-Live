<?php
require_once __DIR__ . '/db.php';

/**
 * Course Topics API - Student View
 * GET /api/student/course-topics.php?course_id=1
 */




// Allow only GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error_log("Student Course Topics - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}

try {
    error_log("Student Course Topics - course_id=" . ($_GET['course_id'] ?? 'missing'));
    
    if (!isset($_GET['course_id'])) {
        error_log("Student Course Topics - Course ID is required");
        error('Course ID is required', 400);
    }
    
    $course_id = intval($_GET['course_id']);
    error_log("Student Course Topics - Fetching topics for course: $course_id");
    
    if (!courseExists($course_id)) {
        error_log("Student Course Topics - Course not found: $course_id");
        error('Course not found', 404);
    }
    
    // Get topics
    $topics = getCourseTopics($course_id);
    error_log("Student Course Topics - Retrieved " . count($topics) . " topics");
    error_log("Student Course Topics - Response: " . json_encode($topics));
    
    success('Topics retrieved', $topics);
    
} catch (Exception $e) {
    error_log("Student Course Topics - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
