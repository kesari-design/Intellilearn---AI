package com.intellilearn.controller;

import com.intellilearn.entity.DocumentEntity;
import com.intellilearn.entity.FlashcardEntity;
import com.intellilearn.entity.User;
import com.intellilearn.repository.DocumentRepository;
import com.intellilearn.repository.FlashcardRepository;
import com.intellilearn.repository.UserRepository;
import com.intellilearn.service.GeminiKeyService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/flashcards")
public class FlashcardController {
    private final FlashcardRepository flashcardRepository;
    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final RestClient aiServiceClient;
    private final GeminiKeyService geminiKeyService;

    public FlashcardController(
            FlashcardRepository flashcardRepository,
            DocumentRepository documentRepository,
            UserRepository userRepository,
            RestClient aiServiceRestClient,
            GeminiKeyService geminiKeyService
    ) {
        this.flashcardRepository = flashcardRepository;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.aiServiceClient = aiServiceRestClient;
        this.geminiKeyService = geminiKeyService;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> list(Authentication auth) {
        User user = getUser(auth.getName());
        return ResponseEntity.ok(
                flashcardRepository.findByUserId(user.getId()).stream().map(this::toDto).toList()
        );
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
        String language = String.valueOf(body.getOrDefault("language", "en"));

        DocumentEntity doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found."));
        if (user.getRole() != User.Role.ADMIN && !doc.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized to access this document.");
        }

        RestClient.RequestBodySpec req = aiServiceClient.post().uri("/generate/flashcards");
        geminiKeyService.attachAiHeaders(req, user);
        Map<String, Object> aiRes = req
                .body(Map.of(
                        "documentId", String.valueOf(doc.getId()),
                        "docTitle", doc.getTitle(),
                        "count", Math.max(1, Math.min(15, count)),
                        "language", language
                ))
                .retrieve()
                .body(Map.class);
        if (aiRes != null && aiRes.get("errorCode") != null) {
            geminiKeyService.markKeyInvalidIfAuthError(user, String.valueOf(aiRes.get("errorCode")));
        }

        List<Map<String, Object>> savedDtos = new ArrayList<>();
        if (aiRes != null && aiRes.get("cards") instanceof List<?> rawCards) {
            for (Object item : rawCards) {
                if (!(item instanceof Map<?, ?> cardMap)) continue;
                String front = String.valueOf(cardMap.get("front") == null ? "" : cardMap.get("front")).trim();
                String back = String.valueOf(cardMap.get("back") == null ? "" : cardMap.get("back")).trim();
                if (front.isEmpty() || back.isEmpty()) continue;

                FlashcardEntity entity = new FlashcardEntity();
                entity.setUser(user);
                entity.setDocument(doc);
                entity.setFrontText(front);
                entity.setBackText(back);
                entity.setChapterLabel(String.valueOf(cardMap.get("chapter") == null ? "p. 1" : cardMap.get("chapter")));
                String diff = String.valueOf(cardMap.get("difficulty") == null ? "MEDIUM" : cardMap.get("difficulty")).toUpperCase();
                try {
                    entity.setDifficulty(FlashcardEntity.Difficulty.valueOf(diff));
                } catch (IllegalArgumentException ignored) {
                    entity.setDifficulty(FlashcardEntity.Difficulty.MEDIUM);
                }
                entity.setLearned(false);
                entity.setUpdatedAt(Instant.now());
                savedDtos.add(toDto(flashcardRepository.save(entity)));
            }
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(savedDtos);
    }

    @PatchMapping("/{cardId}")
    public ResponseEntity<Map<String, Object>> update(
            Authentication auth,
            @PathVariable Long cardId,
            @RequestBody Map<String, Object> patch
    ) {
        User user = getUser(auth.getName());
        FlashcardEntity card = flashcardRepository.findById(cardId)
                .orElseThrow(() -> new IllegalArgumentException("Flashcard not found."));
        if (!card.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized.");
        }
        if (patch.containsKey("learned")) {
            card.setLearned(Boolean.TRUE.equals(patch.get("learned")));
        }
        if (patch.containsKey("difficulty")) {
            card.setDifficulty(FlashcardEntity.Difficulty.valueOf(
                    String.valueOf(patch.get("difficulty")).toUpperCase()
            ));
        }
        card.setUpdatedAt(Instant.now());
        flashcardRepository.save(card);
        return ResponseEntity.ok(toDto(card));
    }

    @DeleteMapping("/{cardId}")
    public ResponseEntity<Void> delete(Authentication auth, @PathVariable Long cardId) {
        User user = getUser(auth.getName());
        FlashcardEntity card = flashcardRepository.findById(cardId)
                .orElseThrow(() -> new IllegalArgumentException("Flashcard not found."));
        if (!card.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized.");
        }
        flashcardRepository.delete(card);
        return ResponseEntity.noContent().build();
    }

    private Map<String, Object> toDto(FlashcardEntity c) {
        return Map.<String, Object>of(
                "id", c.getId(),
                "documentId", c.getDocument() != null ? c.getDocument().getId() : "",
                "docTitle", c.getDocument() != null ? c.getDocument().getTitle() : "Study Notes",
                "chapter", c.getChapterLabel() == null ? "" : c.getChapterLabel(),
                "difficulty", c.getDifficulty().name().toLowerCase(),
                "learned", c.isLearned(),
                "front", c.getFrontText(),
                "back", c.getBackText()
        );
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
    }
}
