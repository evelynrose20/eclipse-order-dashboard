USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_development_preferences (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 enabled TINYINT(1) NOT NULL DEFAULT 0,
 frequency ENUM('daily','weekly','biweekly','monthly') NOT NULL DEFAULT 'weekly',
 severity ENUM('minor','moderate','severe') NOT NULL DEFAULT 'minor',
 categories JSON NOT NULL,
 next_offer_at DATETIME NULL,
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_development_invitations (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 development_key VARCHAR(80) NOT NULL,
 snapshot JSON NOT NULL,
 state ENUM('offered','accepted','declined','withdrawn','completed') NOT NULL DEFAULT 'offered',
 case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 remind_at DATETIME NULL, decided_at DATETIME NULL,
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE,
 KEY ix_development_character(character_id,state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('194_hydra_slice_of_life');
