package com.intellilearn.dto;

import java.util.List;
import java.util.Map;

public class LearningDtos {
    public record ChapterDto(Long id, String title, String pages, int progress) {}

    public record DocumentDto(
            Long id,
            String title,
            String fileName,
            String subject,
            int pages,
            long sizeBytes,
            String status,
            int progress,
            boolean isOcr,
            String language,
            String uploadedAt,
            String excerpt,
            List<ChapterDto> chapters
    ) {}

    public record ChatQueryRequest(
            String query,
            List<Long> documentIds,
            String language
    ) {}

    public record CitationDto(
            String id,
            Long docId,
            String docTitle,
            int page,
            String chapter,
            String excerpt,
            Double score
    ) {}

    public record ChatQueryResponse(
            String content,
            String language,
            List<CitationDto> citations,
            List<String> followUps,
            Boolean sufficientContext,
            Integer latencyMs
    ) {}

    public record HealthResponse(String status, String service, Map<String, Object> details) {}
}
