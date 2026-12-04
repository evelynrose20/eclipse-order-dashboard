USE eclipse_order;
SET @map_col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='order_encounters' AND COLUMN_NAME='tactical_state');
SET @map_ddl := IF(@map_col=0,'ALTER TABLE order_encounters ADD COLUMN tactical_state JSON NULL','SELECT 1');
PREPARE map_stmt FROM @map_ddl;
EXECUTE map_stmt;
DEALLOCATE PREPARE map_stmt;
INSERT IGNORE INTO schema_migrations(version) VALUES('175_hydra_battlemap');
