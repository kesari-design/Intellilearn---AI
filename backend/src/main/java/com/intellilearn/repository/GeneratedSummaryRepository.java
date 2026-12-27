package com.intellilearn.repository;

import com.intellilearn.entity.GeneratedSummaryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GeneratedSummaryRepository extends JpaRepository<GeneratedSummaryEntity, Long> {
    Optional<GeneratedSummaryEntity> findByDocumentIdAndLanguageCodeAndMode(
            Long documentId,
            String languageCode,
            String mode
    );

    void deleteByDocumentId(Long documentId);
    void deleteByUserId(Long userId);
}
