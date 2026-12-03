# TestNexus — Backend Development Roadmap

## Technology Stack

| Layer | Choice |
|-------|--------|
| Language | Java 21 |
| Framework | Spring Boot 3.x |
| ORM | Spring Data JPA + Hibernate |
| Database | MySQL 8.0 |
| Auth | Spring Security + JWT (jjwt) |
| Code Execution | Isolated Docker containers (e.g. judge0 or custom sandbox) |
| SQL Sandbox | H2 in-memory per-request session |
| Email | Spring Mail + SendGrid / AWS SES |
| File Export | Apache POI (Excel), OpenPDF (PDF) |
| Build Tool | Maven or Gradle |

---

## Implementation Order

### Phase 1 — Foundation

**Step 1: Project Bootstrap**
- Initialize Spring Boot project with: web, security, jpa, mysql, validation, lombok, jwt
- Configure `application.yml` with MySQL datasource, JPA, and JWT secret
- Set up global exception handler (`@RestControllerAdvice`) returning uniform `{ success, data, error }` shape
- Configure CORS for the React frontend origin

**Step 2: Database**
- Run `database-schema.sql` to create all 22 tables
- Seed default superadmin account with bcrypt password hash
- Add Liquibase or Flyway for version control of schema changes

**Step 3: Authentication Module**
- `User` entity + `UserRepository`
- `POST /api/auth/login` — email + password + role validation → JWT
- JWT filter (`OncePerRequestFilter`) to populate `SecurityContext`
- `POST /api/auth/change-password`
- `POST /api/auth/logout` (token deny-list via Redis or in-memory set)
- Role-based access annotations (`@PreAuthorize("hasRole('SUPERADMIN')")`)

**Deliverable:** Login page of the frontend works end-to-end.

---

### Phase 2 — User Management

**Step 4: User CRUD**
- `GET /api/users` with role + search filtering
- `POST /api/users` — single user creation with bcrypt password, mustChangePassword flag
- `POST /api/users/bulk` — bulk creation
- `PATCH /api/users/{id}` — profile update with `canEditProfile` enforcement
- `DELETE /api/users/{id}`
- `PATCH /api/users/permissions` — bulk toggle of `canEditProfile`

**Step 5: Profile**
- `GET /api/profile` — returns own user data
- `PATCH /api/profile` — updates own name/dept/subject/rollNo/branch

**Deliverable:** Head Admin's Manage Faculty and Manage Students pages work. Profile page works.

---

### Phase 3 — Question Bank

**Step 6: Question CRUD**
- `Question`, `QuestionTag`, `QuestionExample`, `QuestionConstraint`, `QuestionTestCase` entities
- `GET /api/questions` with type/subj/search filters
- `POST /api/questions` — handle all 4 types with type-specific validation
- `PUT /api/questions/{id}` — full replace
- `DELETE /api/questions/{id}` — check exam FK before deletion

**Deliverable:** Question Bank page works for all 4 question types.

---

### Phase 4 — Exams

**Step 7: Exam CRUD**
- `Exam` entity + `ExamQuestion` junction
- `POST /api/exams` — create with question linking
- `PUT /api/exams/{id}` — update (draft/rejected/pending only)
- `DELETE /api/exams/{id}`
- `GET /api/exams` — role-based filtering

**Step 8: Exam Lifecycle**
- `PATCH /api/exams/{id}/submit` — draft → pending_approval
- `PATCH /api/exams/{id}/approve` — pending_approval → active
- `PATCH /api/exams/{id}/reject` — pending_approval → rejected
- `PATCH /api/exams/{id}/close` — active → closed
- `PATCH /api/exams/{id}/open` — closed → active
- `PATCH /api/exams/{id}/toggle-result` — flip showResult

**Step 9: Bulk Questions**
- `POST /api/exams/{id}/bulk-questions` — accept array of MCQs, deduplicate, link to exam

**Deliverable:** ExamConfig, ExamApprovals, FacultyPeerApprovals, ExamManagement, SuperAdminDashboard pages work.

---

### Phase 5 — Exam Taking

**Step 10: Exam Start**
- `POST /api/exams/{id}/start`
  - Validate exam status = active, access window open
  - Check student hasn't already submitted
  - Apply randomization (question order, option order) server-side
  - Create an in-progress attempt session (can use Redis with TTL = duration)
  - Return questions **without** `correctOption` — never send correct answers to client

**Step 11: Answer Submission**
- `POST /api/exams/{id}/submit`
  - Accept MCQ answers, code submissions, SQL submissions, WebDev submissions
  - Server-side scoring:
    - MCQ: compare `selectedOption` to `correctOption` in DB
    - Coding: trigger code execution sandbox (see Step 12)
    - SQL: evaluate against expected output (see Step 12)
    - WebDev: currently placeholder — manual grading or rubric
  - Persist `ExamAttempt` + all sub-tables
  - Return scores immediately if `showResult = true`

**Deliverable:** Students can take exams end-to-end.

---

### Phase 6 — Code & SQL Execution (Critical Backend Feature)

**Step 12: Code Execution Sandbox**
- Integrate judge0 (self-hosted) or build Docker-based sandbox
- Endpoint: `POST /api/exams/{id}/run-code`
  - Accept language + code
  - Run test cases in isolated container with CPU/memory limits
  - Return per-test pass/fail within 5 seconds
- Languages: Python, JavaScript (Node.js), Java, C++
- Security: no network access inside container; kill after timeout

**Step 13: SQL Execution Sandbox**
- Endpoint: `POST /api/exams/{id}/run-sql`
- Spin up an in-memory H2 instance seeded with the problem schema and sample data
- Execute student SQL
- Return rows (up to 100) or error message
- Validate: block DROP, DELETE, TRUNCATE, CREATE on exam tables

**⚠️ This is the biggest missing backend feature — currently 100% mocked on the frontend.**

---

### Phase 7 — Results & Analytics

**Step 14: Results API**
- `GET /api/results` — role-aware (student = own only)
- `GET /api/results/{attemptId}` — full detail with per-question breakdown
- `GET /api/results/export?examId=X&format=csv` — Apache POI for CSV, OpenPDF for PDF

**Step 15: Analytics API**
- `GET /api/analytics/summary` — aggregate across all exams
- `GET /api/analytics/exams/{examId}` — per-subject breakdown

**Deliverable:** ResultPage, MyResults, Analytics, ExamAnalysis pages work.

---

### Phase 8 — Certificates

**Step 16: Certificate Issuance**
- `POST /api/certificates` — issue cert for passed Final Exam
  - Validate: `pass = true`, `isFinalExam = true`, no duplicate cert
  - Generate cert ID: `TN-{YEAR}-{BASE36_TS}-{RAND4}`
  - Persist `Certificate` row
  - Update `exam_attempts.certificate_issued`, `cert_id`, `cert_issued_date`
- `GET /api/certificates` — role-filtered list
- `GET /api/certificates/{certId}` — public verification endpoint (no auth)

**Deliverable:** Certificates page (admin) and MyCertificates page (student) work.

---

### Phase 9 — Notifications

**Step 17: Email Service**
- `POST /api/notifications/send-credentials` — called after user creation
  - Replace localStorage simulation with real SMTP (SendGrid / AWS SES / JavaMailSender)
  - Log to `email_log` table with status
  - Queue async delivery so user creation doesn't block
- `GET /api/notifications/email-log` — for Head Admin's visibility

---

### Phase 10 — Feedback

**Step 18: Exam Feedback**
- `POST /api/feedback` — student submits post-exam ratings and comments
  - Validate: attempt must exist and belong to student; one per attempt
  - Persist `ExamFeedback` row

---

### Phase 11 — Hardening & Polish

**Step 19: Security Hardening**
- Ensure `correctOption` is **never** returned in student-facing exam APIs
- Rate limiting on `/api/auth/login` (prevent brute force)
- Input sanitization on SQL endpoints
- HTTPS enforcement
- JWT expiry + refresh token flow

**Step 20: Testing**
- Unit tests for scoring logic (MCQ grader, grade calculator)
- Integration tests for exam lifecycle (create → approve → start → submit → result)
- Security tests (role bypass attempts, answer leakage)

**Step 21: Documentation**
- Swagger/OpenAPI via `springdoc-openapi`
- Postman collection generated from `api-collection.json`

---

## Missing Backend Features Summary

The following frontend features are **currently mocked** and have **no backend**. All must be implemented:

| Feature | Current State | Backend Requirement |
|---------|--------------|---------------------|
| Authentication | localStorage password comparison | JWT-based login with bcrypt |
| User persistence | localStorage | MySQL `users` table |
| Exam persistence | In-memory React state | MySQL `exams` + `exam_questions` |
| Question persistence | In-memory React state | MySQL `questions` + child tables |
| Exam result persistence | In-memory React state | MySQL `exam_attempts` + answer tables |
| Code execution | Random pass/fail after 400ms delay | Docker/judge0 sandbox |
| SQL execution | Basic `includes('select')` check | H2 in-memory SQL sandbox |
| WebDev grading | Marked "submitted" with no scoring | Manual review or AI rubric |
| Email delivery | localStorage log (`testnexus_sent_emails`) | Real SMTP via SendGrid/SES |
| Result export | Button present, no endpoint | CSV via Apache POI, PDF via OpenPDF |
| Post-exam feedback | `fbDone = true` in state only | `exam_feedback` table + API |
| Analytics | Computed from in-memory state | Aggregation queries on `exam_attempts` |
| Certificate verification | No public URL | `GET /api/certificates/{certId}` |
| Theme persistence | localStorage only | Optional user preference column |
| Password reset / forgot | Not in frontend | Email-based reset flow (not yet in UI) |
