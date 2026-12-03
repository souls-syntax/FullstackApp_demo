package com.testnexus.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "exam_results")
public class ExamResult {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "exam_id", nullable = false) private Exam exam;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "student_id", nullable = false) private User student;

    // Snapshot fields (denormalized so results survive exam edits, matches TestNexus's per-record shape)
    private String examTitle;
    private String mode;
    private boolean showResult;
    private boolean isFinalExam;

    private int mcqScore; private int codingScore; private int sqlScore; private int webScore;
    private int totalScore; private int maxScore; private double percentage;
    private boolean passed; private String grade;

    private String submitReason;       // 'manual' | 'timeout' | 'tabLimit' | 'faceViolation'
    private int tabSwitchCount;
    @Column(columnDefinition = "TEXT") private String faceViolations; // JSON {noFace, multi}
    private int timeUsedSeconds;

    // true when the student never opened/attempted this exam at all
    // (used to populate "Not Attempted" rows in ExamAnalysis)
    private boolean notAttempted = false;

    @Column(columnDefinition = "LONGTEXT") private String mcqAnswersSnapshot; // JSON {qid: idx}
    @Column(columnDefinition = "TEXT") private String reviewsSnapshot;        // JSON array of qids
    @Column(columnDefinition = "LONGTEXT") private String answerSnapshot;     // JSON: coding/sql/webdev submissions
    @Column(columnDefinition = "TEXT") private String questionTimesSnapshot; // JSON {qid: seconds}, optional — populated only if the client tracks per-question time

    private boolean certificateIssued = false;
    private String certId;
    private LocalDateTime certIssuedDate;

    @Column(name = "submitted_at") private LocalDateTime submittedAt;

    public ExamResult() {}
    @PrePersist protected void onCreate() { submittedAt = LocalDateTime.now(); }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final ExamResult r = new ExamResult();
        public Builder exam(Exam e) { r.exam = e; return this; }
        public Builder student(User u) { r.student = u; return this; }
        public Builder examTitle(String s) { r.examTitle = s; return this; }
        public Builder mode(String s) { r.mode = s; return this; }
        public Builder showResult(boolean b) { r.showResult = b; return this; }
        public Builder isFinalExam(boolean b) { r.isFinalExam = b; return this; }
        public Builder mcqScore(int n) { r.mcqScore = n; return this; }
        public Builder codingScore(int n) { r.codingScore = n; return this; }
        public Builder sqlScore(int n) { r.sqlScore = n; return this; }
        public Builder webScore(int n) { r.webScore = n; return this; }
        public Builder totalScore(int n) { r.totalScore = n; return this; }
        public Builder maxScore(int n) { r.maxScore = n; return this; }
        public Builder percentage(double d) { r.percentage = d; return this; }
        public Builder passed(boolean b) { r.passed = b; return this; }
        public Builder grade(String g) { r.grade = g; return this; }
        public Builder submitReason(String s) { r.submitReason = s; return this; }
        public Builder tabSwitchCount(int n) { r.tabSwitchCount = n; return this; }
        public Builder faceViolations(String s) { r.faceViolations = s; return this; }
        public Builder timeUsedSeconds(int n) { r.timeUsedSeconds = n; return this; }
        public Builder notAttempted(boolean b) { r.notAttempted = b; return this; }
        public Builder mcqAnswersSnapshot(String s) { r.mcqAnswersSnapshot = s; return this; }
        public Builder reviewsSnapshot(String s) { r.reviewsSnapshot = s; return this; }
        public Builder answerSnapshot(String s) { r.answerSnapshot = s; return this; }
        public Builder questionTimesSnapshot(String s) { r.questionTimesSnapshot = s; return this; }
        public Builder certificateIssued(boolean b) { r.certificateIssued = b; return this; }
        public Builder certId(String s) { r.certId = s; return this; }
        public Builder certIssuedDate(LocalDateTime t) { r.certIssuedDate = t; return this; }
        public ExamResult build() { return r; }
    }

    public Long getId() { return id; }
    public Exam getExam() { return exam; }
    public void setExam(Exam exam) { this.exam = exam; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public String getExamTitle() { return examTitle; }
    public void setExamTitle(String examTitle) { this.examTitle = examTitle; }
    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public boolean isShowResult() { return showResult; }
    public void setShowResult(boolean showResult) { this.showResult = showResult; }
    public boolean isFinalExam() { return isFinalExam; }
    public void setFinalExam(boolean finalExam) { isFinalExam = finalExam; }
    public int getMcqScore() { return mcqScore; }
    public void setMcqScore(int mcqScore) { this.mcqScore = mcqScore; }
    public int getCodingScore() { return codingScore; }
    public void setCodingScore(int codingScore) { this.codingScore = codingScore; }
    public int getSqlScore() { return sqlScore; }
    public void setSqlScore(int sqlScore) { this.sqlScore = sqlScore; }
    public int getWebScore() { return webScore; }
    public void setWebScore(int webScore) { this.webScore = webScore; }
    public int getTotalScore() { return totalScore; }
    public void setTotalScore(int totalScore) { this.totalScore = totalScore; }
    public int getMaxScore() { return maxScore; }
    public void setMaxScore(int maxScore) { this.maxScore = maxScore; }
    public double getPercentage() { return percentage; }
    public void setPercentage(double percentage) { this.percentage = percentage; }
    public boolean isPassed() { return passed; }
    public void setPassed(boolean passed) { this.passed = passed; }
    public String getGrade() { return grade; }
    public void setGrade(String grade) { this.grade = grade; }
    public String getSubmitReason() { return submitReason; }
    public void setSubmitReason(String submitReason) { this.submitReason = submitReason; }
    public int getTabSwitchCount() { return tabSwitchCount; }
    public void setTabSwitchCount(int tabSwitchCount) { this.tabSwitchCount = tabSwitchCount; }
    public String getFaceViolations() { return faceViolations; }
    public void setFaceViolations(String faceViolations) { this.faceViolations = faceViolations; }
    public int getTimeUsedSeconds() { return timeUsedSeconds; }
    public void setTimeUsedSeconds(int timeUsedSeconds) { this.timeUsedSeconds = timeUsedSeconds; }
    public boolean isNotAttempted() { return notAttempted; }
    public void setNotAttempted(boolean notAttempted) { this.notAttempted = notAttempted; }
    public String getMcqAnswersSnapshot() { return mcqAnswersSnapshot; }
    public void setMcqAnswersSnapshot(String mcqAnswersSnapshot) { this.mcqAnswersSnapshot = mcqAnswersSnapshot; }
    public String getReviewsSnapshot() { return reviewsSnapshot; }
    public void setReviewsSnapshot(String reviewsSnapshot) { this.reviewsSnapshot = reviewsSnapshot; }
    public String getAnswerSnapshot() { return answerSnapshot; }
    public void setAnswerSnapshot(String answerSnapshot) { this.answerSnapshot = answerSnapshot; }
    public String getQuestionTimesSnapshot() { return questionTimesSnapshot; }
    public void setQuestionTimesSnapshot(String s) { this.questionTimesSnapshot = s; }
    public boolean isCertificateIssued() { return certificateIssued; }
    public void setCertificateIssued(boolean certificateIssued) { this.certificateIssued = certificateIssued; }
    public String getCertId() { return certId; }
    public void setCertId(String certId) { this.certId = certId; }
    public LocalDateTime getCertIssuedDate() { return certIssuedDate; }
    public void setCertIssuedDate(LocalDateTime certIssuedDate) { this.certIssuedDate = certIssuedDate; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
}
