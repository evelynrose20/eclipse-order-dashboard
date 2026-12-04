USE eclipse_order;
SET @image_type := (SELECT DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='order_encounters' AND COLUMN_NAME='map_image_url');
SET @image_ddl := IF(@image_type='longtext','SELECT 1','ALTER TABLE order_encounters MODIFY COLUMN map_image_url LONGTEXT NULL');
PREPARE image_stmt FROM @image_ddl;
EXECUTE image_stmt;
DEALLOCATE PREPARE image_stmt;
INSERT IGNORE INTO schema_migrations(version) VALUES('177_hydra_map_images');
