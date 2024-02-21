-- 015 - Profile pictures: the URL of the account's avatar (/avatars/<file>),
-- or NULL for the initials.

ALTER TABLE users ADD COLUMN avatar VARCHAR(255) NULL AFTER email;
