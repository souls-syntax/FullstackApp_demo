package com.testnexus.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "attempt_code_submissions")
public class AttemptCodeSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attempt_id", nullable = false)
    private ExamAttempt attempt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(nullable = false)
    private String language;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String sourceCode;

    @Column(name = "is_submitted", nullable = false)
    private boolean submitted;

    @Column(name = "language_id")
    private Integer languageId;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "compile_output", columnDefinition = "TEXT")
    private String compileOutput;

    @Column(name = "runtime_output", columnDefinition = "TEXT")
    private String runtimeOutput;

    @Column(name = "error_output", columnDefinition = "TEXT")
    private String errorOutput;

    @Column(name = "execution_time_ms")
    private Integer executionTimeMs;

    @Column(name = "memory_used_mb")
    private Double memoryUsedMb;

    @Column(name = "status")
    private String status;

    @Column(columnDefinition = "TEXT")
    private String judge0Token;

    @Column(columnDefinition = "TEXT")
    private String testResultsJson;

    @Column(name = "score_obtained")
    private Double scoreObtained;

    public AttemptCodeSubmission() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public ExamAttempt getAttempt() { return attempt; }
    public void setAttempt(ExamAttempt attempt) { this.attempt = attempt; }
    public Question getQuestion() { return question; }
    public void setQuestion(Question question) { this.question = question; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getSourceCode() { return sourceCode; }
    public void setSourceCode(String sourceCode) { this.sourceCode = sourceCode; }
    public boolean isSubmitted() { return submitted; }
    public void setSubmitted(boolean submitted) { this.submitted = submitted; }
    public Integer getLanguageId() { return languageId; }
    public void setLanguageId(Integer languageId) { this.languageId = languageId; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(LocalDateTime submittedAt) { this.submittedAt = submittedAt; }
    public String getCompileOutput() { return compileOutput; }
    public void setCompileOutput(String compileOutput) { this.compileOutput = compileOutput; }
    public String getRuntimeOutput() { return runtimeOutput; }
    public void setRuntimeOutput(String runtimeOutput) { this.runtimeOutput = runtimeOutput; }
    public String getErrorOutput() { return errorOutput; }
    public void setErrorOutput(String errorOutput) { this.errorOutput = errorOutput; }
    public Integer getExecutionTimeMs() { return executionTimeMs; }
    public void setExecutionTimeMs(Integer executionTimeMs) { this.executionTimeMs = executionTimeMs; }
    public Double getMemoryUsedMb() { return memoryUsedMb; }
    public void setMemoryUsedMb(Double memoryUsedMb) { this.memoryUsedMb = memoryUsedMb; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getJudge0Token() { return judge0Token; }
    public void setJudge0Token(String judge0Token) { this.judge0Token = judge0Token; }
    public String getTestResultsJson() { return testResultsJson; }
    public void setTestResultsJson(String testResultsJson) { this.testResultsJson = testResultsJson; }
    public Double getScoreObtained() { return scoreObtained; }
    public void setScoreObtained(Double scoreObtained) { this.scoreObtained = scoreObtained; }
}