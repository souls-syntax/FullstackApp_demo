package com.testnexus.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class ExamDto {

    public static class Request {
        private String title; private String description; private String mode; private int duration;
        private LocalDateTime startTime; private LocalDateTime endTime;
        private boolean showResult; private boolean showCertificate; private boolean isFinalExam;
        private boolean randomizeQ; private boolean randomizeOpts;
        private boolean webcamEnabled = true; private int maxTabSwitches = 5; private boolean lateJoinCapEnabled = true;
        private boolean negativeMarking; private double negativeMarkPercent; private double passingMarks;
        private LocalDateTime scheduledAt;
        private List<Long> mcqQuestionIds; private List<Long> codingQuestionIds;
        private List<Long> sqlQuestionIds; private List<Long> webDevQuestionIds;
        private int randomizeMcqCount; private int randomizeCodingCount;
        // true = go straight to PENDING_APPROVAL on create/update; false = save as DRAFT
        private boolean submitForApproval;

        public Request() {}
        public String getTitle() { return title; } public void setTitle(String t) { this.title = t; }
        public String getDescription() { return description; } public void setDescription(String d) { this.description = d; }
        public String getMode() { return mode; } public void setMode(String m) { this.mode = m; }
        public int getDuration() { return duration; } public void setDuration(int d) { this.duration = d; }
        public LocalDateTime getStartTime() { return startTime; } public void setStartTime(LocalDateTime t) { this.startTime = t; }
        public LocalDateTime getEndTime() { return endTime; } public void setEndTime(LocalDateTime t) { this.endTime = t; }
        public boolean isShowResult() { return showResult; } public void setShowResult(boolean b) { this.showResult = b; }
        public boolean isShowCertificate() { return showCertificate; } public void setShowCertificate(boolean b) { this.showCertificate = b; }
        public boolean isFinalExam() { return isFinalExam; } public void setFinalExam(boolean b) { this.isFinalExam = b; }
        public boolean isRandomizeQ() { return randomizeQ; } public void setRandomizeQ(boolean b) { this.randomizeQ = b; }
        public boolean isRandomizeOpts() { return randomizeOpts; } public void setRandomizeOpts(boolean b) { this.randomizeOpts = b; }
        public boolean isWebcamEnabled() { return webcamEnabled; } public void setWebcamEnabled(boolean b) { this.webcamEnabled = b; }
        public int getMaxTabSwitches() { return maxTabSwitches; } public void setMaxTabSwitches(int n) { this.maxTabSwitches = n; }
        public boolean isLateJoinCapEnabled() { return lateJoinCapEnabled; } public void setLateJoinCapEnabled(boolean b) { this.lateJoinCapEnabled = b; }
        public boolean isNegativeMarking() { return negativeMarking; } public void setNegativeMarking(boolean b) { this.negativeMarking = b; }
        public double getNegativeMarkPercent() { return negativeMarkPercent; } public void setNegativeMarkPercent(double d) { this.negativeMarkPercent = d; }
        public double getPassingMarks() { return passingMarks; } public void setPassingMarks(double d) { this.passingMarks = d; }
        public LocalDateTime getScheduledAt() { return scheduledAt; } public void setScheduledAt(LocalDateTime t) { this.scheduledAt = t; }
        public List<Long> getMcqQuestionIds() { return mcqQuestionIds; } public void setMcqQuestionIds(List<Long> l) { this.mcqQuestionIds = l; }
        public List<Long> getCodingQuestionIds() { return codingQuestionIds; } public void setCodingQuestionIds(List<Long> l) { this.codingQuestionIds = l; }
        public List<Long> getSqlQuestionIds() { return sqlQuestionIds; } public void setSqlQuestionIds(List<Long> l) { this.sqlQuestionIds = l; }
        public List<Long> getWebDevQuestionIds() { return webDevQuestionIds; } public void setWebDevQuestionIds(List<Long> l) { this.webDevQuestionIds = l; }
        public int getRandomizeMcqCount() { return randomizeMcqCount; } public void setRandomizeMcqCount(int n) { this.randomizeMcqCount = n; }
        public int getRandomizeCodingCount() { return randomizeCodingCount; } public void setRandomizeCodingCount(int n) { this.randomizeCodingCount = n; }
        public boolean isSubmitForApproval() { return submitForApproval; } public void setSubmitForApproval(boolean b) { this.submitForApproval = b; }
    }

    public static class RejectRequest {
        private String reason;
        public RejectRequest() {}
        public String getReason() { return reason; } public void setReason(String r) { this.reason = r; }
    }

    public static class Response {
        private Long id; private String title; private String description; private String mode; private int duration;
        private LocalDateTime startTime; private LocalDateTime endTime; private String status;
        private boolean showResult; private boolean showCertificate; private boolean isFinalExam;
        private boolean randomizeQ; private boolean randomizeOpts;
        private boolean webcamEnabled; private int maxTabSwitches; private boolean lateJoinCapEnabled;
        private boolean negativeMarking; private double negativeMarkPercent; private double passingMarks;
        private LocalDateTime scheduledAt; private LocalDateTime publishedAt; private LocalDateTime completedAt; private LocalDateTime archivedAt;
        private String cloneSourceExamId;
        private List<QuestionDto.Response> mcqQ; private List<QuestionDto.Response> codingP;
        private List<QuestionDto.Response> sqlP; private List<QuestionDto.Response> webP;
        private int totalStudents; private Long createdById; private String createdByName;
        private Long reviewedById; private String reviewedByName; private LocalDateTime approvedAt; private String rejectReason;

        public Response() {}
        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private final Response r = new Response();
            public Builder id(Long id) { r.id = id; return this; }
            public Builder title(String t) { r.title = t; return this; }
            public Builder description(String d) { r.description = d; return this; }
            public Builder mode(String m) { r.mode = m; return this; }
            public Builder duration(int d) { r.duration = d; return this; }
            public Builder startTime(LocalDateTime t) { r.startTime = t; return this; }
            public Builder endTime(LocalDateTime t) { r.endTime = t; return this; }
            public Builder status(String s) { r.status = s; return this; }
            public Builder showResult(boolean b) { r.showResult = b; return this; }
            public Builder showCertificate(boolean b) { r.showCertificate = b; return this; }
            public Builder isFinalExam(boolean b) { r.isFinalExam = b; return this; }
            public Builder randomizeQ(boolean b) { r.randomizeQ = b; return this; }
            public Builder randomizeOpts(boolean b) { r.randomizeOpts = b; return this; }
            public Builder webcamEnabled(boolean b) { r.webcamEnabled = b; return this; }
            public Builder maxTabSwitches(int n) { r.maxTabSwitches = n; return this; }
            public Builder lateJoinCapEnabled(boolean b) { r.lateJoinCapEnabled = b; return this; }
            public Builder negativeMarking(boolean b) { r.negativeMarking = b; return this; }
            public Builder negativeMarkPercent(double d) { r.negativeMarkPercent = d; return this; }
            public Builder passingMarks(double d) { r.passingMarks = d; return this; }
            public Builder scheduledAt(LocalDateTime t) { r.scheduledAt = t; return this; }
            public Builder publishedAt(LocalDateTime t) { r.publishedAt = t; return this; }
            public Builder completedAt(LocalDateTime t) { r.completedAt = t; return this; }
            public Builder archivedAt(LocalDateTime t) { r.archivedAt = t; return this; }
            public Builder cloneSourceExamId(String s) { r.cloneSourceExamId = s; return this; }
            public Builder mcqQ(List<QuestionDto.Response> l) { r.mcqQ = l; return this; }
            public Builder codingP(List<QuestionDto.Response> l) { r.codingP = l; return this; }
            public Builder sqlP(List<QuestionDto.Response> l) { r.sqlP = l; return this; }
            public Builder webP(List<QuestionDto.Response> l) { r.webP = l; return this; }
            public Builder totalStudents(int n) { r.totalStudents = n; return this; }
            public Builder createdById(Long id) { r.createdById = id; return this; }
            public Builder createdByName(String s) { r.createdByName = s; return this; }
            public Builder reviewedById(Long id) { r.reviewedById = id; return this; }
            public Builder reviewedByName(String s) { r.reviewedByName = s; return this; }
            public Builder approvedAt(LocalDateTime t) { r.approvedAt = t; return this; }
            public Builder rejectReason(String s) { r.rejectReason = s; return this; }
            public Response build() { return r; }
        }
        public Long getId() { return id; } public String getTitle() { return title; }
        public String getDescription() { return description; }
        public String getMode() { return mode; } public int getDuration() { return duration; }
        public LocalDateTime getStartTime() { return startTime; } public LocalDateTime getEndTime() { return endTime; }
        public String getStatus() { return status; } public boolean isShowResult() { return showResult; }
        public boolean isShowCertificate() { return showCertificate; } public boolean isFinalExam() { return isFinalExam; }
        public boolean isRandomizeQ() { return randomizeQ; } public boolean isRandomizeOpts() { return randomizeOpts; }
        public boolean isWebcamEnabled() { return webcamEnabled; } public int getMaxTabSwitches() { return maxTabSwitches; }
        public boolean isLateJoinCapEnabled() { return lateJoinCapEnabled; }
        public boolean isNegativeMarking() { return negativeMarking; } public void setNegativeMarking(boolean b) { this.negativeMarking = b; }
        public double getNegativeMarkPercent() { return negativeMarkPercent; } public void setNegativeMarkPercent(double d) { this.negativeMarkPercent = d; }
        public double getPassingMarks() { return passingMarks; } public void setPassingMarks(double d) { this.passingMarks = d; }
        public LocalDateTime getScheduledAt() { return scheduledAt; } public void setScheduledAt(LocalDateTime t) { this.scheduledAt = t; }
        public LocalDateTime getPublishedAt() { return publishedAt; } public void setPublishedAt(LocalDateTime t) { this.publishedAt = t; }
        public LocalDateTime getCompletedAt() { return completedAt; } public void setCompletedAt(LocalDateTime t) { this.completedAt = t; }
        public LocalDateTime getArchivedAt() { return archivedAt; } public void setArchivedAt(LocalDateTime t) { this.archivedAt = t; }
        public String getCloneSourceExamId() { return cloneSourceExamId; } public void setCloneSourceExamId(String s) { this.cloneSourceExamId = s; }
        public List<QuestionDto.Response> getMcqQ() { return mcqQ; }
        public List<QuestionDto.Response> getCodingP() { return codingP; }
        public List<QuestionDto.Response> getSqlP() { return sqlP; }
        public List<QuestionDto.Response> getWebP() { return webP; }
        public int getTotalStudents() { return totalStudents; } public Long getCreatedById() { return createdById; }
        public String getCreatedByName() { return createdByName; }
        public Long getReviewedById() { return reviewedById; } public String getReviewedByName() { return reviewedByName; }
        public LocalDateTime getApprovedAt() { return approvedAt; } public String getRejectReason() { return rejectReason; }
    }

    public static class SubmitRequest {
        private Map<String, Integer> mcqAnswers;
        private Map<String, CodeResult> codeResults;
        // Submitted SQL query text per question, re-executed server-side for grading.
        private Map<String, String> sqlQueries;
        private Map<String, WebDevResult> webResults;
        private String submitReason; private int tabSwitchCount;
        private FaceViolations faceViolations; private String answerSnapshot;
        private List<String> reviewedQuestionIds;
        private int timeUsedSeconds;
        private Map<String, Integer> questionTimes; // optional: {questionId: secondsSpent}, powers real per-question time bars

        public SubmitRequest() {}
        public Map<String, Integer> getMcqAnswers() { return mcqAnswers; } public void setMcqAnswers(Map<String, Integer> m) { this.mcqAnswers = m; }
        public Map<String, CodeResult> getCodeResults() { return codeResults; } public void setCodeResults(Map<String, CodeResult> m) { this.codeResults = m; }
        public Map<String, String> getSqlQueries() { return sqlQueries; } public void setSqlQueries(Map<String, String> m) { this.sqlQueries = m; }
        public Map<String, WebDevResult> getWebResults() { return webResults; } public void setWebResults(Map<String, WebDevResult> m) { this.webResults = m; }
        public String getSubmitReason() { return submitReason; } public void setSubmitReason(String s) { this.submitReason = s; }
        public int getTabSwitchCount() { return tabSwitchCount; } public void setTabSwitchCount(int n) { this.tabSwitchCount = n; }
        public FaceViolations getFaceViolations() { return faceViolations; } public void setFaceViolations(FaceViolations f) { this.faceViolations = f; }
        public String getAnswerSnapshot() { return answerSnapshot; } public void setAnswerSnapshot(String s) { this.answerSnapshot = s; }
        public List<String> getReviewedQuestionIds() { return reviewedQuestionIds; } public void setReviewedQuestionIds(List<String> l) { this.reviewedQuestionIds = l; }
        public int getTimeUsedSeconds() { return timeUsedSeconds; } public void setTimeUsedSeconds(int n) { this.timeUsedSeconds = n; }
        public Map<String, Integer> getQuestionTimes() { return questionTimes; } public void setQuestionTimes(Map<String, Integer> m) { this.questionTimes = m; }
    }

    public static class CodeResult {
        private int passed; private int total; private String lang;
        private String sourceCode; private int languageId;
        public CodeResult() {}
        public int getPassed() { return passed; } public void setPassed(int p) { this.passed = p; }
        public int getTotal() { return total; } public void setTotal(int t) { this.total = t; }
        public String getLang() { return lang; } public void setLang(String l) { this.lang = l; }
        public String getSourceCode() { return sourceCode; } public void setSourceCode(String s) { this.sourceCode = s; }
        public int getLanguageId() { return languageId; } public void setLanguageId(int id) { this.languageId = id; }
    }

    public static class WebDevResult {
        private String html; private String css; private String js; private boolean submitted;
        public WebDevResult() {}
        public String getHtml() { return html; } public void setHtml(String h) { this.html = h; }
        public String getCss() { return css; } public void setCss(String c) { this.css = c; }
        public String getJs() { return js; } public void setJs(String j) { this.js = j; }
        public boolean isSubmitted() { return submitted; } public void setSubmitted(boolean s) { this.submitted = s; }
    }

    public static class FaceViolations {
        private int noFace; private int multi;
        public FaceViolations() {}
        public int getNoFace() { return noFace; } public void setNoFace(int n) { this.noFace = n; }
        public int getMulti() { return multi; } public void setMulti(int m) { this.multi = m; }
    }

    public static class StartResponse {
        private Response exam; private long remainingSeconds; private boolean lateJoin;
        public StartResponse() {}
        public StartResponse(Response exam, long remainingSeconds, boolean lateJoin) {
            this.exam = exam; this.remainingSeconds = remainingSeconds; this.lateJoin = lateJoin;
        }
        public Response getExam() { return exam; }
        public long getRemainingSeconds() { return remainingSeconds; }
        public boolean isLateJoin() { return lateJoin; }
    }
}
