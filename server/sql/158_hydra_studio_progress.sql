USE eclipse_order;
SET @studio_flags_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_studio_assignments' AND COLUMN_NAME='quest_flags');
SET @studio_flags_ddl := IF(@studio_flags_exists=0,'ALTER TABLE hydra_studio_assignments ADD COLUMN quest_flags JSON NULL','SELECT 1');
PREPARE studio_flags_stmt FROM @studio_flags_ddl; EXECUTE studio_flags_stmt; DEALLOCATE PREPARE studio_flags_stmt;
CREATE TABLE IF NOT EXISTS hydra_studio_history (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 assignment_id BIGINT UNSIGNED NOT NULL,
 from_node VARCHAR(64) NOT NULL,to_node VARCHAR(64) NOT NULL,roll TINYINT UNSIGNED NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(assignment_id) REFERENCES hydra_studio_assignments(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO schema_migrations(version) VALUES('158_hydra_studio_progress') ON DUPLICATE KEY UPDATE version=VALUES(version);
