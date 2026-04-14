-- I-Tech System Database Setup
-- Database: itech_db
-- Run this SQL file in phpMyAdmin or MySQL client to set up the database schema

-- Create database
CREATE DATABASE IF NOT EXISTS itech_db;
USE itech_db;

-- ===========================
-- USERS TABLE (Admin & Students)
-- ===========================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fullName VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    gender VARCHAR(50),
    address VARCHAR(500),
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    profile_photo VARCHAR(255),  -- File path stored in /uploads/users/
    role ENUM('admin', 'student') DEFAULT 'student',
    courseInterested VARCHAR(255),  -- Course the student is interested in
    enrollmentStatus ENUM('enrolled', 'not-enrolled', 'pending') DEFAULT 'not-enrolled',  -- Student enrollment status
    admission_date TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_role (role),
    INDEX idx_created (created_at)
);

-- ===========================
-- COURSES TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL UNIQUE,
    duration VARCHAR(100),
    fees DECIMAL(10, 2),
    description LONGTEXT,
    overview_title VARCHAR(255),
    overview_description LONGTEXT,
    syllabus LONGTEXT,
    faqs LONGTEXT,
    image VARCHAR(255),  -- File path instead of base64
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_course_title (title),
    INDEX idx_created (created_at)
);

-- ===========================
-- COURSE TOPICS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS course_topics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    topic_title VARCHAR(255) NOT NULL,
    topic_description LONGTEXT,
    topic_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    INDEX idx_course_id (course_id),
    INDEX idx_topic_order (topic_order)
);

-- ===========================
-- ENROLLMENTS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS enrollments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    enrollment_status ENUM('pending', 'active', 'completed', 'dropped') DEFAULT 'pending',
    admission_date TIMESTAMP NULL,
    completion_date TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_enrollment (student_id, course_id),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    INDEX idx_student_id (student_id),
    INDEX idx_course_id (course_id)
);

-- ===========================
-- PAYMENTS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    total_fees DECIMAL(10, 2) NOT NULL,
    paid_amount DECIMAL(10, 2) DEFAULT 0,
    remaining_amount DECIMAL(10, 2) GENERATED ALWAYS AS (total_fees - paid_amount) STORED,
    payment_status ENUM('pending', 'partial', 'completed') DEFAULT 'pending',
    transaction_id VARCHAR(255),
    payment_date TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    INDEX idx_student_id (student_id),
    INDEX idx_course_id (course_id),
    INDEX idx_payment_status (payment_status)
);

-- ===========================
-- BANNERS TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS banners (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255),
    image VARCHAR(255) NOT NULL,  -- File path instead of base64
    link VARCHAR(500),
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_created (created_at),
    INDEX idx_active (active)
);

-- ===========================
-- GALLERY TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS gallery (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255),
    image VARCHAR(255) NOT NULL,
    description LONGTEXT,
    sort_order INT DEFAULT 0,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sort_order (sort_order),
    INDEX idx_active (active)
);

-- ===========================
-- COMPANIES TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS companies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    logo VARCHAR(255),
    description LONGTEXT,
    website VARCHAR(500),
    sort_order INT DEFAULT 0,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sort_order (sort_order),
    INDEX idx_active (active)
);

-- ===========================
-- LIFE AT I-TECH TABLE
-- ===========================
CREATE TABLE IF NOT EXISTS life_at_itech (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    image VARCHAR(255),
    description LONGTEXT,
    sort_order INT DEFAULT 0,
    active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sort_order (sort_order),
    INDEX idx_active (active)
);

-- ===========================
-- CONTACT MESSAGES TABLE
-- ===========================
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

-- ===========================
-- INDEXES
-- ===========================
-- All indexes are defined inline within their respective table creation statements above.
-- This ensures consistency, prevents duplicate index creation, and improves maintainability.

-- Sample data - Admin user (for testing)
-- Email: admin@itech.com, Password: Admin@123
-- NOTE: The password hash below is a valid bcrypt hash but for demonstration only.
-- Generate fresh hash using: php -r "echo password_hash('Admin@123', PASSWORD_BCRYPT);"
INSERT INTO users (fullName, email, password, phone, role) 
VALUES (
    'Admin User',
    'admin@itech.com',
    '$2y$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36DRcT36',
    '9999999999',
    'admin'
) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id);

-- Sample data - Sample courses
INSERT INTO courses (title, duration, fees, description, syllabus) VALUES
('Web Development', '3 Months', 15000, 'Learn HTML, CSS, JavaScript, React and build modern web applications', 'HTML5, CSS3, JavaScript, React 19, Node.js, Databases'),
('Python Programming', '2 Months', 12000, 'Master Python from basics to advanced including data structures and OOP', 'Basics, Functions, OOP, Collections, File Handling, Modules'),
('Mobile App Development', '3 Months', 18000, 'Build iOS and Android apps using React Native', 'React Native, Expo, Navigation, APIs, Firebase'),
('Data Science', '4 Months', 20000, 'Learn data analysis, visualization, and machine learning', 'Python, Pandas, NumPy, Matplotlib, Scikit-learn, TensorFlow'),
('Digital Marketing', '2 Months', 10000, 'SEO, SEM, Social Media Marketing, Content Marketing', 'SEO Basics, Google Ads, Social Media, Analytics');

-- Sample data - Course topics based on sample courses
INSERT INTO course_topics (course_id, topic_title, topic_description, topic_order)
SELECT c.id, t.topic_title, t.topic_description, t.topic_order
FROM courses c
JOIN (
        SELECT 'HTML5 Foundations' AS topic_title, 'Semantic tags, forms, and page structure' AS topic_description, 1 AS topic_order
        UNION ALL SELECT 'CSS3 Styling', 'Responsive layouts, Flexbox, Grid, and animations', 2
        UNION ALL SELECT 'JavaScript Essentials', 'Core language concepts, DOM handling, and ES6+ features', 3
        UNION ALL SELECT 'React 19 Fundamentals', 'Components, props, state management, and hooks', 4
        UNION ALL SELECT 'Node.js Backend Basics', 'API creation, middleware usage, and server-side logic', 5
        UNION ALL SELECT 'Databases Integration', 'SQL and NoSQL basics with CRUD operations', 6
) t
WHERE c.title = 'Web Development'
    AND NOT EXISTS (
            SELECT 1
            FROM course_topics ct
            WHERE ct.course_id = c.id
                AND ct.topic_title = t.topic_title
    );

INSERT INTO course_topics (course_id, topic_title, topic_description, topic_order)
SELECT c.id, t.topic_title, t.topic_description, t.topic_order
FROM courses c
JOIN (
        SELECT 'Python Basics' AS topic_title, 'Syntax, variables, data types, and control flow' AS topic_description, 1 AS topic_order
        UNION ALL SELECT 'Functions and Scope', 'Function definitions, arguments, returns, and scope rules', 2
        UNION ALL SELECT 'Object-Oriented Programming', 'Classes, objects, inheritance, and polymorphism', 3
        UNION ALL SELECT 'Collections and Iterables', 'Lists, tuples, sets, dictionaries, and iteration patterns', 4
        UNION ALL SELECT 'File Handling and Exceptions', 'Reading and writing files with error handling patterns', 5
        UNION ALL SELECT 'Modules and Packages', 'Code organization, imports, and reusable package structure', 6
) t
WHERE c.title = 'Python Programming'
    AND NOT EXISTS (
            SELECT 1
            FROM course_topics ct
            WHERE ct.course_id = c.id
                AND ct.topic_title = t.topic_title
    );

INSERT INTO course_topics (course_id, topic_title, topic_description, topic_order)
SELECT c.id, t.topic_title, t.topic_description, t.topic_order
FROM courses c
JOIN (
        SELECT 'React Native Fundamentals' AS topic_title, 'Core components, styling, and app structure' AS topic_description, 1 AS topic_order
        UNION ALL SELECT 'Expo Tooling and Setup', 'Project setup, device testing, and build workflows', 2
        UNION ALL SELECT 'Navigation Patterns', 'Stack, tab, and drawer navigation strategies', 3
        UNION ALL SELECT 'API Integration', 'Fetching remote data and state-driven UI updates', 4
        UNION ALL SELECT 'Firebase Services', 'Authentication, database usage, and push notifications', 5
) t
WHERE c.title = 'Mobile App Development'
    AND NOT EXISTS (
            SELECT 1
            FROM course_topics ct
            WHERE ct.course_id = c.id
                AND ct.topic_title = t.topic_title
    );

INSERT INTO course_topics (course_id, topic_title, topic_description, topic_order)
SELECT c.id, t.topic_title, t.topic_description, t.topic_order
FROM courses c
JOIN (
        SELECT 'Python for Data Analysis' AS topic_title, 'Data cleaning and analysis fundamentals using Python' AS topic_description, 1 AS topic_order
        UNION ALL SELECT 'Pandas Data Manipulation', 'DataFrames, filtering, joins, and aggregation', 2
        UNION ALL SELECT 'NumPy Numerical Computing', 'Arrays, vectorized operations, and linear algebra basics', 3
        UNION ALL SELECT 'Matplotlib Visualization', 'Charts, plots, and storytelling with visual data', 4
        UNION ALL SELECT 'Scikit-learn ML Basics', 'Model training, evaluation, and validation workflows', 5
        UNION ALL SELECT 'TensorFlow Fundamentals', 'Neural network basics and introductory deep learning', 6
) t
WHERE c.title = 'Data Science'
    AND NOT EXISTS (
            SELECT 1
            FROM course_topics ct
            WHERE ct.course_id = c.id
                AND ct.topic_title = t.topic_title
    );

INSERT INTO course_topics (course_id, topic_title, topic_description, topic_order)
SELECT c.id, t.topic_title, t.topic_description, t.topic_order
FROM courses c
JOIN (
        SELECT 'SEO Basics' AS topic_title, 'On-page and off-page optimization principles' AS topic_description, 1 AS topic_order
        UNION ALL SELECT 'Google Ads Campaigns', 'Search campaign setup, targeting, and bidding', 2
        UNION ALL SELECT 'Social Media Marketing', 'Platform strategy, content planning, and engagement', 3
        UNION ALL SELECT 'Analytics and Reporting', 'Traffic analysis, conversion tracking, and reporting KPIs', 4
) t
WHERE c.title = 'Digital Marketing'
    AND NOT EXISTS (
            SELECT 1
            FROM course_topics ct
            WHERE ct.course_id = c.id
                AND ct.topic_title = t.topic_title
    );

-- Sample data - Sample banners (with proper image paths)
INSERT INTO banners (title, image, link, active) VALUES
('Summer Special Offer', 'banners/summer_offer.jpg', '/courses', 1),
('New Batch Starting', 'banners/new_batch.jpg', '/contact', 1),
('Learn from Industry Experts', 'banners/experts.jpg', '/about', 1);

-- Display tables to verify setup
SELECT 'Users Table' as 'Table Info';
DESCRIBE users;

SELECT 'Courses Table' as 'Table Info';
DESCRIBE courses;

SELECT 'Banners Table' as 'Table Info';
DESCRIBE banners;
