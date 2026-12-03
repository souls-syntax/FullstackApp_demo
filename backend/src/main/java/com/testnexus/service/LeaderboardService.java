package com.testnexus.service;

import com.testnexus.dto.LeaderboardDto;
import com.testnexus.entity.Exam;
import com.testnexus.entity.ExamResult;
import com.testnexus.entity.User;
import com.testnexus.repository.ExamRepository;
import com.testnexus.repository.ExamResultRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class LeaderboardService {
    private final ExamRepository examRepository;
    private final ExamResultRepository examResultRepository;

    public LeaderboardService(ExamRepository examRepository, ExamResultRepository examResultRepository) {
        this.examRepository = examRepository;
        this.examResultRepository = examResultRepository;
    }

    public LeaderboardDto.Response getExamLeaderboard(Long examId) {
        Exam exam = examRepository.findById(examId)
                .orElseThrow(() -> new EntityNotFoundException("Exam not found: " + examId));
        List<ExamResult> results = examResultRepository.findLeaderboardByExamId(examId);
        List<LeaderboardDto.Entry> entries = new ArrayList<>();
        double lastPercentage = -1;
        int rank = 0;
        int actualRank = 0;
        for (ExamResult r : results) {
            actualRank++;
            if (r.getPercentage() != lastPercentage) {
                rank = actualRank;
                lastPercentage = r.getPercentage();
            }
            User s = r.getStudent();
            entries.add(LeaderboardDto.Entry.builder()
                    .rank((long) rank)
                    .studentId(s != null ? s.getId() : null)
                    .studentName(s != null ? s.getName() : "Unknown")
                    .roll(s != null ? s.getRoll() : null)
                    .branch(s != null ? s.getBranch() : null)
                    .percentage(r.getPercentage())
                    .totalScore(r.getTotalScore())
                    .maxScore(r.getMaxScore())
                    .grade(r.getGrade())
                    .passed(r.isPassed())
                    .submittedAt(r.getSubmittedAt())
                    .build());
        }
        return LeaderboardDto.Response.builder()
                .examId(exam.getId())
                .examTitle(exam.getTitle())
                .entries(entries)
                .totalSubmissions(results.size())
                .build();
    }
}
