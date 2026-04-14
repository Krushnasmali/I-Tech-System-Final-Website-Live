<?php
require_once __DIR__ . '/db.php';

/**
 * Student Courses Grouped by Category API (Read-only)
 * GET - List all courses grouped by category (only categories with courses)
 */




// Allow only GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error('Method not allowed', 405);
}

try {
    // Get all courses with their categories using JOIN
    // Only include categories that have at least one course
    $query = "
        SELECT 
            c.id as course_id,
            c.title,
            c.duration,
            c.fees,
            c.description,
            c.image,
            c.category_id,
            cat.id as cat_id,
            cat.name as category_name
        FROM courses c
        INNER JOIN categories cat ON c.category_id = cat.id
        WHERE cat.status = 1
        ORDER BY cat.name ASC, c.title ASC
    ";
    
    $courses = fetchAll($query);
    
    // Group courses by category
    $grouped = [];
    $categoryMap = [];
    
    foreach ($courses as $course) {
        $category_id = intval($course['cat_id']);
        $category_name = $course['category_name'];
        
        // Initialize category if not exists
        if (!isset($categoryMap[$category_id])) {
            $categoryMap[$category_id] = [
                'category_id' => $category_id,
                'category_name' => $category_name,
                'courses' => []
            ];
        }
        
        // Add course to category
        $courseData = [
            'id' => intval($course['course_id']),
            'title' => $course['title'],
            'duration' => $course['duration'],
            'fees' => floatval($course['fees']),
            'description' => $course['description']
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
    
    success('Courses grouped by category retrieved', $grouped);
    
} catch (Exception $e) {
    error('Server error: ' . $e->getMessage(), 500);
}

?>
