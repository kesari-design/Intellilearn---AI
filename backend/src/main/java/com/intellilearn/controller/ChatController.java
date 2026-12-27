package com.intellilearn.controller;

import com.intellilearn.entity.ChatMessageEntity;
import com.intellilearn.entity.ChatSessionEntity;
import com.intellilearn.entity.MessageCitationEntity;
import com.intellilearn.entity.User;
import com.intellilearn.repository.ChatSessionRepository;
import com.intellilearn.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1/chat/conversations")
public class ChatController {
    private final ChatSessionRepository sessionRepository;
    private final UserRepository userRepository;

    public ChatController(ChatSessionRepository sessionRepository, UserRepository userRepository) {
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listConversations(Authentication auth) {
        User user = getUser(auth.getName());
        List<Map<String, Object>> result = sessionRepository.findByUserIdOrderByUpdatedAtDesc(user.getId())
                .stream()
                .map(this::toSessionDto)
                .toList();
        return ResponseEntity.ok(result);
    }

    @PutMapping("/{conversationId}")
    @SuppressWarnings("unchecked")
    public ResponseEntity<Map<String, Object>> upsertConversation(
            Authentication auth,
            @PathVariable String conversationId,
            @RequestBody Map<String, Object> body
    ) {
        User user = getUser(auth.getName());
        ChatSessionEntity session = tryFindNumeric(conversationId)
                .filter(s -> s.getUser().getId().equals(user.getId()))
                .orElseGet(() -> {
                    ChatSessionEntity created = new ChatSessionEntity();
                    created.setUser(user);
                    return created;
                });

        session.setTitle(String.valueOf(body.getOrDefault("title", "New Study Session")));
        session.setLanguageCode(String.valueOf(body.getOrDefault("language", "en")));
        session.setUpdatedAt(Instant.now());

        if (body.get("messages") instanceof List<?> rawMessages) {
            session.getMessages().clear();
            for (Object item : rawMessages) {
                if (!(item instanceof Map<?, ?> msgMap)) continue;
                ChatMessageEntity msg = new ChatMessageEntity();
                msg.setSession(session);
                String roleStr = String.valueOf(msgMap.get("role")).toUpperCase();
                msg.setRole("USER".equals(roleStr) ? ChatMessageEntity.Role.USER : ChatMessageEntity.Role.ASSISTANT);
                msg.setContent(String.valueOf(msgMap.get("content") == null ? "" : msgMap.get("content")));
                msg.setLanguageCode(msgMap.get("language") != null ? String.valueOf(msgMap.get("language")) : session.getLanguageCode());

                if (msgMap.get("citations") instanceof List<?> rawCitations) {
                    for (Object citItem : rawCitations) {
                        if (!(citItem instanceof Map<?, ?> cMap)) continue;
                        MessageCitationEntity cit = new MessageCitationEntity();
                        cit.setMessage(msg);
                        cit.setDocTitle(String.valueOf(cMap.get("docTitle") == null ? "Document" : cMap.get("docTitle")));
                        cit.setPageNumber(parseIntSafe(cMap.get("page"), 1));
                        cit.setChapterLabel(cMap.get("chapter") != null ? String.valueOf(cMap.get("chapter")) : null);
                        cit.setExcerpt(String.valueOf(cMap.get("excerpt") == null ? "" : cMap.get("excerpt")));
                        msg.getCitations().add(cit);
                    }
                }
                session.getMessages().add(msg);
            }
        }

        return ResponseEntity.ok(toSessionDto(sessionRepository.save(session)));
    }

    @DeleteMapping("/{conversationId}")
    public ResponseEntity<Void> deleteConversation(
            Authentication auth,
            @PathVariable Long conversationId
    ) {
        User user = getUser(auth.getName());
        ChatSessionEntity session = sessionRepository.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Conversation not found."));
        if (!session.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized.");
        }
        sessionRepository.delete(session);
        return ResponseEntity.noContent().build();
    }

    private Optional<ChatSessionEntity> tryFindNumeric(String rawId) {
        try {
            return sessionRepository.findById(Long.parseLong(rawId));
        } catch (NumberFormatException ignored) {
            return Optional.empty();
        }
    }

    private int parseIntSafe(Object value, int fallback) {
        try {
            return value == null ? fallback : Integer.parseInt(String.valueOf(value));
        } catch (NumberFormatException ignored) {
            return fallback;
        }
    }

    private Map<String, Object> toSessionDto(ChatSessionEntity s) {
        List<Map<String, Object>> messages = s.getMessages().stream().map(m -> {
            List<Map<String, Object>> citations = m.getCitations().stream().map(c -> Map.<String, Object>of(
                    "id", c.getId(),
                    "docId", c.getDocumentId() != null ? c.getDocumentId() : "",
                    "docTitle", c.getDocTitle(),
                    "page", c.getPageNumber(),
                    "chapter", c.getChapterLabel() == null ? "" : c.getChapterLabel(),
                    "excerpt", c.getExcerpt()
            )).toList();
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", m.getId());
            map.put("role", m.getRole().name().toLowerCase());
            map.put("content", m.getContent());
            map.put("language", m.getLanguageCode());
            map.put("timestamp", m.getCreatedAt().toString());
            map.put("citations", citations);
            return map;
        }).toList();

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", String.valueOf(s.getId()));
        dto.put("title", s.getTitle());
        dto.put("language", s.getLanguageCode());
        dto.put("updatedAt", s.getUpdatedAt().toString());
        dto.put("messages", messages);
        return dto;
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
    }
}
