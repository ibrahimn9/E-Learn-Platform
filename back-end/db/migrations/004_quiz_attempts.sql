-- 004 - Server-side quiz attempts.
-- startedAt is set the first time a student opens a quiz, so the time
-- limit is enforced by the server instead of the browser timer.
-- One attempt row per (student, quiz).

DELETE sq1 FROM student_quizzes sq1
  JOIN student_quizzes sq2
    ON sq1.studentId = sq2.studentId AND sq1.quizId = sq2.quizId AND sq1.id > sq2.id;

ALTER TABLE student_quizzes
  ADD COLUMN startedAt DATETIME NULL,
  ADD COLUMN submittedAt DATETIME NULL,
  ADD UNIQUE KEY uq_student_quizzes_student_quiz (studentId, quizId);
