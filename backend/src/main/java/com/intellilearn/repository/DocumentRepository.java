package com.intellilearn.repository;

import com.intellilearn.entity.DocumentEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DocumentRepository extends JpaRepository<DocumentEntity, Long> {
    List<DocumentEntity> findByUserIdOrderByUploadedAtDesc(Long userId);
}
