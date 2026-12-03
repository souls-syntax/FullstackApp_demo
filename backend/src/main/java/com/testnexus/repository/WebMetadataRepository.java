package com.testnexus.repository;

import com.testnexus.entity.WebMetadata;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface WebMetadataRepository extends JpaRepository<WebMetadata, Long> {
    Optional<WebMetadata> findByQuestionId(Long questionId);
}