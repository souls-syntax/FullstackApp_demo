package com.testnexus.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "activity_logs")
public class ActivityLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "student_id", nullable = false) private User student;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "exam_id", nullable = false) private Exam exam;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private EventType eventType;
    private String detail;
    @Column(name = "logged_at") private LocalDateTime loggedAt;

    public ActivityLog() {}
    @PrePersist protected void onCreate() { loggedAt = LocalDateTime.now(); }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final ActivityLog l = new ActivityLog();
        public Builder student(User u) { l.student = u; return this; }
        public Builder exam(Exam e) { l.exam = e; return this; }
        public Builder eventType(EventType t) { l.eventType = t; return this; }
        public Builder detail(String d) { l.detail = d; return this; }
        public ActivityLog build() { return l; }
    }

    public Long getId() { return id; }
    public User getStudent() { return student; }
    public Exam getExam() { return exam; }
    public EventType getEventType() { return eventType; }
    public String getDetail() { return detail; }
    public LocalDateTime getLoggedAt() { return loggedAt; }

    public enum EventType { TAB_SWITCH, TAB_LIMIT_EXCEEDED, FULLSCREEN_EXIT, NO_FACE, MULTI_FACE, EXAM_SUBMITTED, LATE_JOIN }
}
