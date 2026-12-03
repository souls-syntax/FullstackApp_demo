package com.testnexus.service;

import com.testnexus.entity.Exam;
import com.testnexus.entity.ExamAttempt;
import com.testnexus.entity.ExamAttempt.AttemptStatus;
import com.testnexus.entity.User;
import com.testnexus.repository.ExamAttemptRepository;
import com.testnexus.repository.ExamRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ExamAttemptService {
    private final ExamAttemptRepository examAttemptRepository;
    private final ExamRepository examRepository;

    public ExamAttemptService(ExamAttemptRepository examAttemptRepository, ExamRepository examRepository) {
        this.examAttemptRepository = examAttemptRepository;
        this.examRepository = examRepository;
    }

    @Transactional
    public ExamAttempt startAttempt(Long examId, User student) {
        Exam exam = examRepository.findById(examId)
                .orElseThrow(() -> new EntityNotFoundException("Exam not found: " + examId));
        Optional<ExamAttempt> existing = examAttemptRepository.findByExamIdAndStudentId(exam.getId(), student.getId());
        if (existing.isPresent()) {
            ExamAttempt attempt = existing.get();
            if (attempt.getStatus() == AttemptStatus.IN_PROGRESS || attempt.getStatus() == AttemptStatus.AUTO_SAVED) {
                attempt.setStatus(AttemptStatus.RESUMED);
                attempt.setLastActivityAt(LocalDateTime.now());
                return examAttemptRepository.save(attempt);
            }
            if (attempt.getStatus() == AttemptStatus.RECOVERED) {
                attempt.setStatus(AttemptStatus.IN_PROGRESS);
                attempt.setLastActivityAt(LocalDateTime.now());
                return examAttemptRepository.save(attempt);
            }
            throw new IllegalStateException("You have already completed this exam");
        }

        ExamAttempt attempt = new ExamAttempt();
        attempt.setExam(exam);
        attempt.setStudent(student);
        attempt.setStatus(AttemptStatus.IN_PROGRESS);
        attempt.setStartedAt(LocalDateTime.now());
        attempt.setLastActivityAt(LocalDateTime.now());
        attempt.setTimeUsedSeconds(0);
        attempt.setTabSwitchCount(0);
        attempt.setFullscreenExitCount(0);
        attempt.setCopyPasteCount(0);
        attempt.setRightClickCount(0);
        attempt.setDevToolsOpenCount(0);
        attempt.setKeyboardShortcutCount(0);
        attempt.setNetworkDisconnectCount(0);
        attempt.setFaceMissingCount(0);
        attempt.setWebcamFailureCount(0);
        attempt.setWindowResizeCount(0);
        attempt.setSuspiciousScore(0);
        attempt.setLocked(false);
        attempt.setAttemptNumber(1);
        return examAttemptRepository.save(attempt);
    }

    @Transactional
    public ExamAttempt autoSave(Long attemptId, User student) {
        ExamAttempt attempt = findOrThrow(attemptId);
        assertStudentOwner(attempt, student);
        if (attempt.getStatus() != AttemptStatus.IN_PROGRESS && attempt.getStatus() != AttemptStatus.AUTO_SAVED) {
            throw new IllegalStateException("Attempt is not in progress");
        }
        attempt.setStatus(AttemptStatus.AUTO_SAVED);
        attempt.setAutoSavedAt(LocalDateTime.now());
        attempt.setLastActivityAt(LocalDateTime.now());
        return examAttemptRepository.save(attempt);
    }

    @Transactional
    public ExamAttempt submit(Long attemptId, User student) {
        ExamAttempt attempt = findOrThrow(attemptId);
        assertStudentOwner(attempt, student);
        if (attempt.getStatus() == AttemptStatus.SUBMITTED || attempt.getStatus() == AttemptStatus.AUTO_SUBMITTED || attempt.getStatus() == AttemptStatus.TIME_EXPIRED) {
            throw new IllegalStateException("Attempt already completed");
        }
        attempt.setStatus(AttemptStatus.SUBMITTED);
        attempt.setSubmittedAt(LocalDateTime.now());
        attempt.setLastActivityAt(LocalDateTime.now());
        return examAttemptRepository.save(attempt);
    }

    @Transactional
    public ExamAttempt autoSubmit(Long attemptId, User student) {
        ExamAttempt attempt = findOrThrow(attemptId);
        assertStudentOwner(attempt, student);
        attempt.setStatus(AttemptStatus.AUTO_SUBMITTED);
        attempt.setSubmittedAt(LocalDateTime.now());
        attempt.setLastActivityAt(LocalDateTime.now());
        return examAttemptRepository.save(attempt);
    }

    @Transactional
    public ExamAttempt timeExpire(Long attemptId, User student) {
        ExamAttempt attempt = findOrThrow(attemptId);
        assertStudentOwner(attempt, student);
        attempt.setStatus(AttemptStatus.TIME_EXPIRED);
        attempt.setSubmittedAt(LocalDateTime.now());
        attempt.setLastActivityAt(LocalDateTime.now());
        return examAttemptRepository.save(attempt);
    }

    @Transactional
    public ExamAttempt lockAttempt(Long attemptId, User student, String reason) {
        ExamAttempt attempt = findOrThrow(attemptId);
        assertStudentOwner(attempt, student);
        attempt.setLocked(true);
        attempt.setLockReason(reason);
        attempt.setLockExpiresAt(LocalDateTime.now().plusMinutes(30));
        attempt.setStatus(AttemptStatus.LOCKED);
        return examAttemptRepository.save(attempt);
    }

    @Transactional
    public ExamAttempt unlockAttempt(Long attemptId, User student) {
        ExamAttempt attempt = findOrThrow(attemptId);
        assertStudentOwner(attempt, student);
        attempt.setLocked(false);
        attempt.setLockReason(null);
        attempt.setLockExpiresAt(null);
        attempt.setStatus(AttemptStatus.IN_PROGRESS);
        return examAttemptRepository.save(attempt);
    }

    @Transactional
    public ExamAttempt recoverAttempt(Long attemptId, User student) {
        ExamAttempt attempt = findOrThrow(attemptId);
        assertStudentOwner(attempt, student);
        attempt.setStatus(AttemptStatus.RECOVERED);
        attempt.setLastActivityAt(LocalDateTime.now());
        return examAttemptRepository.save(attempt);
    }

    @Transactional
    public void abandonAttempt(Long attemptId, User student) {
        ExamAttempt attempt = findOrThrow(attemptId);
        assertStudentOwner(attempt, student);
        attempt.setStatus(AttemptStatus.ABANDONED);
        attempt.setLastActivityAt(LocalDateTime.now());
        examAttemptRepository.save(attempt);
    }

    public Optional<ExamAttempt> findActiveAttempt(Long examId, Long studentId) {
        List<ExamAttempt> attempts = examAttemptRepository.findByExamIdAndStudentIdAndStatus(examId, studentId, AttemptStatus.IN_PROGRESS);
        return attempts.isEmpty() ? Optional.empty() : Optional.of(attempts.get(0));
    }

    public List<ExamAttempt> getAttemptsForExam(Long examId) {
        return examAttemptRepository.findByExamId(examId);
    }

    public List<ExamAttempt> getAttemptsForStudent(Long studentId) {
        return examAttemptRepository.findByStudentId(studentId);
    }

    private ExamAttempt findOrThrow(Long id) {
        return examAttemptRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Attempt not found: " + id));
    }

    private void assertStudentOwner(ExamAttempt attempt, User student) {
        if (!attempt.getStudent().getId().equals(student.getId())) {
            throw new AccessDeniedException("Access denied");
        }
    }
}