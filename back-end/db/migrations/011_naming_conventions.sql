-- 011 - One naming convention for the whole schema:
--   * tables are plural snake_case nouns (link tables: <a>_<b>s),
--   * columns are snake_case, foreign keys are <entity>_id,
--   * English only (cohorte -> cohort, groupe -> group).
-- The application reads rows in camelCase (config/database.js converts the
-- keys), so `cohort_id` is `cohortId` in JavaScript and in the API.
-- MySQL 8 keeps indexes, foreign keys and triggers through these renames.

RENAME TABLE
  assignmentResult TO assignment_results,
  class_module_association TO class_modules,
  cohorte_teacher_association TO cohort_teachers,
  module_cohorte_association TO module_cohorts,
  module_teacher_association TO module_teachers,
  file TO files,
  submission TO submissions,
  verificationToken TO verification_tokens;

ALTER TABLE admins
  RENAME COLUMN fullName TO full_name,
  RENAME COLUMN isVerified TO is_verified,
  RENAME COLUMN tokenVersion TO token_version;

ALTER TABLE teachers
  RENAME COLUMN fullName TO full_name,
  RENAME COLUMN isVerified TO is_verified,
  RENAME COLUMN adminCreator TO admin_creator,
  RENAME COLUMN tokenVersion TO token_version;

ALTER TABLE students
  RENAME COLUMN fullName TO full_name,
  RENAME COLUMN isVerified TO is_verified,
  RENAME COLUMN adminCreator TO admin_creator,
  RENAME COLUMN idCohorte TO cohort_id,
  RENAME COLUMN tokenVersion TO token_version;

ALTER TABLE cohorts
  RENAME COLUMN groupeNumber TO group_number,
  RENAME COLUMN idClass TO class_id,
  RENAME COLUMN adminCreator TO admin_creator;

ALTER TABLE modules RENAME COLUMN idEditor TO editor_id;
ALTER TABLE chapters RENAME COLUMN idModule TO module_id;
ALTER TABLE documents RENAME COLUMN idChapter TO chapter_id;
ALTER TABLE moocs RENAME COLUMN idModule TO module_id;
ALTER TABLE resources RENAME COLUMN idModule TO module_id;

ALTER TABLE class_modules
  RENAME COLUMN idModule TO module_id,
  RENAME COLUMN idClass TO class_id;

ALTER TABLE cohort_teachers
  RENAME COLUMN idTeacher TO teacher_id,
  RENAME COLUMN idCohorte TO cohort_id;

ALTER TABLE module_cohorts
  RENAME COLUMN idModule TO module_id,
  RENAME COLUMN idCohorte TO cohort_id;

ALTER TABLE module_teachers
  RENAME COLUMN idTeacher TO teacher_id,
  RENAME COLUMN idModule TO module_id;

ALTER TABLE quizzes
  RENAME COLUMN quizName TO quiz_name,
  RENAME COLUMN teacherId TO teacher_id,
  RENAME COLUMN moduleId TO module_id,
  RENAME COLUMN timeBegin TO time_begin,
  RENAME COLUMN timeEnd TO time_end;

ALTER TABLE questions
  RENAME COLUMN quizId TO quiz_id,
  RENAME COLUMN questionText TO question_text;

ALTER TABLE options
  RENAME COLUMN questionId TO question_id,
  RENAME COLUMN isCorrect TO is_correct,
  RENAME COLUMN optionText TO option_text;

ALTER TABLE results
  RENAME COLUMN quizId TO quiz_id,
  RENAME COLUMN studentId TO student_id;

ALTER TABLE student_quizzes
  RENAME COLUMN studentId TO student_id,
  RENAME COLUMN quizId TO quiz_id,
  RENAME COLUMN quizTaken TO quiz_taken,
  RENAME COLUMN startedAt TO started_at,
  RENAME COLUMN submittedAt TO submitted_at;

ALTER TABLE assignments
  RENAME COLUMN teacherId TO teacher_id,
  RENAME COLUMN moduleId TO module_id,
  RENAME COLUMN timeBegin TO time_begin,
  RENAME COLUMN timeEnd TO time_end,
  RENAME COLUMN uploadedLink TO uploaded_link;

ALTER TABLE files
  RENAME COLUMN fileType TO file_type,
  RENAME COLUMN assignmentId TO assignment_id,
  RENAME COLUMN studentId TO student_id,
  RENAME COLUMN fileName TO file_name,
  RENAME COLUMN fileUrl TO file_url;

ALTER TABLE submissions
  RENAME COLUMN assignmentId TO assignment_id,
  RENAME COLUMN studentId TO student_id,
  RENAME COLUMN submitLink TO submit_link;

ALTER TABLE assignment_results
  RENAME COLUMN assignmentId TO assignment_id,
  RENAME COLUMN studentId TO student_id;

ALTER TABLE document_progress
  RENAME COLUMN studentId TO student_id,
  RENAME COLUMN documentId TO document_id;

ALTER TABLE verification_tokens RENAME COLUMN idUser TO user_id;
