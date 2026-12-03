-- =============================================================================
-- MASTER SEED DATA (02_seed.sql)
-- All passwords default to: 'secure_password123' (BCrypt Hashed)
-- Normalized schema compatible with 01_schema.sql
-- =============================================================================

USE online_exam_db;

-- 1. SEED SAAS HIERARCHY ACCOUNTS
INSERT INTO users (id, name, email, password, role, status, must_change_password, can_edit_profile, organization_name, roll, created_at, updated_at) VALUES
(1, 'Platform SuperAdmin', 'superadmin@cdac.in', '$2a$10$rZbc9.zZg7KqfH6W1iVkeOpvGj.w.C6L7L1/uVjAepKfeW7f0jM8a', 'ROLE_SUPERADMIN', 'ACTIVE', 0, 0, 'CDAC Portal HQ', 'EMP000', NOW(), NOW()),
(2, 'DPS Principal Admin', 'dps_admin@cdac.in', '$2a$10$rZbc9.zZg7KqfH6W1iVkeOpvGj.w.C6L7L1/uVjAepKfeW7f0jM8a', 'ROLE_FACULTY', 'ACTIVE', 0, 0, 'Delhi Public School', 'EMP101', NOW(), NOW()),
(3, 'Unverified Institute', 'pending_org@cdac.in', '$2a$10$rZbc9.zZg7KqfH6W1iVkeOpvGj.w.C6L7L1/uVjAepKfeW7f0jM8a', 'ROLE_ORG_ADMIN', 'PENDING', 0, 0, 'Apex Institute of Tech', 'EMP102', NOW(), NOW()),
(4, 'John Examiner', 'examiner@cdac.in', '$2a$10$rZbc9.zZg7KqfH6W1iVkeOpvGj.w.C6L7L1/uVjAepKfeW7f0jM8a', 'ROLE_FACULTY', 'ACTIVE', 0, 0, 'Delhi Public School', 'FAC201', NOW(), NOW()),
(5, 'Pankaj Student', 'pankaj@student.cdac.in', '$2a$10$rZbc9.zZg7KqfH6W1iVkeOpvGj.w.C6L7L1/uVjAepKfeW7f0jM8a', 'ROLE_STUDENT', 'ACTIVE', 0, 0, 'Delhi Public School', 'STU1001', NOW(), NOW());

-- 2. SEED SAMPLE QUESTIONS (normalized: options in question_options table)
INSERT INTO questions (id, type, topic, difficulty, marks, question_text, created_by, created_at, updated_at) VALUES
(1, 'MCQ', 'Core Java', 'Easy', 2, 'Which concept guarantees encapsulation in Java?', 2, NOW(), NOW());

INSERT INTO question_options (id, question_id, option_text, display_order, is_correct, explanation) VALUES
(1, 1, 'Polymorphism', 1, 0, 'Polymorphism allows one interface to represent different underlying forms.'),
(2, 1, 'Access Modifiers', 2, 1, 'Access modifiers (private, protected, public) enforce encapsulation by controlling visibility.'),
(3, 1, 'Inheritance', 3, 0, 'Inheritance enables code reuse but does not guarantee encapsulation.'),
(4, 1, 'Compilation', 4, 0, 'Compilation is the process of converting source code to bytecode.');

INSERT INTO question_tags (id, question_id, tag) VALUES
(1, 1, 'OOPs'),
(2, 1, 'Encapsulation');

-- 3. SEED EXAM TEMPLATE (as a DRAFT exam)
INSERT INTO exams (id, title, description, mode, duration_minutes, passing_marks, negative_marking, negative_mark_percent, show_result, show_certificate, is_final_exam, webcam_enabled, randomize_questions, randomize_options, status, created_by, created_at, updated_at) VALUES
(1, 'Java Fundamentals Mid-Term', 'Live assessment window', 'mcq', 30, 40.0, 0, 0.00, 1, 0, 0, 1, 0, 0, 'PUBLISHED', 4, NOW(), NOW());

INSERT INTO exam_questions (id, exam_id, question_id, sort_order, marks_override, is_mandatory, is_optional) VALUES
(1, 1, 1, 1, NULL, 1, 0);

-- 4. SEED EXAM ATTEMPT
INSERT INTO exam_attempts (id, exam_id, student_id, status, started_at, time_remaining_seconds, time_used_seconds, tab_switch_count, fullscreen_exit_count, copy_paste_count, suspicious_score, attempt_number, created_at) VALUES
(1, 1, 5, 'IN_PROGRESS', NOW(), 1800, 0, 0, 0, 0, 0, 1, NOW());

-- 5. SEED SYSTEM SETTINGS
INSERT INTO system_settings (id, setting_key, setting_value, description, setting_type, created_at) VALUES
(1, 'exam.max_duration_minutes', '180', 'Maximum exam duration in minutes', 'STRING', NOW()),
(2, 'exam.max_attempts', '3', 'Maximum number of attempts per exam', 'STRING', NOW()),
(3, 'anti_cheating.tab_switch_limit', '5', 'Maximum tab switches allowed before flagging', 'STRING', NOW()),
(4, 'notification.enabled', 'true', 'Enable push notifications for users', 'STRING', NOW());