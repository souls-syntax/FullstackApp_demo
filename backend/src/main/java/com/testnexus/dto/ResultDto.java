package com.testnexus.dto;

import java.time.LocalDateTime;

public class ResultDto {

    public static class Response {
        private Long id; private Long examId; private String examTitle; private String mode;
        private Long studentId; private String studentName;
        private int mcqScore; private int codingScore; private int sqlScore; private int webScore;
        private int totalScore; private int maxScore; private double percentage;
        private boolean passed; private String grade;
        private String submitReason; private int tabSwitchCount; private String faceViolations;
        private int timeUsedSeconds; private boolean showResult; private boolean isFinalExam;
        private LocalDateTime submittedAt; private String answerSnapshot;
        private String mcqAnswersSnapshot; private String reviewsSnapshot;
        private boolean certificateIssued; private String certId; private LocalDateTime certIssuedDate;

        public Response() {}
        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private final Response r = new Response();
            public Builder id(Long id) { r.id = id; return this; }
            public Builder examId(Long id) { r.examId = id; return this; }
            public Builder examTitle(String t) { r.examTitle = t; return this; }
            public Builder mode(String m) { r.mode = m; return this; }
            public Builder studentId(Long id) { r.studentId = id; return this; }
            public Builder studentName(String n) { r.studentName = n; return this; }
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
            public Builder showResult(boolean b) { r.showResult = b; return this; }
            public Builder isFinalExam(boolean b) { r.isFinalExam = b; return this; }
            public Builder submittedAt(LocalDateTime t) { r.submittedAt = t; return this; }
            public Builder answerSnapshot(String s) { r.answerSnapshot = s; return this; }
            public Builder mcqAnswersSnapshot(String s) { r.mcqAnswersSnapshot = s; return this; }
            public Builder reviewsSnapshot(String s) { r.reviewsSnapshot = s; return this; }
            public Builder certificateIssued(boolean b) { r.certificateIssued = b; return this; }
            public Builder certId(String s) { r.certId = s; return this; }
            public Builder certIssuedDate(LocalDateTime t) { r.certIssuedDate = t; return this; }
            public Response build() { return r; }
        }
        public Long getId() { return id; } public Long getExamId() { return examId; }
        public String getExamTitle() { return examTitle; } public String getMode() { return mode; }
        public Long getStudentId() { return studentId; } public String getStudentName() { return studentName; }
        public int getMcqScore() { return mcqScore; } public int getCodingScore() { return codingScore; }
        public int getSqlScore() { return sqlScore; } public int getWebScore() { return webScore; }
        public int getTotalScore() { return totalScore; } public int getMaxScore() { return maxScore; }
        public double getPercentage() { return percentage; } public boolean isPassed() { return passed; }
        public String getGrade() { return grade; } public String getSubmitReason() { return submitReason; }
        public int getTabSwitchCount() { return tabSwitchCount; } public String getFaceViolations() { return faceViolations; }
        public int getTimeUsedSeconds() { return timeUsedSeconds; } public boolean isShowResult() { return showResult; }
        public boolean isFinalExam() { return isFinalExam; }
        public LocalDateTime getSubmittedAt() { return submittedAt; } public String getAnswerSnapshot() { return answerSnapshot; }
        public String getMcqAnswersSnapshot() { return mcqAnswersSnapshot; } public String getReviewsSnapshot() { return reviewsSnapshot; }
        public boolean isCertificateIssued() { return certificateIssued; } public String getCertId() { return certId; }
        public LocalDateTime getCertIssuedDate() { return certIssuedDate; }
    }

    public static class AnalyticsSummary {
        private Long examId; private String examTitle; private int totalSubmissions;
        private int passCount; private int failCount; private double averagePercentage;
        private double passRate; private int highestScore; private int lowestScore;

        public AnalyticsSummary() {}
        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private final AnalyticsSummary s = new AnalyticsSummary();
            public Builder examId(Long id) { s.examId = id; return this; }
            public Builder examTitle(String t) { s.examTitle = t; return this; }
            public Builder totalSubmissions(int n) { s.totalSubmissions = n; return this; }
            public Builder passCount(int n) { s.passCount = n; return this; }
            public Builder failCount(int n) { s.failCount = n; return this; }
            public Builder averagePercentage(double d) { s.averagePercentage = d; return this; }
            public Builder passRate(double d) { s.passRate = d; return this; }
            public Builder highestScore(int n) { s.highestScore = n; return this; }
            public Builder lowestScore(int n) { s.lowestScore = n; return this; }
            public AnalyticsSummary build() { return s; }
        }
        public Long getExamId() { return examId; } public String getExamTitle() { return examTitle; }
        public int getTotalSubmissions() { return totalSubmissions; } public int getPassCount() { return passCount; }
        public int getFailCount() { return failCount; } public double getAveragePercentage() { return averagePercentage; }
        public double getPassRate() { return passRate; } public int getHighestScore() { return highestScore; }
        public int getLowestScore() { return lowestScore; }
    }
}
