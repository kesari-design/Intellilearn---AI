package com.intellilearn.controller;

import com.intellilearn.entity.User;
import com.intellilearn.repository.UserRepository;
import com.intellilearn.service.GeminiKeyService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/v1/users/me/ai-key", "/api/v1/users/me/gemini-key"})
public class GeminiKeyController {
    private final GeminiKeyService geminiKeyService;
    private final UserRepository userRepository;

    public GeminiKeyController(GeminiKeyService geminiKeyService, UserRepository userRepository) {
        this.geminiKeyService = geminiKeyService;
        this.userRepository = userRepository;
    }

    @GetMapping("/providers")
    public ResponseEntity<Map<String, List<Map<String, Object>>>> getProviders() {
        return ResponseEntity.ok(Map.of("providers", geminiKeyService.listProviders()));
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getStatus(
            Authentication auth,
            @RequestParam(defaultValue = "false") boolean revalidate
    ) {
        User user = getAuthenticatedUser(auth);
        return ResponseEntity.ok(geminiKeyService.getStatusForUser(user, revalidate));
    }

    @PostMapping("/validate")
    public ResponseEntity<Map<String, Object>> validate(
            Authentication auth,
            @RequestBody Map<String, String> body
    ) {
        User user = getAuthenticatedUser(auth);
        if (user.getRole() == User.Role.ADMIN) {
            throw new SecurityException("Admin accounts do not manage personal student AI API keys.");
        }
        GeminiKeyService.ValidationResult result = geminiKeyService.validateProviderKey(
                body.get("provider"),
                body.get("apiKey"),
                body.get("model"),
                body.get("baseUrl")
        );
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("valid", result.valid());
        response.put("code", result.code());
        response.put("detectedProvider", result.detectedProvider());
        response.put("message", result.message());
        return ResponseEntity.ok(response);
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> saveKey(
            Authentication auth,
            @RequestBody Map<String, String> body
    ) {
        User user = getAuthenticatedUser(auth);
        return ResponseEntity.ok(geminiKeyService.saveValidatedProviderConfig(
                user,
                body.get("provider"),
                body.get("apiKey"),
                body.get("model"),
                body.get("baseUrl")
        ));
    }

    @DeleteMapping
    public ResponseEntity<Map<String, Object>> removeKey(Authentication auth) {
        User user = getAuthenticatedUser(auth);
        return ResponseEntity.ok(geminiKeyService.removeKey(user));
    }

    private User getAuthenticatedUser(Authentication auth) {
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found."));
    }
}
