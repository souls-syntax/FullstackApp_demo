package com.testnexus.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "exam_attempts")
public class ExamAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AttemptStatus status;

    @Column(name = "started_at", nullable = false)
    private LocalDateTime startedAt;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "auto_saved_at")
    private LocalDateTime autoSavedAt;

    @Column(name = "last_activity_at")
    private LocalDateTime lastActivityAt;

    @Column(name = "time_used_seconds", nullable = false)
    private int timeUsedSeconds;

    @Column(name = "time_remaining_seconds")
    private Integer timeRemainingSeconds;

    @Column(name = "tab_switch_count", nullable = false)
    private int tabSwitchCount;

    @Column(name = "fullscreen_exit_count", nullable = false)
    private int fullscreenExitCount;

    @Column(name = "copy_paste_count", nullable = false)
    private int copyPasteCount;

    @Column(name = "right_click_count", nullable = false)
    private int rightClickCount;

    @Column(name = "dev_tools_open_count", nullable = false)
    private int devToolsOpenCount;

    @Column(name = "keyboard_shortcut_count", nullable = false)
    private int keyboardShortcutCount;

    @Column(name = "network_disconnect_count", nullable = false)
    private int networkDisconnectCount;

    @Column(name = "face_missing_count", nullable = false)
    private int faceMissingCount;

    @Column(name = "webcam_failure_count", nullable = false)
    private int webcamFailureCount;

    @Column(name = "window_resize_count", nullable = false)
    private int windowResizeCount;

    @Column(name = "suspicious_score", nullable = false)
    private int suspiciousScore;

    @Column(name = "is_locked", nullable = false)
    private boolean locked;

    @Column(name = "lock_reason", columnDefinition = "TEXT")
    private String lockReason;

    @Column(name = "lock_expires_at")
    private LocalDateTime lockExpiresAt;

    @Column(name = "attempt_number", nullable = false)
    private int attemptNumber;

    @Column(name = "submitted_answer_snapshot", columnDefinition = "LONGTEXT")
    private String submittedAnswerSnapshot;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public ExamAttempt() {}

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Exam getExam() { return exam; }
    public void setExam(Exam exam) { this.exam = exam; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public AttemptStatus getStatus() { return status; }
    public void setStatus(AttemptStatus status) { this.status = status; }
    public LocalDateTime getStartedAt() { return startedAt; }
    public void setStartedAt(LocalDateTime startedAt) { this.startedAt = startedAt; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(LocalDateTime submittedAt) { this.submittedAt = submittedAt; }
    public LocalDateTime getAutoSavedAt() { return autoSavedAt; }
    public void setAutoSavedAt(LocalDateTime autoSavedAt) { this.autoSavedAt = autoSavedAt; }
    public LocalDateTime getLastActivityAt() { return lastActivityAt; }
    public void setLastActivityAt(LocalDateTime lastActivityAt) { this.lastActivityAt = lastActivityAt; }
    public int getTimeUsedSeconds() { return timeUsedSeconds; }
    public void setTimeUsedSeconds(int timeUsedSeconds) { this.timeUsedSeconds = timeUsedSeconds; }
    public Integer getTimeRemainingSeconds() { return timeRemainingSeconds; }
    public void setTimeRemainingSeconds(Integer timeRemainingSeconds) { this.timeRemainingSeconds = timeRemainingSeconds; }
    public int getTabSwitchCount() { return tabSwitchCount; }
    public void setTabSwitchCount(int tabSwitchCount) { this.tabSwitchCount = tabSwitchCount; }
    public int getFullscreenExitCount() { return fullscreenExitCount; }
    public void setFullscreenExitCount(int fullscreenExitCount) { this.fullscreenExitCount = fullscreenExitCount; }
    public int getCopyPasteCount() { return copyPasteCount; }
    public void setCopyPasteCount(int copyPasteCount) { this.copyPasteCount = copyPasteCount; }
    public int getRightClickCount() { return rightClickCount; }
    public void setRightClickCount(int rightClickCount) { this.rightClickCount = rightClickCount; }
    public int getDevToolsOpenCount() { return devToolsOpenCount; }
    public void setDevToolsOpenCount(int devToolsOpenCount) { this.devToolsOpenCount = devToolsOpenCount; }
    public int getKeyboardShortcutCount() { return keyboardShortcutCount; }
    public void setKeyboardShortcutCount(int keyboardShortcutCount) { this.keyboardShortcutCount = keyboardShortcutCount; }
    public int getNetworkDisconnectCount() { return networkDisconnectCount; }
    public void setNetworkDisconnectCount(int networkDisconnectCount) { this.networkDisconnectCount = networkDisconnectCount; }
    public int getFaceMissingCount() { return faceMissingCount; }
    public void setFaceMissingCount(int faceMissingCount) { this.faceMissingCount = faceMissingCount; }
    public int getWebcamFailureCount() { return webcamFailureCount; }
    public void setWebcamFailureCount(int webcamFailureCount) { this.webcamFailureCount = webcamFailureCount; }
    public int getWindowResizeCount() { return windowResizeCount; }
    public void setWindowResizeCount(int windowResizeCount) { this.windowResizeCount = windowResizeCount; }
    public int getSuspiciousScore() { return suspiciousScore; }
    public void setSuspiciousScore(int suspiciousScore) { this.suspiciousScore = suspiciousScore; }
    public boolean isLocked() { return locked; }
    public void setLocked(boolean locked) { this.locked = locked; }
    public String getLockReason() { return lockReason; }
    public void setLockReason(String lockReason) { this.lockReason = lockReason; }
    public LocalDateTime getLockExpiresAt() { return lockExpiresAt; }
    public void setLockExpiresAt(LocalDateTime lockExpiresAt) { this.lockExpiresAt = lockExpiresAt; }
    public int getAttemptNumber() { return attemptNumber; }
    public void setAttemptNumber(int attemptNumber) { this.attemptNumber = attemptNumber; }
    public String getSubmittedAnswerSnapshot() { return submittedAnswerSnapshot; }
    public void setSubmittedAnswerSnapshot(String submittedAnswerSnapshot) { this.submittedAnswerSnapshot = submittedAnswerSnapshot; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public enum AttemptStatus {
        IN_PROGRESS,
        AUTO_SAVED,
        RESUMED,
        SUBMITTED,
        AUTO_SUBMITTED,
        TIME_EXPIRED,
        LOCKED,
        ABANDONED,
        RECOVERED
    }
}