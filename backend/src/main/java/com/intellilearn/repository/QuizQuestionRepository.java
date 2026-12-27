package com.intellilearn.repository;

import com.intellilearn.entity.QuizQuestionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizQuestionRepository extends JpaRepository<QuizQuestionEntity, Long> {
    void deleteByDocumentId(Long documentId);
}
