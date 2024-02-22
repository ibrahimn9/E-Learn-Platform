-- 018 - Quiz settings and the review of answers: questions and options can
-- be shuffled for each student, every answer is kept with its points, and
-- students can review their answers once the deadline has passed.

ALTER TABLE quizzes
  ADD COLUMN shuffle_questions TINYINT(1) NOT NULL DEFAULT 0 AFTER duration,
  ADD COLUMN shuffle_options TINYINT(1) NOT NULL DEFAULT 0 AFTER shuffle_questions,
  ADD COLUMN review_after_deadline TINYINT(1) NOT NULL DEFAULT 1 AFTER shuffle_options;

CREATE TABLE quiz_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quiz_id INT NOT NULL,
  student_id INT NOT NULL,
  question_id INT NOT NULL,
  -- the options ticked (JSON array of ids), or the text of a short answer
  option_ids JSON NULL,
  answer_text VARCHAR(1000) NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  points DOUBLE NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_quiz_answers UNIQUE (quiz_id, student_id, question_id),
  CONSTRAINT fk_quiz_answers_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes (id) ON DELETE CASCADE,
  CONSTRAINT fk_quiz_answers_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_quiz_answers_question FOREIGN KEY (question_id) REFERENCES questions (id) ON DELETE CASCADE
);
