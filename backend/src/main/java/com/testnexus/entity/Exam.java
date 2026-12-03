package com.testnexus.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "exams")
public class Exam {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String title;
    @Column(columnDefinition = "TEXT") private String description;
    private String mode;
    @Column(name = "duration_minutes", nullable = false)
    private int duration;
    private LocalDateTime startTime;
    private LocalDateTime endTime;

    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private ExamStatus status = ExamStatus.DRAFT;

    private boolean showResult;
    private boolean showCertificate;
    private boolean isFinalExam;

    @Column(name = "randomize_questions", nullable = false)
    private boolean randomizeQ;
    @Column(name = "randomize_options", nullable = false)
    private boolean randomizeOpts;

    private boolean webcamEnabled = true;
    private int maxTabSwitches = 5;

    @Column(name = "late_join_cap_enabled", nullable = false)
    private boolean lateJoinCapEnabled = true;

    private boolean negativeMarking;
    private double negativeMarkPercent;
    private double passingMarks;

    @Column(name = "scheduled_at")
    private LocalDateTime scheduledAt;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "archived_at")
    private LocalDateTime archivedAt;

    @Column(columnDefinition = "TEXT")
    private String cloneSourceExamId;

    @Column(columnDefinition = "TEXT") private String mcqQuestionIds;
    @Column(columnDefinition = "TEXT") private String codingQuestionIds;
    @Column(columnDefinition = "TEXT") private String sqlQuestionIds;
    @Column(columnDefinition = "TEXT") private String webDevQuestionIds;
    private int randomizeMcqCount;
    private int randomizeCodingCount;

    @OneToMany(mappedBy = "exam", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ExamSection> sections = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "created_by") private User createdBy;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "reviewed_by") private User reviewedBy;
    private LocalDateTime approvedAt;
    @Column(columnDefinition = "TEXT") private String rejectReason;

    @Column(name = "created_at") private LocalDateTime createdAt;
    @Column(name = "updated_at") private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "exam", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ExamResult> results = new ArrayList<>();

    public Exam() {}
    @PrePersist protected void onCreate() { createdAt = LocalDateTime.now(); updatedAt = createdAt; }
    @PreUpdate protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Exam e = new Exam();
        public Builder title(String t) { e.title = t; return this; }
        public Builder description(String d) { e.description = d; return this; }
        public Builder mode(String m) { e.mode = m; return this; }
        public Builder duration(int d) { e.duration = d; return this; }
        public Builder startTime(LocalDateTime t) { e.startTime = t; return this; }
        public Builder endTime(LocalDateTime t) { e.endTime = t; return this; }
        public Builder status(ExamStatus s) { e.status = s; return this; }
        public Builder showResult(boolean b) { e.showResult = b; return this; }
        public Builder showCertificate(boolean b) { e.showCertificate = b; return this; }
        public Builder isFinalExam(boolean b) { e.isFinalExam = b; return this; }
        public Builder randomizeQ(boolean b) { e.randomizeQ = b; return this; }
        public Builder randomizeOpts(boolean b) { e.randomizeOpts = b; return this; }
        public Builder webcamEnabled(boolean b) { e.webcamEnabled = b; return this; }
        public Builder maxTabSwitches(int n) { e.maxTabSwitches = n; return this; }
        public Builder lateJoinCapEnabled(boolean b) { e.lateJoinCapEnabled = b; return this; }
        public Builder negativeMarking(boolean b) { e.negativeMarking = b; return this; }
        public Builder negativeMarkPercent(double d) { e.negativeMarkPercent = d; return this; }
        public Builder passingMarks(double d) { e.passingMarks = d; return this; }
        public Builder scheduledAt(LocalDateTime t) { e.scheduledAt = t; return this; }
        public Builder publishedAt(LocalDateTime t) { e.publishedAt = t; return this; }
        public Builder completedAt(LocalDateTime t) { e.completedAt = t; return this; }
        public Builder archivedAt(LocalDateTime t) { e.archivedAt = t; return this; }
        public Builder cloneSourceExamId(String s) { e.cloneSourceExamId = s; return this; }
        public Builder mcqQuestionIds(String s) { e.mcqQuestionIds = s; return this; }
        public Builder codingQuestionIds(String s) { e.codingQuestionIds = s; return this; }
        public Builder sqlQuestionIds(String s) { e.sqlQuestionIds = s; return this; }
        public Builder webDevQuestionIds(String s) { e.webDevQuestionIds = s; return this; }
        public Builder randomizeMcqCount(int n) { e.randomizeMcqCount = n; return this; }
        public Builder randomizeCodingCount(int n) { e.randomizeCodingCount = n; return this; }
        public Builder createdBy(User u) { e.createdBy = u; return this; }
        public Builder reviewedBy(User u) { e.reviewedBy = u; return this; }
        public Builder approvedAt(LocalDateTime t) { e.approvedAt = t; return this; }
        public Builder rejectReason(String r) { e.rejectReason = r; return this; }
        public Exam build() { return e; }
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public int getDuration() { return duration; }
    public void setDuration(int duration) { this.duration = duration; }
    public LocalDateTime getStartTime() { return startTime; }
    public void setStartTime(LocalDateTime startTime) { this.startTime = startTime; }
    public LocalDateTime getEndTime() { return endTime; }
    public void setEndTime(LocalDateTime endTime) { this.endTime = endTime; }
    public ExamStatus getStatus() { return status; }
    public void setStatus(ExamStatus status) { this.status = status; }
    public boolean isShowResult() { return showResult; }
    public void setShowResult(boolean showResult) { this.showResult = showResult; }
    public boolean isShowCertificate() { return showCertificate; }
    public void setShowCertificate(boolean showCertificate) { this.showCertificate = showCertificate; }
    public boolean isFinalExam() { return isFinalExam; }
    public void setFinalExam(boolean finalExam) { isFinalExam = finalExam; }
    public boolean isRandomizeQ() { return randomizeQ; }
    public void setRandomizeQ(boolean randomizeQ) { this.randomizeQ = randomizeQ; }
    public boolean isRandomizeOpts() { return randomizeOpts; }
    public void setRandomizeOpts(boolean randomizeOpts) { this.randomizeOpts = randomizeOpts; }
    public boolean isWebcamEnabled() { return webcamEnabled; }
    public void setWebcamEnabled(boolean webcamEnabled) { this.webcamEnabled = webcamEnabled; }
    public int getMaxTabSwitches() { return maxTabSwitches; }
    public void setMaxTabSwitches(int maxTabSwitches) { this.maxTabSwitches = maxTabSwitches; }
    public boolean isLateJoinCapEnabled() { return lateJoinCapEnabled; }
    public void setLateJoinCapEnabled(boolean lateJoinCapEnabled) { this.lateJoinCapEnabled = lateJoinCapEnabled; }
    public boolean isNegativeMarking() { return negativeMarking; }
    public void setNegativeMarking(boolean negativeMarking) { this.negativeMarking = negativeMarking; }
    public double getNegativeMarkPercent() { return negativeMarkPercent; }
    public void setNegativeMarkPercent(double negativeMarkPercent) { this.negativeMarkPercent = negativeMarkPercent; }
    public double getPassingMarks() { return passingMarks; }
    public void setPassingMarks(double passingMarks) { this.passingMarks = passingMarks; }
    public LocalDateTime getScheduledAt() { return scheduledAt; }
    public void setScheduledAt(LocalDateTime scheduledAt) { this.scheduledAt = scheduledAt; }
    public LocalDateTime getPublishedAt() { return publishedAt; }
    public void setPublishedAt(LocalDateTime publishedAt) { this.publishedAt = publishedAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }
    public LocalDateTime getArchivedAt() { return archivedAt; }
    public void setArchivedAt(LocalDateTime archivedAt) { this.archivedAt = archivedAt; }
    public String getCloneSourceExamId() { return cloneSourceExamId; }
    public void setCloneSourceExamId(String cloneSourceExamId) { this.cloneSourceExamId = cloneSourceExamId; }
    public String getMcqQuestionIds() { return mcqQuestionIds; }
    public void setMcqQuestionIds(String s) { this.mcqQuestionIds = s; }
    public String getCodingQuestionIds() { return codingQuestionIds; }
    public void setCodingQuestionIds(String s) { this.codingQuestionIds = s; }
    public String getSqlQuestionIds() { return sqlQuestionIds; }
    public void setSqlQuestionIds(String s) { this.sqlQuestionIds = s; }
    public String getWebDevQuestionIds() { return webDevQuestionIds; }
    public void setWebDevQuestionIds(String s) { this.webDevQuestionIds = s; }
    public int getRandomizeMcqCount() { return randomizeMcqCount; }
    public void setRandomizeMcqCount(int n) { this.randomizeMcqCount = n; }
    public int getRandomizeCodingCount() { return randomizeCodingCount; }
    public void setRandomizeCodingCount(int n) { this.randomizeCodingCount = n; }
    public List<ExamSection> getSections() { return sections; }
    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }
    public User getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(User reviewedBy) { this.reviewedBy = reviewedBy; }
    public LocalDateTime getApprovedAt() { return approvedAt; }
    public void setApprovedAt(LocalDateTime approvedAt) { this.approvedAt = approvedAt; }
    public String getRejectReason() { return rejectReason; }
    public void setRejectReason(String rejectReason) { this.rejectReason = rejectReason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public List<ExamResult> getResults() { return results; }

    public enum ExamStatus { DRAFT, PENDING_APPROVAL, APPROVED, REJECTED, PUBLISHED, LIVE, COMPLETED, ARCHIVED }
}