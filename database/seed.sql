-- IntelliLearn AI — Development Seed Data
USE intellilearn_db;

-- Password hash below is a placeholder BCrypt hash for 'IntelliLearn2026' (replace via /api/v1/auth/register in production)
INSERT IGNORE INTO users (id, full_name, email, password_hash, role, department, semester, preferred_lang)
VALUES (
  1,
  'Kesari',
  'kesari@gmail.com',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  'STUDENT',
  'Computer Science & AI',
  'Semester 8',
  'en'
);

INSERT IGNORE INTO documents (id, user_id, title, file_name, storage_path, subject, pages, size_bytes, status, is_ocr, language_code, progress_pct, excerpt)
VALUES
  (1, 1, 'Deep Learning & Neural Networks', 'deep-learning-ch1-4.pdf', 'uploads/1/deep-learning-ch1-4.pdf', 'Artificial Intelligence', 86, 4820000, 'READY', FALSE, 'bilingual', 72, 'Backpropagation applies the chain rule of calculus backward from output loss to compute exact partial derivatives.'),
  (2, 1, 'Operating Systems Concepts', 'os-memory-scheduling.pdf', 'uploads/1/os-memory-scheduling.pdf', 'Computer Science', 64, 3150000, 'READY', FALSE, 'en', 48, 'Demand paging defers loading pages into physical memory until a page fault occurs.'),
  (3, 1, 'Natural Language Processing & Transformers', 'nlp-attention-transformers.pdf', 'uploads/1/nlp-attention-transformers.pdf', 'Artificial Intelligence', 112, 6450000, 'READY', FALSE, 'en', 61, 'Scaled dot-product attention divides QK^T by sqrt(dk) to stabilize softmax gradients.');

INSERT IGNORE INTO document_chapters (document_id, chapter_order, title, page_range, progress_pct)
VALUES
  (1, 1, 'Perceptrons & Activation Functions', '1–18', 100),
  (1, 2, 'Backpropagation & Gradient Descent', '19–42', 86),
  (1, 3, 'Convolutional Neural Networks', '43–64', 64),
  (1, 4, 'Regularization & Optimization', '65–86', 38),
  (2, 1, 'Process Scheduling Algorithms', '1–22', 92),
  (2, 2, 'Deadlocks & Synchronization', '23–41', 45),
  (2, 3, 'Virtual Memory & Paging', '42–64', 12);
