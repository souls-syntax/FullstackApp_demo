package com.testnexus.repository;

import com.testnexus.entity.Question;
import com.testnexus.entity.Question.QuestionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByType(QuestionType type);
    List<Question> findByTopicContainingIgnoreCase(String topic);
    List<Question> findByTypeAndTopicContainingIgnoreCase(QuestionType type, String topic);

    @Query("SELECT q FROM Question q LEFT JOIN FETCH q.options LEFT JOIN FETCH q.tags LEFT JOIN FETCH q.examples LEFT JOIN FETCH q.constraints LEFT JOIN FETCH q.testCases WHERE q.id = :id")
    Question findByIdWithDetails(@Param("id") Long id);
}