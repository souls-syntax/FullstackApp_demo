package com.testnexus.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Backs TestNexus's 12-section "My Analysis" (ExamAnalysis.jsx) page.
 *
 * The old frontend-only build FABRICATED most of this (Math.sin-seeded fake
 * subtopics, a hardcoded "38 total students" / "64% class average" / "94%
 * highest score", etc.) since it had no server to aggregate real data from.
 * Every field here is computed from real submitted data instead. Two of the
 * original 12 sections couldn't be made real without additional product
 * decisions, and are intentionally simplified rather than faked:
 *   - "Topic-wise" sub-breakdown (fake "X — Fundamentals/Applications/Advanced"
 *     rows) is dropped; only real Subject-wise (by Question.topic) remains.
 *   - Per-question time bars are populated only if the exam-taking UI sends
 *     `questionTimes` on submit (see ExamDto.SubmitRequest) — otherwise omitted,
 *     not invented.
 * Plain public fields, matching this codebase's existing AnalyticsService DTO style.
 */
public class ResultAnalysisDto {

    public static class Response {
        public ExamSummary summary;
        public Overall overall;
        public List<SubjectBreakdown> subjects;
        public List<DifficultyBreakdown> difficulty;
        public TimeManagement time;
        public Insights insights;
        public Comparison comparison;
        public List<QuestionReview> questionReview;
        public ExamStatistics examStatistics;
    }

    public static class ExamSummary {
        public String examTitle; public String mode; public LocalDateTime submittedAt;
        public int totalQuestions; public int maxMarks; public int passMarks;
        public String submitReason; public boolean isFinalExam; public boolean passed;
    }

    public static class Overall {
        public int correct; public int wrong; public int skipped;
        public double accuracyPct; public int timeUsedSeconds;
        public String grade; public double percentage;
        public Integer rank; public Integer totalStudents; public Integer percentile;
        public Integer branchRank; public Integer branchTotal;
    }

    public static class SubjectBreakdown {
        public String subject; public int total; public int correct; public int wrong; public int skipped;
        public double accuracyPct; public int marks; public int totalMarks;
        public int estimatedTimeSeconds; // proportionally allocated from total time used — see class javadoc
    }

    public static class DifficultyBreakdown {
        public String difficulty; public int total; public int correct; public int wrong; public int skipped;
        public double accuracyPct;
    }

    public static class TimeManagement {
        public int allowedSeconds; public int usedSeconds; public int savedSeconds; public int avgPerQuestionSeconds;
        public List<QuestionTime> perQuestion; // empty if the client didn't report per-question timing
    }

    public static class QuestionTime {
        public Long questionId; public int index; public int seconds; public String status; // correct|wrong|skipped
    }

    public static class Insights {
        public List<String> strengths; public List<String> weaknesses;
        public List<String> timeInsights; public List<String> recommendations;
    }

    public static class Comparison {
        public double you; public Double classAverage; public Double topPerformer;
        public Double vsClassAverage; public Double vsTopPerformer;
    }

    public static class QuestionReview {
        public Long questionId; public int index; public String questionText;
        public List<String> options; public Integer correctIndex; public Integer selectedIndex;
        public String status; // correct|wrong|skipped
        public String subject; public String difficulty; public Integer marks;
        public Integer timeSeconds; // null if not reported
    }

    public static class ExamStatistics {
        public int appeared; public int passedCount; public int failedCount; public double passRate;
        public double classAveragePct; public double highestPct; public double lowestPct;
    }
}
