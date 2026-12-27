package com.intellilearn.controller;

import com.intellilearn.entity.DocumentEntity;
import com.intellilearn.entity.QuizAttemptEntity;
import com.intellilearn.entity.User;
import com.intellilearn.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.*;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final RestClient aiServiceClient;

    public AdminController(
            UserRepository userRepository,
            DocumentRepository documentRepository,
            QuizAttemptRepository quizAttemptRepository,
            ChatSessionRepository chatSessionRepository,
            RestClient aiServiceRestClient
    ) {
        this.userRepository = userRepository;
        this.documentRepository = documentRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.chatSessionRepository = chatSessionRepository;
        this.aiServiceClient = aiServiceRestClient;
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        List<User> allUsers = userRepository.findAll();
        long studentCount = allUsers.stream().filter(u -> u.getRole() == User.Role.STUDENT).count();
        long activeStudents = allUsers.stream()
                .filter(u -> u.getRole() == User.Role.STUDENT && u.isEnabled())
                .count();

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("totalUsers", allUsers.size());
        dto.put("totalStudents", studentCount);
        dto.put("activeStudents", activeStudents);
        dto.put("totalDocuments", documentRepository.count());
        dto.put("totalChatSessions", chatSessionRepository.count());
        dto.put("totalQuizAttempts", quizAttemptRepository.count());
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/users")
    public ResponseEntity<List<Map<String, Object>>> users() {
        Map<Long, Long> docCounts = new HashMap<>();
        for (DocumentEntity doc : documentRepository.findAll()) {
            Long uid = doc.getUser().getId();
            docCounts.put(uid, docCounts.getOrDefault(uid, 0L) + 1);
        }

        List<Map<String, Object>> list = userRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(u -> toUserRow(u, docCounts.getOrDefault(u.getId(), 0L)))
                .toList();
        return ResponseEntity.ok(list);
    }

    @PatchMapping("/users/{userId}/status")
    public ResponseEntity<Map<String, Object>> updateStudentStatus(
            Authentication auth,
            @PathVariable Long userId,
            @RequestBody Map<String, Object> body
    ) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        if (target.getRole() == User.Role.ADMIN) {
            throw new SecurityException("Admin accounts cannot be disabled from student management.");
        }
        if (target.getEmail().equalsIgnoreCase(auth.getName())) {
            throw new IllegalArgumentException("You cannot disable your own account.");
        }
        if (!body.containsKey("enabled")) {
            throw new IllegalArgumentException("Field 'enabled' is required.");
        }

        target.setEnabled(Boolean.TRUE.equals(body.get("enabled")));
        User saved = userRepository.save(target);
        long docs = documentRepository.findByUserIdOrderByUploadedAtDesc(saved.getId()).size();
        return ResponseEntity.ok(toUserRow(saved, docs));
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<Void> deleteStudent(Authentication auth, @PathVariable Long userId) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        if (target.getRole() == User.Role.ADMIN) {
            throw new SecurityException("Admin accounts cannot be deleted from student management.");
        }
        if (target.getEmail().equalsIgnoreCase(auth.getName())) {
            throw new IllegalArgumentException("You cannot delete your own account.");
        }

        userRepository.delete(target);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/activity")
    public ResponseEntity<List<Map<String, Object>>> activity() {
        List<Map<String, Object>> events = new ArrayList<>();

        for (DocumentEntity doc : documentRepository.findAll(Sort.by(Sort.Direction.DESC, "uploadedAt")).stream().limit(10).toList()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", "doc-" + doc.getId());
            row.put("type", "document");
            row.put("actor", doc.getUser().getEmail());
            row.put("detail", "Uploaded PDF: " + doc.getTitle() + " (" + doc.getStatus().name() + ")");
            row.put("timestamp", doc.getUploadedAt().toString());
            events.add(row);
        }

        for (QuizAttemptEntity qa : quizAttemptRepository.findAll(Sort.by(Sort.Direction.DESC, "completedAt")).stream().limit(10).toList()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", "quiz-" + qa.getId());
            row.put("type", "quiz");
            row.put("actor", qa.getUser().getEmail());
            row.put("detail", "Completed quiz: " + qa.getCorrectAnswers() + "/" + qa.getTotalQuestions() + " (" + qa.getScorePct() + "%)");
            row.put("timestamp", qa.getCompletedAt().toString());
            events.add(row);
        }

        events.sort((a, b) -> String.valueOf(b.get("timestamp")).compareTo(String.valueOf(a.get("timestamp"))));
        return ResponseEntity.ok(events.stream().limit(15).toList());
    }

    @GetMapping("/health")
    @SuppressWarnings("unchecked")
    public ResponseEntity<Map<String, Object>> serviceHealth() {
        Map<String, Object> aiHealth;
        try {
            aiHealth = aiServiceClient.get().uri("/health").retrieve().body(Map.class);
        } catch (Exception ex) {
            aiHealth = Map.of("status", "unreachable");
        }
        return ResponseEntity.ok(Map.of(
                "backend", Map.of("status", "ok", "java", System.getProperty("java.version")),
                "aiService", aiHealth == null ? Map.of("status", "unknown") : aiHealth
        ));
    }

    private Map<String, Object> toUserRow(User u, long docCount) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", u.getId());
        row.put("fullName", u.getFullName());
        row.put("email", u.getEmail());
        row.put("role", u.getRole().name());
        row.put("enabled", u.isEnabled());
        row.put("documentCount", docCount);
        row.put("department", u.getDepartment() == null ? "" : u.getDepartment());
        row.put("preferredLang", u.getPreferredLang());
        row.put("createdAt", u.getCreatedAt().toString());
        return row;
    }
}
