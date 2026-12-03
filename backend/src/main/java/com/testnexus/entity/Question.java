package com.testnexus.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Question bank entry with normalized sub-tables for options, tags, examples,
 * constraints, test cases, and type-specific metadata.
 */
@Entity
@Table(name = "questions")
public class Question {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private QuestionType type;
    @Column(nullable = false) private String topic;
    @Enumerated(EnumType.STRING) private Difficulty difficulty;
    private int marks;

    @Column(columnDefinition = "TEXT")
    private String questionText;

    @Column(columnDefinition = "TEXT")
    private String title;

    @Column(columnDefinition = "TEXT")
    private String problemStatement;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "created_by")
    private User createdBy;

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<QuestionOption> options = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<QuestionTag> tags = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<QuestionExample> examples = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<QuestionConstraint> constraints = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<QuestionTestCase> testCases = new ArrayList<>();

    @OneToOne(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private CodingMetadata codingMetadata;

    @OneToOne(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private SqlMetadata sqlMetadata;

    @OneToOne(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private WebMetadata webMetadata;

    @Column(name = "created_at") private LocalDateTime createdAt;
    @Column(name = "updated_at") private LocalDateTime updatedAt;

    public Question() {}
    @PrePersist protected void onCreate() { createdAt = LocalDateTime.now(); updatedAt = createdAt; }
    @PreUpdate protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Question q = new Question();
        public Builder type(QuestionType t) { q.type = t; return this; }
        public Builder topic(String t) { q.topic = t; return this; }
        public Builder difficulty(Difficulty d) { q.difficulty = d; return this; }
        public Builder marks(int m) { q.marks = m; return this; }
        public Builder questionText(String s) { q.questionText = s; return this; }
        public Builder title(String s) { q.title = s; return this; }
        public Builder problemStatement(String s) { q.problemStatement = s; return this; }
        public Builder createdBy(User u) { q.createdBy = u; return this; }
        public Question build() { return q; }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public QuestionType getType() { return type; }
    public void setType(QuestionType type) { this.type = type; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public Difficulty getDifficulty() { return difficulty; }
    public void setDifficulty(Difficulty difficulty) { this.difficulty = difficulty; }
    public int getMarks() { return marks; }
    public void setMarks(int marks) { this.marks = marks; }
    public String getQuestionText() { return questionText; }
    public void setQuestionText(String questionText) { this.questionText = questionText; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getProblemStatement() { return problemStatement; }
    public void setProblemStatement(String problemStatement) { this.problemStatement = problemStatement; }
    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }
    public List<QuestionOption> getOptions() { return options; }
    public void setOptions(List<QuestionOption> options) { this.options = options; }
    public List<QuestionTag> getTags() { return tags; }
    public void setTags(List<QuestionTag> tags) { this.tags = tags; }
    public List<QuestionExample> getExamples() { return examples; }
    public void setExamples(List<QuestionExample> examples) { this.examples = examples; }
    public List<QuestionConstraint> getConstraints() { return constraints; }
    public void setConstraints(List<QuestionConstraint> constraints) { this.constraints = constraints; }
    public List<QuestionTestCase> getTestCases() { return testCases; }
    public void setTestCases(List<QuestionTestCase> testCases) { this.testCases = testCases; }
    public CodingMetadata getCodingMetadata() { return codingMetadata; }
    public void setCodingMetadata(CodingMetadata codingMetadata) { this.codingMetadata = codingMetadata; }
    public SqlMetadata getSqlMetadata() { return sqlMetadata; }
    public void setSqlMetadata(SqlMetadata sqlMetadata) { this.sqlMetadata = sqlMetadata; }
    public WebMetadata getWebMetadata() { return webMetadata; }
    public void setWebMetadata(WebMetadata webMetadata) { this.webMetadata = webMetadata; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public enum QuestionType { MCQ, CODING, SQL, WEBDEV }
    public enum Difficulty { Easy, Medium, Hard }
}
