package com.intellilearn.service;

import com.intellilearn.dto.AuthDtos.*;
import com.intellilearn.entity.User;
import com.intellilearn.repository.UserRepository;
import com.intellilearn.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.concurrent.atomic.AtomicLong;

@Service
public class AuthService {
    private static final long AI_WARMUP_COOLDOWN_MS = 60_000L;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final GeminiKeyService geminiKeyService;
    private final RestClient aiServiceClient;
    private final AtomicLong lastAiWarmupMs = new AtomicLong(0L);

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            GeminiKeyService geminiKeyService,
            RestClient aiServiceClient
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.geminiKeyService = geminiKeyService;
        this.aiServiceClient = aiServiceClient;
    }

    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(User.Role.STUDENT);
        user.setPreferredLang("en");
        User saved = userRepository.save(user);

        triggerAiServiceWarmup();
        String token = jwtService.generateToken(saved.getId(), saved.getEmail(), saved.getRole().name());
        return new AuthResponse(token, toUserDto(saved));
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, req.password()));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));
        // Never block login on remote FastAPI + external LLM calls (adds 10-120s on free-tier sleep).
        // Use persisted validity state here; revoked keys are caught immediately on the next AI call.
        triggerAiServiceWarmup();
        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return new AuthResponse(token, toUserDto(user));
    }

    private void triggerAiServiceWarmup() {
        long now = System.currentTimeMillis();
        long prev = lastAiWarmupMs.get();
        if (now - prev < AI_WARMUP_COOLDOWN_MS || !lastAiWarmupMs.compareAndSet(prev, now)) {
            return;
        }
        Thread warmup = new Thread(() -> {
            try {
                aiServiceClient.get().uri("/health").retrieve().toBodilessEntity();
            } catch (Exception ignored) {
                // Best-effort non-blocking wake-up ping for free-tier AI microservice
            }
        }, "ai-service-warmup");
        warmup.setDaemon(true);
        warmup.start();
    }

    private UserDto toUserDto(User u) {
        boolean connected = geminiKeyService.isConnected(u);
        String masked = geminiKeyService.formatMasked(u);
        return new UserDto(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getRole().name(),
                u.getDepartment(),
                u.getSemester(),
                u.getPreferredLang(),
                connected,
                masked,
                geminiKeyService.resolveProvider(u),
                u.getAiModel(),
                u.getAiBaseUrl(),
                connected,
                masked
        );
    }
}
