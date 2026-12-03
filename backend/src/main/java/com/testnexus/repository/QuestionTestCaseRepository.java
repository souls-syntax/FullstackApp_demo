package com.testnexus.repository;

import com.testnexus.entity.QuestionTestCase;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QuestionTestCaseRepository extends JpaRepository<QuestionTestCase, Long> {
    List<QuestionTestCase> findByQuestionIdOrderBySortOrder(Long questionId);
    List<QuestionTestCase> findByQuestionIdAndHiddenFalseOrderBySortOrder(Long questionId);
}