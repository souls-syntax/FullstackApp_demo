package com.testnexus.repository;

import com.testnexus.entity.QuestionOption;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QuestionOptionRepository extends JpaRepository<QuestionOption, Long> {
    List<QuestionOption> findByQuestionIdOrderById(Long questionId);
    List<QuestionOption> findByQuestionIdAndCorrectTrueOrderById(Long questionId);
}