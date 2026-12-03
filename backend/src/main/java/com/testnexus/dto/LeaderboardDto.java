package com.testnexus.dto;

import java.time.LocalDateTime;

public class LeaderboardDto {

    public static class Entry {
        private Long rank; private Long studentId; private String studentName; private String roll;
        private String branch; private double percentage; private int totalScore;
        private int maxScore; private String grade; private boolean passed; private LocalDateTime submittedAt;

        public Entry() {}
        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private final Entry e = new Entry();
            public Builder rank(Long r) { e.rank = r; return this; }
            public Builder studentId(Long id) { e.studentId = id; return this; }
            public Builder studentName(String n) { e.studentName = n; return this; }
            public Builder roll(String r) { e.roll = r; return this; }
            public Builder branch(String b) { e.branch = b; return this; }
            public Builder percentage(double p) { e.percentage = p; return this; }
            public Builder totalScore(int s) { e.totalScore = s; return this; }
            public Builder maxScore(int s) { e.maxScore = s; return this; }
            public Builder grade(String g) { e.grade = g; return this; }
            public Builder passed(boolean p) { e.passed = p; return this; }
            public Builder submittedAt(LocalDateTime t) { e.submittedAt = t; return this; }
            public Entry build() { return e; }
        }
        public Long getRank() { return rank; } public Long getStudentId() { return studentId; }
        public String getStudentName() { return studentName; } public String getRoll() { return roll; }
        public String getBranch() { return branch; } public double getPercentage() { return percentage; }
        public int getTotalScore() { return totalScore; } public int getMaxScore() { return maxScore; }
        public String getGrade() { return grade; } public boolean isPassed() { return passed; }
        public LocalDateTime getSubmittedAt() { return submittedAt; }
    }

    public static class Response {
        private Long examId; private String examTitle; private java.util.List<Entry> entries; private int totalSubmissions;

        public Response() {}
        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private final Response r = new Response();
            public Builder examId(Long id) { r.examId = id; return this; }
            public Builder examTitle(String t) { r.examTitle = t; return this; }
            public Builder entries(java.util.List<Entry> e) { r.entries = e; return this; }
            public Builder totalSubmissions(int n) { r.totalSubmissions = n; return this; }
            public Response build() { return r; }
        }
        public Long getExamId() { return examId; } public String getExamTitle() { return examTitle; }
        public java.util.List<Entry> getEntries() { return entries; } public int getTotalSubmissions() { return totalSubmissions; }
    }
}
