<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Banners Management API
 * GET - List all banners
 * POST - Create banner
 * PUT - Update banner
 * DELETE - Delete banner
 */






// Verify admin authentication
requireAdmin();

$requestMethod = $_SERVER['REQUEST_METHOD'];
if ($requestMethod === 'POST' && isset($_POST['_method'])) {
    $overrideMethod = strtoupper(trim($_POST['_method']));
    if (in_array($overrideMethod, ['PUT', 'DELETE'])) {
        $requestMethod = $overrideMethod;
        error_log("Banners - Method override detected: $overrideMethod");
    }
}

if ($requestMethod === 'GET') {
    try {
        error_log("Banners - GET request");
        $banners = fetchAll("SELECT * FROM banners ORDER BY created_at DESC");
        error_log("Banners - Retrieved " . count($banners) . " banners");
        
        // Add image URLs
        $banners = array_map(function($banner) {
            return mapFields($banner);
        }, $banners);
        
        error_log("Banners - Response: " . json_encode($banners));
        success('Banners retrieved', $banners);
        
    } catch (Exception $e) {
        error_log("Banners - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'POST') {
    try {
        error_log("Banners - POST request");
        
        $data = $_POST;
        
        if (empty($data['title'])) {
            error_log("Banners - Title is required");
            error('Title is required', 400);
        }
        
        $title = trim($data['title']);
        $link = isset($data['link']) ? trim($data['link']) : null;
        $image = null;
        error_log("Banners - Creating banner: Title=$title, Link=$link");
        
        // Handle image upload (required for banners)
        if (!isset($_FILES['image']) || $_FILES['image']['error'] === UPLOAD_ERR_NO_FILE) {
            error_log("Banners - Image is required");
            error('Image is required for banner', 400);
        }
        
        $upload_result = uploadImage($_FILES['image'], 'banners');
        if (!$upload_result['success']) {
            error_log("Banners - Upload failed: " . $upload_result['error']);
            error($upload_result['error'], 400);
        }
        error_log("Banners - Image uploaded: " . $upload_result['path']);
        $image = $upload_result['path'];
        
        // Insert banner
        $stmt = $conn->prepare(
            "INSERT INTO banners (title, image, link, active, created_at) 
             VALUES (?, ?, ?, 1, NOW())"
        );
        
        if (!$stmt) {
            error_log("Banners - Database error: " . $conn->error);
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('sss', $title, $image, $link);
        
        if (!$stmt->execute()) {
            error_log("Banners - Failed to create: " . $stmt->error);
            error('Failed to create banner: ' . $stmt->error, 500);
        }
        
        $banner_id = $conn->insert_id;
        error_log("Banners - Banner created with ID: " . $banner_id);
        $stmt->close();
        
        // Get banner
        $banner = fetchOne(
            "SELECT * FROM banners WHERE id = ?",
            [$banner_id],
            'i'
        );
        $banner = mapFields($banner);
        error_log("Banners - Response: " . json_encode($banner));
        
        success('Banner created successfully', $banner);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'PUT') {
    try {
        error_log("Banners - PUT request");
        
        $data = $_POST;
        
        if (empty($data['id'])) {
            error_log("Banners - Banner ID is required");
            error('Banner ID is required', 400);
        }
        
        $banner_id = intval($data['id']);
        error_log("Banners - Updating banner ID: $banner_id");
        
        // Get current banner
        $banner = fetchOne("SELECT * FROM banners WHERE id = ?", [$banner_id], 'i');
        
        if (!$banner) {
            error_log("Banners - Banner not found with ID: $banner_id");
            error('Banner not found', 404);
        }
        
        // Update fields
        $title = isset($data['title']) ? trim($data['title']) : $banner['title'];
        $link = isset($data['link']) ? trim($data['link']) : $banner['link'];
        $image = $banner['image'];
        $active = isset($data['active']) ? intval($data['active']) : $banner['active'];
        error_log("Banners - New values: Title=$title, Link=$link, Active=$active");
        
        // Handle new image
        if (isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Banners - Uploading new image");
            $upload_result = uploadImage($_FILES['image'], 'banners');
            if (!$upload_result['success']) {
                error_log("Banners - Image upload failed: " . $upload_result['error']);
                error($upload_result['error'], 400);
            }
            error_log("Banners - New image uploaded: " . $upload_result['path']);
            
            // Delete old image
            if (!empty($banner['image'])) {
                error_log("Banners - Deleting old image: " . $banner['image']);
                deleteImage($banner['image']);
            }
            
            $image = $upload_result['path'];
        }
        
        // Update banner
        $stmt = $conn->prepare(
            "UPDATE banners SET title = ?, image = ?, link = ?, active = ?, updated_at = NOW() 
             WHERE id = ?"
        );
        
        if (!$stmt) {
            error_log("Banners - Database error: " . $conn->error);
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('sssii', $title, $image, $link, $active, $banner_id);
        
        if (!$stmt->execute()) {
            error_log("Banners - Failed to update: " . $stmt->error);
            error('Failed to update banner: ' . $stmt->error, 500);
        }
        error_log("Banners - Update executed successfully");
        
        $stmt->close();
        
        // Get updated banner
        $updated = fetchOne("SELECT * FROM banners WHERE id = ?", [$banner_id], 'i');
        $updated = mapFields($updated);
        error_log("Banners - Updated response: " . json_encode($updated));
        
        success('Banner updated successfully', $updated);
        
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'DELETE') {
    try {
        error_log("Banners - DELETE request");

        $rawInput = file_get_contents("php://input");
        $deletePayload = json_decode($rawInput, true);
        
        $banner_id = isset($_GET['id']) ? intval($_GET['id']) : intval($deletePayload['id'] ?? 0);

        if ($banner_id <= 0) {
            error_log("Banners - Banner ID is required");
            error('Banner ID is required', 400);
        }

        error_log("Banners - Deleting banner ID: $banner_id");
        
        // Get banner
        $banner = fetchOne("SELECT * FROM banners WHERE id = ?", [$banner_id], 'i');
        
        if (!$banner) {
            error_log("Banners - Banner not found for deletion, ID: $banner_id");
            error('Banner not found', 404);
        }
        
        // Delete image
        if (!empty($banner['image'])) {
            error_log("Banners - Deleting image: " . $banner['image']);
            deleteImage($banner['image']);
        }
        
        // Delete banner
        $stmt = $conn->prepare("DELETE FROM banners WHERE id = ?");
        
        if (!$stmt) {
            error_log("Banners - Database error: " . $conn->error);
            error('Database error: ' . $conn->error, 500);
        }
        
        $stmt->bind_param('i', $banner_id);
        
        if (!$stmt->execute()) {
            error_log("Banners - Failed to delete: " . $stmt->error);
            error('Failed to delete banner: ' . $stmt->error, 500);
        }
        error_log("Banners - Delete executed successfully, rows affected: " . $stmt->affected_rows);
        
        $stmt->close();
        
        success('Banner deleted successfully', ['id' => $banner_id]);
        
    } catch (Exception $e) {
        error_log("Banners - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
} else {
    error('Method not allowed', 405);
}

?>
