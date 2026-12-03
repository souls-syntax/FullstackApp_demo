package com.testnexus.service;

import com.testnexus.entity.Exam;
import com.testnexus.entity.User;
import com.testnexus.repository.ExamRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExamCloneService {
    private final ExamRepository examRepository;

    public ExamCloneService(ExamRepository examRepository) {
        this.examRepository = examRepository;
    }

    @Transactional
    public Exam cloneExam(Long sourceExamId, User actor) {
        Exam source = examRepository.findById(sourceExamId)
                .orElseThrow(() -> new EntityNotFoundException("Exam not found: " + sourceExamId));

        Exam cloned = Exam.builder()
                .title(source.getTitle() + " (Copy)")
                .description(source.getDescription())
                .mode(source.getMode())
                .duration(source.getDuration())
                .startTime(source.getStartTime())
                .endTime(source.getEndTime())
                .showResult(source.isShowResult())
                .showCertificate(source.isShowCertificate())
                .isFinalExam(source.isFinalExam())
                .randomizeQ(source.isRandomizeQ())
                .randomizeOpts(source.isRandomizeOpts())
                .webcamEnabled(source.isWebcamEnabled())
                .maxTabSwitches(source.getMaxTabSwitches())
                .lateJoinCapEnabled(source.isLateJoinCapEnabled())
                .negativeMarking(source.isNegativeMarking())
                .negativeMarkPercent(source.getNegativeMarkPercent())
                .passingMarks(source.getPassingMarks())
                .cloneSourceExamId(source.getId().toString())
                .status(Exam.ExamStatus.DRAFT)
                .createdBy(actor)
                .build();

        Exam saved = examRepository.save(cloned);
        return saved;
    }
}