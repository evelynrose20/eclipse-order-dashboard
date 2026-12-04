USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_enterprise_properties (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(120) NOT NULL, location VARCHAR(150) NOT NULL,
 tenure ENUM('rent','purchase','build') NOT NULL,
 price INT UNSIGNED NOT NULL DEFAULT 0, daily_rent INT UNSIGNED NOT NULL DEFAULT 0,
 initial_level TINYINT UNSIGNED NOT NULL DEFAULT 1, max_level TINYINT UNSIGNED NOT NULL DEFAULT 1,
 furnishings_allowed TINYINT NOT NULL DEFAULT 1,
 warehouse_id BIGINT UNSIGNED NULL,
 world_item_id VARCHAR(48) NULL, world_quantity INT UNSIGNED NOT NULL DEFAULT 0,
 workshop_item_id VARCHAR(48) NULL, workshop_quantity INT UNSIGNED NOT NULL DEFAULT 0,
 front_id BIGINT UNSIGNED NULL UNIQUE, available TINYINT NOT NULL DEFAULT 1
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_enterprise_development (
 front_id BIGINT UNSIGNED PRIMARY KEY,
 level TINYINT UNSIGNED NOT NULL DEFAULT 1, shelves INT UNSIGNED NOT NULL DEFAULT 1,
 reputation INT UNSIGNED NOT NULL DEFAULT 0, restricted_charter TINYINT NOT NULL DEFAULT 0,
 property_id BIGINT UNSIGNED NULL UNIQUE,
 ready_at DATETIME NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_enterprise_charter (
 front_id BIGINT UNSIGNED NOT NULL, product_key VARCHAR(160) NOT NULL,
 PRIMARY KEY(front_id,product_key)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_enterprise_petitions (
 record_id BIGINT UNSIGNED PRIMARY KEY, front_id BIGINT UNSIGNED NOT NULL,
 action_type ENUM('establish','property','expand','shelf','goods','service','workforce','category','location') NOT NULL,
 target VARCHAR(160) NOT NULL, payload JSON NOT NULL,
 executed_at DATETIME NULL, INDEX ix_enterprise_petitions(front_id,record_id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_enterprise_reputation (
 front_id BIGINT UNSIGNED NOT NULL, source_key VARCHAR(100) NOT NULL,
 delta INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(front_id,source_key)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_enterprise_employment (
 front_id BIGINT UNSIGNED NOT NULL, character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 state ENUM('pending','accepted','declined','withdrawn') NOT NULL DEFAULT 'pending',
 PRIMARY KEY(front_id,character_id)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('149_hydra_enterprise_development');
