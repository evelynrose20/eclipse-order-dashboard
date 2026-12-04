USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_location_conditions (
 settlement_id BIGINT UNSIGNED PRIMARY KEY,
 structural_condition TINYINT UNSIGNED NOT NULL DEFAULT 70,
 security TINYINT UNSIGNED NOT NULL DEFAULT 50,
 prosperity TINYINT UNSIGNED NOT NULL DEFAULT 50,
 supplies TINYINT UNSIGNED NOT NULL DEFAULT 50,
 stability TINYINT UNSIGNED NOT NULL DEFAULT 70
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_regional_businesses (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 settlement_id BIGINT UNSIGNED NOT NULL,
 name VARCHAR(120) NOT NULL,
 kind ENUM('vineyard','mine','inn','lumber_mill','farm','outpost','other') NOT NULL,
 level TINYINT UNSIGNED NOT NULL DEFAULT 1,
 condition_pct TINYINT UNSIGNED NOT NULL DEFAULT 100,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 output_quantity INT UNSIGNED NOT NULL DEFAULT 0,
 income INT UNSIGNED NOT NULL DEFAULT 0,
 operating_cost INT UNSIGNED NOT NULL DEFAULT 0,
 upgrade_material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 upgrade_quantity INT UNSIGNED NOT NULL DEFAULT 5,
 enabled TINYINT(1) NOT NULL DEFAULT 1,
 last_cycle_date DATE NULL,
 FOREIGN KEY(material_id) REFERENCES fc_materials(id),
 FOREIGN KEY(upgrade_material_id) REFERENCES fc_materials(id),
 KEY(settlement_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS hydra_regional_business_history (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 business_id BIGINT UNSIGNED NOT NULL,
 action ENUM('production','upgrade','repair') NOT NULL,
 quantity INT UNSIGNED NOT NULL DEFAULT 0,
 income INT UNSIGNED NOT NULL DEFAULT 0,
 expense INT UNSIGNED NOT NULL DEFAULT 0,
 actor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(business_id) REFERENCES hydra_regional_businesses(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_regional_relations (
 faction_id VARCHAR(45) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 stance ENUM('allied','friendly','neutral','strained','hostile') NOT NULL DEFAULT 'neutral',
 threat ENUM('low','moderate','high') NOT NULL DEFAULT 'low',
 notes VARCHAR(2000) NOT NULL DEFAULT '',
 FOREIGN KEY(faction_id) REFERENCES order_factions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations(version) VALUES('169_hydra_regional_holdings');
