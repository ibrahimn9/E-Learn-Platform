-- 017 - Question types: several right options ("multiple", the only kind
-- until now), exactly one ("single"), true or false, and short answers
-- whose accepted answers are stored as correct options.

ALTER TABLE questions
  ADD COLUMN type ENUM('multiple', 'single', 'true_false', 'short_answer') NOT NULL DEFAULT 'multiple' AFTER quiz_id;
