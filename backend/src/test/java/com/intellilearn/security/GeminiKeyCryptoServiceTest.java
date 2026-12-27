package com.intellilearn.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class GeminiKeyCryptoServiceTest {
    private final GeminiKeyCryptoService crypto = new GeminiKeyCryptoService(
            "test-encryption-secret-32-bytes-minimum-key",
            "test-jwt-secret"
    );

    @Test
    void encryptAndDecryptRoundTripWorksWithUniqueIvs() {
        String sample = "AIzaSyExampleFakeKeyValueForUnitTest123456";
        String enc1 = crypto.encrypt(sample);
        String enc2 = crypto.encrypt(sample);

        assertNotEquals(sample, enc1);
        assertNotEquals(enc1, enc2, "Each encryption must use a fresh random IV");
        assertEquals(sample, crypto.decrypt(enc1));
        assertEquals(sample, crypto.decrypt(enc2));
        assertEquals("3456", crypto.extractLast4(sample));
        assertEquals("••••••••••••3456", crypto.formatMasked("3456"));
    }

    @Test
    void decryptFailsWithDifferentEncryptionKey() {
        String sample = "AIzaSyExampleFakeKeyValueForUnitTest987654";
        String encrypted = crypto.encrypt(sample);

        GeminiKeyCryptoService other = new GeminiKeyCryptoService(
                "completely-different-encryption-key-material",
                "test-jwt-secret"
        );
        assertThrows(IllegalStateException.class, () -> other.decrypt(encrypted));
    }
}
