-- 002 - Verification / password-reset tokens get a purpose and an expiry
-- date, and only a SHA-256 hash of the token is stored from now on.
-- Existing tokens were stored in clear text, so they are invalidated.

DELETE FROM verificationToken;

ALTER TABLE verificationToken
  ADD COLUMN purpose ENUM('verify', 'reset') NOT NULL DEFAULT 'verify' AFTER role,
  ADD COLUMN expires_at DATETIME NOT NULL AFTER purpose,
  MODIFY token CHAR(64) NOT NULL;
