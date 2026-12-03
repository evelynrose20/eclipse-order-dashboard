USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_second_birth (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 candidate_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 sponsor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 candidate_account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 sponsor_account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 stage TINYINT UNSIGNED NOT NULL DEFAULT 1,
 state ENUM('pending','active','paused','declined','withdrawn','completed','failed') NOT NULL DEFAULT 'pending',
 approvals JSON NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX ix_birth_candidate(candidate_id,state),
 INDEX ix_birth_sponsor(sponsor_id,state)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('142_hydra_second_birth');
