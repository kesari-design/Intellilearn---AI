package com.intellilearn.controller;

import com.intellilearn.entity.BookmarkEntity;
import com.intellilearn.entity.StudyTaskEntity;
import com.intellilearn.entity.User;
import com.intellilearn.repository.BookmarkRepository;
import com.intellilearn.repository.StudyTaskRepository;
import com.intellilearn.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class WorkspaceController {
    private final StudyTaskRepository studyTaskRepository;
    private final BookmarkRepository bookmarkRepository;
    private final UserRepository userRepository;

    public WorkspaceController(
            StudyTaskRepository studyTaskRepository,
            BookmarkRepository bookmarkRepository,
            UserRepository userRepository
    ) {
        this.studyTaskRepository = studyTaskRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.userRepository = userRepository;
    }

    /* -------- Study Planner -------- */
    @GetMapping("/planner/tasks")
    public ResponseEntity<List<Map<String, Object>>> listTasks(Authentication auth) {
        User user = getUser(auth.getName());
        List<Map<String, Object>> result = studyTaskRepository
                .findByUserIdOrderByTaskDateAscTaskTimeAsc(user.getId())
                .stream()
                .map(this::toTaskDto)
                .toList();
        return ResponseEntity.ok(result);
    }

    @PostMapping("/planner/tasks")
    public ResponseEntity<Map<String, Object>> createTask(Authentication auth, @RequestBody Map<String, Object> body) {
        User user = getUser(auth.getName());
        StudyTaskEntity task = new StudyTaskEntity();
        task.setUser(user);
        task.setTitle(String.valueOf(body.getOrDefault("title", "Study session")));
        task.setSubject(String.valueOf(body.getOrDefault("subject", "General")));
        task.setTaskDate(LocalDate.parse(String.valueOf(body.getOrDefault("date", LocalDate.now().toString()))));
        task.setTaskTime(String.valueOf(body.getOrDefault("time", "16:00")));
        task.setTaskType(StudyTaskEntity.TaskType.valueOf(String.valueOf(body.getOrDefault("type", "STUDY")).toUpperCase()));
        task.setDurationMin(Integer.parseInt(String.valueOf(body.getOrDefault("durationMin", 45))));
        return ResponseEntity.status(HttpStatus.CREATED).body(toTaskDto(studyTaskRepository.save(task)));
    }

    @PatchMapping("/planner/tasks/{taskId}")
    public ResponseEntity<Map<String, Object>> updateTask(
            Authentication auth,
            @PathVariable Long taskId,
            @RequestBody Map<String, Object> patch
    ) {
        User user = getUser(auth.getName());
        StudyTaskEntity task = studyTaskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found."));
        if (!task.getUser().getId().equals(user.getId())) throw new SecurityException("Not authorized.");
        if (patch.containsKey("completed")) {
            task.setCompleted(Boolean.TRUE.equals(patch.get("completed")));
        }
        if (patch.containsKey("title")) {
            task.setTitle(String.valueOf(patch.get("title")));
        }
        return ResponseEntity.ok(toTaskDto(studyTaskRepository.save(task)));
    }

    @DeleteMapping("/planner/tasks/{taskId}")
    public ResponseEntity<Void> deleteTask(Authentication auth, @PathVariable Long taskId) {
        User user = getUser(auth.getName());
        StudyTaskEntity task = studyTaskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found."));
        if (!task.getUser().getId().equals(user.getId())) throw new SecurityException("Not authorized.");
        studyTaskRepository.delete(task);
        return ResponseEntity.noContent().build();
    }

    /* -------- Bookmarks -------- */
    @GetMapping("/bookmarks")
    public ResponseEntity<List<Map<String, Object>>> listBookmarks(Authentication auth) {
        User user = getUser(auth.getName());
        List<Map<String, Object>> result = bookmarkRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toBookmarkDto)
                .toList();
        return ResponseEntity.ok(result);
    }

    @PostMapping("/bookmarks")
    public ResponseEntity<Map<String, Object>> createBookmark(Authentication auth, @RequestBody Map<String, Object> body) {
        User user = getUser(auth.getName());
        BookmarkEntity bm = new BookmarkEntity();
        bm.setUser(user);
        bm.setBookmarkType(BookmarkEntity.BookmarkType.valueOf(String.valueOf(body.getOrDefault("type", "CHAT")).toUpperCase()));
        bm.setTitle(String.valueOf(body.getOrDefault("title", "Saved Note")));
        bm.setContent(String.valueOf(body.getOrDefault("content", "")));
        bm.setDocTitle(String.valueOf(body.getOrDefault("docTitle", "")));
        if (body.get("page") != null) {
            bm.setPageNumber(Integer.parseInt(String.valueOf(body.get("page"))));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(toBookmarkDto(bookmarkRepository.save(bm)));
    }

    @DeleteMapping("/bookmarks/{bookmarkId}")
    public ResponseEntity<Void> deleteBookmark(Authentication auth, @PathVariable Long bookmarkId) {
        User user = getUser(auth.getName());
        BookmarkEntity bm = bookmarkRepository.findById(bookmarkId)
                .orElseThrow(() -> new IllegalArgumentException("Bookmark not found."));
        if (!bm.getUser().getId().equals(user.getId())) throw new SecurityException("Not authorized.");
        bookmarkRepository.delete(bm);
        return ResponseEntity.noContent().build();
    }

    private Map<String, Object> toTaskDto(StudyTaskEntity t) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", t.getId());
        dto.put("title", t.getTitle());
        dto.put("subject", t.getSubject() == null ? "General" : t.getSubject());
        dto.put("date", t.getTaskDate().toString());
        dto.put("time", t.getTaskTime() == null ? "16:00" : t.getTaskTime());
        dto.put("type", t.getTaskType().name().toLowerCase());
        dto.put("durationMin", t.getDurationMin());
        dto.put("completed", t.isCompleted());
        return dto;
    }

    private Map<String, Object> toBookmarkDto(BookmarkEntity b) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", b.getId());
        dto.put("type", b.getBookmarkType().name().toLowerCase());
        dto.put("title", b.getTitle());
        dto.put("content", b.getContent());
        dto.put("docTitle", b.getDocTitle() == null ? "" : b.getDocTitle());
        dto.put("page", b.getPageNumber());
        dto.put("createdAt", b.getCreatedAt().toString());
        return dto;
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
    }
}
