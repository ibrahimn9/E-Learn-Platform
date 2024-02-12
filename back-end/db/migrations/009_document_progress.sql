-- 009 - Learning progress: the documents a student marked as finished.

CREATE TABLE document_progress (
  studentId INT NOT NULL,
  documentId INT NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (studentId, documentId),
  KEY idx_document_progress_document (documentId),
  CONSTRAINT fk_dp_student FOREIGN KEY (studentId) REFERENCES students (id) ON DELETE CASCADE,
  CONSTRAINT fk_dp_document FOREIGN KEY (documentId) REFERENCES documents (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
