package com.testnexus.service;

import com.testnexus.dto.ExamDto;
import com.testnexus.entity.Exam;
import com.testnexus.entity.Question;
import com.testnexus.entity.QuestionOption;
import com.testnexus.entity.SqlMetadata;
import com.testnexus.repository.QuestionOptionRepository;
import com.testnexus.repository.QuestionRepository;
import com.testnexus.util.ShuffleUtil;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Map;

@Service
public class GradingService {
    private static final Logger log = LoggerFactory.getLogger(GradingService.class);
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final ObjectMapper objectMapper;
    private final SqlSandboxService sqlSandboxService;
    private final Judge0Service judge0Service;

    public GradingService(QuestionRepository questionRepository, QuestionOptionRepository questionOptionRepository,
                             ObjectMapper objectMapper, SqlSandboxService sqlSandboxService, Judge0Service judge0Service) {
        this.questionRepository = questionRepository;
        this.questionOptionRepository = questionOptionRepository;
        this.objectMapper = objectMapper;
        this.sqlSandboxService = sqlSandboxService;
        this.judge0Service = judge0Service;
    }

    public static class GradingResult {
        public int mcqScore, codingScore, sqlScore, webScore, totalScore, maxScore;
        public double percentage; public boolean passed; public String grade;
        public Map<String, Object> executionDetails;
    }

    public GradingResult grade(Exam exam, ExamDto.SubmitRequest submission, Long studentId) {
        List<Long> mcqIds = ShuffleUtil.resolveShownIds(studentId, parseIds(exam.getMcqQuestionIds()), exam.getRandomizeMcqCount());
        List<Long> codingIds = ShuffleUtil.resolveShownIds(studentId, parseIds(exam.getCodingQuestionIds()), exam.getRandomizeCodingCount());

        GradingResult result = new GradingResult();
        result.executionDetails = new java.util.HashMap<>();
        result.mcqScore    = gradeMcq(exam, submission, studentId, mcqIds);
        result.codingScore = gradeCoding(exam, submission, codingIds, result.executionDetails);
        result.sqlScore    = gradeSql(exam, submission, result.executionDetails);
        result.webScore    = gradeWeb(exam, submission, result.executionDetails);
        result.totalScore  = result.mcqScore + result.codingScore + result.sqlScore + result.webScore;
        result.maxScore    = sumMarks(mcqIds) + sumMarks(codingIds)
                + sumMarks(parseIds(exam.getSqlQuestionIds())) + sumMarks(parseIds(exam.getWebDevQuestionIds()));
        result.percentage  = result.maxScore > 0 ? Math.round(result.totalScore * 1000.0 / result.maxScore) / 10.0 : 0.0;
        result.passed      = result.percentage >= 60.0;
        result.grade       = calcGrade(result.percentage);
        return result;
    }

    private int gradeMcq(Exam exam, ExamDto.SubmitRequest submission, Long studentId, List<Long> mcqIds) {
        if (submission.getMcqAnswers() == null) return 0;
        int score = 0;
        for (Long qId : mcqIds) {
            Integer selected = submission.getMcqAnswers().get(String.valueOf(qId));
            if (selected == null) continue;
            var qOpt = questionRepository.findById(qId);
            if (qOpt.isEmpty()) continue;
            Question q = qOpt.get();
            List<QuestionOption> options = questionOptionRepository.findByQuestionIdOrderById(qId);
            if (options.isEmpty()) continue;
            if (exam.isRandomizeOpts()) {
                int optionCount = options.size();
                if (optionCount > 0) selected = ShuffleUtil.toOriginalIndex(studentId, qId, optionCount, selected);
            }
            if (selected >= 0 && selected < options.size()) {
                QuestionOption selectedOption = options.get(selected);
                if (selectedOption.isCorrect()) score += q.getMarks();
            }
        }
        return score;
    }

    private int gradeCoding(Exam exam, ExamDto.SubmitRequest submission, List<Long> codingIds, Map<String, Object> executionDetails) {
        if (submission.getCodeResults() == null) return 0;
        int score = 0;
        for (Long qId : codingIds) {
            ExamDto.CodeResult cr = submission.getCodeResults().get(String.valueOf(qId));
            if (cr == null) continue;
            var qOpt = questionRepository.findById(qId);
            if (qOpt.isEmpty()) continue;
            Question q = qOpt.get();
            String sourceCode = cr.getSourceCode();
            int languageId = cr.getLanguageId();
            if (sourceCode == null || sourceCode.isBlank() || languageId == 0) continue;
            Judge0Service.JudgeResponse jr = judge0Service.runCodeForGrading(qId, sourceCode, languageId);
            int totalTestCases = jr.total();
            int passedTestCases = jr.passed();
            if (totalTestCases > 0) {
                double perTestCaseMarks = (double) q.getMarks() / totalTestCases;
                score += (int) Math.round(passedTestCases * perTestCaseMarks);
            }
            Map<String, Object> detail = new java.util.HashMap<>();
            detail.put("passed", passedTestCases);
            detail.put("total", totalTestCases);
            detail.put("results", jr.results());
            executionDetails.put(String.valueOf(qId), detail);
        }
        return score;
    }

    private int gradeSql(Exam exam, ExamDto.SubmitRequest submission, Map<String, Object> executionDetails) {
        if (submission.getSqlQueries() == null) return 0;
        int score = 0;
        for (Long qId : parseIds(exam.getSqlQuestionIds())) {
            String query = submission.getSqlQueries().get(String.valueOf(qId));
            if (query == null || query.isBlank()) continue;
            var qOpt = questionRepository.findById(qId);
            if (qOpt.isEmpty()) continue;
            Question q = qOpt.get();
            SqlMetadata sqlMeta = q.getSqlMetadata();
            SqlSandboxService.SqlGrade grade = sqlSandboxService.grade(
                    sqlMeta != null ? sqlMeta.getSeedDataSql() : null,
                    sqlMeta != null ? sqlMeta.getExpectedOutputJson() : null, query);
            if (grade.totalRows() > 0) {
                double perRowMarks = (double) q.getMarks() / grade.totalRows();
                score += (int) Math.round(grade.matchedRows() * perRowMarks);
            }
            Map<String, Object> detail = new java.util.HashMap<>();
            detail.put("matchedRows", grade.matchedRows());
            detail.put("totalRows", grade.totalRows());
            detail.put("allMatch", grade.allMatch());
            detail.put("error", grade.error());
            executionDetails.put(String.valueOf(qId), detail);
        }
        return score;
    }

    private int gradeWeb(Exam exam, ExamDto.SubmitRequest submission, Map<String, Object> executionDetails) {
        if (submission.getWebResults() == null) return 0;
        int score = 0;
        for (Long qId : parseIds(exam.getWebDevQuestionIds())) {
            ExamDto.WebDevResult wr = submission.getWebResults().get(String.valueOf(qId));
            if (wr == null) continue;
            var qOpt = questionRepository.findById(qId);
            if (qOpt.isEmpty()) continue;
            boolean hasContent = (wr.getHtml() != null && !wr.getHtml().isBlank())
                    || (wr.getCss() != null && !wr.getCss().isBlank())
                    || (wr.getJs() != null && !wr.getJs().isBlank());
            if (hasContent) score += qOpt.get().getMarks();
            Map<String, Object> detail = new java.util.HashMap<>();
            detail.put("hasContent", hasContent);
            detail.put("htmlLength", wr.getHtml() != null ? wr.getHtml().length() : 0);
            detail.put("cssLength", wr.getCss() != null ? wr.getCss().length() : 0);
            detail.put("jsLength", wr.getJs() != null ? wr.getJs().length() : 0);
            executionDetails.put(String.valueOf(qId), detail);
        }
        return score;
    }

    private int sumMarks(List<Long> ids) {
        return ids.stream().flatMap(id -> questionRepository.findById(id).stream()).mapToInt(Question::getMarks).sum();
    }

    private List<Long> parseIds(String json) {
        if (json == null || json.isBlank()) return List.of();
        try { return objectMapper.readValue(json, new TypeReference<List<Long>>() {}); }
        catch (Exception e) { log.warn("Failed to parse IDs: {}", json); return List.of(); }
    }

    private String calcGrade(double pct) {
        if (pct >= 90) return "A+"; if (pct >= 80) return "A"; if (pct >= 70) return "B";
        if (pct >= 60) return "C"; return "F";
    }
}