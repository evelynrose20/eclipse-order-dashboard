USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_genesis_founder_samples (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_genesis_birth_links (
 trial_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 family_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL UNIQUE
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('148_hydra_genesis_founders');
