USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_character_conditions (
 id CHAR(36) PRIMARY KEY,
 character_id CHAR(36) NOT NULL,
 encounter_id CHAR(36) NOT NULL,
 source_roll_id BIGINT NOT NULL,
 name VARCHAR(60) NOT NULL,
 description TEXT NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 resolved_at TIMESTAMP NULL DEFAULT NULL,
 INDEX(character_id,resolved_at),
 UNIQUE KEY condition_source(source_roll_id,character_id,name)
);
INSERT IGNORE INTO schema_migrations(version) VALUES('181_hydra_combat_conditions');
