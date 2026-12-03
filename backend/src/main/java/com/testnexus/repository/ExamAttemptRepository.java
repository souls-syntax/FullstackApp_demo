package com.testnexus.repository;

import com.testnexus.entity.ExamAttempt;
import com.testnexus.entity.ExamAttempt.AttemptStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {
    Optional<ExamAttempt> findByExamIdAndStudentId(Long examId, Long studentId);
    List<ExamAttempt> findByExamId(Long examId);
    List<ExamAttempt> findByStudentId(Long studentId);
    List<ExamAttempt> findByExamIdAndStudentIdAndStatus(Long examId, Long studentId, AttemptStatus status);

    @Query("SELECT ea FROM ExamAttempt ea WHERE ea.exam.id = :examId AND ea.student.id = :studentId AND ea.status IN :statuses")
    Optional<ExamAttempt> findByExamIdAndStudentIdAndStatuses(@Param("examId") Long examId, @Param("studentId") Long studentId, @Param("statuses") List<AttemptStatus> statuses);
}