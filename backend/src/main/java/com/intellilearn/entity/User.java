package com.intellilearn.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.STUDENT;

    private String department;
    private String semester;

    @Column(name = "preferred_lang", length = 2, nullable = false)
    private String preferredLang = "en";

    @Column(nullable = false, columnDefinition = "BOOLEAN DEFAULT TRUE")
    private boolean enabled = true;

    @Column(name = "gemini_api_key_encrypted", columnDefinition = "TEXT")
    private String geminiApiKeyEncrypted;

    @Column(name = "gemini_key_last4", length = 8)
    private String geminiKeyLast4;

    @Column(name = "gemini_key_valid", nullable = false, columnDefinition = "BOOLEAN DEFAULT FALSE")
    private boolean geminiKeyValid = false;

    @Column(name = "gemini_key_updated_at")
    private Instant geminiKeyUpdatedAt;

    @Column(name = "gemini_key_last_checked_at")
    private Instant geminiKeyLastCheckedAt;

    @Column(name = "ai_provider", length = 24)
    private String aiProvider = "GEMINI";

    @Column(name = "ai_model", length = 120)
    private String aiModel;

    @Column(name = "ai_base_url", length = 512)
    private String aiBaseUrl;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt = Instant.now();

    public enum Role { STUDENT, ADMIN }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public String getSemester() { return semester; }
    public void setSemester(String semester) { this.semester = semester; }
    public String getPreferredLang() { return preferredLang; }
    public void setPreferredLang(String preferredLang) { this.preferredLang = preferredLang; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getGeminiApiKeyEncrypted() { return geminiApiKeyEncrypted; }
    public void setGeminiApiKeyEncrypted(String geminiApiKeyEncrypted) { this.geminiApiKeyEncrypted = geminiApiKeyEncrypted; }
    public String getGeminiKeyLast4() { return geminiKeyLast4; }
    public void setGeminiKeyLast4(String geminiKeyLast4) { this.geminiKeyLast4 = geminiKeyLast4; }
    public boolean isGeminiKeyValid() { return geminiKeyValid; }
    public void setGeminiKeyValid(boolean geminiKeyValid) { this.geminiKeyValid = geminiKeyValid; }
    public Instant getGeminiKeyUpdatedAt() { return geminiKeyUpdatedAt; }
    public void setGeminiKeyUpdatedAt(Instant geminiKeyUpdatedAt) { this.geminiKeyUpdatedAt = geminiKeyUpdatedAt; }
    public Instant getGeminiKeyLastCheckedAt() { return geminiKeyLastCheckedAt; }
    public void setGeminiKeyLastCheckedAt(Instant geminiKeyLastCheckedAt) { this.geminiKeyLastCheckedAt = geminiKeyLastCheckedAt; }
    public String getAiProvider() { return aiProvider; }
    public void setAiProvider(String aiProvider) { this.aiProvider = aiProvider; }
    public String getAiModel() { return aiModel; }
    public void setAiModel(String aiModel) { this.aiModel = aiModel; }
    public String getAiBaseUrl() { return aiBaseUrl; }
    public void setAiBaseUrl(String aiBaseUrl) { this.aiBaseUrl = aiBaseUrl; }
    public Instant getCreatedAt() { return createdAt; }
}
