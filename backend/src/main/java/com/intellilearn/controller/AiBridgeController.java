package com.intellilearn.controller;

import com.intellilearn.dto.LearningDtos.ChatQueryRequest;
import com.intellilearn.dto.LearningDtos.ChatQueryResponse;
import com.intellilearn.dto.LearningDtos.HealthResponse;
import com.intellilearn.entity.DocumentEntity;
import com.intellilearn.entity.GeneratedSummaryEntity;
import com.intellilearn.entity.User;
import com.intellilearn.repository.DocumentRepository;
import com.intellilearn.repository.GeneratedSummaryRepository;
import com.intellilearn.repository.UserRepository;
import com.intellilearn.service.GeminiKeyService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/v1")
public class AiBridgeController {
    private final RestClient aiServiceClient;
    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final GeneratedSummaryRepository summaryRepository;
    private final GeminiKeyService geminiKeyService;

    public AiBridgeController(
            RestClient aiServiceRestClient,
            DocumentRepository documentRepository,
            UserRepository userRepository,
            GeneratedSummaryRepository summaryRepository,
            GeminiKeyService geminiKeyService
    ) {
        this.aiServiceClient = aiServiceRestClient;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.summaryRepository = summaryRepository;
        this.geminiKeyService = geminiKeyService;
    }

    @GetMapping("/health")
    public ResponseEntity<HealthResponse> health() {
        return ResponseEntity.ok(new HealthResponse(
                "ok",
                "intellilearn-backend",
                Map.of("java", System.getProperty("java.version"))
        ));
    }

    @PostMapping("/chat/query")
    public ResponseEntity<ChatQueryResponse> queryRag(Authentication auth, @RequestBody ChatQueryRequest request) {
        User user = getUser(auth.getName());
        if (request.documentIds() != null) {
            for (Long docId : request.documentIds()) {
                verifyOwnership(user, docId);
            }
        }
        RestClient.RequestBodySpec req = aiServiceClient.post().uri("/chat/query");
        geminiKeyService.attachAiHeaders(req, user);
        ChatQueryResponse response = req.body(request).retrieve().body(ChatQueryResponse.class);
        if (response != null) {
            geminiKeyService.markKeyInvalidIfAuthError(user, response.content());
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/summaries/{documentId}")
    public ResponseEntity<String> getSummary(
            Authentication auth,
            @PathVariable String documentId,
            @RequestParam(defaultValue = "en") String lang,
            @RequestParam(defaultValue = "short") String mode
    ) {
        User user = getUser(auth.getName());
        DocumentEntity doc = verifyOwnershipAndLoad(user, documentId);
        String cleanLang = lang == null || lang.isBlank() ? "en" : lang.trim().toLowerCase();
        String cleanMode = mode == null || mode.isBlank() ? "short" : mode.trim().toLowerCase();

        // Fast path: return cached summary from MySQL without calling the LLM again
        Optional<GeneratedSummaryEntity> cached = summaryRepository
                .findByDocumentIdAndLanguageCodeAndMode(doc.getId(), cleanLang, cleanMode);
        if (cached.isPresent() && cached.get().getResponseJson() != null && !cached.get().getResponseJson().isBlank()) {
            return ResponseEntity.ok(cached.get().getResponseJson());
        }

        RestClient.RequestHeadersSpec<?> req = aiServiceClient.get()
                .uri("/summaries/{documentId}?lang={lang}&mode={mode}", documentId, cleanLang, cleanMode);
        geminiKeyService.attachAiHeaders(req, user);
        String body = req.retrieve().body(String.class);
        geminiKeyService.markKeyInvalidIfAuthError(user, body);
        persistSummaryIfValid(user, doc, cleanLang, cleanMode, body);
        return ResponseEntity.ok(body);
    }

    @PostMapping("/summaries/{documentId}/regenerate")
    public ResponseEntity<String> regenerateSummary(
            Authentication auth,
            @PathVariable String documentId,
            @RequestParam(defaultValue = "en") String lang,
            @RequestParam(defaultValue = "short") String mode
    ) {
        User user = getUser(auth.getName());
        DocumentEntity doc = verifyOwnershipAndLoad(user, documentId);
        String cleanLang = lang == null || lang.isBlank() ? "en" : lang.trim().toLowerCase();
        String cleanMode = mode == null || mode.isBlank() ? "short" : mode.trim().toLowerCase();

        RestClient.RequestBodySpec req = aiServiceClient.post()
                .uri("/summaries/{documentId}/regenerate?lang={lang}&mode={mode}", documentId, cleanLang, cleanMode);
        geminiKeyService.attachAiHeaders(req, user);
        String body = req.retrieve().body(String.class);
        geminiKeyService.markKeyInvalidIfAuthError(user, body);
        persistSummaryIfValid(user, doc, cleanLang, cleanMode, body);
        return ResponseEntity.ok(body);
    }

    private void persistSummaryIfValid(User user, DocumentEntity doc, String lang, String mode, String body) {
        if (body == null || body.isBlank()) return;
        // Skip caching error/insufficient-context responses
        String lower = body.toLowerCase();
        if (lower.contains("\"sufficientcontext\":false")
                || lower.contains("\"sufficientcontext\": false")
                || lower.contains("could not complete this request")
                || lower.contains("ai_key_invalid")
                || lower.contains("gemini_key_invalid")) {
            return;
        }
        GeneratedSummaryEntity entity = summaryRepository
                .findByDocumentIdAndLanguageCodeAndMode(doc.getId(), lang, mode)
                .orElseGet(GeneratedSummaryEntity::new);
        entity.setUser(doc.getUser() != null ? doc.getUser() : user);
        entity.setDocument(doc);
        entity.setLanguageCode(lang);
        entity.setMode(mode);
        entity.setResponseJson(body);
        entity.setUpdatedAt(Instant.now());
        summaryRepository.save(entity);
    }

    private DocumentEntity verifyOwnershipAndLoad(User user, String rawDocId) {
        if (rawDocId == null) throw new IllegalArgumentException("documentId is required.");
        long docId;
        try {
            docId = Long.parseLong(rawDocId);
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Invalid documentId.");
        }
        DocumentEntity doc = documentRepository.findById(docId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found: " + docId));
        if (user.getRole() != User.Role.ADMIN && !doc.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized to access document " + docId);
        }
        return doc;
    }

    @PostMapping("/generate/notes")
    public ResponseEntity<String> generateRevisionNotes(Authentication auth, @RequestBody Map<String, Object> request) {
        User user = getUser(auth.getName());
        verifyOwnershipRaw(user, request.get("documentId"));
        return forwardPostWithKey(user, "/generate/notes", request);
    }

    @PostMapping("/generate/interview-questions")
    public ResponseEntity<String> generateInterviewQuestions(Authentication auth, @RequestBody Map<String, Object> request) {
        User user = getUser(auth.getName());
        verifyOwnershipRaw(user, request.get("documentId"));
        return forwardPostWithKey(user, "/generate/interview-questions", request);
    }

    @PostMapping("/generate/flashcards")
    public ResponseEntity<String> generateFlashcards(Authentication auth, @RequestBody Map<String, Object> request) {
        User user = getUser(auth.getName());
        verifyOwnershipRaw(user, request.get("documentId"));
        return forwardPostWithKey(user, "/generate/flashcards", request);
    }

    @PostMapping("/generate/quiz")
    public ResponseEntity<String> generateQuiz(Authentication auth, @RequestBody Map<String, Object> request) {
        User user = getUser(auth.getName());
        verifyOwnershipRaw(user, request.get("documentId"));
        return forwardPostWithKey(user, "/generate/quiz", request);
    }

    private ResponseEntity<String> forwardPostWithKey(User user, String uri, Map<String, Object> request) {
        RestClient.RequestBodySpec req = aiServiceClient.post().uri(uri);
        geminiKeyService.attachAiHeaders(req, user);
        String body = req.body(request).retrieve().body(String.class);
        geminiKeyService.markKeyInvalidIfAuthError(user, body);
        return ResponseEntity.ok(body);
    }

    private void verifyOwnership(User user, Long docId) {
        if (user.getRole() == User.Role.ADMIN) return;
        DocumentEntity doc = documentRepository.findById(docId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found: " + docId));
        if (!doc.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized to access document " + docId);
        }
    }

    private void verifyOwnershipRaw(User user, Object rawDocId) {
        if (rawDocId == null) throw new IllegalArgumentException("documentId is required.");
        try {
            verifyOwnership(user, Long.parseLong(String.valueOf(rawDocId)));
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Invalid documentId.");
        }
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
    }
}
