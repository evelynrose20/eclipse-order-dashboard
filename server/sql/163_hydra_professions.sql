USE eclipse_order;
CREATE TABLE IF NOT EXISTS fc_professions (
 id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 description VARCHAR(450) NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO fc_professions(id,name,description) VALUES
 ('carpenter','Carpenter','Woodwork and furnishings'),('blacksmith','Blacksmith','Weapons, tools and metalwork'),('armorer','Armorer','Protective equipment'),('goldsmith','Goldsmith','Jewellery and fine components'),('leatherworker','Leatherworker','Leather goods'),('weaver','Weaver','Clothing and fabrics'),('alchemist','Alchemist','Potions and reagents'),('culinarian','Culinarian','Food and provisions');
CREATE TABLE IF NOT EXISTS character_professions (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 profession_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 xp INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(character_id,profession_id),
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE,
 FOREIGN KEY(profession_id) REFERENCES fc_professions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS fc_profession_blueprints (
 kind ENUM('recipe','equipment') NOT NULL,
 blueprint_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 profession_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 required_level TINYINT UNSIGNED NOT NULL DEFAULT 1,
 xp_reward SMALLINT UNSIGNED NOT NULL DEFAULT 10,
 PRIMARY KEY(kind,blueprint_id),
 FOREIGN KEY(profession_id) REFERENCES fc_professions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations(version) VALUES('163_hydra_professions');
