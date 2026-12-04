USE eclipse_order;
CREATE TABLE IF NOT EXISTS fc_garden_cultivars (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 name VARCHAR(100) NOT NULL,
 generation INT UNSIGNED NOT NULL DEFAULT 0,
 parent_a BIGINT UNSIGNED NULL,parent_b BIGINT UNSIGNED NULL,
 vigor TINYINT UNSIGNED NOT NULL DEFAULT 50,
 hardiness TINYINT UNSIGNED NOT NULL DEFAULT 50,
 fertility TINYINT UNSIGNED NOT NULL DEFAULT 50,
 environment ENUM('temperate','cool','warm') NOT NULL DEFAULT 'temperate',
 growth_rate TINYINT UNSIGNED NOT NULL DEFAULT 5,
 base_yield TINYINT UNSIGNED NOT NULL DEFAULT 2,
 mutation VARCHAR(40) NOT NULL DEFAULT '',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(material_id) REFERENCES fc_materials(id),
 FOREIGN KEY(parent_a) REFERENCES fc_garden_cultivars(id),
 FOREIGN KEY(parent_b) REFERENCES fc_garden_cultivars(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS fc_garden_seed_bank (
 cultivar_id BIGINT UNSIGNED PRIMARY KEY,quantity INT UNSIGNED NOT NULL DEFAULT 0,
 FOREIGN KEY(cultivar_id) REFERENCES fc_garden_cultivars(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS fc_garden_bed_genetics (
 plot_id TINYINT UNSIGNED PRIMARY KEY,cultivar_id BIGINT UNSIGNED NOT NULL,
 environment ENUM('temperate','cool','warm') NOT NULL DEFAULT 'temperate',
 FOREIGN KEY(plot_id) REFERENCES fc_garden_plots(id),
 FOREIGN KEY(cultivar_id) REFERENCES fc_garden_cultivars(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS fc_garden_crosses (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 plot_a TINYINT UNSIGNED NOT NULL,plot_b TINYINT UNSIGNED NOT NULL,
 parent_a BIGINT UNSIGNED NOT NULL,parent_b BIGINT UNSIGNED NOT NULL,
 offspring BIGINT UNSIGNED NOT NULL,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(parent_a) REFERENCES fc_garden_cultivars(id),
 FOREIGN KEY(parent_b) REFERENCES fc_garden_cultivars(id),
 FOREIGN KEY(offspring) REFERENCES fc_garden_cultivars(id)
) ENGINE=InnoDB;
INSERT INTO schema_migrations(version) VALUES('160_hydra_garden_genetics') ON DUPLICATE KEY UPDATE version=VALUES(version);
