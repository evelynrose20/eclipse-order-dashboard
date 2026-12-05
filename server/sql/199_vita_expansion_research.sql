-- Project VITA II and III: seeded RNA research tracks and material requirements.
USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_vita_research_tracks(
 code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 title VARCHAR(160) NOT NULL,
 description TEXT NOT NULL,
 rna_project_id BIGINT UNSIGNED NULL UNIQUE,
 unlocked_at DATETIME NULL,
 FOREIGN KEY(rna_project_id) REFERENCES hydra_rna_projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO hydra_vita_research_tracks(code,title,description) VALUES
('reservoir-expansion','Project VITA II — Expanded Preservation','Research reinforced alchemical storage frameworks that allow the permanent preservation vessels to hold more sealed samples.'),
('production-research','Project VITA III — Production Optimization','Study safe, consensual chamber equipment calibration and biological output efficiency to unlock earned daily production upgrades for individual character profiles.');
CREATE TABLE IF NOT EXISTS hydra_vita_track_inputs(
 track_code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 phase_index INT UNSIGNED NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 required_quantity INT UNSIGNED NOT NULL,
 contributed_quantity INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(track_code,phase_index,material_id),
 FOREIGN KEY(track_code) REFERENCES hydra_vita_research_tracks(code),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_vita_track_inputs(track_code,phase_index,material_id,required_quantity) VALUES
('reservoir-expansion',0,'iron-ingot',3),
('reservoir-expansion',0,'moonstone',2),
('reservoir-expansion',1,'veiled-essence',3),
('reservoir-expansion',1,'iron-ingot',4),
('reservoir-expansion',2,'moonstone',3),
('reservoir-expansion',2,'veiled-essence',2),
('production-research',0,'chamber-breast-milk',1),
('production-research',0,'chamber-secondary-fluid',1),
('production-research',1,'wild-herbs',4),
('production-research',1,'veiled-essence',3),
('production-research',2,'moonstone',3),
('production-research',2,'iron-ingot',5);
SET @vita199 := (SELECT IF(COUNT(*)=0,'ALTER TABLE hydra_vita_tanks ADD COLUMN upgrade_level TINYINT UNSIGNED NOT NULL DEFAULT 0','DO 0') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_vita_tanks' AND COLUMN_NAME='upgrade_level');
PREPARE v199 FROM @vita199; EXECUTE v199; DEALLOCATE PREPARE v199;
INSERT IGNORE INTO schema_migrations(version) VALUES('199_vita_expansion_research');
