package com.testnexus.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "webcam_snapshots")
public class WebcamSnapshot {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "student_id", nullable = false) private User student;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "exam_id", nullable = false) private Exam exam;
    @Column(nullable = false) private String filePath;
    private String faceStatus;
    @Column(name = "captured_at") private LocalDateTime capturedAt;

    public WebcamSnapshot() {}
    @PrePersist protected void onCreate() { capturedAt = LocalDateTime.now(); }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final WebcamSnapshot s = new WebcamSnapshot();
        public Builder student(User u) { s.student = u; return this; }
        public Builder exam(Exam e) { s.exam = e; return this; }
        public Builder filePath(String p) { s.filePath = p; return this; }
        public Builder faceStatus(String f) { s.faceStatus = f; return this; }
        public WebcamSnapshot build() { return s; }
    }

    public Long getId() { return id; }
    public User getStudent() { return student; }
    public Exam getExam() { return exam; }
    public String getFilePath() { return filePath; }
    public String getFaceStatus() { return faceStatus; }
    public LocalDateTime getCapturedAt() { return capturedAt; }
}
