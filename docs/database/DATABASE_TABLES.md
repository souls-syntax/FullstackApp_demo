# TestNexus — Database Tables (Normalized Schema)

## Table Overview

| # | Table Name | Purpose |
|---|-----------|---------|
| 1 | `users` | All platform users: superadmin, faculty, students |
| 2 | `questions` | Polymorphic question bank: MCQ, Coding, SQL, WebDev |
| 3 | `question_options` | MCQ options per question with is_correct flag |
| 4 | `question_tags` | Tags for questions (many per question) |
| 5 | `question_examples` | Sample input/output pairs for coding questions |
| 6 | `question_constraints` | Constraint strings for coding problems |
| 7 | `question_test_cases` | Automated test cases for coding problems |
| 8 | `coding_metadata` | Coding-specific config per question |
| 9 | `sql_metadata` | SQL-specific config per question |
| 10 | `web_metadata` | WebDev-specific config per question |
| 11 | `question_versions` | Immutable snapshots for question versioning |
| 12 | `exams` | Exam metadata, settings, and approval status |
| 13 | `exam_sections` | Sections within exams for organizing questions |
| 14 | `exam_questions` | Junction table — questions per exam with section support |
| 15 | `exam_attempts` | One row per student per submitted exam attempt |
| 16 | `attempt_mcq_answers` | Per-question MCQ selections (references option_id) |
| 17 | `attempt_code_submissions` | Per-coding-problem code for each attempt |
| 18 | `attempt_sql_submissions` | Per-SQL-problem query for each attempt |
| 19 | `attempt_web_submissions` | Per-WebDev-problem HTML/CSS/JS for each attempt |
| 20 | `exam_results` | Post-submission evaluation results |
| 21 | `exam_activity_logs` | Real-time activity tracking during attempts |
| 22 | `anti_cheating_events` | Complete proctoring event log |
| 23 | `notifications` | User notification system |
| 24 | `certificates` | Certificates issued for passing Final Exam results |
| 25 | `file_uploads` | File upload tracking |
| 26 | `system_settings` | Key-value platform settings |
| 27 | `audit_logs` | Admin action audit trail |
| 28 | `refresh_tokens` | JWT refresh token management |
| 29 | `user_sessions` | Active session tracking |
| 30 | `webcam_snapshots` | Proctoring face verification snapshots |

---

## 1. `users`

**Purpose:** Central identity store. Covers all three roles — superadmin (Head Admin), faculty, and student. No self-registration exists; only the superadmin creates accounts.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Unique Constraints:** `email`

**Role-specific columns:**
- Faculty: `dept`, `subject`
- Student: `roll`, `branch`
- All non-superadmin: `can_edit_profile` (toggled by superadmin), `must_change_password`

**Indexes:** `role`, `email` (unique)

---

## 2. `questions`

**Purpose:** Polymorphic question bank. A single table stores all four question types (MCQ, Coding, SQL, WebDev) with nullable type-specific columns. The `type` column acts as the discriminator.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `created_by → users.id`

**Discriminated columns:**
- MCQ: `question_text`, `marks`
- Coding/SQL/WebDev: `title`, `description`
- All types: `topic`, `difficulty`

**Indexes:** `type`, `topic`, `difficulty`, `created_by`

---

## 3. `question_options`

**Purpose:** MCQ options stored as proper relational rows. Each option has an explicit `is_correct` flag, enabling future support for Multiple Correct Answers.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `question_id → questions.id` (CASCADE DELETE)

**Columns:** `option_text`, `display_order`, `is_correct`, `explanation`, `feedback`

**Indexes:** `question_id`

---

## 4. `question_tags`

**Purpose:** Many-to-one tags for questions (e.g. "Array", "Hash Map", "OOPs").

**Primary Key:** `id`

**Foreign Keys:** `question_id → questions.id` (CASCADE DELETE)

**Indexes:** `question_id`, `tag`

---

## 5. `question_examples`

**Purpose:** Sample input/output pairs shown on coding problem description panels.

**Primary Key:** `id`

**Foreign Keys:** `question_id → questions.id` (CASCADE DELETE)

**Notes:** `sort_order` preserves display order.

---

## 6. `question_constraints`

**Purpose:** Constraint strings displayed under coding problem descriptions (e.g. "2 <= nums.length <= 10^4").

**Primary Key:** `id`

**Foreign Keys:** `question_id → questions.id` (CASCADE DELETE)

**Indexes:** `question_id`

---

## 7. `question_test_cases`

**Purpose:** Automated test cases for coding problems. Used by Judge0 for server-side grading.

**Primary Key:** `id`

**Foreign Keys:** `question_id → questions.id` (CASCADE DELETE)

**Columns:** `input_data`, `expected_output`, `is_hidden`, `is_sample`, `points`

**Indexes:** `question_id`

---

## 8. `coding_metadata`

**Purpose:** Coding-specific configuration stored in a proper relational table instead of JSON.

**Primary Key:** `id`

**Foreign Keys:** `question_id → questions.id` (CASCADE DELETE, UNIQUE)

**Columns:** `language` (ENUM), `starter_code`, `time_limit_seconds`, `memory_limit_mb`, `judge0_language_id`, `restrict_imports`

**Indexes:** `question_id`

---

## 9. `sql_metadata`

**Purpose:** SQL-specific configuration stored in a proper relational table instead of JSON.

**Primary Key:** `id`

**Foreign Keys:** `question_id → questions.id` (CASCADE DELETE, UNIQUE)

**Columns:** `schema_definition`, `seed_data_sql`, `expected_output_json`, `restricted_statements`, `time_limit_seconds`

**Indexes:** `question_id`

---

## 10. `web_metadata`

**Purpose:** WebDev-specific configuration stored in a proper relational table instead of JSON.

**Primary Key:** `id`

**Foreign Keys:** `question_id → questions.id` (CASCADE DELETE, UNIQUE)

**Columns:** `starter_html`, `starter_css`, `starter_js`, `evaluation_type`, `rubric`

**Indexes:** `question_id`

---

## 11. `question_versions`

**Purpose:** Immutable snapshots of question content whenever a published question is edited. Ensures completed exams remain unchanged when faculty edits a question.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `question_id → questions.id`

**Columns:** `version_number`, `snapshot_data` (question content at that version), `changed_by`, `changed_at`

**Indexes:** `question_id`, `question_id + version_number` (unique)

---

## 12. `exams`

**Purpose:** All exam configurations. Faculty create exams → submit for approval → superadmin approves/rejects → students see only `PUBLISHED` exams.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:**
- `created_by → users.id` (RESTRICT DELETE)
- `reviewed_by → users.id` (SET NULL on delete)

**Status state machine:** `DRAFT → PENDING_APPROVAL → APPROVED → PUBLISHED → LIVE → COMPLETED → ARCHIVED`
- `DRAFT`: Being configured
- `PENDING_APPROVAL`: Submitted for review
- `APPROVED`: Peer-reviewed by faculty
- `PUBLISHED`: Student-visible and selectable
- `LIVE`: Active exam window (students can start)
- `COMPLETED`: All attempts finished
- `ARCHIVED`: Retired, no longer accessible

**Key columns:** `mode`, `duration_minutes`, `passing_marks`, `negative_marking`, `negative_mark_percent`, `randomize_questions`, `randomize_options`, `show_result`, `is_final_exam`, `webcam_enabled`, `max_tab_switches`, `late_join_cap_enabled`

**Indexes:** `status`, `created_by`, `reviewed_by`

---

## 13. `exam_sections`

**Purpose:** Sections within exams for organizing questions into logical groups (e.g. "Part A: MCQ", "Part B: Coding").

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `exam_id → exams.id` (CASCADE DELETE)

**Columns:** `section_name`, `description`, `sort_order`, `is_mandatory`

**Indexes:** `exam_id`

---

## 14. `exam_questions`

**Purpose:** Junction table linking exams to questions with section support, marks override, and mandatory/optional flags. When an exam is loaded, questions are fetched via this junction.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Unique Constraint:** `(exam_id, question_id)` — no duplicate questions per exam

**Foreign Keys:** Both sides CASCADE DELETE

**Columns:** `section_id`, `marks_override`, `is_mandatory`, `sort_order`

**Indexes:** `exam_id`, `question_id`, `section_id`

---

## 15. `exam_attempts`

**Purpose:** Core attempt record. One row per student submission start. Tracks attempt lifecycle (IN_PROGRESS → SUBMITTED / AUTO_SUBMITTED / TIME_EXPIRED / RECOVERED), proctoring metadata, and scores.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:**
- `exam_id → exams.id` (CASCADE DELETE)
- `student_id → users.id` (RESTRICT — can't delete student with attempts)

**Columns:** `status`, `started_at`, `submitted_at`, `auto_saved_at`, `time_used_seconds`, `time_remaining_seconds`, `tab_switch_count`, `fullscreen_exit_count`, `copy_paste_count`, `right_click_count`, `dev_tools_open_count`, `keyboard_shortcut_count`, `network_disconnect_count`, `face_missing_count`, `webcam_failure_count`, `window_resize_count`, `suspicious_score`, `locked`, `lock_reason`, `lock_expires_at`, `attempt_number`

**Indexes:** `exam_id`, `student_id`, `exam_id + student_id` (unique), `status`

---

## 16. `attempt_mcq_answers`

**Purpose:** Stores the student's selected option for every MCQ question in an attempt. References `option_id` instead of index, enabling future multi-correct support and per-option analytics.

**Primary Key:** `id`

**Unique Constraint:** `(attempt_id, question_id)` — one answer per question per attempt

**Foreign Keys:** `attempt_id → exam_attempts.id` (CASCADE DELETE), `option_id → question_options.id`

**Columns:** `option_id`, `is_correct`, `marked_review`

---

## 17. `attempt_code_submissions`

**Purpose:** Stores the final code submitted for each coding problem in an attempt.

**Primary Key:** `id`

**Foreign Keys:** `attempt_id → exam_attempts.id` (CASCADE DELETE), `question_id → questions.id`

**Columns:** `language`, `source_code`, `is_submitted`, `judge0_submission_id`, `judge0_status`, `execution_time_ms`, `memory_used_kb`, `test_results` (JSON with per-case pass/fail)

---

## 18. `attempt_sql_submissions`

**Purpose:** Stores the SQL query written for each SQL problem in an attempt.

**Primary Key:** `id`

**Foreign Keys:** `attempt_id → exam_attempts.id` (CASCADE DELETE), `question_id → questions.id`

**Columns:** `sql_query`, `is_submitted`, `error`, `execution_time_ms`, `rows_returned`

---

## 19. `attempt_web_submissions`

**Purpose:** Stores HTML, CSS, and JS for each WebDev problem in an attempt.

**Primary Key:** `id`

**Foreign Keys:** `attempt_id → exam_attempts.id` (CASCADE DELETE), `question_id → questions.id`

**Columns:** `html_content`, `css_content`, `js_content`, `is_submitted`, `evaluation_result`

---

## 20. `exam_results`

**Purpose:** Post-submission evaluation results. One row per completed attempt. Stores denormalized scores for all four sections plus integrity/proctoring metadata.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:**
- `exam_id → exams.id`
- `student_id → users.id`
- `attempt_id → exam_attempts.id` (UNIQUE — one result per attempt)

**Columns:** `mcq_score`, `coding_score`, `sql_score`, `web_score`, `total_score`, `max_score`, `percentage`, `grade`, `passed`, `submit_reason`, `tab_switch_count`, `face_violations`, `time_used_seconds`, `show_result`, `is_final_exam`, `answer_snapshot`, `mcq_answers_snapshot`, `reviews_snapshot`, `certificate_issued`, `cert_id`, `cert_issued_date`

**Indexes:** `exam_id`, `student_id`, `exam_id + student_id` (unique)

---

## 21. `exam_activity_logs`

**Purpose:** Real-time activity tracking during exam attempts (keystrokes, navigation events, etc.) for auditing and analytics.

**Primary Key:** `id`

**Foreign Keys:** `attempt_id → exam_attempts.id` (CASCADE DELETE)

**Columns:** `activity_type`, `activity_data`, `created_at`

**Indexes:** `attempt_id`, `exam_id`, `created_at`

---

## 22. `anti_cheating_events`

**Purpose:** Complete proctoring event log. Every proctoring violation or detection is stored as a discrete event with timestamp and context.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `attempt_id → exam_attempts.id` (CASCADE DELETE)

**Columns:** `event_type` (TAB_SWITCH, FULLSCREEN_EXIT, BROWSER_BLUR, COPY, PASTE, RIGHT_CLICK, REFRESH, DEV_TOOLS, WINDOW_RESIZE, NETWORK_DISCONNECT, RECONNECT, MULTI_LOGIN, FACE_MISSING, CAMERA_FAILURE, MICROPHONE_FAILURE), `timestamp`, `severity`, `details` (JSON), `suspicious_score_delta`

**Indexes:** `attempt_id`, `exam_id`, `student_id`, `event_type`, `timestamp`

---

## 23. `notifications`

**Purpose:** User notification system. Notifications are created by the system and surfaced to users.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `user_id → users.id`

**Columns:** `type`, `title`, `message`, `reference_type`, `reference_id`, `read`, `created_at`

**Indexes:** `user_id`, `user_id + read`

---

## 24. `certificates`

**Purpose:** Certificates issued by superadmin for students who passed a Final Exam result.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Unique Constraints:** `cert_id` (TN-YYYY-XXXXX-XXXX format), `attempt_id` (one cert per attempt)

**Foreign Keys:**
- `attempt_id → exam_attempts.id` (RESTRICT)
- `student_id → users.id` (RESTRICT)
- `exam_id → exams.id` (RESTRICT)
- `issued_by → users.id` (RESTRICT)

**Columns:** `cert_id`, `student_name`, `exam_title`, `percentage`, `grade`, `issued_by`, `issued_at`

**Indexes:** `cert_id`, `student_id`, `exam_id`

---

## 25. `file_uploads`

**Purpose:** File upload tracking for proctoring snapshots and other uploaded files.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `attempt_id → exam_attempts.id` (CASCADE SET NULL)

**Columns:** `file_name`, `file_path`, `file_type`, `file_size_bytes`, `uploaded_by`, `purpose`, `created_at`

**Indexes:** `attempt_id`, `uploaded_by`

---

## 26. `system_settings`

**Purpose:** Key-value platform settings for configurable system parameters.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Columns:** `setting_key` (unique), `setting_value`, `description`, `setting_type` (STRING/INTEGER/BOOLEAN/JSON), `updated_at`

**Indexes:** `setting_key` (unique)

---

## 27. `audit_logs`

**Purpose:** Admin action audit trail for compliance and security monitoring.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `user_id → users.id`

**Columns:** `action`, `entity_type`, `entity_id`, `old_value`, `new_value`, `ip_address`, `user_agent`, `created_at`

**Indexes:** `user_id`, `entity_type`, `entity_id`, `created_at`

---

## 28. `refresh_tokens`

**Purpose:** JWT refresh token management for secure token rotation.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `user_id → users.id`

**Columns:** `token` (unique), `expires_at`, `revoked`

**Indexes:** `user_id`, `token` (unique)

---

## 29. `user_sessions`

**Purpose:** Active session tracking for single-active-session enforcement.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `user_id → users.id`

**Columns:** `session_id` (unique), `device_info`, `ip_address`, `created_at`, `last_activity_at`

**Indexes:** `user_id`, `session_id` (unique)

---

## 30. `webcam_snapshots`

**Purpose:** Proctoring face verification snapshots captured during exam attempts.

**Primary Key:** `id` (BIGINT AUTO_INCREMENT)

**Foreign Keys:** `attempt_id → exam_attempts.id` (CASCADE DELETE)

**Columns:** `student_id`, `exam_id`, `file_path`, `face_status` (DETECTED/MISSING/MULTI_FACE), `captured_at`

**Indexes:** `student_id`, `exam_id`, `attempt_id`, `captured_at`