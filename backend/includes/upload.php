<?php
/**
 * Image Upload Utility Functions
 * Handles file uploads with validation and security
 */

// ===========================
// CONFIGURATION
// ===========================
define('ALLOWED_IMAGE_TYPES', ['jpg', 'jpeg', 'png']);
define('MAX_IMAGE_SIZE', 5 * 1024 * 1024); // 5MB
define('UPLOAD_DIR_USERS', __DIR__ . '/../uploads/users/');
define('UPLOAD_DIR_COURSES', __DIR__ . '/../uploads/courses/');
define('UPLOAD_DIR_BANNERS', __DIR__ . '/../uploads/banners/');
define('UPLOAD_DIR_GALLERY', __DIR__ . '/../uploads/gallery/');
define('UPLOAD_DIR_COMPANIES', __DIR__ . '/../uploads/companies/');

// ===========================
// INITIALIZATION
// ===========================

/**
 * Initialize all upload directories
 */
function initializeUploadDirs() {
    $dirs = [
        UPLOAD_DIR_USERS,
        UPLOAD_DIR_COURSES,
        UPLOAD_DIR_BANNERS,
        UPLOAD_DIR_GALLERY,
        UPLOAD_DIR_COMPANIES
    ];
    
    foreach ($dirs as $dir) {
        if (!is_dir($dir)) {
            if (!mkdir($dir, 0755, true)) {
                return ['success' => false, 'error' => "Failed to create directory: $dir"];
            }
        }
        
        // Verify directory is writable
        if (!is_writable($dir)) {
            return ['success' => false, 'error' => "Directory not writable: $dir"];
        }
    }
    
    return ['success' => true];
}

// Initialize directories on include
initializeUploadDirs();

// ===========================
// FILE VALIDATION
// ===========================

/**
 * Generate unique filename with original extension
 */
function generateUniqueFilename($original_name) {
    $ext = strtolower(pathinfo($original_name, PATHINFO_EXTENSION));
    $timestamp = time();
    $random = bin2hex(random_bytes(8));
    return "{$timestamp}_{$random}.{$ext}";
}

/**
 * Validate uploaded image file
 */
function validateImageFile($file) {
    // Check if file was uploaded
    if (!isset($file) || $file['error'] === UPLOAD_ERR_NO_FILE) {
        return ['valid' => false, 'error' => 'No file uploaded'];
    }
    
    // Check for upload errors
    if ($file['error'] !== UPLOAD_ERR_OK) {
        $errors = [
            UPLOAD_ERR_INI_SIZE => 'File exceeds php.ini upload_max_filesize',
            UPLOAD_ERR_FORM_SIZE => 'File exceeds form MAX_FILE_SIZE',
            UPLOAD_ERR_PARTIAL => 'File was only partially uploaded',
            UPLOAD_ERR_NO_TMP_DIR => 'Missing temporary folder',
            UPLOAD_ERR_CANT_WRITE => 'Failed to write file to disk',
            UPLOAD_ERR_EXTENSION => 'File upload stopped by extension'
        ];
        $message = $errors[$file['error']] ?? 'Unknown upload error';
        return ['valid' => false, 'error' => $message];
    }
    
    // Check file size
    if ($file['size'] > MAX_IMAGE_SIZE) {
        $max_mb = MAX_IMAGE_SIZE / (1024 * 1024);
        return ['valid' => false, 'error' => "File size exceeds {$max_mb}MB limit"];
    }
    
    if ($file['size'] == 0) {
        return ['valid' => false, 'error' => 'File is empty'];
    }
    
    // Check file extension
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, ALLOWED_IMAGE_TYPES)) {
        $allowed = implode(', ', array_map('strtoupper', ALLOWED_IMAGE_TYPES));
        return ['valid' => false, 'error' => "Only $allowed files allowed"];
    }
    
    // Verify MIME type
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);
    
    $allowed_mimes = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png'
    ];
    
    if (!isset($allowed_mimes[$mime])) {
        return ['valid' => false, 'error' => 'Invalid image file or corrupted'];
    }
    
    return ['valid' => true];
}

// ===========================
// FILE UPLOAD
// ===========================

/**
 * Upload image to specified directory
 * 
 * @param array $file $_FILES['image']
 * @param string $directory Directory key (users, courses, banners, gallery, companies)
 * @return array ['success' => bool, 'path' => string or 'error' => string]
 */
function uploadImage($file, $directory = 'courses') {
    // Validate file
    $validation = validateImageFile($file);
    if (!$validation['valid']) {
        return ['success' => false, 'error' => $validation['error']];
    }
    
    // Get upload directory
    $upload_dir = getUploadDir($directory);
    if (!$upload_dir) {
        return ['success' => false, 'error' => 'Invalid upload directory'];
    }
    
    // Generate unique filename
    $filename = generateUniqueFilename($file['name']);
    $filepath = $upload_dir . $filename;
    
    // Move uploaded file
    if (!move_uploaded_file($file['tmp_name'], $filepath)) {
        return ['success' => false, 'error' => 'Failed to save file'];
    }
    
    // Set proper permissions
    chmod($filepath, 0644);
    
    // Return relative path for storage in database
    $relativePath = 'uploads/' . basename($upload_dir) . '/' . $filename;
    
    return [
        'success' => true,
        'path' => $relativePath,
        'filename' => $filename,
        'url' => BASE_URL . ltrim($relativePath, '/')
    ];
}

/**
 * Get upload directory path by key
 */
function getUploadDir($directory) {
    $dirs = [
        'users' => UPLOAD_DIR_USERS,
        'courses' => UPLOAD_DIR_COURSES,
        'banners' => UPLOAD_DIR_BANNERS,
        'gallery' => UPLOAD_DIR_GALLERY,
        'companies' => UPLOAD_DIR_COMPANIES
    ];
    
    return $dirs[$directory] ?? null;
}

/**
 * Get upload directory URL prefix by key
 */
function getUploadUrlPrefix($directory) {
    $prefixes = [
        'users' => 'uploads/users',
        'courses' => 'uploads/courses',
        'banners' => 'uploads/banners',
        'gallery' => 'uploads/gallery',
        'companies' => 'uploads/companies'
    ];
    
    return $prefixes[$directory] ?? null;
}

// ===========================
// FILE DELETION
// ===========================

/**
 * Delete image file
 * 
 * @param string $relativePath Relative path like 'uploads/courses/12345.jpg'
 * @return array ['success' => bool, 'error' => string (if error)]
 */
function deleteImage($relativePath) {
    if (empty($relativePath)) {
        return ['success' => false, 'error' => 'No file path provided'];
    }
    
    // Build absolute path
    $absolutePath = __DIR__ . '/../' . $relativePath;
    
    // Security: Ensure path is within uploads directory
    $realPath = realpath($absolutePath);
    $uploadsPath = realpath(__DIR__ . '/../uploads');
    
    if (!$realPath || strpos($realPath, $uploadsPath) !== 0) {
        return ['success' => false, 'error' => 'Invalid file path'];
    }
    
    // Delete file if exists
    if (file_exists($realPath)) {
        if (!unlink($realPath)) {
            return ['success' => false, 'error' => 'Failed to delete file'];
        }
    }
    
    return ['success' => true];
}

/**
 * Delete multiple images
 */
function deleteImages($paths) {
    $results = [];
    foreach ($paths as $path) {
        $results[] = deleteImage($path);
    }
    return $results;
}

// ===========================
// UTILITY FUNCTIONS
// ===========================

/**
 * Check if image exists
 */
function imageExists($relativePath) {
    if (empty($relativePath)) {
        return false;
    }
    
    $absolutePath = __DIR__ . '/../' . $relativePath;
    return file_exists($absolutePath);
}

/**
 * Get image file size
 */
function uploadGetImageSize($relativePath) {
    if (!imageExists($relativePath)) {
        return 0;
    }
    
    $absolutePath = __DIR__ . '/../' . $relativePath;
    return filesize($absolutePath);
}

/**
 * Get image dimensions
 */
function uploadGetImageDimensions($relativePath) {
    if (!imageExists($relativePath)) {
        return null;
    }
    
    $absolutePath = __DIR__ . '/../' . $relativePath;
    $imageSize = getimagesize($absolutePath);
    
    if ($imageSize === false) {
        return null;
    }
    
    return [
        'width' => $imageSize[0],
        'height' => $imageSize[1],
        'mime' => $imageSize['mime']
    ];
}

/**
 * Replace old image with new one
 */
function replaceImage($oldPath, $newFile, $directory) {
    // Delete old image if it exists
    if (!empty($oldPath)) {
        deleteImage($oldPath);
    }
    
    // Upload new image
    return uploadImage($newFile, $directory);
}

?>
