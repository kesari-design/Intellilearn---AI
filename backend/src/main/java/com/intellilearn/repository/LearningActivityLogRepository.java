package com.intellilearn.repository;

import com.intellilearn.entity.LearningActivityLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface LearningActivityLogRepository extends JpaRepository<LearningActivityLogEntity, Long> {
    List<LearningActivityLogEntity> findByUserIdAndActivityDateAfterOrderByActivityDateAsc(Long userId, LocalDate after);
    void deleteByUserId(Long userId);
}
