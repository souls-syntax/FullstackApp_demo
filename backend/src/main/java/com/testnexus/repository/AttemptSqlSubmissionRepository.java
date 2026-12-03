package com.testnexus.repository;

import com.testnexus.entity.AttemptSqlSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttemptSqlSubmissionRepository extends JpaRepository<AttemptSqlSubmission, Long> {
    List<AttemptSqlSubmission> findByAttemptId(Long attemptId);
    List<AttemptSqlSubmission> findByAttemptIdAndQuestionId(Long attemptId, Long questionId);
}