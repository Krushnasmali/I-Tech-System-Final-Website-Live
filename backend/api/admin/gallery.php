<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Gallery Management API
 */






requireAdmin();

$requestMethod = $_SERVER['REQUEST_METHOD'];
if ($requestMethod === 'POST' && isset($_POST['_method'])) {
    $overrideMethod = strtoupper(trim($_POST['_method']));
    if (in_array($overrideMethod, ['PUT', 'DELETE'])) {
        $requestMethod = $overrideMethod;
        error_log("Gallery - Method override detected: $overrideMethod");
    }
}

if ($requestMethod === 'GET') {
    try {
        error_log("Gallery - GET request");
        $galleries = fetchAll("SELECT * FROM gallery ORDER BY sort_order ASC");
        error_log("Gallery - Retrieved " . count($galleries) . " items");
        $galleries = array_map(function($item) { return mapFields($item); }, $galleries);
        error_log("Gallery - Response: " . json_encode($galleries));
        success('Gallery retrieved', $galleries);
    } catch (Exception $e) {
        error_log("Gallery - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'POST') {
    try {
        error_log("Gallery - POST request");
        
        if (!isset($_FILES['image']) || $_FILES['image']['error'] === UPLOAD_ERR_NO_FILE) {
            error_log("Gallery - Image is required");
            error('Image is required', 400);
        }
        
        $upload_result = uploadImage($_FILES['image'], 'gallery');
        if (!$upload_result['success']) {
            error_log("Gallery - Upload failed: " . $upload_result['error']);
            error($upload_result['error'], 400);
        }
        error_log("Gallery - Image uploaded: " . $upload_result['path']);
        
        $title = isset($_POST['title']) ? trim($_POST['title']) : (isset($_POST['caption']) ? trim($_POST['caption']) : '');
        $description = isset($_POST['description']) ? trim($_POST['description']) : '';
        $sort_order = isset($_POST['sort_order']) ? intval($_POST['sort_order']) : 0;
        error_log("Gallery - Creating item: Title=$title, Order=$sort_order");
        
        $stmt = $conn->prepare(
            "INSERT INTO gallery (title, image, description, sort_order, active, created_at) 
             VALUES (?, ?, ?, ?, 1, NOW())"
        );
        
        $stmt->bind_param('sssi', $title, $upload_result['path'], $description, $sort_order);
        $stmt->execute();
        error_log("Gallery - Item created with ID: " . $conn->insert_id);
        
        $id = $conn->insert_id;
        $stmt->close();
        
        $item = fetchOne("SELECT * FROM gallery WHERE id = ?", [$id], 'i');
        error_log("Gallery - Response: " . json_encode($item));
        success('Gallery item created', mapFields($item));
    } catch (Exception $e) {
        error_log("Gallery - POST Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'PUT') {
    try {
        $id = isset($_POST['id']) ? intval($_POST['id']) : 0;
        $item = fetchOne("SELECT * FROM gallery WHERE id = ?", [$id], 'i');
        
        if (!$item) error('Item not found', 404);
        
        $image = $item['image'];
        if (isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE) {
            $upload = uploadImage($_FILES['image'], 'gallery');
            if (!$upload['success']) error($upload['error'], 400);
            deleteImage($item['image']);
            $image = $upload['path'];
        }
        
        $title = isset($_POST['title']) ? trim($_POST['title']) : (isset($_POST['caption']) ? trim($_POST['caption']) : $item['title']);
        $description = isset($_POST['description']) ? trim($_POST['description']) : $item['description'];
        $sort_order = isset($_POST['sort_order']) ? intval($_POST['sort_order']) : $item['sort_order'];
        
        $stmt = $conn->prepare("UPDATE gallery SET title = ?, image = ?, description = ?, sort_order = ?, updated_at = NOW() WHERE id = ?");
        $stmt->bind_param('sssii', $title, $image, $description, $sort_order, $id);
        $stmt->execute();
        $stmt->close();
        
        $updated = fetchOne("SELECT * FROM gallery WHERE id = ?", [$id], 'i');
        success('Gallery item updated', mapFields($updated));
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'DELETE') {
    try {
        $rawInput = file_get_contents("php://input");
        $deletePayload = json_decode($rawInput, true);

        $id = isset($_GET['id']) ? intval($_GET['id']) : intval($deletePayload['id'] ?? 0);
        $item = fetchOne("SELECT * FROM gallery WHERE id = ?", [$id], 'i');
        
        if (!$item) error('Item not found', 404);
        
        deleteImage($item['image']);
        
        $stmt = $conn->prepare("DELETE FROM gallery WHERE id = ?");
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $stmt->close();
        
        success('Gallery item deleted', ['id' => $id]);
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
} else {
    error('Method not allowed', 405);
}

?>
