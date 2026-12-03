package com.testnexus.repository;

import com.testnexus.entity.AttemptCodeSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttemptCodeSubmissionRepository extends JpaRepository<AttemptCodeSubmission, Long> {
    List<AttemptCodeSubmission> findByAttemptId(Long attemptId);
    List<AttemptCodeSubmission> findByAttemptIdAndQuestionId(Long attemptId, Long questionId);
}