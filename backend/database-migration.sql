-- I-Tech System Database Migration
-- Apply these changes to an existing database to add missing columns

-- Add missing columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS courseInterested VARCHAR(255) COMMENT 'Course the student is interested in';
ALTER TABLE users ADD COLUMN IF NOT EXISTS enrollmentStatus ENUM('enrolled', 'not-enrolled', 'pending') DEFAULT 'not-enrolled' COMMENT 'Student enrollment status';

-- Add FAQs field to courses
ALTER TABLE courses ADD COLUMN IF NOT EXISTS faqs LONGTEXT COMMENT 'Course FAQs (JSON or line-separated question|answer pairs)';

-- Add dynamic overview content fields to courses
ALTER TABLE courses ADD COLUMN IF NOT EXISTS overview_title VARCHAR(255) COMMENT 'Heading for the course overview section on course details page';
ALTER TABLE courses ADD COLUMN IF NOT EXISTS overview_description LONGTEXT COMMENT 'Overview section body content (supports plain text or markdown)';

-- Ensure enrollments table supports pending requests
ALTER TABLE enrollments
MODIFY COLUMN enrollment_status ENUM('pending', 'active', 'completed', 'dropped') DEFAULT 'pending';

-- Add contact messages table
CREATE TABLE IF NOT EXISTS contact_messages (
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
);

-- Verify the changes
SELECT 'Users table migration complete. New columns:' as 'Migration Status';
DESCRIBE users;

SELECT 'Contact messages table migration complete. New table:' as 'Migration Status';
DESCRIBE contact_messages;
