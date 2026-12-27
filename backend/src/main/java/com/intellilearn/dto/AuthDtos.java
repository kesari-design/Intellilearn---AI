package com.intellilearn.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {
    public record RegisterRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8) String password
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record ForgotPasswordRequest(@NotBlank @Email String email) {}

    public record UserDto(
            Long id,
            String fullName,
            String email,
            String role,
            String department,
            String semester,
            String preferredLang,
            boolean geminiKeyConnected,
            String geminiKeyMasked,
            String aiProvider,
            String aiModel,
            String aiBaseUrl,
            boolean aiKeyConnected,
            String aiKeyMasked
    ) {}

    public record AuthResponse(String token, UserDto user) {}
}
