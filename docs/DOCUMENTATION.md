# TestNexus — Project Documentation

This document describes what is actually implemented in this codebase: features, file/folder
layout, and the real JSON contract shared between the React frontend and the Spring Boot
backend. It reflects the code as it stands today, not the aspirational design in the SRS/SDD —
where the two disagree, that gap is called out explicitly in [§6](#6-known-gaps-vs-srssdd).

---

## 1. What TestNexus is

TestNexus is a role-based online examination platform. A Super Administrator provisions Faculty
accounts; Faculty and the Super Administrator provision Student accounts (manually or via CSV);
Faculty build a question bank across four question types (MCQ, Coding, SQL, Web Dev) and
configure exams; exams go through a submit → approve/reject → active → closed lifecycle;
students attempt exams under browser-based proctoring (tab-switch tracking, webcam face
presence); MCQ, Coding, and SQL are auto-graded server-side; Web Dev is stored for manual
review; results, analytics, and certificates follow.

## 2. Roles and what each can do

| Role | Capabilities |
|---|---|
| **Super Administrator** (`ROLE_SUPERADMIN`) | Creates Faculty accounts; manages all users (including force-delete/deactivate); approves/rejects/force-deletes any exam; issues certificates; views platform-wide analytics and audit trail. |
| **Faculty** (`ROLE_FACULTY`) | Adds students (manual or CSV); builds the question bank; configures/edits/submits exams for approval; peer-reviews other Faculty's submitted exams; views results/analytics for exams they created; open/close/release-results on their own exams. |
| **Student** (`ROLE_STUDENT`) | Attempts active exams within the access window; answers MCQ/Coding/SQL/WebDev sections; runs code and SQL live during an attempt; views own results, analysis, and certificates; submits post-exam feedback. |

## 3. Features implemented

### Authentication & sessions
- Email + password + role login, JWT access tokens (`Authorization: Bearer <token>`).
- `mustChangePassword` flag forces a password reset on first login.
- `AccountStatus.ACTIVE/INACTIVE` — a deactivated account is blocked at the Spring Security
  layer (`isEnabled()`/`isAccountNonLocked()`), with a clear 403 message rather than a generic
  error (see §6 for the entry-point fix that made this surface correctly).

### User management
- Super Admin creates Faculty; Super Admin and Faculty create Students (single or bulk CSV).
- Per-user `canEditProfile` permission toggle.
- Activate/Deactivate per account (blocks login without deleting academic records).
- Delete is blocked with a clear message if the user has existing exam results — a Super Admin
  can still delete a user's own exams (see below); a Faculty member cannot delete an account
  that already has submitted results.

### Question bank
- Four question types: MCQ, Coding, SQL, WebDev — one polymorphic `questions` table.
- MCQ: options + correct index (never sent to students before submission).
- Coding: examples, constraints, tags, starter code, test cases (visible + hidden), graded via
  Judge0.
- SQL: schema reference (columns shown to students), **seedDataSql** (real DDL/DML that builds
  a disposable H2 sandbox), and **expectedOutput** (JSON rows the model query produces) — see
  §6, this used to be entirely fake.
- WebDev: starter HTML + a criteria checklist; graded manually by Faculty.
- Bulk MCQ import from an Excel sheet.

### Exam lifecycle
`draft → pending_approval → active | rejected`, `active → closed → active`. Faculty configure
mode, duration, schedule, webcam requirement, max tab-switches, question/option randomization
(including "N of a pool" partial randomization), and the Final-Exam flag. A Super Admin or peer
Faculty approves/rejects with a reason. Faculty/Super Admin can open/close and toggle result
visibility at any point — toggling result visibility now cascades to already-submitted results
(see §6), not just future ones.

### Exam attempt & proctoring
- One attempt per student per exam (server-enforced).
- Server-side question randomization and, for "N of pool" exams, per-student subset selection —
  grading now uses the exact same subset the student was shown (see §6).
- Options can be shuffled per student; MCQ answers are graded by mapping the shown index back to
  the real option index.
- Anti-cheating: tab-switch counting (against the exam's own configured limit, not a hardcoded
  constant — see §6), fullscreen-exit detection, and webcam face-presence snapshots. Auto-submit
  on tab-switch limit or time expiry.
- Live "Run Code" (Judge0) and "Run SQL" (real H2 sandbox) during the attempt.

### Grading
- MCQ: server-computed, option-shuffle-aware.
- Coding: Judge0 sandbox, visible + hidden test cases.
- SQL: real H2 sandbox re-execution at submission time — the server never trusts a client-side
  correctness claim (see §6).
- WebDev: submitted but not auto-scored; awaiting Faculty rubric review.
- Percentage/grade/pass computed from the actual per-student max score (accounts for partial
  randomization pools).

### Results, analysis, certificates
- Per-student result summary and a 12-section "My Analysis" breakdown (`/results/{id}/analysis`).
- Faculty "Results" page: real per-exam submission counts, pass rate, average score, and a
  drill-down per student — now backed by real API calls (see §6; this used to be 100% mock data).
- Certificates issued only for `passed = true` + `isFinalExam = true`, with a public,
  unauthenticated verification endpoint by certificate ID.

### Notifications, feedback, activity logs
- Credential emails on account creation (logged, best-effort — a failed send never blocks
  account creation).
- Post-exam feedback (ratings + free text), one per attempt.
- Proctoring events (`activity_logs`) and administrative actions form an audit trail.

## 4. Repository layout

### Backend — `TestNexus-Backend/src/main/java/com/testnexus/`

```
config/       SecurityConfig, WebSocketConfig, GlobalExceptionHandler, AppConfig, CorsConfig
controller/   REST endpoints — one per resource (see §5 for the full list)
service/      Business logic — one per domain concept, injected into controllers
entity/       JPA entities (User, Exam, Question, ExamResult, ActivityLog, Certificate, WebcamSnapshot)
dto/          Request/response shapes (UserDto, ExamDto, QuestionDto, ResultDto, ResultAnalysisDto, AuthDto)
repository/   Spring Data JPA repositories
security/     JwtAuthFilter, JWT utilities
websocket/    STOMP handlers — ExamWebSocketHandler, ExamTimerStore, TimerSyncScheduler
util/         ShuffleUtil (per-student randomization), other stateless helpers
```

Key services and what they own: `ExamService` (lifecycle, question serving, submission
orchestration), `GradingService` (all scoring), `SqlSandboxService` (real H2 execution),
`Judge0Service` (code execution), `ResultAnalysisService` (per-student analysis), `ResultService`
(result listing/analytics), `UserService`, `QuestionService`, `CertificateService`,
`AnalyticsService`, `ProctoringService`, `EmailService`.

### Frontend — `TestNexus-frontend/src/`

```
features/
  auth/               Login, Register (account creation form, used from admin-dashboard too)
  admin-dashboard/    Super Admin-exclusive: SuperAdminDashboard, UserManagement,
                      ExamApprovals, ExamManagement, Certificates
  faculty-dashboard/  Faculty-exclusive: AdminDashboard (Faculty's own dashboard — the
                      component name predates this restructure and was kept as-is rather
                      than renamed, to avoid an unrelated behavioral-risk rename), ExamConfig,
                      FacultyPeerApprovals, StudentList
  student-dashboard/  Student-exclusive: StudentDashboard, ExamPage, MyResults,
                      MyCertificates, ExamAnalysis
  shared/             Reachable by more than one role: QuestionBank, ResultPage, Analytics,
                      LiveMonitor, Profile, ChangePw
components/   Reusable UI pieces (CodeEditor, SQLEditor, WebDevEditor, Timer, WebcamMonitor,
              QuestionCard, ResultCard, ScoreRing, StatCard, Certificate, Sidebar, Navbar,
              Modal, Badge, Logo) — cross-cutting, not role-specific, so these stay outside
              features/
services/     One file per backend resource — thin fetch wrappers + response mapping
              (apiClient, authService, userService, examService, questionService,
              resultService, sqlService, judgeService, certificateService, analyticsService,
              proctoringService, emailService, wsClient, mappers, dto) — shared across every
              feature folder, so kept at the src/ root rather than duplicated per-feature
types/        Core domain model (User, Exam, Question, ExamResultSummary, ResultAnalysis, etc.)
context/      AuthContext (global app state via useReducer), ExamContext
store/        reducer.ts — the app's single reducer
hooks/        useWebcam, useTimer
routes/       AppRoutes.tsx — role-aware route table; the one file that imports across every
              features/* folder, by necessity
utils/        antiCheat, autoGrade, bulkQuestions, bulkUsers, helpers, randomizer
```

Every file under `src/` is TypeScript (`.ts`/`.tsx`) — see §6 for the migration notes.

`mappers.ts` is the seam between the two naming conventions: the backend uses descriptive DTO
field names (`questionText`, `correctIndex`, `topic`); the frontend has always used a compact
internal shape (`q`, `ans`, `subj`). Every `map*FromBackend`/`map*ToBackend` pair lives here —
if you're chasing a field that "isn't showing up," check this file first.

> **Why `services/`, `types/`, `store/`, `context/`, `hooks/`, and `components/` weren't split
> per-feature too:** every one of them is genuinely used by multiple, often all, feature
> folders (e.g. `examService.ts` is called from `admin-dashboard`, `faculty-dashboard`, and
> `student-dashboard` alike; `reducer.ts` is the single app-wide state machine). Duplicating
> them per-feature would mean either real code duplication or every "feature" secretly
> re-importing a shared copy anyway — splitting only the genuinely role-exclusive UI (the old
> `pages/` folder) into `features/` gives the requested ability to divide the work by role
> without introducing that duplication.

## 5. REST API reference (as implemented)

Base URL: `/api`. Auth: `Authorization: Bearer <jwt>` on every endpoint except `/auth/login`,
`/auth/register`, and `/certificates/verify/{certId}`. Every response body follows
`{ ...data }` on success or `{ "error": "message" }` on failure (see `GlobalExceptionHandler`).

### Auth — `/api/auth`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| POST | `/login` | Public | Email + password + role → JWT + refresh token + user profile. Replaces any existing session for that account (Single Active Session). |
| POST | `/register` | Public | **Always returns 403** — self-registration is intentionally disabled. The first Head Admin account (and two demo accounts) come from `DataSeeder.java` on first startup instead; see §6. |
| GET | `/validate` | Any (auth) | Confirm the current token is still valid |
| POST | `/refresh-token` | Public | Exchanges a valid refresh token for a new access token, without a full re-login |
| POST | `/logout` | Any (auth) | Ends the current session server-side (deletes the session row, revokes the refresh token) |
| POST | `/logout-all` | Any (auth) | Same effect as `/logout` under the current single-session design; kept as its own endpoint per the SRS/SDD |

### Audit Logs — `/api/audit-logs`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/` | Head Admin only | Paginated (`?page=&size=`) administrative action history — see §6 for exactly what's logged |

### Users — `/api/users`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/profile` | Any (auth) | Own profile |
| PUT | `/profile` | Any (auth, `canEditProfile`) | Update own profile |
| POST | `/change-password` | Any (auth) | Change own password |
| GET | `/students` | Faculty, Super Admin | List students |
| GET | `/faculty` | Super Admin | List faculty |
| POST | `/create` | Super Admin (Faculty), Faculty/Super Admin (Student) | Create one account |
| POST | `/bulk-upload` | Faculty, Super Admin | Bulk-create students from CSV |
| PATCH | `/{id}/edit-permission` | Super Admin | Toggle `canEditProfile` |
| PATCH | `/{id}/status` | Super Admin | Activate/deactivate an account |
| PUT | `/{id}` | Super Admin | Update any user's profile fields |
| DELETE | `/{id}` | Super Admin | Delete (blocked if the user has exam results, with a clear message) |

### Questions — `/api/questions`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `` | Faculty, Super Admin | List, filterable by type/subject/search |
| GET | `/{id}` | Faculty, Super Admin | Single question detail |
| POST | `` | Faculty, Super Admin | Create (MCQ/Coding/SQL/WebDev) |
| PUT | `/{id}` | Faculty (own), Super Admin | Full update |
| DELETE | `/{id}` | Faculty, Super Admin | Delete (blocked if referenced by an active exam) |

### Exams — `/api/exams`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `` | Any (role-filtered) | Faculty see own; students see active only |
| GET | `/pending-approval` | Faculty, Super Admin | Exams awaiting review |
| GET | `/{id}` | Any (auth) | Single exam (answers stripped for students) |
| POST | `/create` | Faculty, Super Admin | Create (draft) |
| PUT | `/{id}` | Faculty (own), Super Admin | Full update |
| PATCH | `/{id}/submit-for-approval` | Faculty | draft → pending_approval |
| PATCH | `/{id}/approve` | Super Admin, peer Faculty | pending_approval → active |
| PATCH | `/{id}/reject` | Super Admin, peer Faculty | pending_approval → rejected, with reason |
| PATCH | `/{id}/open` | Faculty (own), Super Admin | closed → active |
| PATCH | `/{id}/close` | Faculty (own), Super Admin | active → closed |
| PATCH | `/{id}/toggle-result` | Faculty (own), Super Admin | Flip result visibility (cascades to existing results) |
| POST | `/{id}/mcq-questions` | Faculty, Super Admin | Bulk-attach parsed MCQ questions |
| DELETE | `/{id}/delete` | Faculty (own, no results), Super Admin (always) | Delete an exam |
| POST | `/{id}/start` | Student | Start an attempt — randomised, answers stripped |
| POST | `/{id}/submit` | Student | Submit all sections — triggers grading |

### SQL / Judge sandboxes
| Method | Path | Roles | Purpose |
|---|---|---|---|
| POST | `/api/sql/run` | Student | Real H2 sandbox execution — live query preview |
| POST | `/api/judge/run` | Student | Judge0 code execution — live test run |
| GET | `/api/judge/languages` | Student | Supported language list |

### Results — `/api/results`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/my` | Student | Own results |
| GET | `/exam/{examId}` | Faculty, Super Admin | All results for one exam |
| GET | `/{resultId}` | Owner student, staff | Full result detail |
| GET | `/{resultId}/certificate` | Owner student, staff | Result shape for certificate rendering |
| GET | `/{resultId}/analysis` | Owner student, staff | Full 12-section analysis |
| GET | `/analytics/{examId}` | Faculty, Super Admin | Pass rate / avg / high / low for one exam |

### Certificates — `/api/certificates`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| POST | `/issue/{resultId}` | Super Admin | Issue for a passed Final Exam attempt |
| GET | `/verify/{certId}` | Public | Verify by certificate ID, no auth |
| GET | `/{resultId}` | Owner student, staff | Certificate data for a result |
| GET | `/{resultId}/preview` | Owner student, staff | Preview render data |

### Analytics — `/api/analytics`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| GET | `/dashboard` | Faculty, Super Admin | Platform/own-exam summary |
| GET | `/exam/{examId}` | Faculty, Super Admin | Per-question / per-subject breakdown |

### Proctoring — `/api/proctoring`
| Method | Path | Roles | Purpose |
|---|---|---|---|
| POST | `/start/{examId}` | Student | Mark proctoring session start |
| POST | `/snapshot/{examId}` | Student | Submit a webcam snapshot for face-presence check |
| POST | `/end/{examId}` | Student | Mark proctoring session end |
| GET | `/snapshots/{examId}/{studentId}` | Faculty, Super Admin | Review captured snapshots |
| GET | `/timer/{examId}` | Student | Server-authoritative remaining time |

### Representative JSON examples

**POST `/api/auth/login`**
```json
// Request
{ "email": "faculty@testnexus.com", "password": "TestNexus@123", "role": "FACULTY" }
// Response
{ "accessToken": "eyJ...", "user": { "id": 3, "name": "...", "role": "FACULTY", "mustChangePassword": false } }
```

**POST `/api/exams/{id}/start`**
```json
// Response — correctIndex / expectedOutput / hidden test cases are never present here
{
  "attemptStartedAt": "2026-07-24T10:00:00",
  "remainingSeconds": 4500,
  "exam": {
    "id": 12, "title": "Sample Aptitude Test", "duration": 75, "webcamEnabled": true,
    "maxTabSwitches": 5,
    "mcqQ": [{ "id": 101, "type": "mcq", "q": "...", "opts": ["...", "...", "...", "..."], "marks": 2 }]
  }
}
```

**POST `/api/exams/{id}/submit`**
```json
// Request
{
  "mcqAnswers": { "101": 2 },
  "codeResults": { "205": { "passed": 3, "total": 4, "lang": "python" } },
  "sqlQueries": { "310": "SELECT name, dept FROM employees WHERE salary > 50000;" },
  "webResults": { "410": true },
  "submitReason": "manual", "tabSwitchCount": 1, "timeUsedSeconds": 3120,
  "faceViolations": { "noFace": 0, "multi": 0 },
  "reviewedQuestionIds": ["101"]
}
// Response
{ "id": 88, "mcqScore": 2, "codeScore": 8, "sqlScore": 10, "webScore": 0,
  "total": 20, "maxTotal": 30, "pct": 66.7, "grade": "B", "pass": true }
```

**POST `/api/sql/run`**
```json
// Request
{ "questionId": 310, "query": "SELECT name, dept FROM employees WHERE salary > 50000;" }
// Response
{ "rows": [{ "NAME": "Alice", "DEPT": "Engineering" }], "error": "" }
```

**GET `/api/certificates/verify/{certId}`** (public)
```json
{ "certId": "TN-2026-K3J9F-A1F9", "studentName": "Student Demo", "examTitle": "Final Aptitude Test", "percentage": 85, "grade": "A", "valid": true }
```

## 6. Known gaps vs SRS/SDD

Found and fixed during this audit:
- SQL grading previously trusted a client-reported boolean instead of executing anything — now
  re-executed server-side in a real H2 sandbox (`SqlSandboxService`).
- Exam `maxTabSwitches` was configurable in the data model but ignored by the exam-taking UI
  (hardcoded to 5) and unreachable from the exam-creation form — now wired end-to-end.
- Toggling result visibility only affected future submissions, not already-submitted results —
  now cascades.
- The Faculty "Results" page ran entirely on a mock-data field the real API never populated —
  now backed by real per-exam result queries.
- Deleting an exam/user with existing results crashed on a raw FK violation — now blocked with a
  clear message (Super Admin can force it for exams).
- Expired/invalid JWTs returned Spring Security's default 403 instead of 401, so the frontend
  never cleared a stale token — fixed with a custom `AuthenticationEntryPoint`.
- Java 17 → 21 (matches SRS/SDD).
- **Frontend TypeScript migration — complete.** Every file under `TestNexus-frontend/src/` is
  now `.ts`/`.tsx` (services, types, store, context, hooks, utils, components, all 23 pages,
  routes). Verified with real `tsc --noEmit` runs and full `npm run build` production builds at
  every step, not just syntax checks. The migration surfaced and fixed several real bugs the
  type system caught along the way — a non-exhaustive list: `MyResults.tsx`'s entire score
  breakdown/MCQ-review panel was silently broken (gated on fields that never existed on real
  data — rebuilt against the real analysis endpoint); every question-authoring form had a
  "Topic" input whose value was discarded on save (Coding/SQL/WebDev saved a hardcoded generic
  label instead); `ExamApprovals`/`FacultyPeerApprovals`'s question preview read a field name
  that didn't exist, so problem descriptions never rendered; `SuperAdminDashboard`,
  `StudentList`, and `AdminDashboard` all had stats permanently stuck at 0/empty from the same
  root cause as the `ResultPage.jsx` bug below.

Still open (not attempted — see the note in §4):
- **Single Active Session — done.** New `user_sessions` table (one row per user; a new login
  replaces the previous row entirely). The JWT now carries a `sessionId` claim, and
  `JwtAuthFilter` rejects any request whose token's `sessionId` no longer matches the current
  row for that user — so a token from an earlier login stops working the moment the same
  account logs in elsewhere, satisfying the SRS's acceptance criterion.
- **Refresh tokens — done.** New `refresh_tokens` table and `POST /api/auth/refresh-token`.
  Login and registration now issue a refresh token (7-day expiry) alongside the access token;
  the frontend (`apiClient.ts`) automatically exchanges it for a new access token on a 401 and
  retries the original request once, before falling back to a forced re-login. Concurrent 401s
  are deduplicated so several in-flight requests only trigger one actual refresh call.
- **`/api/auth/logout` and `/api/auth/logout-all` — done.** Both delete the user's session row
  and revoke their refresh token server-side. `logout-all` is functionally identical to
  `logout` under this single-session design (there's only ever one active session per
  account) — kept as its own endpoint since the SRS/SDD document it separately. The frontend's
  `authService.logout()` now actually calls this instead of only clearing the local token, and
  falls back to a local-only clear if the request fails so a network hiccup never traps
  someone on a signed-in screen. The existing `AuthContext` effect that reacts to
  `currentUser` becoming null already routed every logout path (explicit sign-out and a
  forced 401 logout) through this one function, so both got the real backend call for free.
- **`audit_logs` table — done, broadened coverage.** New `AuditLog` entity/repository/service
  (`AuditLogService.log(...)`), plus a Head-Admin-only `GET /api/audit-logs` (paginated) via
  the new `AuditLogController`. Wired into login, logout, exam create/update/approve/
  reject/delete, account creation (single + bulk), account status changes, account deletion,
  Head-Admin edits to a faculty/student's profile, and certificate issuance. Deliberately
  **not** wired into question bank CRUD — bulk MCQ uploads can create hundreds of questions in
  one action, and logging each individually would flood the log with low-signal noise rather
  than the SDD's intent (a reviewable record of significant administrative actions); a
  single "bulk import" summary entry would be the right shape here if this is extended later.
  **Important caveat**: this backend work could not be compiled in this environment (no
  Maven Central access) — it's been verified by careful manual review and a brace/paren
  balance check across all 66 backend files, not by an actual `mvn compile`. Run a real build
  before deploying.
- **React 19 — done.** Bumped `react`/`react-dom` to 19.2.8, `@types/react`/`@types/react-dom`
  to matching 19.x, `@vitejs/plugin-react` to 4.7.0. A scan for removed/deprecated legacy APIs
  (string refs, `defaultProps` on function components, legacy context, `ReactDOM.render`,
  `findDOMNode`) found none in use — the codebase was already all-function-components with
  hooks. One real type-strictness change surfaced by the upgrade: React 19's `useRef(null)`
  now correctly types as `RefObject<T | null>` rather than `RefObject<T>`; fixed in
  `useWebcam.ts`. Also removed `react-router-dom` entirely — it was installed but never
  actually imported anywhere (the app hand-rolls its own conditional routing in
  `routes/AppRoutes.tsx`), so it was pure dead weight carrying two CVEs
  (GHSA-wrjc-x8rr-h8h6, GHSA-337j-9hxr-rhxg) that were never even exploitable here since the
  vulnerable APIs (`<Link>`, `useNavigate`) were never called.
- **Folder restructure — done.** The frontend is organized into
  `src/features/{auth,admin-dashboard,faculty-dashboard,student-dashboard,shared,legacy}/`,
  split by role (see §4 for exactly what went where). `services/`, `types/`, `store/`,
  `context/`, `hooks/`, and `components/` stayed at the `src/` root since they're genuinely
  shared across every feature folder. Verified with a clean `tsc --noEmit` and production
  build before and after — same module count, nothing lost or duplicated.
- **Tailwind CSS 4 — conversion complete.** Installed and wired into the Vite build
  (`@tailwindcss/vite`); every existing design-token color/font/shadow is bridged into
  Tailwind's `@theme` as live references to the same CSS variables the app already used, so
  Tailwind utilities and the hand-written CSS classes share identical values in both light and
  dark mode. Caught and fixed two real risks before they shipped: a theme token named
  `--color-b` would have silently collided with Tailwind's own built-in `border-b`
  (border-bottom) utility (renamed to `--color-line`); and Tailwind's preflight sets
  `html { line-height: 1.5 }` globally, which would have silently changed the vertical rhythm
  of every element in the app that doesn't set its own line-height (this app relied on the
  browser default) — restored via an explicit unlayered override so it beats Tailwind's
  preflight regardless of source order.

  Every `.tsx` file in the app has been converted — originally ~894 inline-style occurrences
  across 39 files, now down to 61 occurrences across 17 files, and every one of those 61 is a
  genuinely dynamic runtime value (a color computed from a prop/function, a percentage-based
  bar-fill width, a per-instance size) that Tailwind fundamentally cannot express as a static
  class, since its utilities are generated by scanning source code for literal class-name
  strings at build time. Every conversion was checked against the actual compiled CSS output
  for exact pixel/value fidelity, not just visually "close enough" — Tailwind's default spacing
  and line-height scales frequently don't land on this app's exact original values (e.g. `py-1.5`
  is 6px, not the 5px some elements needed; `tracking-wide` is `0.025em`, not the `1px`
  originally used; `rounded-2xl` is 16px, not the 14px one element needed) — each of these
  required Tailwind's arbitrary-value syntax instead of the "obvious" utility to stay
  pixel-perfect, and each was caught by explicitly grepping the compiled CSS rather than
  assuming the conversion was correct.

  Doing the conversion at file-by-file scale also surfaced a repeated, real bug class: bulk-
  converting a `style={{...}}` on a JSX element that already had a `className` produced
  **duplicate `className` attributes** — invalid JSX that `npm run build` (esbuild) silently
  accepted anyway, just keeping the last one and dropping the first, while `tsc --noEmit`
  caught every single occurrence immediately. This happened repeatedly across different files
  (over a dozen times in total) and was only ever caught by running the real type-checker after
  every file, not by the build succeeding. A final sweep across the entire `src/` tree
  confirmed zero remaining duplicate-`className` occurrences. Separately, one bulk conversion
  in `MyResults.tsx` briefly deleted a genuinely dynamic color value (`pctColor(r.pct)`) by
  replacing its containing style object without preserving it — caught by manually re-checking
  the diff rather than by any tooling, since a silently-dropped color isn't a type error.
- **TypeScript strictness pass — done.** A dedicated review beyond "it compiles": the codebase
  already had zero uses of `any` anywhere, but had 35 occurrences of `(err as Error).message` in
  `catch` blocks — a blind assertion that silently returns `undefined` if anything other than a
  real `Error` instance is thrown (a string, a plain object, etc. are all valid throw targets in
  JS). Replaced every occurrence with a new `getErrorMessage(err, fallback)` utility
  (`utils/helpers.ts`) that actually checks the shape of what it received. Also removed 7 of 13
  `as unknown as X` double-casts found in the codebase: `ExamConfig.tsx` had 5, all caused by
  `AppState.examForm` being typed as a loose `Record<string, unknown> | null` escape hatch —
  moving `ExamFormState` into the shared `types/index.ts` and typing `examForm` against it
  properly made all 5 casts unnecessary; `MyResults.tsx`'s cast turned out to be entirely
  redundant (the real type was already structurally compatible); and `userService.ts`'s
  `bulkCreateUsers` was hardcoded to a loose param type, forcing every caller to cast its real
  data down — made generic instead. The remaining 6 double-casts are deliberately left as-is:
  4 are in `reducer.ts`'s confirmed-dead legacy action handlers (kept only for parity with
  mock-era code that's never dispatched), and 2 are in `AuthContext.tsx` casting raw
  `data.json`-imported sample arrays to `Question[]`, a reasonable pattern for static seed data.
- **Comment style — cleaned up.** Every explanatory "here's the history of why this used to be
  broken" comment introduced during the audit/migration passes has been trimmed to a plain
  one- or two-line comment describing what the code does, across both the backend and
  frontend, per house style (no narrative/AI-authored-sounding comments in the codebase).
- **Known, currently unfixable via npm**: `xlsx` (SheetJS) carries a high-severity prototype
  pollution + ReDoS advisory with no fix published to the npm registry — SheetJS's own
  recommended remediation is installing directly from `cdn.sheetjs.com` instead of the npm
  package, which isn't reachable from this sandboxed environment's network allowlist. If you
  handle the bulk-import feature's Excel files from trusted sources only, this is a low
  practical risk; otherwise, run `npm install https://cdn.sheetjs.com/xlsx-latest/xlsx-latest.tgz`
  yourself outside this environment. Separately, `vite@5.4.21` (latest available 5.x) still
  transitively pulls a moderate-severity `esbuild` advisory (dev-server request forgery,
  **does not affect production builds**) — the advisory isn't fixed until Vite 7+, a bigger
  jump than a patch bump; left as-is rather than risk an untested major-version change.
- **Apache POI**: bulk CSV import is hand-parsed, not POI-based as the SDD's tech stack lists.
- **`/api/results/export`**: documented in the SDD, does not exist; the frontend's "Export"
  buttons on the Results pages are inert placeholders.
- **Certificate PDF library**: SDD Appendix A says OpenPDF; the code uses itext7.
- **Webcam/face detection**: implemented with JavaCV/OpenCV, not listed in either document's
  tech stack.
- **API endpoint naming**: a few real routes differ from the SDD's documented paths (e.g. code
  execution is `/api/judge/run`, not `/api/exams/{id}/run-code`; SQL execution is
  `/api/sql/run`, not `/api/exams/{id}/run-sql`). Functionally equivalent, just a different URL.
