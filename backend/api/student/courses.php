<?php
require_once __DIR__ . '/db.php';

/**
 * Student Courses API (Read-only)
 * GET - List all courses
 * GET ?id=X - Get course details
 */




// Allow only GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error_log("Student Courses - Invalid method: " . $_SERVER['REQUEST_METHOD']);
    error('Method not allowed', 405);
}

try {
    error_log("Student Courses - Request: course_id=" . ($_GET['id'] ?? 'all'));
    
    if (isset($_GET['id'])) {
        // Get single course details with category name
        $course_id = intval($_GET['id']);
        error_log("Student Courses - Fetching course details: $course_id");
        
        if (!courseExists($course_id)) {
            error_log("Student Courses - Course not found: $course_id");
            error('Course not found', 404);
        }
        
        // Fetch course with category name using LEFT JOIN
        $course = fetchOne(
            "SELECT c.*, cat.name as category_name 
             FROM courses c
             LEFT JOIN categories cat ON c.category_id = cat.id
             WHERE c.id = ?",
            [$course_id],
            'i'
        );
        
        // Debug logging
        error_log("Student Courses - Course Category ID: " . ($course['category_id'] ?? 'NULL'));
        error_log("Student Courses - Category Name: " . ($course['category_name'] ?? 'NULL'));
        
        // Ensure category_name is always present
        if (!isset($course['category_name']) || $course['category_name'] === null) {
            $course['category_name'] = 'Uncategorized';
            error_log("Student Courses - Category not found, using fallback");
        }
        
        // Add image URL
        $course = mapFields($course);
        
        // Get course logos
        $course['logos'] = getCourseLogos($course_id);
        error_log("Logos: " . json_encode($course['logos']));
        
        // Get course topics
        $topics = getCourseTopics($course_id);
        $course['topics'] = $topics;
        error_log("Student Courses - Topics count: " . count($topics));
        
        // Get enrollment count
        $course['enrollment_count'] = getCourseEnrollmentCount($course_id);
        error_log("Student Courses - Enrollment count: " . $course['enrollment_count']);
        
        error_log("Student Courses - Response: " . json_encode($course));
        success('Course retrieved', $course);
        
    } else {
        // Get all courses grouped by category
        error_log("Student Courses - Fetching all courses grouped by category");
        
        // Fetch courses with category names and enrollment counts using JOINs
        // NOTE: cat.id aliased as cat_id to avoid overwriting c.category_id
        $query = "
            SELECT 
                c.id,
                c.title,
                c.duration,
                c.fees,
                c.description,
                c.image,
                c.category_id,
                cat.id as cat_id,
                cat.name as category_name,
                COALESCE(ec.enrollment_count, 0) as enrollment_count
            FROM courses c
            INNER JOIN categories cat ON c.category_id = cat.id
            LEFT JOIN (
                SELECT course_id, COUNT(*) as enrollment_count
                FROM enrollments
                WHERE enrollment_status = 'active'
                GROUP BY course_id
            ) ec ON ec.course_id = c.id
            WHERE cat.status = 1
            ORDER BY cat.name ASC, c.title ASC
        ";
        
        $courses = fetchAll($query);
        error_log("Student Courses - Retrieved " . count($courses) . " courses with categories");
        
        // Group courses by category
        $grouped = [];
        $categoryMap = [];
        
        foreach ($courses as $course) {
            $category_id = intval($course['cat_id']);
            $category_name = $course['category_name'] ?? 'Uncategorized';
            
            // Initialize category if not exists
            if (!isset($categoryMap[$category_id])) {
                $categoryMap[$category_id] = [
                    'category_id' => $category_id,
                    'category_name' => $category_name,
                    'courses' => []
                ];
            }
            
            // Build course data with category_name
            $courseData = [
                'id' => intval($course['id']),
                'title' => $course['title'],
                'duration' => $course['duration'],
                'fees' => floatval($course['fees']),
                'description' => $course['description'],
                'category_id' => $category_id,
                'category_name' => $category_name,
                'enrollment_count' => intval($course['enrollment_count'])
            ];
            
            // Add image URL if exists
            if (!empty($course['image'])) {
                $courseData['image'] = $course['image'];
                $courseData['image_url'] = buildImageUrl($course['image']);
            }
            
            $categoryMap[$category_id]['courses'][] = $courseData;
        }
        
        // Convert to indexed array
        $grouped = array_values($categoryMap);
        
        error_log("Student Courses - Grouped into " . count($grouped) . " categories");
        success('Courses grouped by category retrieved', $grouped);
    }
    
} catch (Exception $e) {
    error_log("Student Courses - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
    error('Server error: ' . $e->getMessage(), 500);
}

?>
