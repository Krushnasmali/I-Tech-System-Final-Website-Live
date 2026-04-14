<?php
require_once __DIR__ . '/db.php';

/**
 * Admin Course Topics Management API
 * GET - List all topics, list by course, or get by id
 * POST - Add topic to course
 * PUT - Update topic
 * DELETE - Delete topic
 */





requireAdmin();

function normalizeTopicPayload($topic) {
    if (!$topic) {
        return null;
    }

    $topic['course_id'] = isset($topic['course_id']) ? intval($topic['course_id']) : null;
    $topic['topic_order'] = isset($topic['topic_order']) ? intval($topic['topic_order']) : 0;
    $topic['title'] = $topic['topic_title'] ?? '';
    $topic['description'] = $topic['topic_description'] ?? '';
    $topic['order'] = $topic['topic_order'];

    return $topic;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        if (isset($_GET['id'])) {
            $topic_id = intval($_GET['id']);
            if ($topic_id <= 0) {
                error('Topic ID is required', 400);
            }

            $topic = fetchOne(
                "SELECT ct.*, c.title AS course_title
                 FROM course_topics ct
                 JOIN courses c ON ct.course_id = c.id
                 WHERE ct.id = ?",
                [$topic_id],
                'i'
            );

            if (!$topic) {
                error('Topic not found', 404);
            }

            success('Topic retrieved', normalizeTopicPayload($topic));
        }

        if (isset($_GET['course_id'])) {
            $course_id = intval($_GET['course_id']);

            if ($course_id <= 0) {
                error('Course ID is required', 400);
            }

            if (!courseExists($course_id)) {
                error('Course not found', 404);
            }

            $topics = getCourseTopics($course_id);
            success('Topics retrieved', $topics);
        }

        $topics = fetchAll(
            "SELECT ct.*, c.title AS course_title
             FROM course_topics ct
             JOIN courses c ON ct.course_id = c.id
             ORDER BY c.title ASC, ct.topic_order ASC, ct.id ASC"
        );

        $topics = array_map('normalizeTopicPayload', $topics);
        success('Topics retrieved', $topics);
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        $rawInput = file_get_contents('php://input');
        $data = json_decode($rawInput, true);

        if (!is_array($data)) {
            error('Invalid JSON format', 400);
        }

        $course_id = intval($data['course_id'] ?? 0);
        $topic_title = trim((string)($data['topic_title'] ?? $data['title'] ?? ''));
        $topic_description = trim((string)($data['topic_description'] ?? $data['description'] ?? ''));
        $topic_order = intval($data['topic_order'] ?? $data['order'] ?? 0);

        if ($course_id <= 0 || $topic_title === '') {
            error('Course ID and topic title are required', 400);
        }

        if (!courseExists($course_id)) {
            error('Course not found', 404);
        }

        $stmt = $conn->prepare(
            "INSERT INTO course_topics (course_id, topic_title, topic_description, topic_order, created_at)
             VALUES (?, ?, ?, ?, NOW())"
        );

        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }

        $stmt->bind_param('issi', $course_id, $topic_title, $topic_description, $topic_order);

        if (!$stmt->execute()) {
            error('Failed to add topic: ' . $stmt->error, 500);
        }

        $topic_id = intval($conn->insert_id);
        $stmt->close();

        $topic = fetchOne(
            "SELECT ct.*, c.title AS course_title
             FROM course_topics ct
             JOIN courses c ON ct.course_id = c.id
             WHERE ct.id = ?",
            [$topic_id],
            'i'
        );

        success('Topic added successfully', normalizeTopicPayload($topic));
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    try {
        $rawInput = file_get_contents('php://input');
        $data = json_decode($rawInput, true);

        if (!is_array($data)) {
            error('Invalid JSON format', 400);
        }

        $topic_id = intval($data['id'] ?? 0);
        if ($topic_id <= 0) {
            error('Topic ID is required', 400);
        }

        $topic = fetchOne("SELECT * FROM course_topics WHERE id = ?", [$topic_id], 'i');
        if (!$topic) {
            error('Topic not found', 404);
        }

        $course_id = intval($data['course_id'] ?? $topic['course_id']);
        if ($course_id <= 0 || !courseExists($course_id)) {
            error('Course not found', 404);
        }

        $topic_title = isset($data['topic_title']) || isset($data['title'])
            ? trim((string)($data['topic_title'] ?? $data['title']))
            : trim((string)$topic['topic_title']);

        if ($topic_title === '') {
            error('Topic title is required', 400);
        }

        $topic_description = isset($data['topic_description']) || isset($data['description'])
            ? trim((string)($data['topic_description'] ?? $data['description']))
            : trim((string)$topic['topic_description']);

        $topic_order = isset($data['topic_order']) || isset($data['order'])
            ? intval($data['topic_order'] ?? $data['order'])
            : intval($topic['topic_order']);

        $stmt = $conn->prepare(
            "UPDATE course_topics
             SET course_id = ?, topic_title = ?, topic_description = ?, topic_order = ?, updated_at = NOW()
             WHERE id = ?"
        );

        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }

        $stmt->bind_param('issii', $course_id, $topic_title, $topic_description, $topic_order, $topic_id);

        if (!$stmt->execute()) {
            error('Failed to update topic: ' . $stmt->error, 500);
        }

        $stmt->close();

        $updated = fetchOne(
            "SELECT ct.*, c.title AS course_title
             FROM course_topics ct
             JOIN courses c ON ct.course_id = c.id
             WHERE ct.id = ?",
            [$topic_id],
            'i'
        );

        success('Topic updated successfully', normalizeTopicPayload($updated));
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

elseif ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    try {
        $rawInput = file_get_contents('php://input');
        $data = json_decode($rawInput, true);
        if (!is_array($data)) {
            $data = [];
        }

        $topic_id = isset($_GET['id']) ? intval($_GET['id']) : intval($data['id'] ?? 0);
        if ($topic_id <= 0) {
            error('Topic ID is required', 400);
        }

        $topic = fetchOne("SELECT * FROM course_topics WHERE id = ?", [$topic_id], 'i');
        if (!$topic) {
            error('Topic not found', 404);
        }

        $stmt = $conn->prepare("DELETE FROM course_topics WHERE id = ?");
        if (!$stmt) {
            error('Database error: ' . $conn->error, 500);
        }

        $stmt->bind_param('i', $topic_id);

        if (!$stmt->execute()) {
            error('Failed to delete topic: ' . $stmt->error, 500);
        }

        $stmt->close();
        success('Topic deleted successfully', ['id' => $topic_id]);
    } catch (Exception $e) {
        error('Server error: ' . $e->getMessage(), 500);
    }
}

else {
    error('Method not allowed', 405);
}

?>