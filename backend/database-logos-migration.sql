-- Migration to add course_logos table
USE itech_db;

CREATE TABLE IF NOT EXISTS course_logos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    logo VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    INDEX idx_course_id (course_id)
);
