-- 016 - Notifications: what students are told about (a new quiz or
-- assignment in one of their modules, a grade), shown in the app until
-- read, and whether each account also wants them by email.

CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type ENUM('quiz', 'assignment', 'grade') NOT NULL,
  title VARCHAR(255) NOT NULL,
  body VARCHAR(500) NULL,
  -- where the notification leads, relative to the user's area
  -- (e.g. "modules/4/quiz" opens /student/<id>/modules/4/quiz)
  link VARCHAR(255) NULL,
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  INDEX idx_notifications_user_created (user_id, created_at),
  INDEX idx_notifications_user_unread (user_id, read_at)
);

ALTER TABLE users ADD COLUMN email_notifications TINYINT(1) NOT NULL DEFAULT 1 AFTER avatar;
