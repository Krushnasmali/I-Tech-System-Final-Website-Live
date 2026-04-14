<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Contact Messages API
 * GET /api/admin/contact-messages.php
 */




requireAdmin();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    error('Method not allowed', 405);
}

try {
    $createTableSql =
        "CREATE TABLE IF NOT EXISTS contact_messages (
            id INT AUTO_INCREMENT PRIMARY KEY,
            student_id INT NULL,
            full_name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            phone VARCHAR(20),
            subject VARCHAR(255) NOT NULL,
            message LONGTEXT NOT NULL,
            status ENUM('new', 'read', 'replied') DEFAULT 'new',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_contact_status (status),
            INDEX idx_contact_created (created_at),
            INDEX idx_contact_email (email)
        )";

    if (!$conn->query($createTableSql)) {
        error('Failed to prepare contact message storage: ' . $conn->error, 500);
    }

    $status = strtolower(trim((string)($_GET['status'] ?? 'all')));
    $search = trim((string)($_GET['search'] ?? ''));

    $query =
        "SELECT cm.*, u.fullName AS student_name, u.email AS student_account_email
         FROM contact_messages cm
         LEFT JOIN users u ON cm.student_id = u.id";

    $whereClauses = [];
    $params = [];
    $types = '';

    if (in_array($status, ['new', 'read', 'replied'], true)) {
        $whereClauses[] = 'cm.status = ?';
        $params[] = $status;
        $types .= 's';
    }

    if ($search !== '') {
        $whereClauses[] = '(cm.full_name LIKE ? OR cm.email LIKE ? OR cm.subject LIKE ? OR cm.message LIKE ?)';
        $searchLike = '%' . $search . '%';
        $params[] = $searchLike;
        $params[] = $searchLike;
        $params[] = $searchLike;
        $params[] = $searchLike;
        $types .= 'ssss';
    }

    if (!empty($whereClauses)) {
        $query .= ' WHERE ' . implode(' AND ', $whereClauses);
    }

    $query .= ' ORDER BY cm.created_at DESC';

    $messages = fetchAll($query, $params, $types);
    success('Contact messages retrieved', $messages);
} catch (Exception $e) {
    error('Server error: ' . $e->getMessage(), 500);
}

?>