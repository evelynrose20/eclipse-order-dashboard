-- Project VITA I research reagents and enduring certification.
USE eclipse_order;
SET @v198 := (SELECT IF(COUNT(*)=0,'ALTER TABLE hydra_vita_project ADD COLUMN unlocked_at DATETIME NULL','DO 0') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_vita_project' AND COLUMN_NAME='unlocked_at');
PREPARE v198_stmt FROM @v198; EXECUTE v198_stmt; DEALLOCATE PREPARE v198_stmt;
CREATE TABLE IF NOT EXISTS hydra_vita_research_inputs (
 phase_index INT UNSIGNED NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 required_quantity INT UNSIGNED NOT NULL,
 contributed_quantity INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(phase_index,material_id),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_vita_research_inputs(phase_index,material_id,required_quantity) VALUES
(0,'chamber-breast-milk',1),(0,'chamber-secondary-fluid',1),
(1,'moonstone',2),(1,'veiled-essence',2),
(2,'iron-ingot',3);
INSERT IGNORE INTO schema_migrations(version) VALUES('198_vita_research_materials');
