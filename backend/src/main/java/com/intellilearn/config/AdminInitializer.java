package com.intellilearn.config;

import com.intellilearn.entity.User;
import com.intellilearn.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Securely bootstraps ONE initial ADMIN account from environment variables.
 * Never overwrites existing users, never hardcodes a default password, and never logs secrets.
 */
@Component
public class AdminInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${intellilearn.admin.email:}")
    private String adminEmail;

    @Value("${intellilearn.admin.password:}")
    private String adminPassword;

    @Value("${intellilearn.admin.name:IntelliLearn Admin}")
    private String adminName;

    public AdminInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        String email = adminEmail == null ? "" : adminEmail.trim().toLowerCase();
        String password = adminPassword == null ? "" : adminPassword;

        if (email.isEmpty() || password.isEmpty()) {
            log.info("AdminInitializer: ADMIN_EMAIL/ADMIN_PASSWORD not set — skipping initial admin seed.");
            return;
        }
        if (password.length() < 8) {
            log.warn("AdminInitializer: ADMIN_PASSWORD must be at least 8 characters — skipping initial admin seed.");
            return;
        }
        if (userRepository.existsByEmail(email)) {
            log.info("AdminInitializer: account {} already exists — preserving existing record.", email);
            return;
        }

        User admin = new User();
        admin.setFullName(adminName == null || adminName.isBlank() ? "IntelliLearn Admin" : adminName.trim());
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(User.Role.ADMIN);
        admin.setEnabled(true);
        admin.setPreferredLang("en");
        userRepository.save(admin);

        log.info("AdminInitializer: initial ADMIN account created for {}.", email);
    }
}
