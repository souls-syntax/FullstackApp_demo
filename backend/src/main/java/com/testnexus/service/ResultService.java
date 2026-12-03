package com.testnexus.service;

import com.testnexus.dto.ResultDto;
import com.testnexus.entity.ExamResult;
import com.testnexus.entity.User;
import com.testnexus.repository.ExamResultRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ResultService {
    private final ExamResultRepository examResultRepository;

    public ResultService(ExamResultRepository examResultRepository) {
        this.examResultRepository = examResultRepository;
    }

    /** Staff can view any result; a student can only view their own. */
    public void assertCanView(Long resultId, User requester) {
        ExamResult r = examResultRepository.findById(resultId)
                .orElseThrow(() -> new EntityNotFoundException("Result not found: " + resultId));
        boolean isStaff = requester.getRole() == User.Role.ROLE_FACULTY || requester.getRole() == User.Role.ROLE_SUPERADMIN;
        if (!isStaff && !r.getStudent().getId().equals(requester.getId()))
            throw new AccessDeniedException("You do not have access to this result");
    }

    public List<ResultDto.Response> getMyResults(Long studentId) {
        return examResultRepository.findByStudentId(studentId).stream().map(r -> toResponse(r, true)).toList();
    }

    public List<ResultDto.Response> getResultsForExam(Long examId) {
        return examResultRepository.findByExamId(examId).stream().map(r -> toResponse(r, true)).toList();
    }

    public ResultDto.Response getById(Long resultId, boolean includeSnapshot) {
        ExamResult r = examResultRepository.findById(resultId)
                .orElseThrow(() -> new EntityNotFoundException("Result not found: " + resultId));
        return toResponse(r, includeSnapshot);
    }

    public ResultDto.AnalyticsSummary getAnalytics(Long examId) {
        List<ExamResult> results = examResultRepository.findByExamId(examId);
        if (results.isEmpty()) return ResultDto.AnalyticsSummary.builder().examId(examId).build();
        long passCount = results.stream().filter(ExamResult::isPassed).count();
        double avgPct  = results.stream().mapToDouble(ExamResult::getPercentage).average().orElse(0);
        int highest    = results.stream().mapToInt(ExamResult::getTotalScore).max().orElse(0);
        int lowest     = results.stream().mapToInt(ExamResult::getTotalScore).min().orElse(0);
        return ResultDto.AnalyticsSummary.builder()
                .examId(examId).examTitle(results.get(0).getExam().getTitle())
                .totalSubmissions(results.size()).passCount((int) passCount)
                .failCount(results.size() - (int) passCount)
                .averagePercentage(Math.round(avgPct * 10.0) / 10.0)
                .passRate(Math.round(passCount * 1000.0 / results.size()) / 10.0)
                .highestScore(highest).lowestScore(lowest).build();
    }

    private ResultDto.Response toResponse(ExamResult r, boolean includeSnapshot) {
        return ResultDto.Response.builder()
                .id(r.getId()).examId(r.getExam().getId()).examTitle(r.getExamTitle() != null ? r.getExamTitle() : r.getExam().getTitle())
                .mode(r.getMode() != null ? r.getMode() : r.getExam().getMode()).studentId(r.getStudent().getId())
                .studentName(r.getStudent().getName()).mcqScore(r.getMcqScore())
                .codingScore(r.getCodingScore()).sqlScore(r.getSqlScore()).webScore(r.getWebScore())
                .totalScore(r.getTotalScore()).maxScore(r.getMaxScore()).percentage(r.getPercentage())
                .passed(r.isPassed()).grade(r.getGrade()).submitReason(r.getSubmitReason())
                .tabSwitchCount(r.getTabSwitchCount()).faceViolations(r.getFaceViolations())
                .timeUsedSeconds(r.getTimeUsedSeconds()).showResult(r.isShowResult()).isFinalExam(r.isFinalExam())
                .submittedAt(r.getSubmittedAt()).answerSnapshot(includeSnapshot ? r.getAnswerSnapshot() : null)
                .mcqAnswersSnapshot(includeSnapshot ? r.getMcqAnswersSnapshot() : null)
                .reviewsSnapshot(includeSnapshot ? r.getReviewsSnapshot() : null)
                .certificateIssued(r.isCertificateIssued()).certId(r.getCertId()).certIssuedDate(r.getCertIssuedDate())
                .build();
    }
}
