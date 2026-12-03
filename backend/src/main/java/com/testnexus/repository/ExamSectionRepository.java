package com.testnexus.repository;

import com.testnexus.entity.ExamSection;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ExamSectionRepository extends JpaRepository<ExamSection, Long> {
    List<ExamSection> findByExamIdOrderById(Long examId);
}