package com.testnexus.repository;

import com.testnexus.entity.ExamQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ExamQuestionRepository extends JpaRepository<ExamQuestion, Long> {
    List<ExamQuestion> findByExamIdOrderBySortOrder(Long examId);
    List<ExamQuestion> findBySectionIdOrderBySortOrder(Long sectionId);
}