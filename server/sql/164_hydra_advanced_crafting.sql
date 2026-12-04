USE eclipse_order;
CREATE TABLE IF NOT EXISTS fc_crafting_stations (
 id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 level TINYINT UNSIGNED NOT NULL DEFAULT 1,
 enabled TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO fc_crafting_stations(id,name) VALUES ('forge','Forge'),('laboratory','Alchemy laboratory'),('loom','Loom'),('workbench','Artisan workbench'),('kitchen','Kitchen');
CREATE TABLE IF NOT EXISTS fc_advanced_blueprints (
 kind ENUM('recipe','equipment') NOT NULL,
 blueprint_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 discovery ENUM('public','study','taught') NOT NULL DEFAULT 'public',
 station_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 station_level TINYINT UNSIGNED NOT NULL DEFAULT 1,
 quality_enabled TINYINT(1) NOT NULL DEFAULT 0,
 PRIMARY KEY(kind,blueprint_id),
 FOREIGN KEY(station_id) REFERENCES fc_crafting_stations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS character_blueprint_knowledge (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 kind ENUM('recipe','equipment') NOT NULL,
 blueprint_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 learned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(character_id,kind,blueprint_id),
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS fc_crafting_lessons (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 mentor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 student_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 kind ENUM('recipe','equipment') NOT NULL,
 blueprint_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 state ENUM('pending','accepted','declined') NOT NULL DEFAULT 'pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY lesson_once(mentor_id,student_id,kind,blueprint_id),
 FOREIGN KEY(mentor_id) REFERENCES characters(id) ON DELETE CASCADE,
 FOREIGN KEY(student_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS fc_craft_quality_log (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 kind ENUM('recipe','equipment') NOT NULL,
 blueprint_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 quantity INT UNSIGNED NOT NULL,
 quality ENUM('normal','fine','superior','exceptional','masterwork') NOT NULL,
 equipment_item_id BIGINT UNSIGNED NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE,
 KEY character_history(character_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations(version) VALUES('164_hydra_advanced_crafting');
