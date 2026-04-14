<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Companies Management API
 */






requireAdmin();

$requestMethod = $_SERVER['REQUEST_METHOD'];
if ($requestMethod === 'POST' && isset($_POST['_method'])) {
    $overrideMethod = strtoupper(trim($_POST['_method']));
    if (in_array($overrideMethod, ['PUT', 'DELETE'])) {
        $requestMethod = $overrideMethod;
        error_log("Companies - Method override detected: $overrideMethod");
    }
}

if ($requestMethod === 'GET') {
    try {
        error_log("Companies - GET request");
        $companies = fetchAll("SELECT * FROM companies ORDER BY sort_order ASC");
        error_log("Companies - Retrieved " . count($companies) . " companies");
        $companies = array_map(function($item) { return mapFields($item); }, $companies);
        error_log("Companies - Response: " . json_encode($companies));
        success('Companies retrieved', $companies);
    } catch (Exception $e) {
        error_log("Companies - GET Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'POST') {
    try {
        error_log("Companies - POST request");
        
        $name = isset($_POST['name']) ? trim($_POST['name']) : '';
        if (empty($name)) {
            error_log("Companies - Company name is required");
            error('Company name is required', 400);
        }
        
        $existing = fetchOne("SELECT id FROM companies WHERE name = ?", [$name], 's');
        if ($existing) {
            error_log("Companies - Company already exists: $name");
            error('Company already exists', 409);
        }
        
        $logo = null;
        if (isset($_FILES['logo']) && $_FILES['logo']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Companies - Uploading logo");
            $upload = uploadImage($_FILES['logo'], 'companies');
            if (!$upload['success']) {
                error_log("Companies - Logo upload failed: " . $upload['error']);
                error($upload['error'], 400);
            }
            error_log("Companies - Logo uploaded: " . $upload['path']);
            $logo = $upload['path'];
        }
        
        $description = isset($_POST['description']) ? trim($_POST['description']) : '';
        $website = isset($_POST['website']) ? trim($_POST['website']) : '';
        $sort_order = isset($_POST['sort_order']) ? intval($_POST['sort_order']) : 0;
        error_log("Companies - Creating company: Name=$name, Website=$website, Order=$sort_order");
        
        $stmt = $conn->prepare(
            "INSERT INTO companies (name, logo, description, website, sort_order, active, created_at) 
             VALUES (?, ?, ?, ?, ?, 1, NOW())"
        );
        
        $stmt->bind_param('ssssi', $name, $logo, $description, $website, $sort_order);
        $stmt->execute();
        error_log("Companies - Company created with ID: " . $conn->insert_id);
        
        $id = $conn->insert_id;
        $stmt->close();
        
        $company = fetchOne("SELECT * FROM companies WHERE id = ?", [$id], 'i');
        error_log("Companies - Response: " . json_encode($company));
        success('Company created', mapFields($company));
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'PUT') {
    try {
        error_log("Companies - PUT request");
        
        $id = isset($_POST['id']) ? intval($_POST['id']) : 0;
        error_log("Companies - Updating company ID: $id");
        
        $company = fetchOne("SELECT * FROM companies WHERE id = ?", [$id], 'i');
        
        if (!$company) {
            error_log("Companies - Company not found with ID: $id");
            error('Company not found', 404);
        }
        
        $logo = $company['logo'];
        if (isset($_FILES['logo']) && $_FILES['logo']['error'] !== UPLOAD_ERR_NO_FILE) {
            error_log("Companies - Uploading new logo");
            $upload = uploadImage($_FILES['logo'], 'companies');
            if (!$upload['success']) {
                error_log("Companies - Logo upload failed: " . $upload['error']);
                error($upload['error'], 400);
            }
            error_log("Companies - New logo uploaded: " . $upload['path']);
            if ($company['logo']) {
                error_log("Companies - Deleting old logo: " . $company['logo']);
                deleteImage($company['logo']);
            }
            $logo = $upload['path'];
        }
        
        $name = isset($_POST['name']) ? trim($_POST['name']) : $company['name'];
        $description = isset($_POST['description']) ? trim($_POST['description']) : $company['description'];
        $website = isset($_POST['website']) ? trim($_POST['website']) : $company['website'];
        $sort_order = isset($_POST['sort_order']) ? intval($_POST['sort_order']) : $company['sort_order'];
        error_log("Companies - New values: Name=$name, Website=$website, Order=$sort_order");
        
        $stmt = $conn->prepare("UPDATE companies SET name = ?, logo = ?, description = ?, website = ?, sort_order = ?, updated_at = NOW() WHERE id = ?");
        $stmt->bind_param('ssssii', $name, $logo, $description, $website, $sort_order, $id);
        $stmt->execute();
        error_log("Companies - Update executed successfully");
        $stmt->close();
        
        $updated = fetchOne("SELECT * FROM companies WHERE id = ?", [$id], 'i');
        error_log("Companies - Updated response: " . json_encode($updated));
        success('Company updated', mapFields($updated));
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($requestMethod === 'DELETE') {
    try {
        error_log("Companies - DELETE request");

        $rawInput = file_get_contents("php://input");
        $deletePayload = json_decode($rawInput, true);
        
        $id = isset($_GET['id']) ? intval($_GET['id']) : intval($deletePayload['id'] ?? 0);
        error_log("Companies - Deleting company ID: $id");

        if ($id <= 0) {
            error('Company ID is required', 400);
        }
        
        $company = fetchOne("SELECT * FROM companies WHERE id = ?", [$id], 'i');
        
        if (!$company) {
            error_log("Companies - Company not found for deletion, ID: $id");
            error('Company not found', 404);
        }
        
        if ($company['logo']) {
            error_log("Companies - Deleting logo: " . $company['logo']);
            deleteImage($company['logo']);
        }
        
        $stmt = $conn->prepare("DELETE FROM companies WHERE id = ?");
        $stmt->bind_param('i', $id);
        $stmt->execute();
        error_log("Companies - Delete executed successfully, rows affected: " . $stmt->affected_rows);
        $stmt->close();
        
        success('Company deleted', ['id' => $id]);
    } catch (Exception $e) {
        error_log("Companies - Exception: " . $e->getMessage() . " " . $e->getTraceAsString());
        error('Server error: ' . $e->getMessage(), 500);
    }
} else {
    error('Method not allowed', 405);
}

?>
