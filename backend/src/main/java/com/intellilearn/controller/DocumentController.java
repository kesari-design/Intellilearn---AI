package com.intellilearn.controller;

import com.intellilearn.dto.LearningDtos.DocumentDto;
import com.intellilearn.service.DocumentService;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/v1/documents")
public class DocumentController {
    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @GetMapping
    public ResponseEntity<List<DocumentDto>> listDocuments(Authentication auth) {
        return ResponseEntity.ok(documentService.listForUser(auth.getName()));
    }

    @GetMapping("/{documentId}")
    public ResponseEntity<DocumentDto> getDocument(Authentication auth, @PathVariable Long documentId) {
        return ResponseEntity.ok(documentService.getById(auth.getName(), documentId));
    }

    @GetMapping("/{documentId}/download")
    public ResponseEntity<Resource> downloadDocument(Authentication auth, @PathVariable Long documentId) {
        DocumentService.DownloadPayload payload = documentService.loadPdfForDownload(auth.getName(), documentId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(
                ContentDisposition.attachment().filename(payload.fileName()).build()
        );
        return ResponseEntity.ok().headers(headers).body(payload.resource());
    }

    @PostMapping("/upload")
    public ResponseEntity<DocumentDto> upload(
            Authentication auth,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "subject", required = false) String subject
    ) throws IOException {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(documentService.upload(auth.getName(), file, subject));
    }

    @PostMapping("/{documentId}/reindex")
    public ResponseEntity<DocumentDto> reindex(Authentication auth, @PathVariable Long documentId) {
        return ResponseEntity.ok(documentService.reindex(auth.getName(), documentId));
    }

    @DeleteMapping("/{documentId}")
    public ResponseEntity<Void> delete(Authentication auth, @PathVariable Long documentId) {
        documentService.delete(auth.getName(), documentId);
        return ResponseEntity.noContent().build();
    }
}
