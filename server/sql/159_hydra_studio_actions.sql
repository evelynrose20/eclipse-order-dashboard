USE eclipse_order;
SET @director_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_studio_assignments' AND COLUMN_NAME='director_id');
SET @director_ddl := IF(@director_exists=0,'ALTER TABLE hydra_studio_assignments ADD COLUMN director_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL','SELECT 1');
PREPARE director_stmt FROM @director_ddl; EXECUTE director_stmt; DEALLOCATE PREPARE director_stmt;
INSERT INTO schema_migrations(version) VALUES('159_hydra_studio_actions') ON DUPLICATE KEY UPDATE version=VALUES(version);
