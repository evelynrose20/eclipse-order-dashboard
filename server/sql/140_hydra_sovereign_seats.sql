USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_sovereign_seats (
 seat_number TINYINT UNSIGNED PRIMARY KEY,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL UNIQUE,
 CONSTRAINT fk_hydra_sovereign_character FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE SET NULL,
 CHECK(seat_number IN (1,2))
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_sovereign_seats(seat_number) VALUES(1),(2);
CREATE TABLE IF NOT EXISTS hydra_sovereign_history (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 seat_number TINYINT UNSIGNED NOT NULL,
 previous_character_id CHAR(36) NULL,
 new_character_id CHAR(36) NULL,
 actor_id CHAR(36) NOT NULL,
 changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('140_hydra_sovereign_seats');
