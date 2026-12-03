# 🏛️ System Architecture Manual & Interface Specifications

This manual blueprints the network interactions, internal data layer mappings, and API data payloads for the Online Examination System.

---

## 🛰️ Full-Stack Communication Mapping

All transactions conform to a modern decoupled communication sequence, securely filtering raw database objects into standard decoupled interface wrappers before serialization.

```text
[ React SPA Framework ]         [ Axios API Bridge ]         [ Spring Boot API Engine ]         [ Database Context Engine ]
     (Port 5173)                   (services/api.ts)                (Port 8080)                        (Port 3306)
          │                                │                             │                                  │
          │ ─── (Triggers User Event) ───► │                             │                                  │
          │                                │ ─── (HTTP Request Payload)► │                                  │
          │                                │                             │ ─── (Translates Named Query) ──► │
          │                                │                             │ ◄── (Returns Entity Models) ──── │
          │                                │ ◄── (Serializes REST DTO) ─ │                                  │
          │ ◄── (Updates Reactive DOM) ─── │                             │                                  │
```

---

## 📦 Data Transfer Format Conventions (DTOs)

To keep communications highly consistent, all backend responses must wrap within the following universal container framework:

#### Standard Success Packet Schema

```json
{
  "status": "SUCCESS",
  "message": "Resource data retrieved successfully.",
  "data": { ... }
}
```

#### Standard Error Exception Packet Schema

```json
{
  "status": "ERROR",
  "message": "The database identity token requested was not located.",
  "data": null
}
```

---

## 🎛️ Primary API System Interface Matrix

### 1. Verification & Security Gateways (`/api/auth/*`)

#### `POST /auth/login`

Validates identity credentials to establish a secure browser access token session.

* **Payload Request Model:**
```json
{
  "email": "pankaj@student.cdac.in",
  "password": "secure_password123"
}
```

* **Payload Response Packet (200 OK):**
```json
{
  "status": "SUCCESS",
  "message": "Authentication token generated successfully.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzdHVkZW50X2phc29uIiwicm9sZSI6IlJPTEVfU1RVREVOVCJ9...",
    "email": "pankaj@student.cdac.in",
    "role": "STUDENT"
  }
}
```

---

### 2. Assessment Management Engine (`/api/exams/*`)

#### `GET /exams`

Retrieves currently scheduled tests assigned to the calling user profile role scope context.

* **Payload Response Packet (200 OK):**
```json
{
  "status": "SUCCESS",
  "message": "Fetched assigned assessments.",
  "data": [
    {
      "id": 1,
      "title": "Java Spring-Boot Competency Exam",
      "description": "Institutional programming test.",
      "durationMinutes": 30
    }
  ]
}
```

---

#### `POST /exams` (Admin Scope Restriction)

Creates a live runtime assessment transaction blueprint instance.

* **Payload Request Model:**
```json
{
  "templateId": 1,
  "title": "Java Final Assessment Term 2",
  "description": "Comprehensive stack validation evaluation.",
  "durationMinutes": 120,
  "startTime": "2026-07-10T09:00:00",
  "endTime": "2026-07-10T12:00:00"
}
```

---

### 3. Proctoring & Execution Core (`/api/attempts/*`)

#### `POST /attempts/start`

Validates eligibility limits, initializes server countdown timers, and spins up logging context monitoring.

* **Payload Request Model:**
```json
{
  "examId": 1
}
```

* **Payload Response Packet (200 OK):**
```json
{
  "status": "SUCCESS",
  "message": "Assessment entry session logged.",
  "data": {
    "attemptId": 412,
    "serverSystemTime": "2026-06-25T09:52:42",
    "timeRemainingSeconds": 1800
  }
}
```

---

#### `POST /attempts/{attemptId}/answers`

Saves a student's answer selection or code submission dynamically during the exam.

* **Payload Request Model:**
```json
{
  "questionId": 45,
  "selectedOption": "option_b",
  "code": null
}
```

---

#### `POST /attempts/{attemptId}/submit`

Finalizes the exam session and triggers the Auto-Grading engine.

* **Payload Request Model:** *(Empty Body - relies on URL parameter)*

* **Payload Response Packet (200 OK):**
```json
{
  "status": "SUCCESS",
  "message": "Exam submitted and graded successfully.",
  "data": {
    "totalMarks": 100.0,
    "score": 85.0,
    "passed": true
  }
}
```

---

#### `POST /attempts/{attemptId}/flag-violation`

Asynchronously logs security anomalies detected within the front-end tracking environment.

* **Payload Request Model:**
```json
{
  "triggerType": "TAB_SWITCH",
  "details": "User shifted browser control focus out of active fullscreen mode viewport workspace."
}
```

---

#### `POST /attempts/{attemptId}/snapshot`

Uploads webcam verification frames captured during the exam window.

* **Payload Request Model:** `multipart/form-data` (Image file upload)

* **Payload Response Packet (200 OK):**
```json
{
  "status": "SUCCESS",
  "message": "Snapshot securely logged.",
  "data": null
}
```