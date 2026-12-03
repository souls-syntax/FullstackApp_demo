# TestNexus — REST API Documentation

Base URL: `/api`  
Auth: JWT Bearer token (`Authorization: Bearer <token>`)  
All responses wrap data in: `{ "success": true, "data": {...} }` or `{ "success": false, "error": "..." }`

---

## MODULE 1 — AUTHENTICATION

### POST /api/auth/login

Authenticate a user and receive a JWT.

- **Auth Required:** No
- **Roles:** Public

**Request Body:**
```json
{
  "email": "faculty@testnexus.com",
  "password": "TestNexus@123",
  "role": "faculty"
}
```

**Validation:**
- `email` — required, valid email format
- `password` — required, min 6 chars
- `role` — required, one of: `superadmin`, `faculty`, `student`

**Success Response (200):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 2,
    "name": "Faculty Demo",
    "email": "faculty@testnexus.com",
    "role": "faculty",
    "mustChangePassword": false,
    "canEditProfile": false,
    "dept": "Computer Science",
    "subject": "Data Structures"
  }
}
```

**Error Responses:**
- `401 Unauthorized` — wrong password
- `404 Not Found` — no account for this email + role combination
- `400 Bad Request` — validation failure

---

### POST /api/auth/change-password

Change the authenticated user's password.

- **Auth Required:** Yes
- **Roles:** All

**Request Body:**
```json
{
  "currentPassword": "TestNexus@123",
  "newPassword": "MyNewPass@456"
}
```

**Validation:**
- `currentPassword` — required
- `newPassword` — required, min 6 chars

**Success Response (200):**
```json
{ "success": true, "message": "Password changed successfully." }
```

**Error Responses:**
- `400` — new password too short / validation fail
- `401` — current password incorrect
- `403` — not authenticated

---

### POST /api/auth/logout

Invalidate the current JWT (add to a deny-list or rely on expiry).

- **Auth Required:** Yes
- **Roles:** All

**Success Response (200):**
```json
{ "success": true }
```

---

## MODULE 2 — USER MANAGEMENT

### GET /api/users

List all users, filtered by role.

- **Auth Required:** Yes
- **Roles:** `superadmin`

**Query Parameters:**
- `role` (optional) — `faculty` | `student`
- `search` (optional) — searches name and email
- `page` (default 0), `size` (default 50)

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": 3, "name": "Student Demo", "email": "student@testnexus.com",
        "role": "student", "mustChangePassword": false, "canEditProfile": false,
        "rollNo": "CS2021001", "branch": "CSE"
      }
    ],
    "total": 1, "page": 0, "size": 50
  }
}
```

---

### POST /api/users

Create a new faculty or student account (superadmin only).

- **Auth Required:** Yes
- **Roles:** `superadmin`

**Request Body:**
```json
{
  "name": "Aditya Sharma",
  "email": "aditya@college.edu",
  "role": "student",
  "rollNo": "CS2021001",
  "branch": "CSE"
}
```

**Validation:**
- `name` — required, max 150 chars
- `email` — required, unique, valid format
- `role` — required, `faculty` | `student`
- Faculty: `dept`, `subject` (optional)
- Student: `rollNo`, `branch` (optional)

**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "id": 10, "name": "Aditya Sharma", "email": "aditya@college.edu",
    "role": "student", "mustChangePassword": true,
    "tempPassword": "TestNexus@123"
  }
}
```

**Error Responses:**
- `409 Conflict` — email already exists
- `403` — not superadmin

---

### POST /api/users/bulk

Bulk-create faculty or student accounts from parsed Excel data.

- **Auth Required:** Yes
- **Roles:** `superadmin`

**Request Body:**
```json
{
  "role": "student",
  "users": [
    { "name": "Priya Patel", "email": "priya@college.edu", "rollNo": "CS2021002", "branch": "CSE" },
    { "name": "Rohit Kumar", "email": "rohit@college.edu", "rollNo": "EC2021015", "branch": "ECE" }
  ]
}
```

**Success Response (201):**
```json
{
  "success": true,
  "data": { "added": 2, "skipped": 0, "errors": [] }
}
```

---

### PATCH /api/users/{id}

Update a user's profile fields.

- **Auth Required:** Yes
- **Roles:** `superadmin` (any user); `faculty`/`student` (own profile, only if `canEditProfile=true`)

**Path Variables:** `id` — user ID

**Request Body (student example):**
```json
{
  "name": "Aditya Kumar Sharma",
  "email": "aditya.new@college.edu",
  "rollNo": "CS2021001",
  "branch": "CSE"
}
```

**Success Response (200):**
```json
{ "success": true, "data": { "id": 10, "name": "Aditya Kumar Sharma", ... } }
```

**Error Responses:**
- `403` — no permission to edit
- `409` — email conflict

---

### DELETE /api/users/{id}

Delete a user account.

- **Auth Required:** Yes
- **Roles:** `superadmin`

**Path Variables:** `id`

**Success Response (200):**
```json
{ "success": true, "message": "User deleted." }
```

**Error Responses:**
- `409` — user has exam attempts (RESTRICT FK)

---

### PATCH /api/users/permissions

Set edit-profile permission for multiple users.

- **Auth Required:** Yes
- **Roles:** `superadmin`

**Request Body:**
```json
{
  "role": "student",
  "ids": [3, 4, 5],
  "canEditProfile": true
}
```

Pass `ids: null` to apply to all users of that role.

**Success Response (200):**
```json
{ "success": true, "updatedCount": 3 }
```

---

## MODULE 3 — QUESTION BANK

### GET /api/questions

List questions with optional filters.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty`

**Query Parameters:**
- `type` — `mcq` | `coding` | `sql` | `webdev`
- `subj` — filter by subject
- `search` — searches question text / title
- `page`, `size`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "questions": [
      {
        "id": "1", "type": "mcq", "subj": "Math", "topic": "Algebra",
        "difficulty": "Easy", "marks": 2,
        "questionText": "If 2x + 5 = 15, what is x?",
        "optionA": "3", "optionB": "4", "optionC": "5", "optionD": "6",
        "correctOption": 2
      }
    ],
    "total": 1, "page": 0, "size": 50
  }
}
```

---

### POST /api/questions

Create a new question.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty`

**Request Body (MCQ example):**
```json
{
  "type": "mcq",
  "subj": "CS",
  "topic": "Data Structures",
  "difficulty": "Medium",
  "marks": 3,
  "questionText": "Which data structure follows LIFO order?",
  "optionA": "Queue",
  "optionB": "Linked List",
  "optionC": "Stack",
  "optionD": "Tree",
  "correctOption": 2
}
```

**Request Body (Coding example):**
```json
{
  "type": "coding",
  "subj": "CS",
  "topic": "Arrays",
  "difficulty": "Easy",
  "marks": 10,
  "title": "Two Sum",
  "description": "Return indices of two numbers that add up to target.",
  "tags": ["Array", "Hash Map"],
  "examples": [{ "inputText": "nums=[2,7,11,15], target=9", "outputText": "[0,1]" }],
  "constraints": ["2 ≤ nums.length ≤ 10⁴"],
  "testCases": [
    { "inputText": "[2,7,11,15], 9", "expectedOutput": "[0,1]", "isHidden": false },
    { "inputText": "[3,2,4], 6",     "expectedOutput": "[1,2]", "isHidden": false }
  ]
}
```

**Request Body (SQL example):**
```json
{
  "type": "sql",
  "subj": "DB",
  "topic": "SELECT",
  "difficulty": "Easy",
  "marks": 10,
  "title": "Retrieve All Employees",
  "description": "Write a SQL query to retrieve all columns from the employees table.",
  "sampleAnswer": "SELECT * FROM employees;",
  "schemaDefinition": { "employees": [{"col":"id","type":"INT PK"},{"col":"name","type":"VARCHAR(100)"}] },
  "expectedOutput": [{"id":1,"name":"Alice","dept":"Engineering","salary":90000}]
}
```

**Request Body (WebDev example):**
```json
{
  "type": "webdev",
  "subj": "Web",
  "topic": "HTML/CSS",
  "difficulty": "Easy",
  "marks": 10,
  "title": "Responsive Navbar",
  "description": "Create a responsive navigation bar...",
  "starterHtml": "<!DOCTYPE html>...",
  "criteria": ["Logo on left", "Links on right", "Dark background"]
}
```

**Success Response (201):**
```json
{ "success": true, "data": { "id": "c3", "type": "coding", ... } }
```

---

### PUT /api/questions/{id}

Replace (full update) an existing question.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty` (own questions only)

**Path Variables:** `id`

**Request / Response:** Same shape as POST. Returns updated question.

---

### DELETE /api/questions/{id}

Delete a question from the bank.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty`

**Path Variables:** `id`

**Success Response (200):**
```json
{ "success": true }
```

**Error Responses:**
- `409` — question is used in one or more active exams

---

## MODULE 4 — EXAMS

### GET /api/exams

List exams. Faculty sees their own; superadmin sees all; students see only `active`.

- **Auth Required:** Yes
- **Roles:** All

**Query Parameters:**
- `status` — filter by status
- `createdBy` — filter by faculty ID (superadmin only)

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "exams": [
      {
        "id": 1, "title": "Sample Aptitude Test", "mode": "mcq",
        "durationMinutes": 30, "examDate": null, "startTime": null, "endTime": null,
        "instructions": "Answer all questions...", "showResult": true,
        "isFinalExam": false, "webcamEnabled": true,
        "randomizeQuestions": false, "randomizeOptions": false,
        "status": "active", "createdBy": { "id": 2, "name": "Faculty Demo" },
        "reviewedBy": null, "rejectReason": null,
        "questions": [
          { "id": "1", "type": "mcq", "questionText": "...", ... }
        ]
      }
    ]
  }
}
```

---

### POST /api/exams

Create a new exam (as draft or submit for approval).

- **Auth Required:** Yes
- **Roles:** `faculty`, `superadmin`

**Request Body:**
```json
{
  "title": "Mid-Semester CS Exam",
  "mode": "both",
  "durationMinutes": 75,
  "examDate": "2026-08-15",
  "startTime": "10:00",
  "endTime": "11:15",
  "instructions": "No calculators allowed.",
  "showResult": true,
  "isFinalExam": false,
  "webcamEnabled": true,
  "randomizeQuestions": true,
  "randomizeOptions": false,
  "questionIds": ["1","2","3","c1","c2"],
  "submitForApproval": false
}
```

**Validation:**
- `title` — required, max 300 chars
- `mode` — required, one of valid enum values
- `durationMinutes` — min 15, max 300
- `questionIds` — array of valid question IDs

**Success Response (201):**
```json
{
  "success": true,
  "data": { "id": 5, "title": "Mid-Semester CS Exam", "status": "draft", ... }
}
```

---

### PUT /api/exams/{id}

Full update of an exam (allowed for draft, rejected, pending_approval statuses).

- **Auth Required:** Yes
- **Roles:** `faculty` (own exams), `superadmin`

**Path Variables:** `id`

**Request / Response:** Same shape as POST. Status preserved unless `submitForApproval: true`.

---

### DELETE /api/exams/{id}

Delete an exam.

- **Auth Required:** Yes
- **Roles:** `faculty` (own), `superadmin`

**Success Response (200):**
```json
{ "success": true }
```

---

### PATCH /api/exams/{id}/submit

Submit a draft exam for Head Admin approval.

- **Auth Required:** Yes
- **Roles:** `faculty`

**Path Variables:** `id`

**Success Response (200):**
```json
{ "success": true, "data": { "id": 5, "status": "pending_approval" } }
```

**Error Responses:**
- `400` — exam is not in draft or rejected status

---

### PATCH /api/exams/{id}/approve

Approve an exam (makes it visible to students).

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty` (peer approval)

**Path Variables:** `id`

**Success Response (200):**
```json
{ "success": true, "data": { "id": 5, "status": "active", "approvedAt": "2026-07-01T10:00:00" } }
```

---

### PATCH /api/exams/{id}/reject

Reject an exam with a reason.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty` (peer)

**Request Body:**
```json
{ "reason": "Please add at least 10 MCQ questions." }
```

**Success Response (200):**
```json
{ "success": true, "data": { "id": 5, "status": "rejected", "rejectReason": "..." } }
```

---

### PATCH /api/exams/{id}/close

Close an exam (students can no longer attempt it).

- **Auth Required:** Yes
- **Roles:** `faculty` (own), `superadmin`

**Success Response (200):**
```json
{ "success": true, "data": { "id": 5, "status": "closed" } }
```

---

### PATCH /api/exams/{id}/open

Re-open a closed exam.

- **Auth Required:** Yes
- **Roles:** `faculty` (own), `superadmin`

**Success Response (200):**
```json
{ "success": true, "data": { "id": 5, "status": "active" } }
```

---

### PATCH /api/exams/{id}/toggle-result

Toggle result visibility for students.

- **Auth Required:** Yes
- **Roles:** `faculty` (own), `superadmin`

**Success Response (200):**
```json
{ "success": true, "data": { "id": 5, "showResult": false } }
```

---

### POST /api/exams/{id}/bulk-questions

Bulk-add MCQ questions to an exam from parsed Excel data.

- **Auth Required:** Yes
- **Roles:** `faculty`, `superadmin`

**Request Body:**
```json
{
  "questions": [
    {
      "subj": "CS", "topic": "OS", "difficulty": "Easy", "marks": 2,
      "questionText": "What is a process?",
      "optionA": "A running program", "optionB": "A file", "optionC": "A CPU", "optionD": "RAM",
      "correctOption": 0
    }
  ]
}
```

**Success Response (201):**
```json
{ "success": true, "data": { "added": 5, "skipped": 2, "errors": [] } }
```

---

## MODULE 5 — EXAM ATTEMPTS (Student)

### POST /api/exams/{id}/start

Validate access and return the exam with questions (shuffled if enabled). Creates an in-progress session record.

- **Auth Required:** Yes
- **Roles:** `student`

**Path Variables:** `id`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "attemptId": 42,
    "exam": {
      "id": 1, "title": "Sample Aptitude Test", "mode": "mcq",
      "durationMinutes": 30, "instructions": "...",
      "webcamEnabled": true,
      "questions": [
        { "id": "2", "type": "mcq", "subj": "CS", "difficulty": "Medium", "marks": 3,
          "questionText": "Time complexity of binary search?",
          "optionA": "O(n)", "optionB": "O(log n)", "optionC": "O(n²)", "optionD": "O(1)" }
      ]
    },
    "timeLeftSeconds": 1800
  }
}
```

**Error Responses:**
- `403` — exam not active or access window closed
- `409` — student already submitted this exam

---

### POST /api/exams/{id}/submit

Submit a completed exam attempt.

- **Auth Required:** Yes
- **Roles:** `student`

**Request Body:**
```json
{
  "attemptId": 42,
  "submitReason": "manual",
  "timeUsedSeconds": 1440,
  "tabCount": 1,
  "faceNoFaceCount": 0,
  "faceMultiCount": 0,
  "mcqAnswers": { "1": 2, "2": 1, "3": 2 },
  "reviewedQuestionIds": ["3"],
  "codeSubmissions": [
    { "questionId": "c1", "language": "python", "code": "def solution(...):\n  ...", "isSubmitted": true }
  ],
  "sqlSubmissions": [
    { "questionId": "s1", "sql": "SELECT * FROM employees;", "isSubmitted": true }
  ],
  "webSubmissions": [
    { "questionId": "w1", "html": "<nav>...</nav>", "css": "nav {...}", "js": "", "isSubmitted": true }
  ]
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "attemptId": 42,
    "mcqScore": 5, "mcqTotal": 8,
    "codeScore": 8, "codeTotal": 10,
    "sqlScore": 9, "sqlTotal": 10,
    "webScore": 8, "webTotal": 10,
    "totalScore": 30, "grandTotal": 38,
    "percentage": 79,
    "grade": "B",
    "pass": true,
    "showResult": true,
    "isFinalExam": false
  }
}
```

---

### POST /api/exams/{id}/run-code

Run test cases against student's code (server-side execution).  
⚠️ **Frontend Mock / Backend Required** — currently simulated with random pass/fail.

- **Auth Required:** Yes
- **Roles:** `student`

**Request Body:**
```json
{
  "questionId": "c1",
  "language": "python",
  "code": "def solution(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        ..."
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "results": ["pass", "pass", "fail"],
    "details": [
      { "testCase": 1, "status": "pass", "input": "[2,7,11,15], 9", "expected": "[0,1]", "actual": "[0,1]" },
      { "testCase": 2, "status": "pass", "input": "[3,2,4], 6",     "expected": "[1,2]", "actual": "[1,2]" },
      { "testCase": 3, "status": "fail", "input": "[3,3], 6",       "expected": "[0,1]", "actual": "[]" }
    ]
  }
}
```

---

### POST /api/exams/{id}/run-sql

Execute a SQL query in a sandboxed environment.  
⚠️ **Frontend Mock / Backend Required** — currently a basic client-side check.

- **Auth Required:** Yes
- **Roles:** `student`

**Request Body:**
```json
{
  "questionId": "s1",
  "sql": "SELECT * FROM employees;"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "rows": [
      { "id": 1, "name": "Alice", "dept": "Engineering", "salary": 90000 },
      { "id": 2, "name": "Bob",   "dept": "Marketing",   "salary": 75000 }
    ],
    "error": null
  }
}
```

---

## MODULE 6 — RESULTS

### GET /api/results

Get results. Filters differ by role.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty` — all results; `student` — own only

**Query Parameters:**
- `examId` — filter by exam
- `studentId` — filter by student (admin/faculty only)
- `page`, `size`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "id": 42, "examId": 1, "examTitle": "Sample Aptitude Test",
        "studentId": 3, "studentName": "Student Demo",
        "percentage": 79, "grade": "B", "pass": true,
        "mcqScore": 5, "mcqTotal": 8, "submittedAt": "2026-07-01T11:40:00",
        "showResult": true, "isFinalExam": false,
        "certificateIssued": false, "certId": null
      }
    ],
    "total": 1
  }
}
```

---

### GET /api/results/{attemptId}

Get detailed result for one attempt including per-question answers.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty`; `student` (own only)

**Path Variables:** `attemptId`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 42, "examId": 1, "examTitle": "Sample Aptitude Test",
    "percentage": 79, "grade": "B", "pass": true,
    "submitReason": "manual", "tabCount": 1,
    "faceNoFaceCount": 0, "faceMultiCount": 0,
    "timeUsedSeconds": 1440,
    "mcqAnswers": [
      { "questionId": "1", "questionText": "If 2x + 5 = 15...", "selectedOption": 2,
        "correctOption": 2, "isCorrect": true, "markedReview": false, "marks": 2 }
    ],
    "codeSubmissions": [...],
    "sqlSubmissions": [...],
    "webSubmissions": [...]
  }
}
```

---

### GET /api/results/export

Export results as CSV or PDF.  
⚠️ **Frontend Mock / Backend Required** — Export button exists but no backend.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty`

**Query Parameters:**
- `examId` — required
- `format` — `csv` | `pdf` (default `csv`)

**Success Response (200):** File download (Content-Disposition: attachment)

---

## MODULE 7 — CERTIFICATES

### GET /api/certificates

List all certificates.

- **Auth Required:** Yes
- **Roles:** `superadmin` — all; `student` — own only

**Query Parameters:**
- `studentId`, `examId`, `page`, `size`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "certificates": [
      {
        "id": 1, "certId": "TN-2026-K3J9F-A1F9",
        "studentName": "Student Demo", "examTitle": "Final Exam",
        "percentage": 85, "grade": "A", "issuedAt": "2026-07-02T09:00:00"
      }
    ]
  }
}
```

---

### POST /api/certificates

Issue a certificate for a passing Final Exam attempt.

- **Auth Required:** Yes
- **Roles:** `superadmin`

**Request Body:**
```json
{
  "attemptId": 42
}
```

**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "certId": "TN-2026-K3J9F-A1F9",
    "studentName": "Student Demo",
    "examTitle": "Final Aptitude Test",
    "percentage": 85,
    "grade": "A",
    "issuedAt": "2026-07-02T09:00:00"
  }
}
```

**Error Responses:**
- `400` — attempt did not pass, or exam is not a Final Exam
- `409` — certificate already issued for this attempt

---

### GET /api/certificates/{certId}

Verify a certificate by its ID (public endpoint for verification).

- **Auth Required:** No
- **Roles:** Public

**Path Variables:** `certId` — e.g. `TN-2026-K3J9F-A1F9`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "certId": "TN-2026-K3J9F-A1F9",
    "studentName": "Student Demo",
    "examTitle": "Final Aptitude Test",
    "percentage": 85, "grade": "A",
    "issuedAt": "2026-07-02T09:00:00",
    "valid": true
  }
}
```

**Error Responses:**
- `404` — certificate not found

---

## MODULE 8 — ANALYTICS

### GET /api/analytics/summary

Platform-wide analytics summary.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "totalSubmissions": 145,
    "passRate": 82,
    "avgScore": 74,
    "totalExams": 12,
    "scoreDistribution": {
      "90to100": 18,
      "75to89": 52,
      "60to74": 49,
      "below60": 26
    },
    "examPerformance": [
      { "examId": 1, "examTitle": "Sample Aptitude Test",
        "submissions": 35, "avgScore": 78, "passRate": 88 }
    ]
  }
}
```

---

### GET /api/analytics/exams/{examId}

Detailed analytics for a specific exam.

- **Auth Required:** Yes
- **Roles:** `superadmin`, `faculty` (own exam)

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "examId": 1,
    "examTitle": "Sample Aptitude Test",
    "totalSubmissions": 35,
    "avgScore": 78,
    "passRate": 88,
    "bySubject": [
      { "subj": "Math", "correct": 22, "total": 35, "pct": 63, "level": "moderate" },
      { "subj": "CS",   "correct": 31, "total": 35, "pct": 89, "level": "strong" }
    ],
    "questionDifficulty": [
      { "questionId": "1", "questionText": "If 2x+5=15...", "correctCount": 30, "total": 35, "pct": 86 }
    ]
  }
}
```

---

## MODULE 9 — NOTIFICATIONS / EMAIL

### POST /api/notifications/send-credentials

Send (or queue) credential email to a newly created user.  
⚠️ **Frontend Mock / Backend Required** — currently logged to localStorage only.

- **Auth Required:** Yes
- **Roles:** `superadmin`

**Request Body:**
```json
{
  "userId": 10,
  "name": "Aditya Sharma",
  "email": "aditya@college.edu",
  "password": "TestNexus@123",
  "role": "student"
}
```

**Success Response (200):**
```json
{ "success": true, "data": { "emailLogId": 7, "status": "sent" } }
```

---

### GET /api/notifications/email-log

Return the email delivery audit log.

- **Auth Required:** Yes
- **Roles:** `superadmin`

**Query Parameters:** `page`, `size`, `status`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "emails": [
      { "id": 7, "recipientEmail": "aditya@college.edu", "recipientName": "Aditya Sharma",
        "role": "student", "subject": "Your TestNexus Student account has been created",
        "status": "sent", "sentAt": "2026-07-01T09:05:00" }
    ],
    "total": 7
  }
}
```

---

## MODULE 10 — PROFILE

### GET /api/profile

Get the authenticated user's own profile.

- **Auth Required:** Yes
- **Roles:** All

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": 2, "name": "Faculty Demo", "email": "faculty@testnexus.com",
    "role": "faculty", "dept": "Computer Science", "subject": "Data Structures",
    "mustChangePassword": false, "canEditProfile": false
  }
}
```

---

### PATCH /api/profile

Update own profile (name, dept/subject for faculty, rollNo/branch for student).

- **Auth Required:** Yes
- **Roles:** All (subject to `canEditProfile` for faculty/student)

**Request Body (faculty):**
```json
{
  "name": "Faculty Updated",
  "dept": "Information Technology",
  "subject": "Algorithms"
}
```

**Success Response (200):**
```json
{ "success": true, "data": { "id": 2, "name": "Faculty Updated", ... } }
```

**Error Responses:**
- `403` — `canEditProfile` is false for this user

---

## Status Code Summary

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request / Validation Error |
| 401 | Unauthenticated |
| 403 | Forbidden (role check failed or permission denied) |
| 404 | Resource not found |
| 409 | Conflict (duplicate email, already submitted, etc.) |
| 500 | Internal Server Error |
