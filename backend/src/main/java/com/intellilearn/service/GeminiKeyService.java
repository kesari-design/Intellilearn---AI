package com.intellilearn.service;

import com.intellilearn.entity.User;
import com.intellilearn.exception.GeminiKeyException;
import com.intellilearn.repository.UserRepository;
import com.intellilearn.security.GeminiKeyCryptoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.time.Instant;
import java.util.*;

@Service
public class GeminiKeyService {
    private static final Logger log = LoggerFactory.getLogger(GeminiKeyService.class);

    public static final String HEADER_NAME = "X-Gemini-Api-Key";
    public static final String HEADER_PROVIDER = "X-AI-Provider";
    public static final String HEADER_API_KEY = "X-AI-Api-Key";
    public static final String HEADER_MODEL = "X-AI-Model";
    public static final String HEADER_BASE_URL = "X-AI-Base-Url";

    public static final Set<String> SUPPORTED_PROVIDERS = Set.of(
            "GEMINI", "OPENAI", "GROQ", "ANTHROPIC", "CUSTOM"
    );

    private static final Set<String> BLOCKED_HOSTNAMES = Set.of(
            "localhost", "localhost.localdomain", "metadata.google.internal", "metadata"
    );

    private final UserRepository userRepository;
    private final GeminiKeyCryptoService cryptoService;
    private final RestClient aiServiceClient;

    public GeminiKeyService(
            UserRepository userRepository,
            GeminiKeyCryptoService cryptoService,
            RestClient aiServiceRestClient
    ) {
        this.userRepository = userRepository;
        this.cryptoService = cryptoService;
        this.aiServiceClient = aiServiceRestClient;
    }

    public record ValidationResult(boolean valid, String code, String detectedProvider, String message) {}

    public record AiConfig(String provider, String apiKey, String model, String baseUrl) {}

    public String resolveProvider(User user) {
        if (user == null || user.getAiProvider() == null || user.getAiProvider().isBlank()) {
            return "GEMINI";
        }
        String normalized = user.getAiProvider().trim().toUpperCase();
        return SUPPORTED_PROVIDERS.contains(normalized) ? normalized : "GEMINI";
    }

    public String normalizeProvider(String rawProvider, String rawKey) {
        String p = rawProvider == null ? "" : rawProvider.trim().toUpperCase();
        if (SUPPORTED_PROVIDERS.contains(p)) {
            return p;
        }
        String detected = detectProviderFromKey(rawKey);
        return detected != null ? detected : "GEMINI";
    }

    public String detectProviderFromKey(String rawKey) {
        String key = sanitize(rawKey);
        if (key.isEmpty()) return null;
        if (key.startsWith("AIza")) return "GEMINI";
        if (key.startsWith("sk-ant-")) return "ANTHROPIC";
        if (key.startsWith("gsk_")) return "GROQ";
        if (key.startsWith("sk-or-")) return "CUSTOM";
        if (key.startsWith("sk-")) return "OPENAI";
        return null;
    }

    public String validateSafeBaseUrl(String rawUrl) {
        String cleaned = sanitize(rawUrl).replaceAll("/+$", "");
        if (cleaned.isEmpty()) {
            throw new IllegalArgumentException("Base URL is required for Custom OpenAI-Compatible APIs.");
        }
        if (cleaned.length() > 512 || cleaned.chars().anyMatch(Character::isWhitespace)) {
            throw new IllegalArgumentException("Invalid Base URL format.");
        }
        URI uri;
        try {
            uri = URI.create(cleaned);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid Base URL syntax.");
        }
        if (!"https".equalsIgnoreCase(uri.getScheme())) {
            throw new IllegalArgumentException("Custom Base URL must use HTTPS (https://).");
        }
        if (uri.getRawUserInfo() != null && !uri.getRawUserInfo().isEmpty()) {
            throw new IllegalArgumentException("Custom Base URL must not contain embedded credentials.");
        }
        if (uri.getRawQuery() != null || uri.getRawFragment() != null) {
            throw new IllegalArgumentException("Custom Base URL must not include query parameters or fragments.");
        }
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("Custom Base URL must include a valid domain name.");
        }
        String lowerHost = host.toLowerCase();
        if (BLOCKED_HOSTNAMES.contains(lowerHost)
                || lowerHost.endsWith(".local")
                || lowerHost.endsWith(".internal")) {
            throw new IllegalArgumentException("Internal or local hostnames are not permitted.");
        }

        try {
            InetAddress[] addresses = InetAddress.getAllByName(host);
            if (addresses.length == 0) {
                throw new IllegalArgumentException("Could not resolve the custom Base URL hostname.");
            }
            for (InetAddress addr : addresses) {
                if (isForbiddenAddress(addr)) {
                    throw new IllegalArgumentException("Custom Base URL must resolve to a public internet address.");
                }
            }
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalArgumentException("Could not resolve the custom Base URL hostname.");
        }

        return cleaned;
    }

    private boolean isForbiddenAddress(InetAddress addr) {
        if (addr.isAnyLocalAddress()
                || addr.isLoopbackAddress()
                || addr.isLinkLocalAddress()
                || addr.isSiteLocalAddress()
                || addr.isMulticastAddress()) {
            return true;
        }
        byte[] bytes = addr.getAddress();
        if (addr instanceof Inet4Address && bytes.length == 4) {
            int b0 = bytes[0] & 0xFF;
            int b1 = bytes[1] & 0xFF;
            // 0.0.0.0/8, 100.64.0.0/10 (CGNAT), 169.254.0.0/16, 198.18.0.0/15, >=224.0.0.0
            if (b0 == 0) return true;
            if (b0 == 100 && b1 >= 64 && b1 <= 127) return true;
            if (b0 == 169 && b1 == 254) return true;
            if (b0 == 198 && (b1 == 18 || b1 == 19)) return true;
            if (b0 >= 224) return true;
        }
        if (addr instanceof Inet6Address && bytes.length == 16) {
            int b0 = bytes[0] & 0xFF;
            // Unique local fc00::/7
            if ((b0 & 0xFE) == 0xFC) return true;
        }
        return false;
    }

    public ValidationResult validateRawKey(String rawKey) {
        return validateProviderKey("GEMINI", rawKey, "", "");
    }

    public ValidationResult validateProviderKey(
            String rawProvider,
            String rawKey,
            String rawModel,
            String rawBaseUrl
    ) {
        String cleanKey = sanitize(rawKey);
        String provider = normalizeProvider(rawProvider, cleanKey);
        String model = sanitize(rawModel);
        String baseUrl = sanitize(rawBaseUrl);
        String detected = detectProviderFromKey(cleanKey);

        if (cleanKey.length() < 10 || cleanKey.chars().anyMatch(Character::isWhitespace)) {
            return new ValidationResult(
                    false,
                    "invalid",
                    detected,
                    "API key format looks invalid. Paste the full key with no spaces."
            );
        }

        if ("CUSTOM".equals(provider)) {
            if (model.isEmpty()) {
                return new ValidationResult(
                        false,
                        "invalid",
                        detected,
                        "Model name is required for Custom OpenAI-Compatible APIs."
                );
            }
            try {
                baseUrl = validateSafeBaseUrl(baseUrl);
            } catch (IllegalArgumentException ex) {
                return new ValidationResult(false, "invalid", detected, ex.getMessage());
            }
        } else {
            baseUrl = "";
        }

        try {
            RestClient.RequestBodySpec req = aiServiceClient.post()
                    .uri("/keys/validate")
                    .header(HEADER_PROVIDER, provider)
                    .header(HEADER_API_KEY, cleanKey);
            if (!model.isEmpty()) req.header(HEADER_MODEL, model);
            if (!baseUrl.isEmpty()) req.header(HEADER_BASE_URL, baseUrl);
            if ("GEMINI".equals(provider)) req.header(HEADER_NAME, cleanKey);

            @SuppressWarnings("unchecked")
            Map<String, Object> response = req.body(Map.of(
                    "provider", provider,
                    "model", model,
                    "baseUrl", baseUrl
            )).retrieve().body(Map.class);

            if (response == null) {
                return new ValidationResult(false, "unreachable", detected,
                        "Could not validate the key right now. Please try again.");
            }
            boolean valid = Boolean.TRUE.equals(response.get("valid"));
            String code = String.valueOf(response.getOrDefault("code", valid ? "ok" : "invalid"));
            String respDetected = response.get("detectedProvider") != null
                    ? String.valueOf(response.get("detectedProvider"))
                    : detected;
            String message = String.valueOf(response.getOrDefault(
                    "message",
                    valid ? "API key is valid and ready." : "The API key was rejected by the selected provider."
            ));
            return new ValidationResult(valid, code, respDetected, message);
        } catch (Exception ex) {
            log.warn("AI API key validation call failed for provider={}: {}", provider, ex.getClass().getSimpleName());
            return new ValidationResult(
                    false,
                    "unreachable",
                    detected,
                    "Could not reach the AI validation service right now. Make sure FastAPI is running and try again."
            );
        }
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> listProviders() {
        try {
            Map<String, Object> res = aiServiceClient.get()
                    .uri("/keys/providers")
                    .retrieve()
                    .body(Map.class);
            if (res != null && res.get("providers") instanceof List<?> list) {
                return (List<Map<String, Object>>) list;
            }
        } catch (Exception ex) {
            log.warn("Could not fetch providers from FastAPI: {}", ex.getClass().getSimpleName());
        }
        return List.of(
                Map.of("id", "GEMINI", "label", "Google Gemini", "defaultModel", "gemini-3.1-flash-lite", "requiresBaseUrl", false, "docsUrl", "https://aistudio.google.com/app/apikey", "keyPrefixHint", "AIza"),
                Map.of("id", "OPENAI", "label", "OpenAI", "defaultModel", "gpt-4o-mini", "requiresBaseUrl", false, "docsUrl", "https://platform.openai.com/api-keys", "keyPrefixHint", "sk-"),
                Map.of("id", "GROQ", "label", "Groq", "defaultModel", "llama-3.3-70b-versatile", "requiresBaseUrl", false, "docsUrl", "https://console.groq.com/keys", "keyPrefixHint", "gsk_"),
                Map.of("id", "ANTHROPIC", "label", "Anthropic Claude", "defaultModel", "claude-3-5-sonnet-latest", "requiresBaseUrl", false, "docsUrl", "https://console.anthropic.com/settings/keys", "keyPrefixHint", "sk-ant-"),
                Map.of("id", "CUSTOM", "label", "Custom OpenAI-Compatible API", "defaultModel", "", "requiresBaseUrl", true, "docsUrl", "", "keyPrefixHint", "")
        );
    }

    public Map<String, Object> getStatusForUser(User user, boolean revalidateRemote) {
        if (user.getRole() == User.Role.ADMIN) {
            Map<String, Object> adminMap = new LinkedHashMap<>();
            adminMap.put("connected", true);
            adminMap.put("valid", true);
            adminMap.put("status", "admin_exempt");
            adminMap.put("provider", "GEMINI");
            adminMap.put("model", null);
            adminMap.put("baseUrl", null);
            adminMap.put("maskedKey", null);
            adminMap.put("updatedAt", null);
            adminMap.put("message", "Admin accounts do not require a personal AI API key.");
            return adminMap;
        }

        String provider = resolveProvider(user);
        boolean hasCipher = user.getGeminiApiKeyEncrypted() != null && !user.getGeminiApiKeyEncrypted().isBlank();
        if (!hasCipher) {
            return buildStatusMap(false, false, "not_connected", provider, user.getAiModel(), user.getAiBaseUrl(),
                    null, null, "No AI API key connected yet.");
        }

        if (revalidateRemote) {
            try {
                String plaintext = cryptoService.decrypt(user.getGeminiApiKeyEncrypted());
                ValidationResult check = validateProviderKey(
                        provider,
                        plaintext,
                        user.getAiModel(),
                        user.getAiBaseUrl()
                );
                user.setGeminiKeyLastCheckedAt(Instant.now());
                if ("invalid".equals(check.code())) {
                    user.setGeminiKeyValid(false);
                    userRepository.save(user);
                    return buildStatusMap(
                            false,
                            false,
                            "invalid",
                            provider,
                            user.getAiModel(),
                            user.getAiBaseUrl(),
                            cryptoService.formatMasked(user.getGeminiKeyLast4()),
                            user.getGeminiKeyUpdatedAt(),
                            "Your saved API key appears invalid or revoked. Please connect a valid key."
                    );
                }
                if (check.valid()) {
                    user.setGeminiKeyValid(true);
                    userRepository.save(user);
                }
                // On "unreachable", preserve last known valid state so brief outages never lock out students.
            } catch (IllegalStateException ex) {
                log.warn("Stored AI API key could not be decrypted for user id={}", user.getId());
                user.setGeminiKeyValid(false);
                userRepository.save(user);
                return buildStatusMap(
                        false,
                        false,
                        "invalid",
                        provider,
                        user.getAiModel(),
                        user.getAiBaseUrl(),
                        null,
                        user.getGeminiKeyUpdatedAt(),
                        "Your saved API key needs to be reconnected."
                );
            }
        }

        boolean valid = user.isGeminiKeyValid();
        return buildStatusMap(
                valid,
                valid,
                valid ? "connected" : "invalid",
                provider,
                user.getAiModel(),
                user.getAiBaseUrl(),
                cryptoService.formatMasked(user.getGeminiKeyLast4()),
                user.getGeminiKeyUpdatedAt(),
                valid
                        ? "AI API key is connected."
                        : "Your saved API key is invalid or revoked. Please update it."
        );
    }

    public Map<String, Object> saveValidatedKey(User user, String rawKey) {
        return saveValidatedProviderConfig(user, "GEMINI", rawKey, "", "");
    }

    public Map<String, Object> saveValidatedProviderConfig(
            User user,
            String rawProvider,
            String rawKey,
            String rawModel,
            String rawBaseUrl
    ) {
        ensureStudent(user);
        String cleanKey = sanitize(rawKey);
        String provider = normalizeProvider(rawProvider, cleanKey);
        String model = sanitize(rawModel);
        String baseUrl = "CUSTOM".equals(provider) ? validateSafeBaseUrl(rawBaseUrl) : "";

        ValidationResult validation = validateProviderKey(provider, cleanKey, model, baseUrl);
        if (!validation.valid()) {
            throw new IllegalArgumentException(validation.message());
        }

        user.setAiProvider(provider);
        user.setAiModel(model.isEmpty() ? null : model);
        user.setAiBaseUrl(baseUrl.isEmpty() ? null : baseUrl);
        user.setGeminiApiKeyEncrypted(cryptoService.encrypt(cleanKey));
        user.setGeminiKeyLast4(cryptoService.extractLast4(cleanKey));
        user.setGeminiKeyValid(true);
        Instant now = Instant.now();
        user.setGeminiKeyUpdatedAt(now);
        user.setGeminiKeyLastCheckedAt(now);
        userRepository.save(user);

        log.info("Updated encrypted AI API key for user id={} provider={}", user.getId(), provider);
        return buildStatusMap(
                true,
                true,
                "connected",
                provider,
                user.getAiModel(),
                user.getAiBaseUrl(),
                cryptoService.formatMasked(user.getGeminiKeyLast4()),
                now,
                "API key validated and saved securely."
        );
    }

    public Map<String, Object> removeKey(User user) {
        ensureStudent(user);
        user.setGeminiApiKeyEncrypted(null);
        user.setGeminiKeyLast4(null);
        user.setGeminiKeyValid(false);
        user.setGeminiKeyUpdatedAt(null);
        user.setGeminiKeyLastCheckedAt(null);
        user.setAiModel(null);
        user.setAiBaseUrl(null);
        user.setAiProvider("GEMINI");
        userRepository.save(user);

        log.info("Removed AI API key for user id={}", user.getId());
        return buildStatusMap(
                false,
                false,
                "not_connected",
                "GEMINI",
                null,
                null,
                null,
                null,
                "API key removed. Connect a provider key to continue using AI features."
        );
    }

    public AiConfig requireAiConfigForUser(User user) {
        if (user.getRole() == User.Role.ADMIN) {
            return null;
        }
        String encrypted = user.getGeminiApiKeyEncrypted();
        if (encrypted == null || encrypted.isBlank()) {
            throw new GeminiKeyException(
                    "AI_KEY_REQUIRED",
                    "Please connect your AI provider API key to use AI features.",
                    HttpStatus.FORBIDDEN
            );
        }
        if (!user.isGeminiKeyValid()) {
            throw new GeminiKeyException(
                    "AI_KEY_INVALID",
                    "Your saved AI API key is invalid or revoked. Please update it.",
                    HttpStatus.FORBIDDEN
            );
        }
        String provider = resolveProvider(user);
        String baseUrl = user.getAiBaseUrl() == null ? "" : user.getAiBaseUrl().trim();
        if ("CUSTOM".equals(provider) && !baseUrl.isEmpty()) {
            try {
                baseUrl = validateSafeBaseUrl(baseUrl);
            } catch (IllegalArgumentException ex) {
                throw new GeminiKeyException("AI_KEY_INVALID", ex.getMessage(), HttpStatus.FORBIDDEN);
            }
        }
        try {
            String apiKey = cryptoService.decrypt(encrypted);
            return new AiConfig(
                    provider,
                    apiKey,
                    user.getAiModel() == null ? "" : user.getAiModel().trim(),
                    baseUrl
            );
        } catch (IllegalStateException ex) {
            user.setGeminiKeyValid(false);
            userRepository.save(user);
            throw new GeminiKeyException(
                    "AI_KEY_INVALID",
                    "Your saved AI API key could not be loaded. Please reconnect it.",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    public String requireDecryptedKeyForAi(User user) {
        AiConfig cfg = requireAiConfigForUser(user);
        return cfg == null ? null : cfg.apiKey();
    }

    public void attachAiHeaders(RestClient.RequestHeadersSpec<?> req, User user) {
        AiConfig cfg = requireAiConfigForUser(user);
        if (cfg == null) return;
        req.header(HEADER_PROVIDER, cfg.provider());
        req.header(HEADER_API_KEY, cfg.apiKey());
        if (cfg.model() != null && !cfg.model().isBlank()) {
            req.header(HEADER_MODEL, cfg.model());
        }
        if (cfg.baseUrl() != null && !cfg.baseUrl().isBlank()) {
            req.header(HEADER_BASE_URL, cfg.baseUrl());
        }
        if ("GEMINI".equals(cfg.provider())) {
            req.header(HEADER_NAME, cfg.apiKey());
        }
    }

    public String getOptionalDecryptedKey(User user) {
        if (user.getRole() == User.Role.ADMIN) {
            return null;
        }
        String encrypted = user.getGeminiApiKeyEncrypted();
        if (encrypted == null || encrypted.isBlank() || !user.isGeminiKeyValid()) {
            return null;
        }
        try {
            return cryptoService.decrypt(encrypted);
        } catch (IllegalStateException ignored) {
            return null;
        }
    }

    public void markKeyInvalidIfAuthError(User user, String responseBody) {
        if (user == null || user.getRole() == User.Role.ADMIN || responseBody == null) return;
        String lower = responseBody.toLowerCase();
        if (lower.contains("api_key_invalid")
                || lower.contains("api key not valid")
                || lower.contains("gemini_key_invalid")
                || lower.contains("ai_key_invalid")
                || lower.contains("invalid_api_key")
                || lower.contains("invalid api key")
                || lower.contains("authentication_error")) {
            user.setGeminiKeyValid(false);
            user.setGeminiKeyLastCheckedAt(Instant.now());
            userRepository.save(user);
            log.warn("Marked AI API key invalid after upstream rejection for user id={} provider={}",
                    user.getId(), resolveProvider(user));
            throw new GeminiKeyException(
                    "AI_KEY_INVALID",
                    "Your saved AI API key was rejected or revoked. Please connect a valid key.",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    public String formatMasked(User user) {
        return user.isGeminiKeyValid() && user.getGeminiKeyLast4() != null
                ? cryptoService.formatMasked(user.getGeminiKeyLast4())
                : null;
    }

    public boolean isConnected(User user) {
        if (user.getRole() == User.Role.ADMIN) return true;
        return user.getGeminiApiKeyEncrypted() != null
                && !user.getGeminiApiKeyEncrypted().isBlank()
                && user.isGeminiKeyValid();
    }

    private void ensureStudent(User user) {
        if (user.getRole() == User.Role.ADMIN) {
            throw new SecurityException("Admin accounts do not manage personal student AI API keys.");
        }
    }

    private String sanitize(String value) {
        return value == null ? "" : value.trim();
    }

    private Map<String, Object> buildStatusMap(
            boolean connected,
            boolean valid,
            String status,
            String provider,
            String model,
            String baseUrl,
            String maskedKey,
            Instant updatedAt,
            String message
    ) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("connected", connected);
        map.put("valid", valid);
        map.put("status", status);
        map.put("provider", provider);
        map.put("model", model);
        map.put("baseUrl", baseUrl);
        map.put("maskedKey", maskedKey);
        map.put("updatedAt", updatedAt != null ? updatedAt.toString() : null);
        map.put("message", message);
        return map;
    }
}
