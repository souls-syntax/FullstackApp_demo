package com.testnexus.repository;

import com.testnexus.entity.Exam;
import com.testnexus.entity.Exam.ExamStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ExamRepository extends JpaRepository<Exam, Long> {
    List<Exam> findByStatus(ExamStatus status);
    List<Exam> findByStatusIn(List<ExamStatus> statuses);
    List<Exam> findByCreatedById(Long facultyId);
    // Returns only Draft and Rejected exams created by this faculty.
    List<Exam> findByCreatedByIdAndStatusIn(Long facultyId, List<ExamStatus> statuses);
    List<Exam> findByStatusOrderByCreatedAtAsc(ExamStatus status);
}
