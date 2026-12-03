USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_genesis_assignments (
 chapter TINYINT UNSIGNED NOT NULL, investigation TINYINT UNSIGNED NOT NULL,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 role VARCHAR(24) NOT NULL,
 PRIMARY KEY(chapter,investigation,character_id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_genesis_trials (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 participant_type ENUM('npc','player') NOT NULL,
 participant_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 name VARCHAR(140) NOT NULL,
 chapter TINYINT UNSIGNED NOT NULL,
 state ENUM('pending','approved','inconclusive','observing','successful','unsuccessful','withdrawn') NOT NULL,
 first_roll TINYINT UNSIGNED NULL,
 final_roll TINYINT UNSIGNED NULL,
 first_chance TINYINT UNSIGNED NOT NULL,
 final_chance TINYINT UNSIGNED NOT NULL,
 observation_due DATETIME NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_genesis_trial_participant(participant_type,participant_id,state)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_genesis_final_votes (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 voted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('147_hydra_genesis_trials');
