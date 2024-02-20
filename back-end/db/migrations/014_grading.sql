-- 014 - Grades: an assignment is marked out of max_grade (20 by default),
-- and an evaluation holds a numeric grade, written feedback and who gave
-- them. The old free-text status stays for the evaluations made before.

ALTER TABLE assignments
  ADD COLUMN max_grade DECIMAL(6,2) NOT NULL DEFAULT 20.00 AFTER time_end,
  ADD CONSTRAINT chk_assignments_max_grade CHECK (max_grade > 0);

ALTER TABLE assignment_results
  MODIFY status VARCHAR(100) NULL,
  ADD COLUMN grade DECIMAL(6,2) NULL AFTER status,
  ADD COLUMN feedback TEXT NULL AFTER grade,
  ADD COLUMN graded_by INT NULL AFTER feedback,
  ADD CONSTRAINT chk_ar_grade CHECK (grade IS NULL OR grade >= 0),
  ADD CONSTRAINT fk_ar_graded_by FOREIGN KEY (graded_by) REFERENCES users (id) ON DELETE SET NULL;
