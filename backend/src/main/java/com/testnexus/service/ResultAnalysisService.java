package com.testnexus.service;

import com.testnexus.dto.ResultAnalysisDto;
import com.testnexus.dto.ResultAnalysisDto.*;
import com.testnexus.entity.Exam;
import com.testnexus.entity.ExamResult;
import com.testnexus.entity.Question;
import com.testnexus.entity.QuestionOption;
import com.testnexus.entity.User;
import com.testnexus.repository.ExamResultRepository;
import com.testnexus.repository.QuestionOptionRepository;
import com.testnexus.repository.QuestionRepository;
import com.testnexus.util.ShuffleUtil;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ResultAnalysisService {
    private final ExamResultRepository examResultRepository;
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final ObjectMapper objectMapper;

    public ResultAnalysisService(ExamResultRepository examResultRepository, QuestionRepository questionRepository,
                                    QuestionOptionRepository questionOptionRepository, ObjectMapper objectMapper) {
        this.examResultRepository = examResultRepository;
        this.questionRepository = questionRepository;
        this.questionOptionRepository = questionOptionRepository;
        this.objectMapper = objectMapper;
    }

    public ResultAnalysisDto.Response analyze(Long resultId, User requester) {
        ExamResult result = examResultRepository.findById(resultId)
                .orElseThrow(() -> new EntityNotFoundException("Result not found: " + resultId));
        Exam exam = result.getExam();
        boolean isStaff = requester.getRole() == User.Role.ROLE_FACULTY || requester.getRole() == User.Role.ROLE_SUPERADMIN;
        boolean isOwner = result.getStudent().getId().equals(requester.getId());
        if (!isStaff && !isOwner) throw new AccessDeniedException("You do not have access to this result");
        if (!isStaff && !result.isShowResult()) throw new AccessDeniedException("Results have not been released for this exam yet");

        List<Long> mcqIds = ShuffleUtil.resolveShownIds(result.getStudent().getId(), parseIds(exam.getMcqQuestionIds()), exam.getRandomizeMcqCount());
        List<Question> mcqQuestions = mcqIds.stream().flatMap(id -> questionRepository.findById(id).stream()).toList();
        Map<Long, Integer> mcqAnswers = parseIntMap(result.getMcqAnswersSnapshot());
        Map<Long, Integer> questionTimes = parseIntMap(result.getQuestionTimesSnapshot());

        List<ExamResult> allAttempts = examResultRepository.findByExamId(exam.getId());

        ResultAnalysisDto.Response resp = new ResultAnalysisDto.Response();
        resp.summary = buildSummary(result, exam, mcqQuestions.size());
        resp.overall = buildOverall(result, exam, mcqQuestions, mcqAnswers, allAttempts);
        resp.subjects = buildSubjects(exam, result.getStudent().getId(), mcqQuestions, mcqAnswers, result.getTimeUsedSeconds());
        resp.difficulty = buildDifficulty(exam, result.getStudent().getId(), mcqQuestions, mcqAnswers);
        resp.time = buildTimeManagement(exam, result, mcqQuestions, mcqAnswers, questionTimes);
        resp.comparison = buildComparison(result, allAttempts);
        resp.examStatistics = buildExamStatistics(allAttempts);
        resp.questionReview = buildQuestionReview(exam, result.getStudent().getId(), mcqQuestions, mcqAnswers, questionTimes);
        resp.insights = buildInsights(resp.subjects, resp.overall, resp.time, result);
        return resp;
    }

    private ExamSummary buildSummary(ExamResult r, Exam exam, int totalQ) {
        ExamSummary s = new ExamSummary();
        s.examTitle = r.getExamTitle() != null ? r.getExamTitle() : exam.getTitle();
        s.mode = r.getMode() != null ? r.getMode() : exam.getMode();
        s.submittedAt = r.getSubmittedAt();
        s.totalQuestions = totalQ;
        s.maxMarks = r.getMaxScore();
        s.passMarks = (int) Math.round(r.getMaxScore() * 0.6);
        s.submitReason = r.getSubmitReason();
        s.isFinalExam = r.isFinalExam();
        s.passed = r.isPassed();
        return s;
    }

    private Overall buildOverall(ExamResult r, Exam exam, List<Question> mcqQuestions, Map<Long, Integer> answers, List<ExamResult> allAttempts) {
        Overall o = new Overall();
        int correct = 0, wrong = 0;
        for (Question q : mcqQuestions) {
            Integer given = answers.get(q.getId());
            if (given == null) continue;
            int correctIndex = getCorrectIndexForStudent(exam, r.getStudent().getId(), q);
            if (given.equals(correctIndex)) correct++; else wrong++;
        }
        o.correct = correct; o.wrong = wrong; o.skipped = mcqQuestions.size() - correct - wrong;
        o.accuracyPct = mcqQuestions.isEmpty() ? 0 : round1(correct * 100.0 / mcqQuestions.size());
        o.timeUsedSeconds = r.getTimeUsedSeconds();
        o.grade = r.getGrade(); o.percentage = r.getPercentage();

        List<ExamResult> sorted = allAttempts.stream()
                .sorted(Comparator.comparingDouble(ExamResult::getPercentage).reversed()).toList();
        int rank = 1;
        for (ExamResult ar : sorted) {
            if (ar.getPercentage() > r.getPercentage()) rank++;
            if (ar.getId().equals(r.getId())) break;
        }
        o.rank = rank; o.totalStudents = allAttempts.size();
        o.percentile = allAttempts.isEmpty() ? 0 : (int) Math.round((allAttempts.size() - rank) * 100.0 / allAttempts.size());

        String branch = r.getStudent().getBranch();
        if (branch != null && !branch.isBlank()) {
            List<ExamResult> branchMates = allAttempts.stream().filter(ar -> branch.equals(ar.getStudent().getBranch())).toList();
            List<ExamResult> branchSorted = branchMates.stream().sorted(Comparator.comparingDouble(ExamResult::getPercentage).reversed()).toList();
            int bRank = 1;
            for (ExamResult ar : branchSorted) {
                if (ar.getPercentage() > r.getPercentage()) bRank++;
                if (ar.getId().equals(r.getId())) break;
            }
            o.branchRank = bRank; o.branchTotal = branchMates.size();
        }
        return o;
    }

    private List<SubjectBreakdown> buildSubjects(Exam exam, Long studentId, List<Question> mcqQuestions, Map<Long, Integer> answers, int totalTimeUsed) {
        Map<String, List<Question>> bySubject = mcqQuestions.stream()
                .collect(Collectors.groupingBy(q -> q.getTopic() == null ? "General" : q.getTopic(), LinkedHashMap::new, Collectors.toList()));
        List<SubjectBreakdown> result = new ArrayList<>();
        for (var entry : bySubject.entrySet()) {
            List<Question> qs = entry.getValue();
            SubjectBreakdown s = new SubjectBreakdown();
            s.subject = entry.getKey(); s.total = qs.size();
            int correct = 0, wrong = 0, marks = 0, totalMarks = 0;
            for (Question q : qs) {
                totalMarks += q.getMarks();
                Integer given = answers.get(q.getId());
                if (given == null) continue;
                if (given.equals(getCorrectIndexForStudent(exam, studentId, q))) { correct++; marks += q.getMarks(); } else wrong++;
            }
            s.correct = correct; s.wrong = wrong; s.skipped = qs.size() - correct - wrong;
            s.accuracyPct = qs.isEmpty() ? 0 : round1(correct * 100.0 / qs.size());
            s.marks = marks; s.totalMarks = totalMarks;
            s.estimatedTimeSeconds = mcqQuestions.isEmpty() ? 0 : Math.round(totalTimeUsed * (qs.size() / (float) mcqQuestions.size()));
            result.add(s);
        }
        return result;
    }

    private List<DifficultyBreakdown> buildDifficulty(Exam exam, Long studentId, List<Question> mcqQuestions, Map<Long, Integer> answers) {
        Map<Question.Difficulty, List<Question>> byDiff = mcqQuestions.stream()
                .filter(q -> q.getDifficulty() != null)
                .collect(Collectors.groupingBy(Question::getDifficulty, () -> new EnumMap<>(Question.Difficulty.class), Collectors.toList()));
        List<DifficultyBreakdown> result = new ArrayList<>();
        for (Question.Difficulty diff : Question.Difficulty.values()) {
            List<Question> qs = byDiff.get(diff);
            if (qs == null || qs.isEmpty()) continue;
            DifficultyBreakdown d = new DifficultyBreakdown();
            d.difficulty = diff.name(); d.total = qs.size();
            int correct = 0, wrong = 0;
            for (Question q : qs) {
                Integer given = answers.get(q.getId());
                if (given == null) continue;
                if (given.equals(getCorrectIndexForStudent(exam, studentId, q))) correct++; else wrong++;
            }
            d.correct = correct; d.wrong = wrong; d.skipped = qs.size() - correct - wrong;
            d.accuracyPct = round1(correct * 100.0 / qs.size());
            result.add(d);
        }
        return result;
    }

    private TimeManagement buildTimeManagement(Exam exam, ExamResult r, List<Question> mcqQuestions,
                                                Map<Long, Integer> answers, Map<Long, Integer> questionTimes) {
        TimeManagement t = new TimeManagement();
        t.allowedSeconds = exam.getDuration() * 60;
        t.usedSeconds = r.getTimeUsedSeconds();
        t.savedSeconds = Math.max(0, t.allowedSeconds - t.usedSeconds);
        t.avgPerQuestionSeconds = mcqQuestions.isEmpty() ? 0 : Math.round(t.usedSeconds / (float) mcqQuestions.size());
        t.perQuestion = new ArrayList<>();
        if (!questionTimes.isEmpty()) {
            for (int i = 0; i < mcqQuestions.size(); i++) {
                Question q = mcqQuestions.get(i);
                Integer secs = questionTimes.get(q.getId());
                if (secs == null) continue;
                QuestionTime qt = new QuestionTime();
                qt.questionId = q.getId(); qt.index = i + 1; qt.seconds = secs;
                Integer given = answers.get(q.getId());
                qt.status = given == null ? "skipped" : given.equals(getCorrectIndexForStudent(exam, r.getStudent().getId(), q)) ? "correct" : "wrong";
                t.perQuestion.add(qt);
            }
        }
        return t;
    }

    private Comparison buildComparison(ExamResult r, List<ExamResult> allAttempts) {
        Comparison c = new Comparison();
        c.you = r.getPercentage();
        if (!allAttempts.isEmpty()) {
            c.classAverage = round1(allAttempts.stream().mapToDouble(ExamResult::getPercentage).average().orElse(0));
            c.topPerformer = allAttempts.stream().mapToDouble(ExamResult::getPercentage).max().orElse(0);
            c.vsClassAverage = round1(c.you - c.classAverage);
            c.vsTopPerformer = round1(c.you - c.topPerformer);
        }
        return c;
    }

    private ExamStatistics buildExamStatistics(List<ExamResult> allAttempts) {
        ExamStatistics s = new ExamStatistics();
        s.appeared = allAttempts.size();
        s.passedCount = (int) allAttempts.stream().filter(ExamResult::isPassed).count();
        s.failedCount = s.appeared - s.passedCount;
        s.passRate = s.appeared == 0 ? 0 : round1(s.passedCount * 100.0 / s.appeared);
        s.classAveragePct = s.appeared == 0 ? 0 : round1(allAttempts.stream().mapToDouble(ExamResult::getPercentage).average().orElse(0));
        s.highestPct = allAttempts.stream().mapToDouble(ExamResult::getPercentage).max().orElse(0);
        s.lowestPct = allAttempts.stream().mapToDouble(ExamResult::getPercentage).min().orElse(0);
        return s;
    }

    private List<QuestionReview> buildQuestionReview(Exam exam, Long studentId, List<Question> mcqQuestions, Map<Long, Integer> answers, Map<Long, Integer> questionTimes) {
        List<QuestionReview> reviews = new ArrayList<>();
        for (int i = 0; i < mcqQuestions.size(); i++) {
            Question q = mcqQuestions.get(i);
            QuestionReview rv = new QuestionReview();
            rv.questionId = q.getId();
            rv.index = i + 1;
            rv.questionText = q.getQuestionText();
            rv.options = getOptionsForStudent(exam, studentId, q);
            rv.correctIndex = getCorrectIndexForStudent(exam, studentId, q);
            rv.selectedIndex = answers.get(q.getId());
            rv.status = rv.selectedIndex == null ? "skipped" : rv.selectedIndex.equals(rv.correctIndex) ? "correct" : "wrong";
            rv.subject = q.getTopic(); rv.difficulty = q.getDifficulty() != null ? q.getDifficulty().name() : null; rv.marks = q.getMarks();
            rv.timeSeconds = questionTimes.get(q.getId());
            reviews.add(rv);
        }
        return reviews;
    }

    private Insights buildInsights(List<SubjectBreakdown> subjects, Overall overall, TimeManagement time, ExamResult r) {
        Insights ins = new Insights();
        ins.strengths = subjects.stream().filter(s -> s.accuracyPct >= 70)
                .map(s -> s.subject + " - " + Math.round(s.accuracyPct) + "% accuracy").limit(3).collect(Collectors.toList());
        if (ins.strengths.isEmpty() && overall.accuracyPct >= 60) ins.strengths.add("Solid overall accuracy across the exam");

        ins.weaknesses = subjects.stream().filter(s -> s.accuracyPct < 60)
                .map(s -> s.subject + " needs revision (" + Math.round(s.accuracyPct) + "% accuracy)").limit(3).collect(Collectors.toList());
        if (overall.skipped > 2) ins.weaknesses.add(overall.skipped + " questions were left unanswered");

        ins.timeInsights = new ArrayList<>();
        ins.timeInsights.add(time.usedSeconds <= time.allowedSeconds * 0.9 ? "Good time management - finished with time to spare" : "Time was tight - consider pacing more evenly");
        ins.timeInsights.add("Average " + time.avgPerQuestionSeconds + "s per question");
        ins.timeInsights.add("timeout".equals(r.getSubmitReason()) ? "Ran out of time before finishing" : "Finished within the allotted time");

        ins.recommendations = new ArrayList<>();
        for (SubjectBreakdown s : subjects) if (s.accuracyPct < 60) ins.recommendations.add("Revise " + s.subject + " topics");
        ins.recommendations.add(overall.skipped > 0 ? overall.skipped + " question(s) left blank - attempt every question next time" : "No blanks - great coverage!");
        ins.recommendations.add(overall.percentage < 75 ? "Practice more MCQs to build speed and accuracy" : "Try harder difficulty sets to keep improving");
        return ins;
    }

    private List<Long> parseIds(String json) {
        if (json == null || json.isBlank()) return List.of();
        try { return objectMapper.readValue(json, new TypeReference<List<Long>>() {}); } catch (Exception e) { return List.of(); }
    }

    private Map<Long, Integer> parseIntMap(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            Map<String, Integer> raw = objectMapper.readValue(json, new TypeReference<Map<String, Integer>>() {});
            Map<Long, Integer> out = new HashMap<>();
            raw.forEach((k, v) -> out.put(Long.valueOf(k), v));
            return out;
        } catch (Exception e) { return Map.of(); }
    }

    private int getCorrectIndexForStudent(Exam exam, Long studentId, Question q) {
        if (!exam.isRandomizeOpts()) {
            List<QuestionOption> options = questionOptionRepository.findByQuestionIdOrderById(q.getId());
            for (int i = 0; i < options.size(); i++) {
                if (options.get(i).isCorrect()) return i;
            }
            return 0;
        }
        List<QuestionOption> options = questionOptionRepository.findByQuestionIdOrderById(q.getId());
        int optionCount = options.size();
        return ShuffleUtil.toDisplayIndex(studentId, q.getId(), optionCount, getCorrectOptionIndex(q));
    }

    private int getCorrectOptionIndex(Question q) {
        List<QuestionOption> options = questionOptionRepository.findByQuestionIdOrderById(q.getId());
        for (int i = 0; i < options.size(); i++) {
            if (options.get(i).isCorrect()) return i;
        }
        return 0;
    }

    private List<String> getOptionsForStudent(Exam exam, Long studentId, Question q) {
        List<String> options = new ArrayList<>();
        List<QuestionOption> allOptions = questionOptionRepository.findByQuestionIdOrderById(q.getId());
        if (allOptions.isEmpty()) return options;
        if (!exam.isRandomizeOpts()) {
            for (QuestionOption opt : allOptions) options.add(opt.getOptionText());
            return options;
        }
        List<Integer> permutation = ShuffleUtil.optionPermutation(studentId, q.getId(), allOptions.size());
        for (Integer index : permutation) {
            options.add(allOptions.get(index).getOptionText());
        }
        return options;
    }

    private double round1(double v) { return Math.round(v * 10.0) / 10.0; }
}