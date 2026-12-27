package com.intellilearn.repository;

import com.intellilearn.entity.FlashcardEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FlashcardRepository extends JpaRepository<FlashcardEntity, Long> {
    List<FlashcardEntity> findByUserId(Long userId);
    void deleteByUserId(Long userId);
    void deleteByDocumentId(Long documentId);
}
