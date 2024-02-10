-- 007 - Remaining integrity constraints.
--
-- 1. One evaluation per student and assignment (keep the newest).
-- 2. Verification tokens are unique and looked up by (user, role, purpose).
-- 3. An email belongs to one account only, across admins, teachers and
--    students. Each table already has UNIQUE(email); the triggers below
--    reject an email that is used in one of the other two tables.

DELETE r1 FROM assignmentResult r1
  JOIN assignmentResult r2
    ON r1.assignmentId = r2.assignmentId AND r1.studentId = r2.studentId AND r1.id < r2.id;

ALTER TABLE assignmentResult
  ADD UNIQUE KEY uq_ar_assignment_student (assignmentId, studentId);

DELETE t1 FROM verificationToken t1
  JOIN verificationToken t2 ON t1.token = t2.token AND t1.id < t2.id;

ALTER TABLE verificationToken
  DROP INDEX idx_verification_token,
  ADD UNIQUE KEY uq_verification_token (token),
  ADD KEY idx_verification_user (idUser, role, purpose);

CREATE TRIGGER trg_admins_email_ins BEFORE INSERT ON admins FOR EACH ROW
BEGIN
  IF EXISTS (SELECT 1 FROM teachers WHERE email = NEW.email)
     OR EXISTS (SELECT 1 FROM students WHERE email = NEW.email) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'email_in_use';
  END IF;
END;

CREATE TRIGGER trg_admins_email_upd BEFORE UPDATE ON admins FOR EACH ROW
BEGIN
  IF NEW.email <> OLD.email AND (
       EXISTS (SELECT 1 FROM teachers WHERE email = NEW.email)
       OR EXISTS (SELECT 1 FROM students WHERE email = NEW.email)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'email_in_use';
  END IF;
END;

CREATE TRIGGER trg_teachers_email_ins BEFORE INSERT ON teachers FOR EACH ROW
BEGIN
  IF EXISTS (SELECT 1 FROM admins WHERE email = NEW.email)
     OR EXISTS (SELECT 1 FROM students WHERE email = NEW.email) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'email_in_use';
  END IF;
END;

CREATE TRIGGER trg_teachers_email_upd BEFORE UPDATE ON teachers FOR EACH ROW
BEGIN
  IF NEW.email <> OLD.email AND (
       EXISTS (SELECT 1 FROM admins WHERE email = NEW.email)
       OR EXISTS (SELECT 1 FROM students WHERE email = NEW.email)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'email_in_use';
  END IF;
END;

CREATE TRIGGER trg_students_email_ins BEFORE INSERT ON students FOR EACH ROW
BEGIN
  IF EXISTS (SELECT 1 FROM admins WHERE email = NEW.email)
     OR EXISTS (SELECT 1 FROM teachers WHERE email = NEW.email) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'email_in_use';
  END IF;
END;

CREATE TRIGGER trg_students_email_upd BEFORE UPDATE ON students FOR EACH ROW
BEGIN
  IF NEW.email <> OLD.email AND (
       EXISTS (SELECT 1 FROM admins WHERE email = NEW.email)
       OR EXISTS (SELECT 1 FROM teachers WHERE email = NEW.email)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'email_in_use';
  END IF;
END;
