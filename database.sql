CREATE DATABASE SUNBEAM;
USE SUNBEAM;


CREATE TABLE courses (course_id INT PRIMARY KEY AUTO_INCREMENT, course_name VARCHAR(150),description TEXT, start_date DATE, end_date DATE, total_planned_hours DECIMAL(8,3), status ENUM('Pending','Completed','Rejected') DEFAULT 'Pending');
CREATE TABLE module(module_id INT PRIMARY KEY ,course_id INT REFERENCES courses(course_id),module_name VARCHAR(150), description TEXT, planned_hours DECIMAL(8,2), status ENUM('Pending','Completed','Rejected') DEFAULT 'Pending');
CREATE TABLE schedules(schedule_id INT PRIMARY KEY AUTO_INCREMENT, course_id INT REFERENCES courses(course_id), module_id INT REFERENCES module(module_id),
                        staff_id INT, schedule_date DATE, start_time TIME, end_time TIME, session_type ENUM('Lab','Lecture') DEFAULT 'Lab',
                        topic VARCHAR(255), status ENUM('Pending','Completed','Rejected') DEFAULT 'Pending', created_by INT, created_at TIMESTAMP
                        );
                        
CREATE TABLE users(
                    user_id INT AUTO_INCREMENT PRIMARY KEY , name VARCHAR(100), email VARCHAR(100) UNIQUE, password VARCHAR(255) UNIQUE, phone VARCHAR(15), designation VARCHAR(100), role ENUM('Teacher','Admin') DEFAULT 'Teacher',
                     status ENUM('Pending','Completed','Rejected','Activate','Deactivate') DEFAULT 'Pending'
                   );

CREATE TABLE teaching_logs(
                            log_id INT PRIMARY KEY, schedule_id INT UNIQUE, staff_id INT, topics_covered TEXT, actual_start_time TIME, actual_end_time TIME, hourse_completed DECIMAL(5,2), remarks TEXT,
                            status ENUM('Completed','Pending','Rejected'), reviewed_by INT, rejection_reason TEXT, reviewed_at TIMESTAMP, submitted_at TIMESTAMP, updated_at TIMESTAMP
                            );

desc courses;
desc module;
desc schedules;
desc users;
desc teaching_logs;


INSERT INTO courses
(course_id, course_name, description, start_date, end_date, total_planned_hours, status)
VALUES
(1, 'Java Programming', 'Core Java and Object Oriented Programming', '2026-01-01', '2026-02-28', 60.000, 'Pending'),
(2, 'Python Programming', 'Python basics and advanced concepts', '2026-01-05', '2026-03-05', 50.000, 'Pending'),
(3, 'Web Development', 'HTML, CSS, JavaScript and PHP', '2026-01-10', '2026-03-10', 70.000, 'Completed'),
(4, 'Database Management', 'SQL and database concepts', '2026-01-15', '2026-02-25', 45.000, 'Pending'),
(5, 'Data Structures', 'Arrays, Linked Lists, Trees and Graphs', '2026-02-01', '2026-04-01', 80.000, 'Pending'),
(6, 'Machine Learning', 'Introduction to Machine Learning', '2026-02-10', '2026-04-15', 90.000, 'Rejected');

INSERT INTO module
(module_id, course_id, module_name, description, planned_hours, status)
VALUES
(101, 1, 'Java Basics', 'Introduction to Java and its features', 10.00, 'Completed'),
(102, 1, 'OOP Concepts', 'Classes, Objects, Inheritance and Polymorphism', 15.00, 'Pending'),
(103, 2, 'Python Fundamentals', 'Variables, Data Types and Loops', 12.00, 'Completed'),
(104, 3, 'HTML and CSS', 'Web page structure and styling', 20.00, 'Completed'),
(105, 4, 'SQL Queries', 'DDL, DML and DQL commands', 15.00, 'Pending'),
(106, 5, 'Data Structures Basics', 'Arrays, Stacks and Queues', 18.00, 'Pending');

INSERT INTO users
(user_id, name, email, password, phone, designation, role, status)
VALUES
(1, 'Rahul Patil', 'rahul@gmail.com', 'rahul123', '9876543210', 'Java Trainer', 'Teacher', 'Completed'),
(2, 'Priya Sharma', 'priya@gmail.com', 'priya123', '9876543211', 'Python Trainer', 'Teacher', 'Completed'),
(3, 'Amit Kulkarni', 'amit@gmail.com', 'amit123', '9876543212', 'Web Development Trainer', 'Teacher', 'Pending'),
(4, 'Sneha Joshi', 'sneha@gmail.com', 'sneha123', '9876543213', 'Database Trainer', 'Teacher', 'Completed'),
(5, 'Neha Desai', 'neha@gmail.com', 'neha123', '9876543214', 'Technical Lead', 'Admin', 'Completed'),
(6, 'Karan Shah', 'karan@gmail.com', 'karan123', '9876543215', 'ML Trainer', 'Teacher', 'Rejected');

INSERT INTO schedules
(schedule_id, course_id, module_id, staff_id, schedule_date, start_time, end_time, session_type, topic, status, created_by, created_at)
VALUES
(201, 1, 101, 1, '2026-01-02', '09:00:00', '11:00:00', 'Lecture', 'Introduction to Java', 'Completed', 5, CURRENT_TIMESTAMP),
(202, 1, 102, 1, '2026-01-04', '11:00:00', '13:00:00', 'Lab', 'Java OOP Practical', 'Pending', 5, CURRENT_TIMESTAMP),
(203, 2, 103, 2, '2026-01-06', '09:00:00', '12:00:00', 'Lab', 'Python Programming Basics', 'Completed', 5, CURRENT_TIMESTAMP),
(204, 3, 104, 3, '2026-01-12', '10:00:00', '12:00:00', 'Lecture', 'HTML and CSS Fundamentals', 'Completed', 5, CURRENT_TIMESTAMP),
(205, 4, 105, 4, '2026-01-18', '13:00:00', '15:00:00', 'Lab', 'SQL Query Practice', 'Pending', 5, CURRENT_TIMESTAMP),
(206, 5, 106, 1, '2026-02-03', '09:00:00', '11:00:00', 'Lecture', 'Introduction to Arrays', 'Rejected', 5, CURRENT_TIMESTAMP);

INSERT INTO teaching_logs
(log_id, schedule_id, staff_id, topics_covered, actual_start_time, actual_end_time, hourse_completed, remarks, status, reviewed_by, rejection_reason, reviewed_at, submitted_at, updated_at)
VALUES
(301, 201, 1, 'Introduction to Java, JVM and JDK', '09:00:00', '11:00:00', 2.00, 'Session completed successfully', 'Completed', 5, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

(302, 202, 1, 'Classes and Objects', '11:00:00', '12:30:00', 1.50, 'Practical session partially completed', 'Pending', NULL, NULL, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

(303, 203, 2, 'Variables, Data Types and Loops', '09:00:00', '12:00:00', 3.00, 'Students completed all exercises', 'Completed', 5, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

(304, 204, 3, 'HTML Tags and CSS Styling', '10:00:00', '12:00:00', 2.00, 'Session completed', 'Completed', 5, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

(305, 205, 4, 'DDL and DML Commands', '13:00:00', '14:00:00', 1.00, 'More practical work required', 'Pending', NULL, NULL, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

(306, 206, 1, 'Array Operations', '09:00:00', '10:00:00', 1.00, 'Session requires review', 'Rejected', 5, 'Topics were not covered completely', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT * FROM courses;

SELECT * FROM module;

SELECT * FROM users;

SELECT * FROM schedules;

SELECT * FROM teaching_logs;

