package com.testnexus.repository;

import com.testnexus.entity.CodingMetadata;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CodingMetadataRepository extends JpaRepository<CodingMetadata, Long> {
    Optional<CodingMetadata> findByQuestionId(Long questionId);
}