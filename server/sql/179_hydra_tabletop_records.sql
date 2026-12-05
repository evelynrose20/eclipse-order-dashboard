USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_dice_macros (
 account_id VARCHAR(36) NOT NULL PRIMARY KEY,
 macros_json JSON NOT NULL
);
CREATE TABLE IF NOT EXISTS hydra_character_journals (
 account_id VARCHAR(36) NOT NULL,
 character_id VARCHAR(36) NOT NULL,
 notes TEXT NOT NULL,
 PRIMARY KEY(account_id,character_id)
);
CREATE TABLE IF NOT EXISTS hydra_encounter_handouts (
 id CHAR(36) NOT NULL PRIMARY KEY,
 encounter_id CHAR(36) NOT NULL,
 title VARCHAR(120) NOT NULL,
 body TEXT NOT NULL,
 revealed TINYINT(1) NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX (encounter_id)
);
INSERT IGNORE INTO schema_migrations(version) VALUES('179_hydra_tabletop_records');
