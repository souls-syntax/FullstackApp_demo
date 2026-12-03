package com.testnexus.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Issued certificate record. One-to-one with an ExamResult once issued.
 * certId is the public, human-shareable verification code (e.g. TN-2026-000123).
 */
@Entity
@Table(name = "certificates")
public class Certificate {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;

    @Column(nullable = false, unique = true)
    private String certId;

    @OneToOne(fetch = FetchType.LAZY) @JoinColumn(name = "exam_result_id", nullable = false, unique = true)
    private ExamResult examResult;

    // Snapshot fields so the certificate stays valid/renderable even if the
    // underlying user/exam is later edited or removed.
    @Column(nullable = false) private String studentName;
    @Column(nullable = false) private String examTitle;
    private String grade;
    private double percentage;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "issued_by") private User issuedBy;
    @Column(name = "issued_at") private LocalDateTime issuedAt;

    public Certificate() {}
    @PrePersist protected void onCreate() { issuedAt = LocalDateTime.now(); }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Certificate c = new Certificate();
        public Builder certId(String s) { c.certId = s; return this; }
        public Builder examResult(ExamResult r) { c.examResult = r; return this; }
        public Builder studentName(String s) { c.studentName = s; return this; }
        public Builder examTitle(String s) { c.examTitle = s; return this; }
        public Builder grade(String s) { c.grade = s; return this; }
        public Builder percentage(double d) { c.percentage = d; return this; }
        public Builder issuedBy(User u) { c.issuedBy = u; return this; }
        public Certificate build() { return c; }
    }

    public Long getId() { return id; }
    public String getCertId() { return certId; }
    public void setCertId(String certId) { this.certId = certId; }
    public ExamResult getExamResult() { return examResult; }
    public void setExamResult(ExamResult examResult) { this.examResult = examResult; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getExamTitle() { return examTitle; }
    public void setExamTitle(String examTitle) { this.examTitle = examTitle; }
    public String getGrade() { return grade; }
    public void setGrade(String grade) { this.grade = grade; }
    public double getPercentage() { return percentage; }
    public void setPercentage(double percentage) { this.percentage = percentage; }
    public User getIssuedBy() { return issuedBy; }
    public void setIssuedBy(User issuedBy) { this.issuedBy = issuedBy; }
    public LocalDateTime getIssuedAt() { return issuedAt; }
}
