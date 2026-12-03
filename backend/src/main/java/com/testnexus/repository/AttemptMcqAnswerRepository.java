package com.testnexus.repository;

import com.testnexus.entity.AttemptMcqAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttemptMcqAnswerRepository extends JpaRepository<AttemptMcqAnswer, Long> {
    List<AttemptMcqAnswer> findByAttemptId(Long attemptId);
    List<AttemptMcqAnswer> findByAttemptIdAndQuestionId(Long attemptId, Long questionId);
}