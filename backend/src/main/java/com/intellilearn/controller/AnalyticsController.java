package com.intellilearn.controller;

import com.intellilearn.entity.DocumentEntity;
import com.intellilearn.entity.LearningActivityLogEntity;
import com.intellilearn.entity.QuizAttemptEntity;
import com.intellilearn.entity.User;
import com.intellilearn.repository.DocumentRepository;
import com.intellilearn.repository.LearningActivityLogRepository;
import com.intellilearn.repository.QuizAttemptRepository;
import com.intellilearn.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class AnalyticsController {
    private final DocumentRepository documentRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final LearningActivityLogRepository activityLogRepository;
    private final UserRepository userRepository;

    public AnalyticsController(
            DocumentRepository documentRepository,
            QuizAttemptRepository quizAttemptRepository,
            LearningActivityLogRepository activityLogRepository,
            UserRepository userRepository
    ) {
        this.documentRepository = documentRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.activityLogRepository = activityLogRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/analytics/dashboard")
    public ResponseEntity<Map<String, Object>> dashboard(Authentication auth) {
        User user = getUser(auth.getName());
        List<DocumentEntity> docs = documentRepository.findByUserIdOrderByUploadedAtDesc(user.getId());
        List<QuizAttemptEntity> attempts = quizAttemptRepository.findByUserIdOrderByCompletedAtDesc(user.getId());
        List<LearningActivityLogEntity> logs = activityLogRepository
                .findByUserIdAndActivityDateAfterOrderByActivityDateAsc(user.getId(), LocalDate.now().minusDays(7));

        double totalHours = Math.round((logs.stream().mapToInt(LearningActivityLogEntity::getFocusMinutes).sum() / 60.0) * 10.0) / 10.0;
        int avgScore = attempts.isEmpty() ? 0 : (int) Math.round(attempts.stream().mapToInt(QuizAttemptEntity::getScorePct).average().orElse(0));

        List<Map<String, Object>> weekly = logs.stream().map(log -> Map.<String, Object>of(
                "day", log.getActivityDate().getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                "dayTe", log.getActivityDate().getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                "hours", Math.round((log.getFocusMinutes() / 60.0) * 10.0) / 10.0,
                "accuracy", avgScore
        )).toList();

        List<Map<String, Object>> continueLearning = docs.stream().limit(2).map(d -> Map.<String, Object>of(
                "id", "cont-" + d.getId(),
                "documentId", d.getId(),
                "title", d.getTitle(),
                "chapter", d.getChapters().isEmpty() ? d.getSubject() : d.getChapters().get(0).getTitle(),
                "progress", d.getProgressPct(),
                "lastPage", Math.max(1, (int) Math.round(d.getPages() * (d.getProgressPct() / 100.0))),
                "totalPages", d.getPages(),
                "targetRoute", "/app/chat"
        )).toList();

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("totalDocuments", docs.size());
        dto.put("learningHours", totalHours);
        dto.put("quizAccuracy", avgScore);
        dto.put("learningStreakDays", computeStreak(logs));
        dto.put("weeklyProgress", weekly);
        dto.put("continueLearning", continueLearning);
        dto.put("recommendedTopics", List.of());
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/analytics/full")
    public ResponseEntity<Map<String, Object>> fullAnalytics(Authentication auth) {
        User user = getUser(auth.getName());
        List<QuizAttemptEntity> attempts = quizAttemptRepository.findByUserIdOrderByCompletedAtDesc(user.getId());
        List<LearningActivityLogEntity> logs = activityLogRepository
                .findByUserIdAndActivityDateAfterOrderByActivityDateAsc(user.getId(), LocalDate.now().minusDays(30));

        double focus30d = Math.round((logs.stream().mapToInt(LearningActivityLogEntity::getFocusMinutes).sum() / 60.0) * 10.0) / 10.0;
        int avgScore = attempts.isEmpty() ? 0 : (int) Math.round(attempts.stream().mapToInt(QuizAttemptEntity::getScorePct).average().orElse(0));

        List<Map<String, Object>> trend = new ArrayList<>();
        int idx = 1;
        for (QuizAttemptEntity a : attempts.stream().limit(8).toList()) {
            trend.add(Map.of("attempt", "Q" + idx++, "score", a.getScorePct()));
        }

        List<Integer> heatmap = new ArrayList<>();
        for (int i = 27; i >= 0; i--) {
            LocalDate day = LocalDate.now().minusDays(i);
            int mins = logs.stream().filter(l -> l.getActivityDate().equals(day)).mapToInt(LearningActivityLogEntity::getFocusMinutes).sum();
            heatmap.add(mins == 0 ? 0 : mins < 30 ? 1 : mins < 60 ? 2 : mins < 120 ? 3 : 4);
        }

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("totalFocusHours30d", focus30d);
        dto.put("avgQuizScore", avgScore);
        dto.put("longestStreak", computeStreak(logs));
        dto.put("topicsMastered", attempts.stream().filter(a -> a.getScorePct() >= 80).count());
        dto.put("quizScoreTrend", trend);
        dto.put("topicMastery", List.of());
        dto.put("subjectDistribution", List.of());
        dto.put("strongTopics", List.of());
        dto.put("weakTopics", List.of());
        dto.put("heatmap", heatmap);
        dto.put("weeklyProgress", List.of());
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/knowledge-map")
    public ResponseEntity<Map<String, Object>> knowledgeMap(Authentication auth) {
        User user = getUser(auth.getName());
        List<DocumentEntity> docs = documentRepository.findByUserIdOrderByUploadedAtDesc(user.getId());
        List<Map<String, Object>> nodes = new ArrayList<>();
        List<Map<String, Object>> edges = new ArrayList<>();

        int x = 180;
        int y = 200;
        Long prevId = null;
        for (DocumentEntity d : docs.stream().limit(8).toList()) {
            String nodeId = "doc-" + d.getId();
            nodes.add(Map.of(
                    "id", nodeId,
                    "label", d.getTitle(),
                    "subject", d.getSubject() == null ? "General" : d.getSubject(),
                    "type", "core",
                    "mastery", d.getProgressPct(),
                    "x", x,
                    "y", y,
                    "docTitle", d.getTitle(),
                    "description", d.getExcerpt() == null ? "Indexed study document." : d.getExcerpt()
            ));
            if (prevId != null) {
                edges.add(Map.of("from", "doc-" + prevId, "to", nodeId, "relation", "relates"));
            }
            prevId = d.getId();
            x = x > 560 ? 180 : x + 210;
            y = x == 180 ? y + 140 : y;
        }
        return ResponseEntity.ok(Map.of("nodes", nodes, "edges", edges));
    }

    @GetMapping("/notifications")
    public ResponseEntity<List<Map<String, Object>>> notifications(Authentication auth) {
        User user = getUser(auth.getName());
        List<DocumentEntity> docs = documentRepository.findByUserIdOrderByUploadedAtDesc(user.getId());
        List<Map<String, Object>> result = docs.stream()
                .filter(d -> d.getStatus() == DocumentEntity.Status.READY)
                .limit(3)
                .map(d -> Map.<String, Object>of(
                        "id", "notif-" + d.getId(),
                        "title", "Document indexed",
                        "titleTe", "పత్రం ఇండెక్స్ అయింది",
                        "detail", d.getTitle() + " is ready for AI Study Chat.",
                        "detailTe", d.getTitle() + " AI స్టడీ చాట్ కోసం సిద్ధంగా ఉంది.",
                        "time", "recent",
                        "unread", true
                ))
                .toList();
        return ResponseEntity.ok(result);
    }

    private int computeStreak(List<LearningActivityLogEntity> logs) {
        Set<LocalDate> activeDays = new HashSet<>();
        logs.stream().filter(l -> l.getFocusMinutes() > 0).forEach(l -> activeDays.add(l.getActivityDate()));
        int streak = 0;
        LocalDate cursor = LocalDate.now();
        while (activeDays.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
    }
}
