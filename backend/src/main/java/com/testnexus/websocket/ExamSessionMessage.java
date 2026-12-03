package com.testnexus.websocket;

public class ExamSessionMessage {
    private String type; private Long examId; private Long studentId; private String studentName;
    private Long remainingSeconds; private Integer violationCount; private String reason;
    private String faceStatus; private String detail;
    private long timestamp = System.currentTimeMillis();

    public ExamSessionMessage() {}

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final ExamSessionMessage m = new ExamSessionMessage();
        public Builder type(String t) { m.type = t; return this; }
        public Builder examId(Long id) { m.examId = id; return this; }
        public Builder studentId(Long id) { m.studentId = id; return this; }
        public Builder studentName(String n) { m.studentName = n; return this; }
        public Builder remainingSeconds(Long s) { m.remainingSeconds = s; return this; }
        public Builder violationCount(Integer c) { m.violationCount = c; return this; }
        public Builder reason(String r) { m.reason = r; return this; }
        public Builder faceStatus(String f) { m.faceStatus = f; return this; }
        public Builder detail(String d) { m.detail = d; return this; }
        public ExamSessionMessage build() { return m; }
    }

    public String getType() { return type; } public void setType(String type) { this.type = type; }
    public Long getExamId() { return examId; } public void setExamId(Long examId) { this.examId = examId; }
    public Long getStudentId() { return studentId; } public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getStudentName() { return studentName; }
    public Long getRemainingSeconds() { return remainingSeconds; }
    public Integer getViolationCount() { return violationCount; }
    public String getReason() { return reason; }
    public String getFaceStatus() { return faceStatus; }
    public String getDetail() { return detail; }
    public long getTimestamp() { return timestamp; }
}
