<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Categories Management API
 * GET - List all categories
 * GET ?id=X - Get category details
 * POST - Create new category
 * PUT - Update category
 * DELETE ?id=X - Delete category
 */




// Verify admin authentication
requireAdmin();

$requestMethod = $_SERVER['REQUEST_METHOD'];
if ($requestMethod === 'POST' && isset($_POST['_method'])) {
    $overrideMethod = strtoupper(trim($_POST['_method']));
    if (in_array($overrideMethod, ['PUT', 'DELETE'])) {
        $requestMethod = $overrideMethod;
    }
}

// ===========================
// GET - List all categories or get by ID
// ===========================
if ($requestMethod === 'GET') {
    try {
        if (isset($_GET['id'])) {
            // Get single category
            $category_id = intval($_GET['id']);
            
            $category = fetchOne(
                "SELECT c.*, COUNT(co.id) as course_count 
                 FROM categories c
                 LEFT JOIN courses co ON c.id = co.category_id
                 WHERE c.id = ?
                 GROUP BY c.id",
                [$category_id],
                'i'
            );
            
            if (!$category) {
                error('Category not found', 404);
            }
            
            $category['course_count'] = intval($category['course_count']);
            success('Category retrieved', $category);
        } else {
            // Get all categories with course count
            $categories = fetchAll(
                "SELECT c.*, COUNT(co.id) as course_count 
                 FROM categories c
                 LEFT JOIN courses co ON c.id = co.category_id
                 GROUP BY c.id
                 ORDER BY c.created_at DESC"
            );
            
            // Convert course_count to integer
            $categories = array_map(function($cat) {
                $cat['course_count'] = intval($cat['course_count']);
                return $cat;
            }, $categories);
            
            success('Categories retrieved', $categories);
        }
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

// ===========================
// POST - Create new category
// ===========================
elseif ($requestMethod === 'POST') {
    try {
        $data = getJsonInput();
        
        // Validate required fields
        if (!isset($data['name']) || trim($data['name']) === '') {
            error('Category name is required', 400);
        }
        
        $name = trim($data['name']);
        $status = isset($data['status']) ? intval($data['status']) : 1;
        
        // Check if category already exists
        $existing = fetchOne("SELECT id FROM categories WHERE name = ?", [$name], 's');
        if ($existing) {
            error('Category with this name already exists', 400);
        }
        
        // Insert category
        $stmt = $conn->prepare("INSERT INTO categories (name, status, created_at) VALUES (?, ?, NOW())");
        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('si', $name, $status);
        
        if (!$stmt->execute()) {
            error('Failed to create category: ' . $stmt->error, 500);
        }
        
        $category_id = $conn->insert_id;
        $stmt->close();
        
        // Get created category
        $category = fetchOne(
            "SELECT c.*, COUNT(co.id) as course_count 
             FROM categories c
             LEFT JOIN courses co ON c.id = co.category_id
             WHERE c.id = ?
             GROUP BY c.id",
            [$category_id],
            'i'
        );
        
        $category['course_count'] = intval($category['course_count']);
        success('Category created successfully', $category);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

// ===========================
// PUT - Update category
// ===========================
elseif ($requestMethod === 'PUT') {
    try {
        $data = getJsonInput();
        
        if (!isset($data['id'])) {
            error('Category ID is required', 400);
        }
        
        $category_id = intval($data['id']);
        
        // Check if category exists
        $current = fetchOne("SELECT * FROM categories WHERE id = ?", [$category_id], 'i');
        if (!$current) {
            error('Category not found', 404);
        }
        
        // Update fields
        $name = isset($data['name']) ? trim($data['name']) : $current['name'];
        $status = isset($data['status']) ? intval($data['status']) : $current['status'];
        
        // Check if new name already exists
        if ($name !== $current['name']) {
            $existing = fetchOne("SELECT id FROM categories WHERE name = ? AND id != ?", [$name, $category_id], 'si');
            if ($existing) {
                error('Category with this name already exists', 400);
            }
        }
        
        // Update category
        $stmt = $conn->prepare("UPDATE categories SET name = ?, status = ? WHERE id = ?");
        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('sii', $name, $status, $category_id);
        
        if (!$stmt->execute()) {
            error('Failed to update category: ' . $stmt->error, 500);
        }
        
        $stmt->close();
        
        // Get updated category
        $category = fetchOne(
            "SELECT c.*, COUNT(co.id) as course_count 
             FROM categories c
             LEFT JOIN courses co ON c.id = co.category_id
             WHERE c.id = ?
             GROUP BY c.id",
            [$category_id],
            'i'
        );
        
        $category['course_count'] = intval($category['course_count']);
        success('Category updated successfully', $category);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

// ===========================
// DELETE - Delete category
// ===========================
elseif ($requestMethod === 'DELETE') {
    try {
        $rawInput = file_get_contents("php://input");
        $deletePayload = json_decode($rawInput, true);
        
        $category_id = isset($_GET['id']) ? intval($_GET['id']) : intval($deletePayload['id'] ?? 0);
        
        if ($category_id <= 0) {
            error('Category ID is required', 400);
        }
        
        // Check if category exists
        $category = fetchOne("SELECT * FROM categories WHERE id = ?", [$category_id], 'i');
        if (!$category) {
            error('Category not found', 404);
        }
        
        // Delete category (courses will have category_id set to NULL due to ON DELETE SET NULL)
        $stmt = $conn->prepare("DELETE FROM categories WHERE id = ?");
        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('i', $category_id);
        
        if (!$stmt->execute()) {
            error('Failed to delete category: ' . $stmt->error, 500);
        }
        
        $stmt->close();
        
        success('Category deleted successfully', ['id' => $category_id]);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
} else {
    error('Method not allowed', 405);
}

?>
