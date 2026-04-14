-- ===========================
-- CATEGORIES MIGRATION
-- Add category system to courses
-- ===========================

USE itech_db;

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    status TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_name (name)
);

-- Add category_id column to courses table
ALTER TABLE courses 
ADD COLUMN IF NOT EXISTS category_id INT NULL AFTER title,
ADD INDEX idx_category_id (category_id);

-- Add foreign key constraint with SET NULL on delete
ALTER TABLE courses
ADD CONSTRAINT fk_courses_category 
FOREIGN KEY (category_id) REFERENCES categories(id) 
ON DELETE SET NULL;

-- Insert sample categories
INSERT INTO categories (name, status) VALUES
('Programming', 1),
('Web Development', 1),
('Mobile Development', 1),
('Data Science', 1),
('Marketing', 1)
ON DUPLICATE KEY UPDATE id=id;

-- Update existing courses with categories (optional - for sample data)
UPDATE courses SET category_id = (SELECT id FROM categories WHERE name = 'Web Development' LIMIT 1) WHERE title = 'Web Development';
UPDATE courses SET category_id = (SELECT id FROM categories WHERE name = 'Programming' LIMIT 1) WHERE title = 'Python Programming';
UPDATE courses SET category_id = (SELECT id FROM categories WHERE name = 'Mobile Development' LIMIT 1) WHERE title = 'Mobile App Development';
UPDATE courses SET category_id = (SELECT id FROM categories WHERE name = 'Data Science' LIMIT 1) WHERE title = 'Data Science';
UPDATE courses SET category_id = (SELECT id FROM categories WHERE name = 'Marketing' LIMIT 1) WHERE title = 'Digital Marketing';

SELECT 'Categories migration completed successfully!' as Status;
