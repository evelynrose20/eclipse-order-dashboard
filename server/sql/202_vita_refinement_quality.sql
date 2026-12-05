-- VITA refinery quality stays attached to individual products through Workshop transfer.
USE eclipse_order;
SET @q202 := (SELECT IF(COUNT(*)=0,
 "ALTER TABLE hydra_vita_refine_jobs ADD COLUMN quality ENUM('normal','fine','superior','exceptional') NOT NULL DEFAULT 'normal'",
 'DO 0') FROM information_schema.COLUMNS
 WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_vita_refine_jobs' AND COLUMN_NAME='quality');
PREPARE q202_stmt FROM @q202; EXECUTE q202_stmt; DEALLOCATE PREPARE q202_stmt;
CREATE TABLE IF NOT EXISTS hydra_vita_refine_quality_stock (
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 quality ENUM('normal','fine','superior','exceptional') NOT NULL,
 quantity INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(material_id,quality),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
-- One-time migration of existing refined output into the normal quality bucket.
SET @migrate202 := (SELECT COUNT(*)=0 FROM schema_migrations WHERE version='202_vita_refinement_quality');
INSERT INTO hydra_vita_refine_quality_stock(material_id,quality,quantity)
 SELECT material_id,'normal',quantity FROM hydra_vita_refine_stock WHERE quantity>0 AND @migrate202=1
 ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity);
INSERT IGNORE INTO schema_migrations(version) VALUES('202_vita_refinement_quality');
