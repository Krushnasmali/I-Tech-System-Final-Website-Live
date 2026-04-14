<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Courses Management API
 * GET - List all courses
 * GET ?id=X - Get course details
 * POST - Create new course
 * PUT - Update course
 * DELETE ?id=X - Delete course
 */






// Verify admin authentication
requireAdmin();

$requestMethod = $_SERVER['REQUEST_METHOD'];
if ($requestMethod === 'POST' && isset($_POST['_method'])) {
    $overrideMethod = strtoupper(trim($_POST['_method']));
    if (in_array($overrideMethod, ['PUT', 'DELETE'])) {
        $requestMethod = $overrideMethod;
        error_log("Courses - Method override detected: $overrideMethod");
    }
}

$faqsColumnMeta = fetchOne("SHOW COLUMNS FROM courses LIKE 'faqs'");
$hasFaqsColumn = !empty($faqsColumnMeta);
$overviewTitleColumnMeta = fetchOne("SHOW COLUMNS FROM courses LIKE 'overview_title'");
$overviewDescriptionColumnMeta = fetchOne("SHOW COLUMNS FROM courses LIKE 'overview_description'");
$hasOverviewColumns = !empty($overviewTitleColumnMeta) && !empty($overviewDescriptionColumnMeta);

// ===========================
// GET - List all courses or get by ID
// ===========================
if ($requestMethod === 'GET') {
    try {
        error_log("Courses - GET request");
        
        if (isset($_GET['id'])) {
            // Get single course with category name
            $course_id = intval($_GET['id']);
            error_log("Courses - Getting single course ID: $course_id");
            
            if (!courseExists($course_id)) {
                error_log("Courses - Course not found with ID: $course_id");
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
            
            if ($course) {
                $course = mapFields($course);
                $course['logos'] = getCourseLogos($course_id);
                error_log("Logos: " . json_encode($course['logos']));
            }
            
            error_log("Courses - Response: " . json_encode($course));
            success('Course retrieved', $course);
        } else {
            // Get all courses with category names
            error_log("Courses - Getting all courses");
            
            $courses = fetchAll(
                "SELECT c.*, cat.name as category_name 
                 FROM courses c
                 LEFT JOIN categories cat ON c.category_id = cat.id
                 ORDER BY c.created_at DESC"
            );
            
            error_log("Courses - Retrieved " . count($courses) . " courses");
            
            // Add image URLs
            $courses = array_map(function($course) {
                return mapFields($course);
            }, $courses);
            
            error_log("Courses - Response: " . json_encode($courses));
            success('Courses retrieved', $courses);
        }
    } catch (Exception $e) {
        error_log("Courses - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

// ===========================
// POST - Create new course
// ===========================
elseif ($requestMethod === 'POST') 
    {
    try {
        error_log("Courses - POST request");
        
        $data = $_POST;
        
        // Validate required fields
        $validation = validateCourseData($data);
        if ($validation) {
            error_log("Courses - Validation error: $validation");
            error($validation, 400);
        }
        
        // Validate category_id is required
        if (!isset($data['category_id']) || $data['category_id'] === '' || $data['category_id'] === null) {
            error_log("Courses - Category is required");
            error('Category is required', 400);
        }
        
        $title = trim($data['title']);
        $duration = trim($data['duration']);
        $fees = floatval($data['fees']);
        $description = isset($data['description']) ? trim($data['description']) : '';
        $overview_title = isset($data['overview_title']) ? trim($data['overview_title']) : '';
        $overview_description = isset($data['overview_description']) ? trim($data['overview_description']) : '';
        $syllabus = isset($data['syllabus']) ? trim($data['syllabus']) : '';
        $faqs = isset($data['faqs']) ? trim($data['faqs']) : '';
        $category_id = intval($data['category_id']);
        $image = null;
        $detail_image = null;
        error_log("Courses - Creating course: Title=$title, Duration=$duration, Fees=$fees");
        
        // Check if course title already exists
        $existing = fetchOne("SELECT id FROM courses WHERE title = ?", [$title], 's');
        if ($existing) {
            error_log("Courses - Course already exists: $title");
            error('Course with this title already exists', 400);
        }
        
        // Handle image upload
        if (isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Courses - Uploading image");
            $upload_result = uploadImage($_FILES['image'], 'courses');
            if (!$upload_result['success']) {
                error_log("Courses - Upload failed: " . $upload_result['error']);
                error($upload_result['error'], 400);
            }
            error_log("Courses - Image uploaded: " . $upload_result['path']);
            $image = $upload_result['path'];
        }
        
        // Handle detail image upload
        if (isset($_FILES['detail_image']) && $_FILES['detail_image']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Courses - Uploading detail image");
            $upload_result = uploadImage($_FILES['detail_image'], 'courses');
            if (!$upload_result['success']) {
                error_log("Courses - Detail image upload failed: " . $upload_result['error']);
                error($upload_result['error'], 400);
            }
            error_log("Courses - Detail image uploaded: " . $upload_result['path']);
            $detail_image = $upload_result['path'];
        }
        
        // Insert course
        if ($hasFaqsColumn && $hasOverviewColumns) {
            $stmt = $conn->prepare(
                "INSERT INTO courses (title, category_id, duration, fees, description, overview_title, overview_description, syllabus, faqs, image, detail_image, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())"
            );
        } elseif ($hasFaqsColumn) {
            $stmt = $conn->prepare(
                "INSERT INTO courses (title, category_id, duration, fees, description, syllabus, faqs, image, detail_image, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())"
            );
        } elseif ($hasOverviewColumns) {
            $stmt = $conn->prepare(
                "INSERT INTO courses (title, category_id, duration, fees, description, overview_title, overview_description, syllabus, image, detail_image, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())"
            );
        } else {
            $stmt = $conn->prepare(
                "INSERT INTO courses (title, category_id, duration, fees, description, syllabus, image, detail_image, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())"
            );
        }
        
        if (!$stmt) {
            error_log("Courses - Prepare failed: " . $conn->error);
            error('Database error: ' . $conn->error, 500);
        }
        
        // Bind parameters - FIXED: Match exact number of placeholders
        if ($hasFaqsColumn && $hasOverviewColumns) {
            // 11 placeholders: title, category_id, duration, fees, description, overview_title, overview_description, syllabus, faqs, image, detail_image
            error_log("Courses - Binding params: hasFaqsColumn=true, hasOverviewColumns=true");
            $stmt->bind_param('sisdsssssss', $title, $category_id, $duration, $fees, $description, $overview_title, $overview_description, $syllabus, $faqs, $image, $detail_image);
        } elseif ($hasFaqsColumn) {
            // 9 placeholders: title, category_id, duration, fees, description, syllabus, faqs, image, detail_image
            error_log("Courses - Binding params: hasFaqsColumn=true, hasOverviewColumns=false");
            $stmt->bind_param('sisdsssss', $title, $category_id, $duration, $fees, $description, $syllabus, $faqs, $image, $detail_image);
        } elseif ($hasOverviewColumns) {
            // 10 placeholders: title, category_id, duration, fees, description, overview_title, overview_description, syllabus, image, detail_image
            error_log("Courses - Binding params: hasFaqsColumn=false, hasOverviewColumns=true");
            $stmt->bind_param('sisdssssss', $title, $category_id, $duration, $fees, $description, $overview_title, $overview_description, $syllabus, $image, $detail_image);
        } else {
            // 8 placeholders: title, category_id, duration, fees, description, syllabus, image, detail_image
            error_log("Courses - Binding params: hasFaqsColumn=false, hasOverviewColumns=false");
            $stmt->bind_param('sisdssss', $title, $category_id, $duration, $fees, $description, $syllabus, $image, $detail_image);
        }
        
        if (!$stmt->execute()) {
            error_log("Courses - Execute failed: " . $stmt->error);
            error_log("Courses - Bind params debug: title=$title, category_id=$category_id, duration=$duration, fees=$fees");
            error('Failed to create course: ' . $stmt->error, 500);
        }
        
        $course_id = $conn->insert_id;
        error_log("Courses - Course created with ID: $course_id");
        $stmt->close();
        
        // Handle multiple logo uploads
        if (isset($_FILES['logos']) && is_array($_FILES['logos']['name'])) {
            $logoFiles = $_FILES['logos'];
            foreach ($logoFiles['name'] as $i => $name) {
                if ($logoFiles['error'][$i] === UPLOAD_ERR_NO_FILE) continue;
                
                $singleFile = [
                    'name' => $logoFiles['name'][$i],
                    'type' => $logoFiles['type'][$i],
                    'tmp_name' => $logoFiles['tmp_name'][$i],
                    'error' => $logoFiles['error'][$i],
                    'size' => $logoFiles['size'][$i]
                ];
                
                $upload_result = uploadImage($singleFile, 'courses');
                if ($upload_result['success']) {
                    $logoPath = $upload_result['path'];
                    $stmt_logo = $conn->prepare("INSERT INTO course_logos (course_id, logo) VALUES (?, ?)");
                    $stmt_logo->bind_param('is', $course_id, $logoPath);
                    $stmt_logo->execute();
                    $stmt_logo->close();
                    error_log("Courses - Logo uploaded and linked: $logoPath");
                }
            }
        }
        
        // Get created course with category name
        $course = fetchOne(
            "SELECT c.*, cat.name as category_name 
             FROM courses c
             LEFT JOIN categories cat ON c.category_id = cat.id
             WHERE c.id = ?",
            [$course_id],
            'i'
        );
        
        if ($course) {
            $course = mapFields($course);
        }
        
        error_log("Courses - Response: " . json_encode($course));
        
        success('Course created successfully', $course);
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

// ===========================
// PUT - Update course
// ===========================
elseif ($requestMethod === 'PUT') {
    try {
        error_log("Courses - PUT request");
        
        $data = $_POST;
        
        if (!isset($data['id'])) {
            error_log("Courses - Course ID is required");
            error('Course ID is required', 400);
        }
        
        $course_id = intval($data['id']);
        error_log("Courses - Updating course ID: $course_id");
        
        if (!courseExists($course_id)) {
            error_log("Courses - Course not found with ID: $course_id");
            error('Course not found', 404);
        }
        
        // Get current course
        $current_course = fetchOne(
            "SELECT c.*, cat.name as category_name 
             FROM courses c
             LEFT JOIN categories cat ON c.category_id = cat.id
             WHERE c.id = ?",
            [$course_id],
            'i'
        );
        
        if (!$current_course) {
            error_log("Courses - Course not found with ID: $course_id");
            error('Course not found', 404);
        }
        
        // Update fields
        $title = isset($data['title']) ? trim($data['title']) : $current_course['title'];
        $duration = isset($data['duration']) ? trim($data['duration']) : $current_course['duration'];
        $fees = isset($data['fees']) ? floatval($data['fees']) : $current_course['fees'];
        $description = isset($data['description']) ? trim($data['description']) : $current_course['description'];
        $overview_title = isset($data['overview_title']) ? trim($data['overview_title']) : ($current_course['overview_title'] ?? '');
        $overview_description = isset($data['overview_description']) ? trim($data['overview_description']) : ($current_course['overview_description'] ?? '');
        $syllabus = isset($data['syllabus']) ? trim($data['syllabus']) : $current_course['syllabus'];
        $faqs = isset($data['faqs']) ? trim($data['faqs']) : ($current_course['faqs'] ?? '');
        
        // Validate category_id is required
        if (isset($data['category_id'])) {
            if ($data['category_id'] === '' || $data['category_id'] === null) {
                error_log("Courses - Category is required");
                error('Category is required', 400);
            }
            $category_id = intval($data['category_id']);
        } else {
            $category_id = $current_course['category_id'];
        }
        
        $image = $current_course['image'];
        $detail_image = $current_course['detail_image'] ?? null;
        error_log("Courses - New values: Title=$title, Duration=$duration, Fees=$fees");
        
        // Check if new title already exists
        if ($title !== $current_course['title']) {
            error_log("Courses - Checking if title already exists: $title");
            $existing = fetchOne("SELECT id FROM courses WHERE title = ? AND id != ?", [$title, $course_id], 'si');
            if ($existing) {
                error_log("Courses - Title already exists: $title");
                error('Course with this title already exists', 400);
            }
        }
        
        // Handle image upload
        if (isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Courses - Uploading new image");
            $upload_result = uploadImage($_FILES['image'], 'courses');
            if (!$upload_result['success']) {
                error_log("Courses - Image upload failed: " . $upload_result['error']);
                error($upload_result['error'], 400);
            }
            error_log("Courses - New image uploaded: " . $upload_result['path']);
            
            // Delete old image
            if (!empty($current_course['image'])) {
                error_log("Courses - Deleting old image: " . $current_course['image']);
                deleteImage($current_course['image']);
            }
            
            $image = $upload_result['path'];
        }
        
        // Handle detail image upload
        if (isset($_FILES['detail_image']) && $_FILES['detail_image']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Courses - Uploading new detail image");
            $upload_result = uploadImage($_FILES['detail_image'], 'courses');
            if (!$upload_result['success']) {
                error_log("Courses - Detail image upload failed: " . $upload_result['error']);
                error($upload_result['error'], 400);
            }
            error_log("Courses - New detail image uploaded: " . $upload_result['path']);
            
            // Delete old detail image
            if (!empty($current_course['detail_image'])) {
                error_log("Courses - Deleting old detail image: " . $current_course['detail_image']);
                deleteImage($current_course['detail_image']);
            }
            
            $detail_image = $upload_result['path'];
        }
        
        // Update course
        if ($hasFaqsColumn && $hasOverviewColumns) {
            $stmt = $conn->prepare(
                "UPDATE courses SET title = ?, category_id = ?, duration = ?, fees = ?, description = ?, overview_title = ?, overview_description = ?, syllabus = ?, faqs = ?, image = ?, detail_image = ?, updated_at = NOW()
                 WHERE id = ?"
            );
        } elseif ($hasFaqsColumn) {
            $stmt = $conn->prepare(
                "UPDATE courses SET title = ?, category_id = ?, duration = ?, fees = ?, description = ?, syllabus = ?, faqs = ?, image = ?, detail_image = ?, updated_at = NOW() 
                 WHERE id = ?"
            );
        } elseif ($hasOverviewColumns) {
            $stmt = $conn->prepare(
                "UPDATE courses SET title = ?, category_id = ?, duration = ?, fees = ?, description = ?, overview_title = ?, overview_description = ?, syllabus = ?, image = ?, detail_image = ?, updated_at = NOW()
                 WHERE id = ?"
            );
        } else {
            $stmt = $conn->prepare(
                "UPDATE courses SET title = ?, category_id = ?, duration = ?, fees = ?, description = ?, syllabus = ?, image = ?, detail_image = ?, updated_at = NOW() 
                 WHERE id = ?"
            );
        }
        
        if (!$stmt) {
            error_log("Courses - Prepare failed: " . $conn->error);
            error('Database error: ' . $conn->error, 500);
        }
        
        // Bind parameters - FIXED: Match exact number of placeholders
        if ($hasFaqsColumn && $hasOverviewColumns) {
            // 12 placeholders: title, category_id, duration, fees, description, overview_title, overview_description, syllabus, faqs, image, detail_image, course_id
            error_log("Courses - Binding UPDATE params: hasFaqsColumn=true, hasOverviewColumns=true");
            $stmt->bind_param('sisdsssssssi', $title, $category_id, $duration, $fees, $description, $overview_title, $overview_description, $syllabus, $faqs, $image, $detail_image, $course_id);
        } elseif ($hasFaqsColumn) {
            // 10 placeholders: title, category_id, duration, fees, description, syllabus, faqs, image, detail_image, course_id
            error_log("Courses - Binding UPDATE params: hasFaqsColumn=true, hasOverviewColumns=false");
            $stmt->bind_param('sisdsssssi', $title, $category_id, $duration, $fees, $description, $syllabus, $faqs, $image, $detail_image, $course_id);
        } elseif ($hasOverviewColumns) {
            // 11 placeholders: title, category_id, duration, fees, description, overview_title, overview_description, syllabus, image, detail_image, course_id
            error_log("Courses - Binding UPDATE params: hasFaqsColumn=false, hasOverviewColumns=true");
            $stmt->bind_param('sisdssssssi', $title, $category_id, $duration, $fees, $description, $overview_title, $overview_description, $syllabus, $image, $detail_image, $course_id);
        } else {
            // 9 placeholders: title, category_id, duration, fees, description, syllabus, image, detail_image, course_id
            error_log("Courses - Binding UPDATE params: hasFaqsColumn=false, hasOverviewColumns=false");
            $stmt->bind_param('sisdssssi', $title, $category_id, $duration, $fees, $description, $syllabus, $image, $detail_image, $course_id);
        }
        
        if (!$stmt->execute()) {
            error_log("Courses - Execute UPDATE failed: " . $stmt->error);
            error_log("Courses - UPDATE params debug: title=$title, category_id=$category_id, course_id=$course_id");
            error('Failed to update course: ' . $stmt->error, 500);
        }
        error_log("Courses - Update executed successfully");
        
        $stmt->close();
        
        // Handle multiple logo uploads - ONLY add new logos, do NOT delete existing ones
        // Individual logo deletion is handled by the course-logos.php DELETE endpoint
        if (isset($_FILES['logos']) && is_array($_FILES['logos']['name'])) {
            $logoFiles = $_FILES['logos'];

            foreach ($logoFiles['name'] as $i => $name) {
                if ($logoFiles['error'][$i] === UPLOAD_ERR_NO_FILE) {
                    continue;
                }

                $singleFile = [
                    'name' => $logoFiles['name'][$i],
                    'type' => $logoFiles['type'][$i],
                    'tmp_name' => $logoFiles['tmp_name'][$i],
                    'error' => $logoFiles['error'][$i],
                    'size' => $logoFiles['size'][$i]
                ];

                $upload_result = uploadImage($singleFile, 'courses');
                if ($upload_result['success']) {
                    $logoPath = $upload_result['path'];
                    $stmt_logo = $conn->prepare("INSERT INTO course_logos (course_id, logo) VALUES (?, ?)");
                    $stmt_logo->bind_param('is', $course_id, $logoPath);
                    $stmt_logo->execute();
                    $stmt_logo->close();
                    error_log("Courses - New logo uploaded and linked: $logoPath");
                } else {
                    error_log("Courses - Logo upload failed: " . $upload_result['error']);
                }
            }
        }
        
        // Get updated course with category name
        $course = fetchOne(
            "SELECT c.*, cat.name as category_name 
             FROM courses c
             LEFT JOIN categories cat ON c.category_id = cat.id
             WHERE c.id = ?",
            [$course_id],
            'i'
        );
        
        if ($course) {
            $course = mapFields($course);
            $course['logos'] = getCourseLogos($course_id);
        }
        
        error_log("Courses - Updated response: " . json_encode($course));
        
        success('Course updated successfully', $course);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

// ===========================
// DELETE - Delete course
// ===========================
elseif ($requestMethod === 'DELETE') {
    try {
        error_log("Courses - DELETE request");

        $rawInput = file_get_contents("php://input");
        $deletePayload = json_decode($rawInput, true);
        
        $course_id = isset($_GET['id']) ? intval($_GET['id']) : intval($deletePayload['id'] ?? 0);

        if ($course_id <= 0) {
            error_log("Courses - Course ID is required");
            error('Course ID is required', 400);
        }

        error_log("Courses - Deleting course ID: $course_id");
        
        if (!courseExists($course_id)) {
            error_log("Courses - Course not found for deletion, ID: $course_id");
            error('Course not found', 404);
        }
        
        // Get course details
        $course = getCourseDetails($course_id);
        
        // Delete image if exists
        if (!empty($course['image'])) {
            error_log("Courses - Deleting image: " . $course['image']);
            deleteImage($course['image']);
        }
        
        // Delete detail image if exists
        if (!empty($course['detail_image'])) {
            error_log("Courses - Deleting detail image: " . $course['detail_image']);
            deleteImage($course['detail_image']);
        }
        
        // Delete all course logos from filesystem
        $logos = fetchAll("SELECT logo FROM course_logos WHERE course_id = ?", [$course_id], 'i');
        foreach ($logos as $logoRow) {
            if (!empty($logoRow['logo'])) {
                error_log("Courses - Deleting logo: " . $logoRow['logo']);
                deleteImage($logoRow['logo']);
            }
        }
        
        // Delete course (topics will be deleted by CASCADE)
        $stmt = $conn->prepare("DELETE FROM courses WHERE id = ?");
        
        if (!$stmt) {
            error_log("Courses - Database error: " . $conn->error);
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('i', $course_id);
        
        if (!$stmt->execute()) {
            error_log("Courses - Failed to delete: " . $stmt->error);
            error('Failed to delete course: ' . $stmt->error, 500);
        }
        error_log("Courses - Delete executed successfully, rows affected: " . $stmt->affected_rows);
        
        $stmt->close();
        
        success('Course deleted successfully', ['id' => $course_id]);
        
    } catch (Exception $e) {
        error_log("Courses - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
} else {
    error('Method not allowed', 405);
}

?>
