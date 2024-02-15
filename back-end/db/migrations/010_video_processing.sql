-- 010 - Background video processing: an uploaded MOOC stays "processing"
-- until the job has transcoded it and extracted its thumbnail.

ALTER TABLE moocs
  ADD COLUMN status ENUM('processing', 'ready', 'failed') NOT NULL DEFAULT 'ready' AFTER thumbnail,
  ADD COLUMN duration_seconds INT UNSIGNED NULL AFTER status,
  ADD COLUMN processing_error VARCHAR(255) NULL AFTER duration_seconds,
  ADD KEY idx_moocs_module_status (idModule, status);
