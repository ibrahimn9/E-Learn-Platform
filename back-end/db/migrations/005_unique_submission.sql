-- 005 - One submission per student and assignment.
-- Keep the most recent submission of each pair, then enforce uniqueness;
-- a student replaces their submission instead of adding new ones.

DELETE s1 FROM submission s1
  JOIN submission s2
    ON s1.assignmentId = s2.assignmentId AND s1.studentId = s2.studentId AND s1.id < s2.id;

ALTER TABLE submission
  ADD UNIQUE KEY uq_submission_assignment_student (assignmentId, studentId);
