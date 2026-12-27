package com.intellilearn.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.intellilearn.entity.DocumentEntity;
import com.intellilearn.entity.QuizAttemptEntity;
import com.intellilearn.entity.QuizQuestionEntity;
import com.intellilearn.entity.User;
import com.intellilearn.repository.DocumentRepository;
import com.intellilearn.repository.QuizAttemptRepository;
import com.intellilearn.repository.QuizQuestionRepository;
import com.intellilearn.repository.UserRepository;
import com.intellilearn.service.GeminiKeyService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.*;

@RestController
@RequestMapping("/api/v1/quizzes")
public class QuizController {
    private final QuizQuestionRepository questionRepository;
    private final QuizAttemptRepository attemptRepository;
    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;
    private final RestClient aiServiceClient;
    private final GeminiKeyService geminiKeyService;

    public QuizController(
            QuizQuestionRepository questionRepository,
            QuizAttemptRepository attemptRepository,
            DocumentRepository documentRepository,
            UserRepository userRepository,
            ObjectMapper objectMapper,
            RestClient aiServiceRestClient,
            GeminiKeyService geminiKeyService
    ) {
        this.questionRepository = questionRepository;
        this.attemptRepository = attemptRepository;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.aiServiceClient = aiServiceRestClient;
        this.geminiKeyService = geminiKeyService;
    }

    @GetMapping("/questions")
    public ResponseEntity<List<Map<String, Object>>> listQuestions(
            Authentication auth,
            @RequestParam(defaultValue = "all") String documentId,
            @RequestParam(defaultValue = "all") String difficulty,
            @RequestParam(defaultValue = "all") String type
    ) {
        User user = getUser(auth.getName());
        List<Map<String, Object>> result = questionRepository.findAll().stream()
                .filter(q -> q.getDocument() == null
                        || user.getRole() == User.Role.ADMIN
                        || q.getDocument().getUser().getId().equals(user.getId()))
                .filter(q -> "all".equalsIgnoreCase(documentId)
                        || (q.getDocument() != null && String.valueOf(q.getDocument().getId()).equals(documentId)))
                .filter(q -> "all".equalsIgnoreCase(difficulty)
                        || q.getDifficulty().name().equalsIgnoreCase(difficulty))
                .filter(q -> "all".equalsIgnoreCase(type)
                        || q.getQuestionType().name().equalsIgnoreCase(type))
                .map(this::toQuestionDto)
                .toList();
        return ResponseEntity.ok(result);
    }

    @PostMapping("/generate")
    @SuppressWarnings("unchecked")
    public ResponseEntity<List<Map<String, Object>>> generate(
            Authentication auth,
            @RequestBody Map<String, Object> body
    ) {
        User user = getUser(auth.getName());
        Long documentId = Long.parseLong(String.valueOf(body.get("documentId")));
        int count = Integer.parseInt(String.valueOf(body.getOrDefault("count", 5)));
        String difficulty = String.valueOf(body.getOrDefault("difficulty", "mixed"));
        String language = String.valueOf(body.getOrDefault("language", "en"));

        DocumentEntity doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found."));
        if (user.getRole() != User.Role.ADMIN && !doc.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized to access this document.");
        }

        RestClient.RequestBodySpec req = aiServiceClient.post().uri("/generate/quiz");
        geminiKeyService.attachAiHeaders(req, user);
        Map<String, Object> aiRes = req
                .body(Map.of(
                        "documentId", String.valueOf(doc.getId()),
                        "docTitle", doc.getTitle(),
                        "count", Math.max(1, Math.min(15, count)),
                        "difficulty", difficulty,
                        "language", language
                ))
                .retrieve()
                .body(Map.class);
        if (aiRes != null && aiRes.get("errorCode") != null) {
            geminiKeyService.markKeyInvalidIfAuthError(user, String.valueOf(aiRes.get("errorCode")));
        }

        List<Map<String, Object>> savedDtos = new ArrayList<>();
        if (aiRes != null && aiRes.get("questions") instanceof List<?> rawQuestions) {
            for (Object item : rawQuestions) {
                if (!(item instanceof Map<?, ?> rawMap)) continue;
                Map<String, Object> qMap = (Map<String, Object>) rawMap;
                String questionText = String.valueOf(qMap.get("question") == null ? "" : qMap.get("question")).trim();
                String answer = String.valueOf(qMap.get("answer") == null ? "" : qMap.get("answer")).trim();
                if (questionText.isEmpty() || answer.isEmpty()) continue;

                QuizQuestionEntity entity = new QuizQuestionEntity();
                entity.setDocument(doc);
                entity.setQuestionText(questionText);
                entity.setCorrectAnswer(answer);
                entity.setExplanation(String.valueOf(qMap.get("explanation") == null ? "" : qMap.get("explanation")).trim());

                String qType = String.valueOf(qMap.get("type") == null ? "MCQ" : qMap.get("type")).toUpperCase();
                try {
                    entity.setQuestionType(QuizQuestionEntity.QuestionType.valueOf(qType));
                } catch (IllegalArgumentException ignored) {
                    entity.setQuestionType(QuizQuestionEntity.QuestionType.MCQ);
                }

                String diff = String.valueOf(qMap.get("difficulty") == null ? "MEDIUM" : qMap.get("difficulty")).toUpperCase();
                try {
                    entity.setDifficulty(QuizQuestionEntity.Difficulty.valueOf(diff));
                } catch (IllegalArgumentException ignored) {
                    entity.setDifficulty(QuizQuestionEntity.Difficulty.MEDIUM);
                }

                try {
                    entity.setPageNumber(Math.max(1, Integer.parseInt(String.valueOf(qMap.getOrDefault("page", 1)))));
                } catch (NumberFormatException ignored) {
                    entity.setPageNumber(1);
                }

                try {
                    entity.setOptionsJson(objectMapper.writeValueAsString(qMap.getOrDefault("options", List.of())));
                } catch (Exception ignored) {
                    entity.setOptionsJson("[]");
                }

                savedDtos.add(toQuestionDto(questionRepository.save(entity)));
            }
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(savedDtos);
    }

    @GetMapping("/attempts")
    public ResponseEntity<List<QuizAttemptEntity>> listAttempts(Authentication auth) {
        User user = getUser(auth.getName());
        return ResponseEntity.ok(attemptRepository.findByUserIdOrderByCompletedAtDesc(user.getId()));
    }

    @PostMapping("/attempts")
    public ResponseEntity<QuizAttemptEntity> recordAttempt(
            Authentication auth,
            @RequestBody Map<String, Object> body
    ) {
        User user = getUser(auth.getName());
        QuizAttemptEntity attempt = new QuizAttemptEntity();
        attempt.setUser(user);
        attempt.setTotalQuestions(Integer.parseInt(String.valueOf(body.getOrDefault("total", 0))));
        attempt.setCorrectAnswers(Integer.parseInt(String.valueOf(body.getOrDefault("correct", 0))));
        attempt.setScorePct(Integer.parseInt(String.valueOf(body.getOrDefault("scorePct", 0))));
        attempt.setTimeSpentSeconds(Integer.parseInt(String.valueOf(body.getOrDefault("timeSpentSeconds", 0))));
        return ResponseEntity.status(HttpStatus.CREATED).body(attemptRepository.save(attempt));
    }

    private Map<String, Object> toQuestionDto(QuizQuestionEntity q) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", q.getId());
        map.put("documentId", q.getDocument() != null ? q.getDocument().getId() : "");
        map.put("docTitle", q.getDocument() != null ? q.getDocument().getTitle() : "Study Notes");
        map.put("type", q.getQuestionType().name().toLowerCase());
        map.put("difficulty", q.getDifficulty().name().toLowerCase());
        map.put("page", q.getPageNumber() != null ? q.getPageNumber() : 1);
        map.put("question", q.getQuestionText());
        map.put("options", parseOptions(q.getOptionsJson()));
        map.put("answer", q.getCorrectAnswer());
        map.put("explanation", q.getExplanation() == null ? "" : q.getExplanation());
        return map;
    }

    private List<String> parseOptions(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
    }
}
