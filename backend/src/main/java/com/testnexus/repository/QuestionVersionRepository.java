package com.testnexus.repository;

import com.testnexus.entity.QuestionVersion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface QuestionVersionRepository extends JpaRepository<QuestionVersion, Long> {
    List<QuestionVersion> findByQuestionIdOrderByIdDesc(Long questionId);
    Optional<QuestionVersion> findByQuestionIdAndVersionNumber(Long questionId, int versionNumber);
}