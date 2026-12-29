package com.intellilearn.service;

import com.intellilearn.dto.LearningDtos.ChapterDto;
import com.intellilearn.dto.LearningDtos.DocumentDto;
import com.intellilearn.entity.DocumentEntity;
import com.intellilearn.entity.User;
import com.intellilearn.repository.DocumentRepository;
import com.intellilearn.repository.FlashcardRepository;
import com.intellilearn.repository.GeneratedSummaryRepository;
import com.intellilearn.repository.QuizQuestionRepository;
import com.intellilearn.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DocumentService {
    private static final Logger log = LoggerFactory.getLogger(DocumentService.class);
    private static final long MAX_PDF_BYTES = 50L * 1024 * 1024;

    private final DocumentRepository documentRepository;
    private final GeneratedSummaryRepository summaryRepository;
    private final QuizQuestionRepository quizQuestionRepository;
    private final FlashcardRepository flashcardRepository;
    private final UserRepository userRepository;
    private final RestClient aiServiceClient;
    private final GeminiKeyService geminiKeyService;
    private final SupabaseStorageService supabaseStorage;

    @Value("${intellilearn.storage.upload-dir}")
    private String uploadDir;

    public DocumentService(
            DocumentRepository documentRepository,
            GeneratedSummaryRepository summaryRepository,
            QuizQuestionRepository quizQuestionRepository,
            FlashcardRepository flashcardRepository,
            UserRepository userRepository,
            RestClient aiServiceRestClient,
            GeminiKeyService geminiKeyService,
            SupabaseStorageService supabaseStorage
    ) {
        this.documentRepository = documentRepository;
        this.summaryRepository = summaryRepository;
        this.quizQuestionRepository = quizQuestionRepository;
        this.flashcardRepository = flashcardRepository;
        this.userRepository = userRepository;
        this.aiServiceClient = aiServiceRestClient;
        this.geminiKeyService = geminiKeyService;
        this.supabaseStorage = supabaseStorage;
    }

    public List<DocumentDto> listForUser(String email) {
        User user = getUser(email);
        return documentRepository.findByUserIdOrderByUploadedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    public DocumentDto upload(String email, MultipartFile file, String subject) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded PDF file cannot be empty.");
        }
        if (file.getSize() > MAX_PDF_BYTES) {
            throw new IllegalArgumentException("File exceeds the 50 MB upload limit.");
        }
        String original = file.getOriginalFilename() == null ? "document.pdf" : file.getOriginalFilename();
        if (!original.toLowerCase().endsWith(".pdf")) {
            throw new IllegalArgumentException("Only PDF files (.pdf) are allowed.");
        }

        User user = getUser(email);
        Path userDir = Paths.get(uploadDir, String.valueOf(user.getId())).toAbsolutePath();
        Files.createDirectories(userDir);

        String safeName = UUID.randomUUID() + "-" + original.replaceAll("[^a-zA-Z0-9._-]", "_");
        Path target = userDir.resolve(safeName);
        file.transferTo(target);

        DocumentEntity entity = new DocumentEntity();
        entity.setUser(user);
        entity.setTitle(cleanTitle(original));
        entity.setFileName(original);
        entity.setStoragePath(target.toAbsolutePath().toString());
        entity.setSubject(subject == null || subject.isBlank() ? "General Study" : subject.trim());
        entity.setSizeBytes(file.getSize());
        entity.setStatus(DocumentEntity.Status.PROCESSING);
        DocumentEntity saved = documentRepository.save(entity);
        supabaseStorage.uploadPdf(user.getId(), saved.getId(), target);

        runAiIngestion(saved);
        return toDto(documentRepository.save(saved));
    }

    public DocumentDto getById(String email, Long documentId) {
        User user = getUser(email);
        DocumentEntity doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found."));
        if (!doc.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized to view this document.");
        }
        return toDto(doc);
    }

    public record DownloadPayload(Resource resource, String fileName) {}

    public DownloadPayload loadPdfForDownload(String email, Long documentId) {
        User user = getUser(email);
        DocumentEntity doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found."));
        if (!doc.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized to download this document.");
        }
        if (doc.getStoragePath() == null || doc.getStoragePath().isBlank()) {
            throw new IllegalArgumentException("Document file is unavailable.");
        }
        Path path = resolveOrRestoreLocalPdf(doc);
        if (path == null || !Files.exists(path)) {
            throw new IllegalArgumentException("Document file is missing from storage. Please re-upload this PDF.");
        }
        String safeFileName = (doc.getFileName() == null || doc.getFileName().isBlank())
                ? "document.pdf"
                : doc.getFileName().replaceAll("[^a-zA-Z0-9._ -]", "_");
        return new DownloadPayload(new FileSystemResource(path), safeFileName);
    }

    @Transactional
    public DocumentDto reindex(String email, Long documentId) {
        User user = getUser(email);
        DocumentEntity doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found."));
        if (!doc.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized to reindex this document.");
        }
        summaryRepository.deleteByDocumentId(doc.getId());
        runAiIngestion(doc);
        return toDto(documentRepository.save(doc));
    }

    @Transactional
    public void delete(String email, Long documentId) {
        User user = getUser(email);
        DocumentEntity doc = documentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found."));
        if (!doc.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Not authorized to delete this document.");
        }
        try {
            if (doc.getStoragePath() != null) {
                Files.deleteIfExists(Paths.get(doc.getStoragePath()));
            }
        } catch (IOException ignored) {
            // Proceed removing DB record even if local file already removed
        }
        supabaseStorage.deletePdf(user.getId(), doc.getId());
        try {
            aiServiceClient.delete().uri("/documents/{documentId}", doc.getId()).retrieve().toBodilessEntity();
        } catch (Exception ignored) {
            // Best-effort FAISS index cleanup
        }
        summaryRepository.deleteByDocumentId(doc.getId());
        quizQuestionRepository.deleteByDocumentId(doc.getId());
        flashcardRepository.deleteByDocumentId(doc.getId());
        documentRepository.delete(doc);
    }

    private Path resolveOrRestoreLocalPdf(DocumentEntity doc) {
        Path existing = (doc.getStoragePath() != null && !doc.getStoragePath().isBlank())
                ? Paths.get(doc.getStoragePath()).toAbsolutePath()
                : null;
        if (existing != null && Files.exists(existing)) {
            return existing;
        }
        if (!supabaseStorage.isEnabled() || doc.getUser() == null || doc.getId() == null) {
            return existing;
        }
        Path restoreTarget = existing != null
                ? existing
                : Paths.get(uploadDir, String.valueOf(doc.getUser().getId()), doc.getId() + ".pdf").toAbsolutePath();
        if (supabaseStorage.downloadPdfTo(doc.getUser().getId(), doc.getId(), restoreTarget)) {
            return restoreTarget;
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    private void runAiIngestion(DocumentEntity doc) {
        try {
            Path absPath = resolveOrRestoreLocalPdf(doc);
            if (absPath == null || !Files.exists(absPath)) {
                throw new IllegalStateException("PDF file is missing from local and persistent storage.");
            }
            String provider = geminiKeyService.resolveProvider(doc.getUser());
            String apiKey = "GEMINI".equals(provider)
                    ? geminiKeyService.getOptionalDecryptedKey(doc.getUser())
                    : null;

            // Stream PDF bytes over multipart HTTP so separate cloud containers
            // (Spring Boot and FastAPI on Render/Railway) never depend on a shared filesystem.
            MultiValueMap<String, Object> multipartBody = new LinkedMultiValueMap<>();
            multipartBody.add("file", new FileSystemResource(absPath));
            multipartBody.add("documentId", String.valueOf(doc.getId()));
            multipartBody.add("docTitle", doc.getTitle());
            multipartBody.add("enableOcr", "true");

            RestClient.RequestBodySpec req = aiServiceClient.post()
                    .uri("/ingest-upload")
                    .contentType(MediaType.MULTIPART_FORM_DATA);
            if (apiKey != null && !apiKey.isBlank()) {
                req.header(GeminiKeyService.HEADER_PROVIDER, "GEMINI");
                req.header(GeminiKeyService.HEADER_API_KEY, apiKey);
                req.header(GeminiKeyService.HEADER_NAME, apiKey);
            }
            Map<String, Object> result = req
                    .body(multipartBody)
                    .retrieve()
                    .body(Map.class);

            if (result != null) {
                Object pagesObj = result.get("pagesProcessed");
                if (pagesObj instanceof Number n) doc.setPages(n.intValue());
                doc.setOcr(Boolean.TRUE.equals(result.get("usedOcr")));
                if (result.get("excerpt") instanceof String ex && !ex.isBlank()) {
                    doc.setExcerpt(ex);
                }
            }
            doc.setStatus(DocumentEntity.Status.READY);
        } catch (Exception ex) {
            log.error("FastAPI ingestion failed for document {}: {}", doc.getId(), ex.getMessage());
            doc.setStatus(DocumentEntity.Status.FAILED);
        }
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found."));
    }

    private String cleanTitle(String filename) {
        if (filename == null || filename.isBlank()) return "Untitled PDF";
        return filename.replaceAll("(?i)\\.pdf$", "").replaceAll("[_-]+", " ").trim();
    }

    private DocumentDto toDto(DocumentEntity d) {
        List<ChapterDto> chapters = d.getChapters().stream()
                .map(c -> new ChapterDto(c.getId(), c.getTitle(), c.getPageRange(), c.getProgressPct()))
                .toList();
        return new DocumentDto(
                d.getId(),
                d.getTitle(),
                d.getFileName(),
                d.getSubject(),
                d.getPages(),
                d.getSizeBytes(),
                d.getStatus().name().toLowerCase(),
                d.getProgressPct(),
                d.isOcr(),
                d.getLanguageCode(),
                d.getUploadedAt().toString(),
                d.getExcerpt(),
                chapters
        );
    }
}
