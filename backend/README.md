# TestNexus Backend

Spring Boot 3.2.5 REST API for the TestNexus online examination platform. Java 21, Spring
Security 6 (JWT), Spring Data JPA / Hibernate 6, MySQL 8. See the root [`DOCUMENTATION.md`](../DOCUMENTATION.md)
for the full API reference and feature list; this file covers setup only.

## Requirements

- Java 21 (JDK)
- Maven 3.9+
- MySQL 8.0 running locally (or reachable) with an `online_exam_db` schema
- (Optional) A Judge0 CE instance for real code execution — without one, `/api/judge/run`
  will fail with a clear error rather than fake pass/fail results.

## Configuration

Copy the defaults in `src/main/resources/application.properties` and set at minimum:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/online_exam_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=root123

jwt.secret=<a long random string — change this before any real deployment>
jwt.expiration=86400000

judge0.base-url=https://ce.judge0.com   # default — override only if self-hosting Judge0
app.mail.enabled=false                       # set true + fill spring.mail.* for real credential emails
```

`spring.jpa.hibernate.ddl-auto=update` auto-creates/updates tables on startup — fine for
development, not recommended as the sole migration strategy in production. This includes the
newer `user_sessions`, `refresh_tokens`, and `audit_logs` tables (Single Active Session,
refresh-token, and admin-action-logging support) — no manual migration needed for a fresh
database.

> **Verify this build actually compiles before deploying.** The session-management/audit-log
> changes (see root `DOCUMENTATION.md` §6) were made in a sandboxed environment without Maven
> Central access, so they were checked by careful manual review and a brace/paren balance
> sweep across all 66 backend source files — not by a real `mvn compile`. Run `mvn compile` or
> `mvn spring-boot:run` yourself before trusting this in anything beyond local testing.

The SQL sandbox (`SqlSandboxService`) needs no configuration: it spins up a disposable H2
in-memory database per request and never touches the MySQL datasource.

## Running

```bash
mvn spring-boot:run
# or
mvn clean package -DskipTests
java -jar target/testnexus-backend-1.0.0.jar
```

Server starts on `http://localhost:8080`. CORS is restricted to the origins listed in
`spring.web.cors.allowed-origins` (defaults include the Vite dev server ports).

### Docker

```bash
docker build -t testnexus-backend .
docker run -p 8080:8080 --env-file .env testnexus-backend
```

## Project layout

```
src/main/java/com/testnexus/
  config/       Security, WebSocket, CORS, global exception handling
  controller/   REST endpoints (one per resource)
  service/      Business logic
  entity/       JPA entities
  dto/          Request/response shapes
  repository/   Spring Data JPA repositories
  security/     JWT filter and utilities
  websocket/    STOMP handlers (live timer sync, proctoring events)
  util/         Stateless helpers (per-student randomization, etc.)
```

## Notable design points

- **Answer-leakage prevention**: correct answers, sample answers, and hidden test cases are
  stripped from every student-facing response — see `ExamService.loadQuestions` /
  `QuestionService`.
- **SQL grading is real**: `SqlSandboxService` executes the student's submitted query itself,
  server-side, against a per-question seed dataset (`Question.seedDataSql`) — it never trusts
  a client-reported correctness flag.
- **Single-attempt enforcement**: `ExamService.startAttempt` checks for an existing
  `ExamResult` before allowing a start.
- **Randomization is deterministic per student**: `ShuffleUtil` seeds shuffling from the
  student's ID, so the same student always sees the same order (needed so grading can recompute
  what a given student was shown, for both full randomization and "N of pool" partial exams).

## Testing

```bash
mvn test
```

Postman is the documented API-testing tool per the SDD; no committed collection yet — build
requests directly from the endpoint table in `../DOCUMENTATION.md`.
