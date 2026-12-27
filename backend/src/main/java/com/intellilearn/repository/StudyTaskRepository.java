package com.intellilearn.repository;

import com.intellilearn.entity.StudyTaskEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StudyTaskRepository extends JpaRepository<StudyTaskEntity, Long> {
    List<StudyTaskEntity> findByUserIdOrderByTaskDateAscTaskTimeAsc(Long userId);
    void deleteByUserId(Long userId);
}
