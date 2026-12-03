USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_household_residents (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(120) NOT NULL,
 occupation VARCHAR(80) NOT NULL DEFAULT 'Resident',
 origin_zone VARCHAR(48) NULL,
 assignment ENUM('unassigned','blood','industry','agriculture') NOT NULL DEFAULT 'unassigned',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 recruited_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_recruitment_runs (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 zone_id VARCHAR(48) NOT NULL,
 expedition_day DATE NOT NULL,
 resident_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 UNIQUE KEY uq_recruitment_day(account_id,expedition_day)
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_household_residents(id,name,occupation,assignment)
 SELECT id,name,'Donor',IF(active=1,'blood','unassigned') FROM hydra_blood_npc_donors;
INSERT IGNORE INTO schema_migrations(version) VALUES('144_hydra_npc_recruitment');
