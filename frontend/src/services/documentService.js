import { API_BASE_URL, apiRequest, getAuthToken, simulateLatency, USE_PROTOTYPE_DATA } from './apiClient';
import { sampleDocuments } from '../data/prototype/sampleDocuments';

const STORAGE_KEY = 'intellilearn_proto_documents';
// Session-only map of real uploaded PDF Files / blob URLs so preview & download work natively
const sessionFileMap = new Map();

function readProtoStore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((doc) => ({
          ...doc,
          previewUrl: sessionFileMap.get(doc.id)?.url || null,
          hasLocalFile: sessionFileMap.has(doc.id),
        }));
      }
    }
  } catch {
    // Ignore storage read errors
  }
  const initial = sampleDocuments.map((doc) => ({ ...doc }));
  writeProtoStore(initial);
  return initial;
}

function writeProtoStore(docs) {
  try {
    const serializable = docs.map(({ previewUrl, hasLocalFile, ...rest }) => rest);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota errors
  }
}

export async function listDocuments() {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(180);
    return readProtoStore();
  }
  return apiRequest('/documents');
}

export async function getDocumentById(documentId) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(120);
    const docs = readProtoStore();
    return docs.find((doc) => doc.id === documentId) || null;
  }
  return apiRequest(`/documents/${documentId}`);
}

export async function uploadDocument({ file, subject = 'General Study', onProgress }) {
  if (USE_PROTOTYPE_DATA) {
    const stages = [
      { pct: 22, stage: 'uploading' },
      { pct: 54, stage: 'extracting' },
      { pct: 82, stage: 'indexing' },
      { pct: 100, stage: 'done' },
    ];
    for (const step of stages) {
      onProgress?.(step.pct, step.stage);
      await simulateLatency(260);
    }

    const id = `doc-usr-${Date.now()}`;
    const objectUrl = file ? URL.createObjectURL(file) : null;
    if (file && objectUrl) {
      sessionFileMap.set(id, { file, url: objectUrl });
    }

    const cleanTitle = (file?.name || 'Untitled Study Material.pdf')
      .replace(/\.pdf$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const estimatedPages = Math.max(4, Math.min(180, Math.round((file?.size || 400_000) / 85_000)));
    const splitPoint = Math.max(2, Math.floor(estimatedPages / 2));

    const newDoc = {
      id,
      title: cleanTitle,
      fileName: file?.name || 'document.pdf',
      subject: subject.trim() || 'General Study',
      pages: estimatedPages,
      sizeBytes: file?.size || 0,
      status: 'ready',
      progress: 0,
      isOcr: false,
      language: 'en',
      uploadedAt: new Date().toISOString(),
      previewUrl: objectUrl,
      hasLocalFile: Boolean(file),
      excerpt: `Locally uploaded PDF "${file?.name}" is ready for inline preview and prototype workspace navigation. Full PyMuPDF + FAISS vector extraction connects in Phase 8.`,
      chapters: [
        { id: 'ch1', title: 'Part 1 · Core Concepts', pages: `1–${splitPoint}`, progress: 0 },
        { id: 'ch2', title: 'Part 2 · Applications & Review', pages: `${splitPoint + 1}–${estimatedPages}`, progress: 0 },
      ],
    };

    const current = readProtoStore();
    writeProtoStore([newDoc, ...current]);
    return newDoc;
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('subject', subject);
  return apiRequest('/documents/upload', { method: 'POST', body: formData });
}

export async function deleteDocument(documentId) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(180);
    const local = sessionFileMap.get(documentId);
    if (local?.url) {
      URL.revokeObjectURL(local.url);
      sessionFileMap.delete(documentId);
    }
    const next = readProtoStore().filter((doc) => doc.id !== documentId);
    writeProtoStore(next);
    return { deletedId: documentId };
  }
  return apiRequest(`/documents/${documentId}`, { method: 'DELETE' });
}

export async function retryDocumentIndexing(documentId) {
  if (USE_PROTOTYPE_DATA) {
    await simulateLatency(500);
    const current = readProtoStore();
    const updated = current.map((doc) =>
      doc.id === documentId ? { ...doc, status: 'ready' } : doc
    );
    writeProtoStore(updated);
    return updated.find((doc) => doc.id === documentId) || null;
  }
  return apiRequest(`/documents/${documentId}/reindex`, { method: 'POST' });
}

export function resetPrototypeDocuments() {
  sessionFileMap.forEach((entry) => {
    if (entry?.url) URL.revokeObjectURL(entry.url);
  });
  sessionFileMap.clear();
  const initial = sampleDocuments.map((doc) => ({ ...doc }));
  writeProtoStore(initial);
  return initial;
}

export async function triggerDocumentDownload(doc) {
  if (!doc) return;
  const anchor = document.createElement('a');

  if (!USE_PROTOTYPE_DATA) {
    const token = getAuthToken();
    const response = await fetch(`${API_BASE_URL}/documents/${doc.id}/download`, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.message || `Download failed (${response.status})`);
    }
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    anchor.href = blobUrl;
    anchor.download = doc.fileName || `${doc.title}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    return;
  }

  const local = sessionFileMap.get(doc.id);
  if (local?.url) {
    anchor.href = local.url;
    anchor.download = doc.fileName || `${doc.title}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return;
  }

  // Prototype study-outline export for sample records
  const outlineLines = [
    `IntelliLearn AI — Document Summary Sheet (Prototype)`,
    `Title: ${doc.title}`,
    `File: ${doc.fileName}`,
    `Subject: ${doc.subject}`,
    `Pages: ${doc.pages}`,
    ``,
    `Chapters:`,
    ...(doc.chapters || []).map((ch, idx) => `  ${idx + 1}. ${ch.title} (pp. ${ch.pages})`),
    ``,
    `Excerpt:`,
    doc.excerpt || '',
  ].join('\n');

  const blob = new Blob([outlineLines], { type: 'text/plain;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  anchor.href = blobUrl;
  anchor.download = `${doc.fileName.replace(/\.pdf$/i, '')}-outline.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
