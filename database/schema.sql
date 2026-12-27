-- IntelliLearn AI — MySQL 8 Relational Database Schema
-- "Your Knowledge. Your AI. Your Future."

CREATE DATABASE IF NOT EXISTS intellilearn_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE intellilearn_db;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('STUDENT', 'ADMIN') NOT NULL DEFAULT 'STUDENT',
  department VARCHAR(120),
  semester VARCHAR(40),
  preferred_lang ENUM('en', 'te') NOT NULL DEFAULT 'en',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Documents
CREATE TABLE IF NOT EXISTS documents (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  storage_path VARCHAR(500) NOT NULL,
  subject VARCHAR(120),
  pages INT NOT NULL DEFAULT 0,
  size_bytes BIGINT NOT NULL DEFAULT 0,
  status ENUM('QUEUED', 'PROCESSING', 'READY', 'FAILED') NOT NULL DEFAULT 'QUEUED',
  is_ocr BOOLEAN NOT NULL DEFAULT FALSE,
  language_code ENUM('en', 'te', 'bilingual') NOT NULL DEFAULT 'en',
  progress_pct INT NOT NULL DEFAULT 0,
  excerpt TEXT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_documents_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_documents_user_status (user_id, status)
) ENGINE=InnoDB;

-- 3. Document Chapters
CREATE TABLE IF NOT EXISTS document_chapters (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  document_id BIGINT NOT NULL,
  chapter_order INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  page_range VARCHAR(40) NOT NULL,
  progress_pct INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_chapters_doc FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. AI Study Chat Sessions
CREATE TABLE IF NOT EXISTS chat_sessions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  language_code ENUM('en', 'te') NOT NULL DEFAULT 'en',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Chat Session Selected Documents (Many-to-Many)
CREATE TABLE IF NOT EXISTS chat_session_documents (
  session_id BIGINT NOT NULL,
  document_id BIGINT NOT NULL,
  PRIMARY KEY (session_id, document_id),
  CONSTRAINT fk_csd_session FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_csd_doc FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Chat Messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  session_id BIGINT NOT NULL,
  role ENUM('USER', 'ASSISTANT') NOT NULL,
  content LONGTEXT NOT NULL,
  language_code ENUM('en', 'te') NOT NULL DEFAULT 'en',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_messages_session FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Message Source Citations
CREATE TABLE IF NOT EXISTS message_citations (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  message_id BIGINT NOT NULL,
  document_id BIGINT,
  doc_title VARCHAR(200) NOT NULL,
  page_number INT NOT NULL,
  chapter_label VARCHAR(80),
  excerpt TEXT NOT NULL,
  CONSTRAINT fk_citations_message FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE,
  CONSTRAINT fk_citations_doc FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 8. AI Summaries
CREATE TABLE IF NOT EXISTS document_summaries (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  document_id BIGINT NOT NULL,
  mode ENUM('SHORT', 'DETAILED', 'CHAPTER', 'POINTS', 'EXAM') NOT NULL,
  language_code ENUM('en', 'te') NOT NULL DEFAULT 'en',
  content_json LONGTEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_summary_doc_mode_lang (document_id, mode, language_code),
  CONSTRAINT fk_summaries_doc FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Flashcards
CREATE TABLE IF NOT EXISTS flashcards (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  document_id BIGINT,
  chapter_label VARCHAR(80),
  difficulty ENUM('EASY', 'MEDIUM', 'HARD') NOT NULL DEFAULT 'MEDIUM',
  learned BOOLEAN NOT NULL DEFAULT FALSE,
  front_text TEXT NOT NULL,
  back_text TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_flashcards_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_flashcards_doc FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 10. Quiz Questions
CREATE TABLE IF NOT EXISTS quiz_questions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  document_id BIGINT,
  question_type ENUM('MCQ', 'TF', 'BLANK') NOT NULL,
  difficulty ENUM('EASY', 'MEDIUM', 'HARD') NOT NULL DEFAULT 'MEDIUM',
  page_number INT,
  question_text TEXT NOT NULL,
  options_json JSON,
  correct_answer VARCHAR(255) NOT NULL,
  explanation TEXT,
  CONSTRAINT fk_quiz_q_doc FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. Quiz Attempts
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  total_questions INT NOT NULL,
  correct_answers INT NOT NULL,
  score_pct INT NOT NULL,
  time_spent_seconds INT NOT NULL,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_quiz_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 12. Study Planner Tasks & Revision Reminders
CREATE TABLE IF NOT EXISTS study_tasks (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  subject VARCHAR(120),
  task_date DATE NOT NULL,
  task_time VARCHAR(10),
  task_type ENUM('STUDY', 'REVISION', 'QUIZ') NOT NULL DEFAULT 'STUDY',
  duration_min INT NOT NULL DEFAULT 30,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_study_tasks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_study_tasks_user_date (user_id, task_date)
) ENGINE=InnoDB;

-- 13. Bookmarks
CREATE TABLE IF NOT EXISTS bookmarks (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  bookmark_type ENUM('CHAT', 'SUMMARY', 'FLASHCARD') NOT NULL,
  title VARCHAR(200) NOT NULL,
  content LONGTEXT NOT NULL,
  doc_title VARCHAR(200),
  page_number INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookmarks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 14. Learning Activity Log (Feeds Weekly Charts & Streak Heatmaps)
CREATE TABLE IF NOT EXISTS learning_activity_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  activity_date DATE NOT NULL,
  focus_minutes INT NOT NULL DEFAULT 0,
  questions_answered INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_activity_user_date (user_id, activity_date),
  CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
