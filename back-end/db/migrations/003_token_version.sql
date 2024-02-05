-- 003 - Session invalidation.
-- Every JWT embeds the user's tokenVersion; incrementing it (logout,
-- password reset) revokes all sessions issued before.

ALTER TABLE admins ADD COLUMN tokenVersion INT NOT NULL DEFAULT 0;
ALTER TABLE teachers ADD COLUMN tokenVersion INT NOT NULL DEFAULT 0;
ALTER TABLE students ADD COLUMN tokenVersion INT NOT NULL DEFAULT 0;
