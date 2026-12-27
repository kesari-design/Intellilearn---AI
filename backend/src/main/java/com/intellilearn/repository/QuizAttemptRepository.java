package com.intellilearn.repository;

import com.intellilearn.entity.QuizAttemptEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QuizAttemptRepository extends JpaRepository<QuizAttemptEntity, Long> {
    List<QuizAttemptEntity> findByUserIdOrderByCompletedAtDesc(Long userId);
    void deleteByUserId(Long userId);
}
