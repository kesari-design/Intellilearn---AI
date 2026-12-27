package com.intellilearn;

import com.intellilearn.security.JwtService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {
    private static final String TEST_SECRET = "IntelliLearnAITestSecretKeyMinimum32BytesLong!!";

    @Test
    void generatesAndValidatesStudentToken() {
        JwtService jwtService = new JwtService(TEST_SECRET, 60_000L);
        String token = jwtService.generateToken(42L, "student@university.edu", "STUDENT");

        assertNotNull(token);
        assertEquals("student@university.edu", jwtService.extractEmail(token));
        assertTrue(jwtService.isTokenValid(token, "student@university.edu"));
        assertFalse(jwtService.isTokenValid(token, "other@university.edu"));
    }
}
