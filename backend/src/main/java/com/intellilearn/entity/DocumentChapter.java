package com.intellilearn.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "document_chapters")
public class DocumentChapter {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_id", nullable = false)
    private DocumentEntity document;

    @Column(name = "chapter_order", nullable = false)
    private int chapterOrder;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "page_range", nullable = false, length = 40)
    private String pageRange;

    @Column(name = "progress_pct")
    private int progressPct;

    public Long getId() { return id; }
    public DocumentEntity getDocument() { return document; }
    public void setDocument(DocumentEntity document) { this.document = document; }
    public int getChapterOrder() { return chapterOrder; }
    public void setChapterOrder(int chapterOrder) { this.chapterOrder = chapterOrder; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getPageRange() { return pageRange; }
    public void setPageRange(String pageRange) { this.pageRange = pageRange; }
    public int getProgressPct() { return progressPct; }
    public void setProgressPct(int progressPct) { this.progressPct = progressPct; }
}
