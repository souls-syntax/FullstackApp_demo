# TestNexus

Online Examination Platform with Anti-Cheating and Auto-Grading. A React frontend and a Spring
Boot backend, built for C-DAC PG-DAC's TestNexus project (see `TestNexus_Design_Document.pdf`
and `Software_Requirement_Specification.pdf`).

- **Full feature list, architecture, file layout, and the complete REST API contract
  (with real JSON examples) live in [`DOCUMENTATION.md`](./DOCUMENTATION.md).** Start there.
- Backend setup: [`TestNexus-Backend/README.md`](./TestNexus-Backend/README.md)
- Frontend setup: [`TestNexus-frontend/README.md`](./TestNexus-frontend/README.md)

## Quick start

```bash
# 1. Backend (needs MySQL 8 running locally with an `online_exam_db` schema)
cd TestNexus-Backend
mvn spring-boot:run
# → http://localhost:8080

# 2. Frontend
cd TestNexus-frontend
npm install
cp .env.example .env
npm run dev
# → http://localhost:5173
```

On first startup with an empty database, `DataSeeder.java` seeds three demo accounts (Head
Admin / Faculty / Student, password `TestNexus@123` for all three) — see its log output for
the exact emails. `POST /api/auth/register` exists but is intentionally disabled (always
returns 403); every other account is provisioned from inside the app once you're signed in —
there is no public sign-up for Faculty or Students, by design (see SRS §2.2 / SDD §3).

## What this is

Three roles — **Super Administrator**, **Faculty**, **Student** — cover the full lifecycle of an
exam: Faculty build a question bank (MCQ, Coding, SQL, Web Dev), configure and submit an exam for
approval, a Super Admin or peer Faculty approves it, students attempt it under browser-based
proctoring (tab-switch tracking, webcam face presence), MCQ/Coding/SQL are auto-graded
server-side, results and analytics follow, and passing a Final Exam earns a verifiable digital
certificate.

## Tech stack (as implemented — see `DOCUMENTATION.md` §6 for gaps vs. the SRS/SDD's target stack)

| Layer | Technology |
|---|---|
| Frontend | React 19.2.8, TypeScript 5.9.3, Vite 5.4.21, Tailwind CSS 4.3.3 |
| Backend | Java 21, Spring Boot 3.2.5, Spring Security 6 + JWT, Spring Data JPA / Hibernate 6 |
| Database | MySQL 8.0 |
| Code execution | Judge0 CE (Official Community Edition) |
| SQL execution | H2, per-request in-memory sandbox |
| Real-time | STOMP over WebSocket (SockJS) — exam timer sync, live proctoring feed |

## Repository layout

```
TestNexus-Backend/    Spring Boot REST API — see its own README for setup
TestNexus-frontend/   React SPA — see its own README for setup
DOCUMENTATION.md       Full feature list + API reference (read this first)
```

## Status

This is an actively-audited student project: the codebase has gone through several passes
fixing correctness and security issues found by tracing real data flow end to end (grading
fairness, session/token handling, exam lifecycle bugs, a previously-fake SQL grading path, and
more), plus a complete migration of the frontend from plain JavaScript to TypeScript (every file
under `TestNexus-frontend/src/` is now `.ts`/`.tsx`, verified with real `tsc --noEmit` runs and
production builds at every step — not just syntax checks). React 19.2.8 is now also in place
(the codebase was already all-hooks/function-components, so this was low-risk; the unused
`react-router-dom` dependency was removed entirely along with two CVEs it carried but never
exposed). The frontend is now also organized into `features/{auth,admin-dashboard,
faculty-dashboard,student-dashboard,shared,legacy}/`, split by role so the work can be divided
accordingly — see `DOCUMENTATION.md` §4 for exactly what went where and why `services/`,
`types/`, `store/`, etc. stayed shared rather than duplicated per feature. Tailwind CSS 4 is
now fully converted across every `.tsx` file in the app, with the existing design tokens
bridged into it so nothing visually changes; the only remaining inline styles are genuinely
dynamic runtime values Tailwind can't express as static classes (see `DOCUMENTATION.md` §6 for
the details, including two real risks caught while setting it up and a repeated
duplicate-`className` bug class that only the type checker — not a successful build — ever
caught). Every comment written during the audit/migration passes has also been cleaned up to
plain, one-line descriptions — no narrative "here's why this was broken" style comments remain
anywhere in the codebase. A dedicated TypeScript strictness pass also went through and
eliminated 35 unsafe `(err as Error)` assertions and 7 unnecessary `as unknown as X`
double-casts (see `DOCUMENTATION.md` §6 for exactly what changed and why the remaining few
were left alone deliberately). The backend also now implements Single Active Session
enforcement, refresh tokens, real `/api/auth/logout` + `/logout-all`, and an `audit_logs`
table with partial coverage of key admin actions — all previously-documented SRS/SDD gaps.
**This backend work has not been compiled in this environment** (no Maven Central access);
it's been verified by careful manual review and a brace/paren balance check across all 66
backend files, not an actual `mvn compile` — run a real build before deploying. See
`DOCUMENTATION.md` §6 for the full details.
`DOCUMENTATION.md` §6 lists everything that's been fixed and what's still open against the
SRS/SDD.
