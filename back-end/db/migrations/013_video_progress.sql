-- 013 - Learning progress of videos: where each student stopped watching a
-- MOOC, and when they finished it (watched to 90% or more).

CREATE TABLE mooc_progress (
  student_id INT NOT NULL,
  mooc_id INT NOT NULL,
  position_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  completed_at DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, mooc_id),
  KEY idx_mooc_progress_mooc (mooc_id),
  CONSTRAINT fk_mp_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_mp_mooc FOREIGN KEY (mooc_id) REFERENCES moocs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
