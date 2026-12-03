# TestNexus — Backend Entities (Spring Boot + Spring Data JPA)

> All entities use `jakarta.persistence.*`, `jakarta.validation.constraints.*`, and Lombok.
> Package root: `com.testnexus`

---

## 1. `User`

```java
@Entity
@Table(name = "users")
public class User {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank @Size(max = 150)
    @Column(nullable = false, length = 150)
    private String name;

    @NotBlank @Email @Size(max = 200)
    @Column(nullable = false, unique = true, length = 200)
    private String email;

    @NotBlank
    @Column(nullable = false, length = 255)
    private String password;                          // bcrypt hash

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;                                // SUPERADMIN, FACULTY, STUDENT

    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword = true;

    @Column(name = "can_edit_profile", nullable = false)
    private boolean canEditProfile = false;

    // Faculty-specific
    @Size(max = 100)
    private String dept;

    @Size(max = 100)
    private String subject;

    // Student-specific
    @Size(max = 50)
    @Column(name = "roll_no")
    private String rollNo;

    @Size(max = 100)
    private String branch;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Relationships
    @OneToMany(mappedBy = "createdBy", fetch = FetchType.LAZY)
    private List<Question> questions;

    @OneToMany(mappedBy = "createdBy", fetch = FetchType.LAZY)
    private List<Exam> createdExams;

    @OneToMany(mappedBy = "student", fetch = FetchType.LAZY)
    private List<ExamAttempt> attempts;

    // Enum
    public enum Role { SUPERADMIN, FACULTY, STUDENT }
}
```

---

## 2. `Question`

```java
@Entity
@Table(name = "questions")
public class Question {

    @Id
    @Column(length = 50)
    private String id;                                // kept as String (e.g. "1","c1","s1","w1")

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private QuestionType type;                        // MCQ, CODING, SQL, WEBDEV

    @NotBlank @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String subj;

    @Size(max = 150)
    private String topic;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Difficulty difficulty = Difficulty.EASY;  // EASY, MEDIUM, HARD

    @Min(1) @Max(100)
    @Column(nullable = false)
    private int marks = 2;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    // ── MCQ columns ──
    @Column(name = "question_text", columnDefinition = "TEXT")
    private String questionText;

    @Column(name = "option_a", length = 500)
    private String optionA;

    @Column(name = "option_b", length = 500)
    private String optionB;

    @Column(name = "option_c", length = 500)
    private String optionC;

    @Column(name = "option_d", length = 500)
    private String optionD;

    @Column(name = "correct_option")
    private Integer correctOption;                    // 0-3

    // ── Coding/SQL/WebDev columns ──
    @Column(length = 300)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "starter_html", columnDefinition = "MEDIUMTEXT")
    private String starterHtml;

    // ── SQL-specific ──
    @Column(name = "sample_answer", columnDefinition = "TEXT")
    private String sampleAnswer;

    @Column(name = "expected_output", columnDefinition = "JSON")
    private String expectedOutput;                    // serialized JSON

    @Column(name = "schema_definition", columnDefinition = "JSON")
    private String schemaDefinition;                  // serialized JSON

    // ── WebDev-specific ──
    @Column(columnDefinition = "JSON")
    private String criteria;                          // JSON array of strings

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Relationships
    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<QuestionTag> tags = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<QuestionExample> examples = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<QuestionConstraint> constraints = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<QuestionTestCase> testCases = new ArrayList<>();

    @ManyToMany(mappedBy = "questions")
    private List<Exam> exams = new ArrayList<>();

    public enum QuestionType { MCQ, CODING, SQL, WEBDEV }
    public enum Difficulty { EASY, MEDIUM, HARD }
}
```

---

## 3. `QuestionTag`

```java
@Entity
@Table(name = "question_tags")
public class QuestionTag {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @NotBlank @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String tag;
}
```

---

## 4. `QuestionExample`

```java
@Entity
@Table(name = "question_examples")
public class QuestionExample {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @NotBlank
    @Column(name = "input_text", columnDefinition = "TEXT", nullable = false)
    private String inputText;

    @NotBlank
    @Column(name = "output_text", columnDefinition = "TEXT", nullable = false)
    private String outputText;

    @Column(name = "sort_order")
    private int sortOrder = 0;
}
```

---

## 5. `QuestionConstraint`

```java
@Entity
@Table(name = "question_constraints")
public class QuestionConstraint {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @NotBlank @Size(max = 500)
    @Column(name = "constraint_text", nullable = false, length = 500)
    private String constraintText;

    @Column(name = "sort_order")
    private int sortOrder = 0;
}
```

---

## 6. `QuestionTestCase`

```java
@Entity
@Table(name = "question_test_cases")
public class QuestionTestCase {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @NotBlank
    @Column(name = "input_text", columnDefinition = "TEXT", nullable = false)
    private String inputText;

    @NotBlank
    @Column(name = "expected_output", columnDefinition = "TEXT", nullable = false)
    private String expectedOutput;

    @Column(name = "is_hidden")
    private boolean isHidden = false;

    @Column(name = "sort_order")
    private int sortOrder = 0;
}
```

---

## 7. `Exam`

```java
@Entity
@Table(name = "exams")
public class Exam {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank @Size(max = 300)
    @Column(nullable = false, length = 300)
    private String title;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ExamMode mode;                            // MCQ, CODING, SQL, WEBDEV, BOTH, ALL

    @Min(15) @Max(300)
    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes = 75;

    @Column(name = "exam_date")
    private LocalDate examDate;

    @Column(name = "start_time")
    private LocalTime startTime;

    @Column(name = "end_time")
    private LocalTime endTime;

    @Column(columnDefinition = "TEXT")
    private String instructions;

    @Column(name = "show_result", nullable = false)
    private boolean showResult = true;

    @Column(name = "is_final_exam", nullable = false)
    private boolean isFinalExam = false;

    @Column(name = "webcam_enabled", nullable = false)
    private boolean webcamEnabled = true;

    @Column(name = "randomize_questions", nullable = false)
    private boolean randomizeQuestions = false;

    @Column(name = "randomize_options", nullable = false)
    private boolean randomizeOptions = false;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ExamStatus status = ExamStatus.DRAFT;     // DRAFT, PENDING_APPROVAL, ACTIVE, REJECTED, CLOSED

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    private String rejectReason;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Questions in this exam (ordered)
    @ManyToMany
    @JoinTable(
        name = "exam_questions",
        joinColumns = @JoinColumn(name = "exam_id"),
        inverseJoinColumns = @JoinColumn(name = "question_id")
    )
    @OrderColumn(name = "sort_order")
    private List<Question> questions = new ArrayList<>();

    @OneToMany(mappedBy = "exam", fetch = FetchType.LAZY)
    private List<ExamAttempt> attempts = new ArrayList<>();

    public enum ExamMode   { MCQ, CODING, SQL, WEBDEV, BOTH, ALL }
    public enum ExamStatus { DRAFT, PENDING_APPROVAL, ACTIVE, REJECTED, CLOSED }
}
```

---

## 8. `ExamAttempt`

```java
@Entity
@Table(name = "exam_attempts")
public class ExamAttempt {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @NotBlank @Size(max = 150)
    @Column(name = "student_name", nullable = false, length = 150)
    private String studentName;                       // denormalised snapshot

    @Enumerated(EnumType.STRING)
    @Column(name = "submit_reason", length = 20)
    private SubmitReason submitReason;                // MANUAL, TIME, TAB_LIMIT

    @Column(name = "tab_count")
    private int tabCount = 0;

    @Column(name = "face_no_face_count")
    private int faceNoFaceCount = 0;

    @Column(name = "face_multi_count")
    private int faceMultiCount = 0;

    @Column(name = "time_used_seconds")
    private int timeUsedSeconds = 0;

    // Section scores
    @Column(name = "mcq_score")   private int mcqScore  = 0;
    @Column(name = "mcq_total")   private int mcqTotal  = 0;
    @Column(name = "code_score")  private int codeScore = 0;
    @Column(name = "code_total")  private int codeTotal = 0;
    @Column(name = "sql_score")   private int sqlScore  = 0;
    @Column(name = "sql_total")   private int sqlTotal  = 0;
    @Column(name = "web_score")   private int webScore  = 0;
    @Column(name = "web_total")   private int webTotal  = 0;
    @Column(name = "total_score") private int totalScore = 0;
    @Column(name = "grand_total") private int grandTotal = 0;

    @Column(name = "percentage", precision = 5, scale = 2)
    private BigDecimal percentage = BigDecimal.ZERO;

    @Size(max = 5) @Column(length = 5)
    private String grade = "F";

    @Column private boolean pass = false;

    @Column(name = "show_result")   private boolean showResult  = true;
    @Column(name = "is_final_exam") private boolean isFinalExam = false;

    @Column(name = "certificate_issued")
    private boolean certificateIssued = false;

    @Size(max = 50)
    @Column(name = "cert_id", length = 50)
    private String certId;

    @Column(name = "cert_issued_date")
    private LocalDateTime certIssuedDate;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    // Child collections
    @OneToMany(mappedBy = "attempt", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AttemptMcqAnswer>      mcqAnswers         = new ArrayList<>();

    @OneToMany(mappedBy = "attempt", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AttemptCodeSubmission> codeSubmissions    = new ArrayList<>();

    @OneToMany(mappedBy = "attempt", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AttemptSqlSubmission>  sqlSubmissions     = new ArrayList<>();

    @OneToMany(mappedBy = "attempt", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AttemptWebSubmission>  webSubmissions     = new ArrayList<>();

    @OneToOne(mappedBy = "attempt", cascade = CascadeType.ALL, orphanRemoval = true)
    private ExamFeedback feedback;

    @OneToOne(mappedBy = "attempt", fetch = FetchType.LAZY)
    private Certificate certificate;

    public enum SubmitReason { MANUAL, TIME, TAB_LIMIT }
}
```

---

## 9. `AttemptMcqAnswer`

```java
@Entity
@Table(name = "attempt_mcq_answers")
public class AttemptMcqAnswer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attempt_id", nullable = false)
    private ExamAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "selected_option")
    private Integer selectedOption;                   // 0–3; null = skipped

    @Column(name = "is_correct")
    private Boolean isCorrect;

    @Column(name = "marked_review")
    private boolean markedReview = false;
}
```

---

## 10. `AttemptCodeSubmission`

```java
@Entity
@Table(name = "attempt_code_submissions")
public class AttemptCodeSubmission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attempt_id", nullable = false)
    private ExamAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private Language language = Language.PYTHON;      // PYTHON, JAVASCRIPT, JAVA, CPP

    @NotBlank
    @Column(name = "code_content", columnDefinition = "MEDIUMTEXT", nullable = false)
    private String codeContent;

    @Column(name = "is_submitted")
    private boolean isSubmitted = false;

    @Column(name = "test_results", columnDefinition = "JSON")
    private String testResults;                       // JSON array: ["pass","fail",null]

    public enum Language { PYTHON, JAVASCRIPT, JAVA, CPP }
}
```

---

## 11. `AttemptSqlSubmission`

```java
@Entity
@Table(name = "attempt_sql_submissions")
public class AttemptSqlSubmission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attempt_id", nullable = false)
    private ExamAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @NotBlank
    @Column(name = "sql_content", columnDefinition = "MEDIUMTEXT", nullable = false)
    private String sqlContent;

    @Column(name = "is_submitted")
    private boolean isSubmitted = false;

    @Column(name = "run_result", columnDefinition = "JSON")
    private String runResult;                         // JSON: { rows: [], error: null }
}
```

---

## 12. `AttemptWebSubmission`

```java
@Entity
@Table(name = "attempt_web_submissions")
public class AttemptWebSubmission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attempt_id", nullable = false)
    private ExamAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "html_content", columnDefinition = "MEDIUMTEXT")
    private String htmlContent;

    @Column(name = "css_content", columnDefinition = "MEDIUMTEXT")
    private String cssContent;

    @Column(name = "js_content", columnDefinition = "MEDIUMTEXT")
    private String jsContent;

    @Column(name = "is_submitted")
    private boolean isSubmitted = false;
}
```

---

## 13. `ExamFeedback`

```java
@Entity
@Table(name = "exam_feedback")
public class ExamFeedback {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attempt_id", nullable = false, unique = true)
    private ExamAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;

    @Min(1) @Max(5) @Column(name = "rating_overall")    private Integer ratingOverall;
    @Min(1) @Max(5) @Column(name = "rating_mcq")        private Integer ratingMcq;
    @Min(1) @Max(5) @Column(name = "rating_coding")     private Integer ratingCoding;
    @Min(1) @Max(5) @Column(name = "rating_sql")        private Integer ratingSql;
    @Min(1) @Max(5) @Column(name = "rating_webdev")     private Integer ratingWebdev;
    @Min(1) @Max(5) @Column(name = "rating_difficulty") private Integer ratingDifficulty;
    @Min(1) @Max(5) @Column(name = "rating_interface")  private Integer ratingInterface;

    @Column(name = "issues_reported", columnDefinition = "JSON")
    private String issuesReported;                    // JSON array of strings

    @Column(name = "additional_comments", columnDefinition = "TEXT")
    private String additionalComments;

    @Column(name = "submitted_at", updatable = false)
    private LocalDateTime submittedAt;
}
```

---

## 14. `Certificate`

```java
@Entity
@Table(name = "certificates")
public class Certificate {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank @Size(max = 50)
    @Column(name = "cert_id", nullable = false, unique = true, length = 50)
    private String certId;                            // TN-YYYY-XXXXX-XXXX

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attempt_id", nullable = false, unique = true)
    private ExamAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;

    @NotBlank @Size(max = 150)
    @Column(name = "student_name", nullable = false, length = 150)
    private String studentName;                       // denormalised

    @NotBlank @Size(max = 300)
    @Column(name = "exam_title", nullable = false, length = 300)
    private String examTitle;                         // denormalised

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal percentage;

    @NotBlank @Size(max = 5)
    @Column(nullable = false, length = 5)
    private String grade;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "issued_by", nullable = false)
    private User issuedBy;

    @Column(name = "issued_at", updatable = false)
    private LocalDateTime issuedAt;
}
```

---

## 15. `EmailLog`

```java
@Entity
@Table(name = "email_log")
public class EmailLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank @Size(max = 200)
    @Column(name = "recipient_email", nullable = false, length = 200)
    private String recipientEmail;

    @NotBlank @Size(max = 150)
    @Column(name = "recipient_name", nullable = false, length = 150)
    private String recipientName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private User.Role role;

    @NotBlank @Size(max = 500)
    @Column(nullable = false, length = 500)
    private String subject;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private EmailStatus status = EmailStatus.PENDING;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public enum EmailStatus { PENDING, SENT, FAILED, SIMULATED }
}
```
