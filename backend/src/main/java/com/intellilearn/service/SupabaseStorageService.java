package com.intellilearn.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Optional persistent object storage backed by a PRIVATE Supabase Storage bucket.
 * Active only when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are configured (e.g., on Render Free).
 * When unset (local dev or Oracle Docker named volumes), local filesystem storage continues unchanged.
 */
@Service
public class SupabaseStorageService {
    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);
    private static final long MAX_PDF_BYTES = 50L * 1024 * 1024;

    private final String supabaseUrl;
    private final String serviceRoleKey;
    private final String bucket;
    private final RestClient client;

    public SupabaseStorageService(
            @Value("${intellilearn.supabase.url:}") String supabaseUrl,
            @Value("${intellilearn.supabase.service-role-key:}") String serviceRoleKey,
            @Value("${intellilearn.supabase.bucket:intellilearn-files}") String bucket
    ) {
        this.supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.trim().replaceAll("/+$", "");
        this.serviceRoleKey = serviceRoleKey == null ? "" : serviceRoleKey.trim();
        this.bucket = (bucket == null || bucket.isBlank()) ? "intellilearn-files" : bucket.trim();

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(60_000);
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public boolean isEnabled() {
        return !supabaseUrl.isEmpty() && !serviceRoleKey.isEmpty();
    }

    public String pdfObjectPath(Long userId, Long documentId) {
        if (userId == null || documentId == null || userId < 0 || documentId < 0) {
            throw new IllegalArgumentException("Invalid storage identifier.");
        }
        return "pdfs/" + userId + "/" + documentId + ".pdf";
    }

    public boolean uploadPdf(Long userId, Long documentId, Path localFile) {
        if (!isEnabled() || localFile == null || !Files.exists(localFile)) {
            return false;
        }
        String objPath = pdfObjectPath(userId, documentId);
        try {
            long size = Files.size(localFile);
            if (size <= 0 || size > MAX_PDF_BYTES) {
                log.warn("Skipping Supabase upload for doc id={}: invalid size {}", documentId, size);
                return false;
            }
            String endpoint = objectEndpoint(objPath);
            RestClient.RequestBodySpec req = client.post()
                    .uri(endpoint)
                    .header("apikey", serviceRoleKey)
                    .header("x-upsert", "true")
                    .contentType(MediaType.APPLICATION_PDF);
            if (!serviceRoleKey.startsWith("sb_")) {
                req.header("Authorization", "Bearer " + serviceRoleKey);
            }
            req.body(new FileSystemResource(localFile))
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (Exception ex) {
            log.warn("Supabase PDF upload failed for doc id={}: {}", documentId, ex.getClass().getSimpleName());
            return false;
        }
    }

    public boolean downloadPdfTo(Long userId, Long documentId, Path targetFile) {
        if (!isEnabled() || targetFile == null) {
            return false;
        }
        String objPath = pdfObjectPath(userId, documentId);
        try {
            String endpoint = objectEndpoint(objPath);
            RestClient.RequestHeadersSpec<?> req = client.get()
                    .uri(endpoint)
                    .header("apikey", serviceRoleKey);
            if (!serviceRoleKey.startsWith("sb_")) {
                req.header("Authorization", "Bearer " + serviceRoleKey);
            }
            byte[] bytes = req.retrieve().body(byte[].class);
            if (bytes == null || bytes.length == 0) {
                return false;
            }
            if (targetFile.getParent() != null) {
                Files.createDirectories(targetFile.getParent());
            }
            Files.write(targetFile, bytes);
            return true;
        } catch (Exception ex) {
            log.warn("Supabase PDF download failed for doc id={}: {}", documentId, ex.getClass().getSimpleName());
            return false;
        }
    }

    public void deletePdf(Long userId, Long documentId) {
        if (!isEnabled()) {
            return;
        }
        String objPath = pdfObjectPath(userId, documentId);
        try {
            String endpoint = objectEndpoint(objPath);
            RestClient.RequestHeadersSpec<?> req = client.delete()
                    .uri(endpoint)
                    .header("apikey", serviceRoleKey);
            if (!serviceRoleKey.startsWith("sb_")) {
                req.header("Authorization", "Bearer " + serviceRoleKey);
            }
            req.retrieve().toBodilessEntity();
        } catch (Exception ex) {
            // Best-effort cleanup (object may already be absent)
            log.debug("Supabase PDF delete skipped for doc id={}: {}", documentId, ex.getClass().getSimpleName());
        }
    }

    String objectEndpoint(String objPath) {
        return supabaseUrl + "/storage/v1/object/" + bucket + "/" + objPath;
    }
}
