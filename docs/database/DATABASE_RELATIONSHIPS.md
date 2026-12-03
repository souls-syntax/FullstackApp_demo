# TestNexus — Entity Relationships (Normalized Schema)

## Relationship Map

| Entity A | Relationship | Entity B | Notes |
|----------|-------------|----------|-------|
| User (superadmin) | Creates → | User (faculty/student) | Only Head Admin creates accounts |
| User (faculty) | Creates → | Question | Faculty build question bank |
| User (faculty) | Creates → | Exam | Faculty configure exams |
| User (superadmin) | Approves/Rejects → | Exam | Approval workflow |
| User (faculty) | Peer-reviews → | Exam | Faculty peer approval page |
| Exam | Contains → | ExamQuestion | via exam_questions junction with section |
| ExamQuestion | Links → | Question | Many-to-many with marks override |
| User (student) | Submits → | ExamAttempt | One active attempt per student per exam |
| ExamAttempt | Has → | AttemptMcqAnswer | Per-question MCQ selection via option_id |
| ExamAttempt | Has → | AttemptCodeSubmission | Per-coding-problem code |
| ExamAttempt | Has → | AttemptSqlSubmission | Per-SQL-problem query |
| ExamAttempt | Has → | AttemptWebSubmission | Per-WebDev-problem HTML/CSS/JS |
| ExamAttempt | Has → | ExamResult | Final result after evaluation |
| ExamAttempt | May have → | Certificate | Only for passed Final Exams |
| User (superadmin) | Issues → | Certificate | Manual issuance action |
| Question | Has → | QuestionOption | MCQ options with is_correct flag |
| Question | Has → | QuestionTag | Many tags per question |
| Question | Has → | QuestionExample | Sample I/O for coding problems |
| Question | Has → | QuestionConstraint | Constraint strings |
| Question | Has → | QuestionTestCase | Automated test cases for grading |
| Question | Has → | CodingMetadata | Coding-specific config |
| Question | Has → | SqlMetadata | SQL-specific config |
| Question | Has → | WebMetadata | WebDev-specific config |
| Question | Has → | QuestionVersion | Immutable edit history |
| Exam | Has → | ExamSection | Sections organize questions within exams |
| ExamSection | Contains → | ExamQuestion | Questions grouped by section |
| System | Sends → | Notification | User notification system |
| System | Logs → | AntiCheatingEvent | Complete proctoring event log |
| System | Logs → | AuditLog | Admin action audit trail |
| System | Logs → | ActivityLog | Exam activity tracking |
| System | Stores → | FileUpload | File upload tracking |
| System | Settings → | SystemSetting | Key-value platform settings |
| User | Has → | RefreshToken | JWT refresh token management |
| User | Has → | UserSession | Active session tracking |
| User | Has → | WebcamSnapshot | Proctoring snapshots |

---

## Cardinalities

```
User (1) ────────────── (N) Question           [created_by]
User (1) ────────────── (N) Exam               [created_by]
User (1) ────────────── (N) ExamAttempt        [student_id]
User (1) ────────────── (N) Certificate        [issued_by]
User (1) ────────────── (N) RefreshToken       [user_id]
User (1) ────────────── (N) UserSession        [user_id]
User (1) ────────────── (N) WebcamSnapshot     [student_id]
User (1) ────────────── (N) Notification       [user_id]

Exam (1) ────────────── (N) ExamSection        [exam_id]
ExamSection (1) ─────── (N) ExamQuestion       [section_id]
ExamQuestion (N) ────── (1) Question           [question_id]
Exam (N) ────────────── (N) Question           [via exam_questions]
Exam (1) ────────────── (N) ExamAttempt        [exam_id]
Exam (1) ────────────── (N) ExamResult         [exam_id]

ExamAttempt (1) ─────── (N) AttemptMcqAnswer    [attempt_id]
ExamAttempt (1) ─────── (N) AttemptCodeSubmission [attempt_id]
ExamAttempt (1) ─────── (N) AttemptSqlSubmission [attempt_id]
ExamAttempt (1) ─────── (N) AttemptWebSubmission [attempt_id]
ExamAttempt (1) ─────── (1) ExamResult         [attempt_id, UNIQUE]
ExamAttempt (1) ─────── (1) Certificate        [attempt_id, UNIQUE]

Question (1) ─────────── (N) QuestionOption
Question (1) ─────────── (N) QuestionTag
Question (1) ─────────── (N) QuestionExample
Question (1) ─────────── (N) QuestionConstraint
Question (1) ─────────── (N) QuestionTestCase
Question (1) ─────────── (1) CodingMetadata
Question (1) ─────────── (1) SqlMetadata
Question (1) ─────────── (1) WebMetadata
Question (1) ─────────── (N) QuestionVersion
```

---

## Cascade Behaviour Summary

| Parent deleted | Child table | Behaviour |
|---------------|-------------|-----------|
| `users` (superadmin) | `exams` | RESTRICT (can't delete admin with exams) |
| `users` (faculty) | `questions` | SET NULL (question remains, creator nulled) |
| `users` (faculty) | `exams` | RESTRICT (must reassign or delete exams first) |
| `users` (student) | `exam_attempts` | RESTRICT (preserve academic records) |
| `exams` | `exam_sections` | CASCADE |
| `exams` | `exam_questions` | CASCADE |
| `exams` | `exam_attempts` | CASCADE |
| `exams` | `exam_results` | CASCADE |
| `exam_sections` | `exam_questions` | CASCADE |
| `exam_attempts` | `attempt_mcq_answers` | CASCADE |
| `exam_attempts` | `attempt_code_submissions` | CASCADE |
| `exam_attempts` | `attempt_sql_submissions` | CASCADE |
| `exam_attempts` | `attempt_web_submissions` | CASCADE |
| `exam_attempts` | `exam_results` | CASCADE |
| `exam_attempts` | `certificates` | RESTRICT (cert outlives attempt deletion) |
| `questions` | `question_options` | CASCADE |
| `questions` | `question_tags` | CASCADE |
| `questions` | `question_examples` | CASCADE |
| `questions` | `question_constraints` | CASCADE |
| `questions` | `question_test_cases` | CASCADE |
| `questions` | `coding_metadata` | CASCADE |
| `questions` | `sql_metadata` | CASCADE |
| `questions` | `web_metadata` | CASCADE |
| `questions` | `question_versions` | CASCADE |

---

## Normalization Notes

### Before (Denormalized)
- `questions` table stored MCQ options as JSON TEXT columns (`option_a`, `option_b`, `option_c`, `option_d`, `correct_option`)
- `exam_results` stored MCQ answers as JSON TEXT (`answer_snapshot`, `mcq_answers_snapshot`)
- Coding metadata (`language`, `starter_code`, `test_cases`) stored as JSON in `questions` table
- SQL metadata (`seed_data_sql`, `expected_output_json`) stored as JSON in `questions` table
- WebDev metadata (`starter_html`, `starter_css`, `starter_js`) stored as JSON in `questions` table

### After (Normalized)
- MCQ options stored in `question_options` table with `is_correct` flag and optional `explanation`
- MCQ answers reference `option_id` instead of index, enabling future multi-correct support
- Coding metadata in separate `coding_metadata` table (language, starter code, time/memory limits, Judge0 language ID)
- SQL metadata in separate `sql_metadata` table (seed data, expected output, restricted statements)
- WebDev metadata in separate `web_metadata` table (starter HTML/CSS/JS, evaluation type, rubric)
- Question versioning via `question_versions` table (immutable snapshots)
- Exam sections via `exam_sections` table for organizing questions into groups
- Proctoring events logged in `anti_cheating_events` table
- File uploads tracked in `file_uploads` table