-- 019 - Audit log: who did what to which account, cohort, class or module.
-- The actor's name and the record's label are copied, so an entry still
-- reads well once the account or the record is deleted.

CREATE TABLE audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT NULL,
  actor_name VARCHAR(255) NOT NULL,
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(32) NOT NULL,
  entity_id INT NULL,
  summary VARCHAR(500) NOT NULL,
  ip VARCHAR(45) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_log_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL,
  INDEX idx_audit_log_created (created_at),
  INDEX idx_audit_log_entity (entity_type, entity_id),
  INDEX idx_audit_log_action (action)
);
