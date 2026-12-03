USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_blood_npc_donors (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(120) NOT NULL,
 reserve_points DECIMAL(8,4) NOT NULL DEFAULT 100,
 updated_at DATETIME(3) NOT NULL,
 active TINYINT(1) NOT NULL DEFAULT 1,
 created_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 UNIQUE KEY uq_blood_npc_name(name)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_blood_production (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 donor_type ENUM('npc','thrall') NOT NULL,
 donor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 donor_account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 requested_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 state ENUM('pending','completed','declined','withdrawn') NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 resolved_at DATETIME NULL,
 INDEX ix_blood_production_donor(donor_id,state),
 INDEX ix_blood_production_account(donor_account_id,state)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('143_hydra_blood_production');
