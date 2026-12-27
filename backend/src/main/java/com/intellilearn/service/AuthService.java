package com.intellilearn.service;

import com.intellilearn.dto.AuthDtos.*;
import com.intellilearn.entity.User;
import com.intellilearn.repository.UserRepository;
import com.intellilearn.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final GeminiKeyService geminiKeyService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            GeminiKeyService geminiKeyService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.geminiKeyService = geminiKeyService;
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

        String token = jwtService.generateToken(saved.getId(), saved.getEmail(), saved.getRole().name());
        return new AuthResponse(token, toUserDto(saved));
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, req.password()));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));
        if (user.getRole() == User.Role.STUDENT
                && user.getGeminiApiKeyEncrypted() != null
                && !user.getGeminiApiKeyEncrypted().isBlank()) {
            // Re-validate saved student key on login so revoked/invalid keys route back to onboarding
            geminiKeyService.getStatusForUser(user, true);
        }
        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return new AuthResponse(token, toUserDto(user));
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
