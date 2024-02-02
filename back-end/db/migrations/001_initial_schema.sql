-- 001 - Initial schema of the E-Learn platform.
-- Reconstructed from the queries used by the models so a fresh clone can
-- create a working database.

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fullName VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  isVerified BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE KEY uq_admins_email (email)
);

CREATE TABLE IF NOT EXISTS classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  specialty VARCHAR(100) NOT NULL,
  UNIQUE KEY uq_classes_name_specialty (name, specialty)
);

CREATE TABLE IF NOT EXISTS cohorts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  groupeNumber INT NOT NULL,
  idClass INT NOT NULL,
  adminCreator INT NULL,
  UNIQUE KEY uq_cohorts_class_group (idClass, groupeNumber),
  CONSTRAINT fk_cohorts_class FOREIGN KEY (idClass) REFERENCES classes (id),
  CONSTRAINT fk_cohorts_admin FOREIGN KEY (adminCreator) REFERENCES admins (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS teachers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fullName VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  isVerified BOOLEAN NOT NULL DEFAULT FALSE,
  adminCreator INT NULL,
  UNIQUE KEY uq_teachers_email (email),
  CONSTRAINT fk_teachers_admin FOREIGN KEY (adminCreator) REFERENCES admins (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fullName VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  isVerified BOOLEAN NOT NULL DEFAULT FALSE,
  adminCreator INT NULL,
  idCohorte INT NULL,
  UNIQUE KEY uq_students_email (email),
  CONSTRAINT fk_students_admin FOREIGN KEY (adminCreator) REFERENCES admins (id) ON DELETE SET NULL,
  CONSTRAINT fk_students_cohort FOREIGN KEY (idCohorte) REFERENCES cohorts (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS verificationToken (
  id INT AUTO_INCREMENT PRIMARY KEY,
  idUser INT NOT NULL,
  token VARCHAR(255) NOT NULL,
  role ENUM('admin', 'teacher', 'student') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_verification_token (token)
);

CREATE TABLE IF NOT EXISTS cohorte_teacher_association (
  idTeacher INT NOT NULL,
  idCohorte INT NOT NULL,
  PRIMARY KEY (idTeacher, idCohorte),
  CONSTRAINT fk_cta_teacher FOREIGN KEY (idTeacher) REFERENCES teachers (id) ON DELETE CASCADE,
  CONSTRAINT fk_cta_cohort FOREIGN KEY (idCohorte) REFERENCES cohorts (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS modules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  semester VARCHAR(5) NOT NULL,
  description TEXT NULL,
  idEditor INT NULL,
  CONSTRAINT fk_modules_editor FOREIGN KEY (idEditor) REFERENCES teachers (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS module_teacher_association (
  idTeacher INT NOT NULL,
  idModule INT NOT NULL,
  PRIMARY KEY (idTeacher, idModule),
  CONSTRAINT fk_mta_teacher FOREIGN KEY (idTeacher) REFERENCES teachers (id) ON DELETE CASCADE,
  CONSTRAINT fk_mta_module FOREIGN KEY (idModule) REFERENCES modules (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS class_module_association (
  idModule INT NOT NULL,
  idClass INT NOT NULL,
  PRIMARY KEY (idModule, idClass),
  CONSTRAINT fk_cma_module FOREIGN KEY (idModule) REFERENCES modules (id) ON DELETE CASCADE,
  CONSTRAINT fk_cma_class FOREIGN KEY (idClass) REFERENCES classes (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS module_cohorte_association (
  idModule INT NOT NULL,
  idCohorte INT NOT NULL,
  PRIMARY KEY (idModule, idCohorte),
  CONSTRAINT fk_mca_module FOREIGN KEY (idModule) REFERENCES modules (id) ON DELETE CASCADE,
  CONSTRAINT fk_mca_cohort FOREIGN KEY (idCohorte) REFERENCES cohorts (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chapters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  idModule INT NOT NULL,
  CONSTRAINT fk_chapters_module FOREIGN KEY (idModule) REFERENCES modules (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS documents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  type VARCHAR(50) NOT NULL,
  file VARCHAR(500) NOT NULL,
  idChapter INT NOT NULL,
  CONSTRAINT fk_documents_chapter FOREIGN KEY (idChapter) REFERENCES chapters (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS moocs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  link VARCHAR(500) NOT NULL,
  idModule INT NOT NULL,
  CONSTRAINT fk_moocs_module FOREIGN KEY (idModule) REFERENCES modules (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resources (
  id INT AUTO_INCREMENT PRIMARY KEY,
  description TEXT NULL,
  type VARCHAR(20) NOT NULL,
  link VARCHAR(1000) NOT NULL,
  idModule INT NOT NULL,
  CONSTRAINT fk_resources_module FOREIGN KEY (idModule) REFERENCES modules (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quizzes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quizName VARCHAR(255) NOT NULL,
  teacherId INT NULL,
  moduleId INT NOT NULL,
  duration INT NULL,
  timeBegin TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  timeEnd DATETIME NULL,
  CONSTRAINT fk_quizzes_teacher FOREIGN KEY (teacherId) REFERENCES teachers (id) ON DELETE SET NULL,
  CONSTRAINT fk_quizzes_module FOREIGN KEY (moduleId) REFERENCES modules (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quizId INT NOT NULL,
  questionText TEXT NOT NULL,
  note DOUBLE NOT NULL DEFAULT 1,
  CONSTRAINT fk_questions_quiz FOREIGN KEY (quizId) REFERENCES quizzes (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  questionId INT NOT NULL,
  isCorrect BOOLEAN NOT NULL DEFAULT FALSE,
  optionText TEXT NOT NULL,
  CONSTRAINT fk_options_question FOREIGN KEY (questionId) REFERENCES questions (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS student_quizzes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  studentId INT NOT NULL,
  quizId INT NOT NULL,
  quizTaken BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_sq_student FOREIGN KEY (studentId) REFERENCES students (id) ON DELETE CASCADE,
  CONSTRAINT fk_sq_quiz FOREIGN KEY (quizId) REFERENCES quizzes (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  quizId INT NOT NULL,
  studentId INT NOT NULL,
  score DOUBLE NOT NULL DEFAULT 0,
  UNIQUE KEY uq_results_quiz_student (quizId, studentId),
  CONSTRAINT fk_results_quiz FOREIGN KEY (quizId) REFERENCES quizzes (id) ON DELETE CASCADE,
  CONSTRAINT fk_results_student FOREIGN KEY (studentId) REFERENCES students (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  teacherId INT NULL,
  moduleId INT NOT NULL,
  timeBegin TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  timeEnd DATETIME NULL,
  uploadedLink VARCHAR(500) NULL,
  CONSTRAINT fk_assignments_teacher FOREIGN KEY (teacherId) REFERENCES teachers (id) ON DELETE SET NULL,
  CONSTRAINT fk_assignments_module FOREIGN KEY (moduleId) REFERENCES modules (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS file (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fileType ENUM('assignment', 'submission') NOT NULL,
  assignmentId INT NOT NULL,
  studentId INT NULL,
  fileName VARCHAR(255) NOT NULL,
  fileUrl VARCHAR(500) NOT NULL,
  CONSTRAINT fk_file_assignment FOREIGN KEY (assignmentId) REFERENCES assignments (id) ON DELETE CASCADE,
  CONSTRAINT fk_file_student FOREIGN KEY (studentId) REFERENCES students (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS submission (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assignmentId INT NOT NULL,
  studentId INT NOT NULL,
  taken BOOLEAN NOT NULL DEFAULT FALSE,
  submitLink VARCHAR(500) NULL,
  CONSTRAINT fk_submission_assignment FOREIGN KEY (assignmentId) REFERENCES assignments (id) ON DELETE CASCADE,
  CONSTRAINT fk_submission_student FOREIGN KEY (studentId) REFERENCES students (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignmentResult (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assignmentId INT NOT NULL,
  studentId INT NOT NULL,
  status VARCHAR(100) NOT NULL,
  CONSTRAINT fk_ar_assignment FOREIGN KEY (assignmentId) REFERENCES assignments (id) ON DELETE CASCADE,
  CONSTRAINT fk_ar_student FOREIGN KEY (studentId) REFERENCES students (id) ON DELETE CASCADE
);
