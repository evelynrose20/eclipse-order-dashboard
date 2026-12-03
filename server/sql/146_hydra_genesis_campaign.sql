USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_genesis_campaign (
 id TINYINT UNSIGNED PRIMARY KEY,
 state ENUM('planned','active','paused','completed') NOT NULL DEFAULT 'planned',
 chapter TINYINT UNSIGNED NOT NULL DEFAULT 0,
 elapsed_seconds INT UNSIGNED NOT NULL DEFAULT 0,
 active_since DATETIME NULL,
 started_at DATETIME NULL,
 completed_at DATETIME NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_genesis_campaign(id) VALUES(1);
CREATE TABLE IF NOT EXISTS hydra_genesis_findings (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 chapter TINYINT UNSIGNED NOT NULL,
 investigation TINYINT UNSIGNED NOT NULL,
 role VARCHAR(24) NOT NULL,
 roll TINYINT UNSIGNED NOT NULL,
 outcome ENUM('breakthrough','progress','setback') NOT NULL,
 actor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_genesis_findings(chapter,investigation,recorded_at)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_genesis_family (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 dependent_id BIGINT UNSIGNED NOT NULL,
 parent_a CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 parent_b CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 carrier CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 owner_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 approvals JSON NOT NULL,
 state ENUM('pending','confirmed','withdrawn') NOT NULL DEFAULT 'pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_genesis_dependent(dependent_id)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('146_hydra_genesis_campaign');
