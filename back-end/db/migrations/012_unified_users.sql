-- Migration 012: one `users` table for every role.
--
-- Admins, teachers and students lived in three tables with the same
-- columns. Signing in meant three lookups, the same email could exist in
-- two tables, and every reference to "a user" also had to carry a role.
--
-- After this migration:
--   users             id, full_name, email (unique for all roles), password,
--                     role, is_verified, token_version, created_by
--   student_profiles  user_id, cohort_id (what only students have)
-- Teachers and admins have no columns of their own, so they need no
-- profile table. Every foreign key that pointed to admins, teachers or
-- students now points to users.
--
-- Ids change: admins are numbered first, then teachers, then students.
-- If an email exists in two of the old tables the INSERT below fails on
-- uq_users_email; merge or rename those accounts first. To list them:
--   SELECT email FROM (SELECT email FROM admins UNION ALL SELECT email FROM teachers
--                      UNION ALL SELECT email FROM students) e GROUP BY email HAVING COUNT(*) > 1;

CREATE TABLE users (
  id INT NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'teacher', 'student') NOT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  token_version INT NOT NULL DEFAULT 0,
  created_by INT DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- only used while migrating, dropped at the end
  legacy_id INT DEFAULT NULL,
  legacy_created_by INT DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role),
  KEY idx_users_created_by (created_by),
  KEY idx_users_legacy (role, legacy_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO users (full_name, email, password, role, is_verified, token_version, created_at, updated_at, legacy_id)
SELECT full_name, email, password, 'admin', is_verified, token_version, created_at, updated_at, id
  FROM admins ORDER BY id;

INSERT INTO users (full_name, email, password, role, is_verified, token_version, created_at, updated_at, legacy_id, legacy_created_by)
SELECT full_name, email, password, 'teacher', is_verified, token_version, created_at, updated_at, id, admin_creator
  FROM teachers ORDER BY id;

INSERT INTO users (full_name, email, password, role, is_verified, token_version, created_at, updated_at, legacy_id, legacy_created_by)
SELECT full_name, email, password, 'student', is_verified, token_version, created_at, updated_at, id, admin_creator
  FROM students ORDER BY id;

UPDATE users u
  JOIN users a ON a.role = 'admin' AND a.legacy_id = u.legacy_created_by
   SET u.created_by = a.id;

CREATE TABLE student_profiles (
  user_id INT NOT NULL,
  cohort_id INT DEFAULT NULL,
  PRIMARY KEY (user_id),
  KEY idx_student_profiles_cohort (cohort_id),
  CONSTRAINT fk_student_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_student_profiles_cohort FOREIGN KEY (cohort_id) REFERENCES cohorts (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO student_profiles (user_id, cohort_id)
SELECT u.id, s.cohort_id
  FROM students s JOIN users u ON u.role = 'student' AND u.legacy_id = s.id;

-- Point every reference at the new ids. Each column is rewritten in two
-- passes (first to the negated new id, then back to positive) so that a
-- new id never collides with an old id still waiting in a unique key.

ALTER TABLE cohorts DROP FOREIGN KEY fk_cohorts_admin;
ALTER TABLE cohorts RENAME COLUMN admin_creator TO created_by;
UPDATE cohorts c JOIN users u ON u.role = 'admin' AND u.legacy_id = c.created_by SET c.created_by = -u.id;
UPDATE cohorts SET created_by = -created_by WHERE created_by < 0;
ALTER TABLE cohorts
  ADD CONSTRAINT fk_cohorts_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE modules DROP FOREIGN KEY fk_modules_editor;
UPDATE modules m JOIN users u ON u.role = 'teacher' AND u.legacy_id = m.editor_id SET m.editor_id = -u.id;
UPDATE modules SET editor_id = -editor_id WHERE editor_id < 0;
ALTER TABLE modules
  ADD CONSTRAINT fk_modules_editor FOREIGN KEY (editor_id) REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE module_teachers DROP FOREIGN KEY fk_mta_teacher;
UPDATE module_teachers x JOIN users u ON u.role = 'teacher' AND u.legacy_id = x.teacher_id SET x.teacher_id = -u.id;
UPDATE module_teachers SET teacher_id = -teacher_id WHERE teacher_id < 0;
ALTER TABLE module_teachers
  ADD CONSTRAINT fk_mta_teacher FOREIGN KEY (teacher_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE cohort_teachers DROP FOREIGN KEY fk_cta_teacher;
UPDATE cohort_teachers x JOIN users u ON u.role = 'teacher' AND u.legacy_id = x.teacher_id SET x.teacher_id = -u.id;
UPDATE cohort_teachers SET teacher_id = -teacher_id WHERE teacher_id < 0;
ALTER TABLE cohort_teachers
  ADD CONSTRAINT fk_cta_teacher FOREIGN KEY (teacher_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE quizzes DROP FOREIGN KEY fk_quizzes_teacher;
UPDATE quizzes x JOIN users u ON u.role = 'teacher' AND u.legacy_id = x.teacher_id SET x.teacher_id = -u.id;
UPDATE quizzes SET teacher_id = -teacher_id WHERE teacher_id < 0;
ALTER TABLE quizzes
  ADD CONSTRAINT fk_quizzes_teacher FOREIGN KEY (teacher_id) REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE assignments DROP FOREIGN KEY fk_assignments_teacher;
UPDATE assignments x JOIN users u ON u.role = 'teacher' AND u.legacy_id = x.teacher_id SET x.teacher_id = -u.id;
UPDATE assignments SET teacher_id = -teacher_id WHERE teacher_id < 0;
ALTER TABLE assignments
  ADD CONSTRAINT fk_assignments_teacher FOREIGN KEY (teacher_id) REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE results DROP FOREIGN KEY fk_results_student;
UPDATE results x JOIN users u ON u.role = 'student' AND u.legacy_id = x.student_id SET x.student_id = -u.id;
UPDATE results SET student_id = -student_id WHERE student_id < 0;
ALTER TABLE results
  ADD CONSTRAINT fk_results_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE student_quizzes DROP FOREIGN KEY fk_sq_student;
UPDATE student_quizzes x JOIN users u ON u.role = 'student' AND u.legacy_id = x.student_id SET x.student_id = -u.id;
UPDATE student_quizzes SET student_id = -student_id WHERE student_id < 0;
ALTER TABLE student_quizzes
  ADD CONSTRAINT fk_sq_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE submissions DROP FOREIGN KEY fk_submission_student;
UPDATE submissions x JOIN users u ON u.role = 'student' AND u.legacy_id = x.student_id SET x.student_id = -u.id;
UPDATE submissions SET student_id = -student_id WHERE student_id < 0;
ALTER TABLE submissions
  ADD CONSTRAINT fk_submission_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE files DROP FOREIGN KEY fk_file_student;
UPDATE files x JOIN users u ON u.role = 'student' AND u.legacy_id = x.student_id SET x.student_id = -u.id;
UPDATE files SET student_id = -student_id WHERE student_id < 0;
ALTER TABLE files
  ADD CONSTRAINT fk_file_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE assignment_results DROP FOREIGN KEY fk_ar_student;
UPDATE assignment_results x JOIN users u ON u.role = 'student' AND u.legacy_id = x.student_id SET x.student_id = -u.id;
UPDATE assignment_results SET student_id = -student_id WHERE student_id < 0;
ALTER TABLE assignment_results
  ADD CONSTRAINT fk_ar_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE document_progress DROP FOREIGN KEY fk_dp_student;
UPDATE document_progress x JOIN users u ON u.role = 'student' AND u.legacy_id = x.student_id SET x.student_id = -u.id;
UPDATE document_progress SET student_id = -student_id WHERE student_id < 0;
ALTER TABLE document_progress
  ADD CONSTRAINT fk_dp_student FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE;

-- Tokens no longer need a role: the user id alone identifies the account.
UPDATE verification_tokens x JOIN users u ON u.role = x.role AND u.legacy_id = x.user_id SET x.user_id = -u.id;
DELETE FROM verification_tokens WHERE user_id > 0; -- tokens of accounts that no longer exist
UPDATE verification_tokens SET user_id = -user_id;
ALTER TABLE verification_tokens
  DROP INDEX idx_verification_user,
  DROP COLUMN role,
  ADD KEY idx_verification_user (user_id, purpose),
  ADD CONSTRAINT fk_verification_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;

-- Session tokens carry the user id, and ids just changed: an old cookie
-- could now name somebody else. Every user gets a token version higher
-- than any version issued before, which ends all existing sessions.
SET @next_token_version = (SELECT COALESCE(MAX(token_version), 0) + 1 FROM users);
UPDATE users SET token_version = @next_token_version;

DROP TABLE students;
DROP TABLE teachers;
DROP TABLE admins;

ALTER TABLE users
  DROP INDEX idx_users_legacy,
  DROP COLUMN legacy_id,
  DROP COLUMN legacy_created_by,
  ADD CONSTRAINT fk_users_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL;
