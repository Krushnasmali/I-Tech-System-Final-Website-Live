<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Life at I-Tech Management API
 */






requireAdmin();

$requestMethod = $_SERVER['REQUEST_METHOD'];
if ($requestMethod === 'POST' && isset($_POST['_method'])) {
    $overrideMethod = strtoupper(trim($_POST['_method']));
    if (in_array($overrideMethod, ['PUT', 'DELETE'])) {
        $requestMethod = $overrideMethod;
        error_log("Life at I-Tech - Method override detected: $overrideMethod");
    }
}

if ($requestMethod === 'GET') {
    try {
        error_log("Life at I-Tech - GET request");
        $items = fetchAll("SELECT * FROM life_at_itech ORDER BY sort_order ASC");
        error_log("Life at I-Tech - Retrieved " . count($items) . " items");
        $items = array_map(function($item) { return mapFields($item); }, $items);
        error_log("Life at I-Tech - Response: " . json_encode($items));
        success('Life at I-Tech retrieved', $items);
    } catch (Exception $e) {
        error_log("Life at I-Tech - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'POST') {
    try {
        error_log("Life at I-Tech - POST request");
        
        $title = isset($_POST['title']) ? trim($_POST['title']) : (isset($_POST['caption']) ? trim($_POST['caption']) : '');
        if (empty($title)) {
            error_log("Life at I-Tech - Title is required");
            error('Title is required', 400);
        }
        
        $image = null;
        if (isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Life at I-Tech - Uploading image");
            $upload = uploadImage($_FILES['image'], 'gallery');
            if (!$upload['success']) {
                error_log("Life at I-Tech - Upload failed: " . $upload['error']);
                error($upload['error'], 400);
            }
            error_log("Life at I-Tech - Image uploaded: " . $upload['path']);
            $image = $upload['path'];
        }
        
        $description = isset($_POST['description']) ? trim($_POST['description']) : '';
        $sort_order = isset($_POST['sort_order']) ? intval($_POST['sort_order']) : 0;
        error_log("Life at I-Tech - Creating item: Title=$title, Order=$sort_order");
        
        $stmt = $conn->prepare(
            "INSERT INTO life_at_itech (title, image, description, sort_order, active, created_at) 
             VALUES (?, ?, ?, ?, 1, NOW())"
        );
        
        $stmt->bind_param('sssi', $title, $image, $description, $sort_order);
        $stmt->execute();
        error_log("Life at I-Tech - Item created with ID: " . $conn->insert_id);
        
        $id = $conn->insert_id;
        $stmt->close();
        
        $item = fetchOne("SELECT * FROM life_at_itech WHERE id = ?", [$id], 'i');
        error_log("Life at I-Tech - Response: " . json_encode($item));
        success('Item created', mapFields($item));
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'PUT') {
    try {
        error_log("Life at I-Tech - PUT request");
        
        $id = isset($_POST['id']) ? intval($_POST['id']) : 0;
        error_log("Life at I-Tech - Updating item ID: $id");
        
        $item = fetchOne("SELECT * FROM life_at_itech WHERE id = ?", [$id], 'i');
        
        if (!$item) {
            error_log("Life at I-Tech - Item not found with ID: $id");
            error('Item not found', 404);
        }
        
        $image = $item['image'];
        if (isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Life at I-Tech - Uploading new image");
            $upload = uploadImage($_FILES['image'], 'gallery');
            if (!$upload['success']) {
                error_log("Life at I-Tech - Image upload failed: " . $upload['error']);
                error($upload['error'], 400);
            }
            error_log("Life at I-Tech - New image uploaded: " . $upload['path']);
            if ($item['image']) {
                error_log("Life at I-Tech - Deleting old image: " . $item['image']);
                deleteImage($item['image']);
            }
            $image = $upload['path'];
        }
        
        $title = isset($_POST['title']) ? trim($_POST['title']) : (isset($_POST['caption']) ? trim($_POST['caption']) : $item['title']);
        $description = isset($_POST['description']) ? trim($_POST['description']) : $item['description'];
        $sort_order = isset($_POST['sort_order']) ? intval($_POST['sort_order']) : $item['sort_order'];
        error_log("Life at I-Tech - New values: Title=$title, Order=$sort_order");
        
        $stmt = $conn->prepare("UPDATE life_at_itech SET title = ?, image = ?, description = ?, sort_order = ?, updated_at = NOW() WHERE id = ?");
        $stmt->bind_param('sssii', $title, $image, $description, $sort_order, $id);
        $stmt->execute();
        error_log("Life at I-Tech - Update executed successfully");
        $stmt->close();
        
        $updated = fetchOne("SELECT * FROM life_at_itech WHERE id = ?", [$id], 'i');
        error_log("Life at I-Tech - Updated response: " . json_encode($updated));
        success('Item updated', mapFields($updated));
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'DELETE') {
    try {
        error_log("Life at I-Tech - DELETE request");

        $rawInput = file_get_contents("php://input");
        $deletePayload = json_decode($rawInput, true);
        
        $id = isset($_GET['id']) ? intval($_GET['id']) : intval($deletePayload['id'] ?? 0);
        error_log("Life at I-Tech - Deleting item ID: $id");
        
        $item = fetchOne("SELECT * FROM life_at_itech WHERE id = ?", [$id], 'i');
        
        if (!$item) {
            error_log("Life at I-Tech - Item not found for deletion, ID: $id");
            error('Item not found', 404);
        }
        
        if ($item['image']) {
            error_log("Life at I-Tech - Deleting image: " . $item['image']);
            deleteImage($item['image']);
        }
        
        $stmt = $conn->prepare("DELETE FROM life_at_itech WHERE id = ?");
        $stmt->bind_param('i', $id);
        $stmt->execute();
        error_log("Life at I-Tech - Delete executed successfully, rows affected: " . $stmt->affected_rows);
        $stmt->close();
        
        success('Item deleted', ['id' => $id]);
    } catch (Exception $e) {
        error_log("Life at I-Tech - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
} else {
    error('Method not allowed', 405);
}

?>
