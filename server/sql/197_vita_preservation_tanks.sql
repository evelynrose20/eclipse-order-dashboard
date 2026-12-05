-- Project VITA I: perpetual preservation unlock and sealed tank inventory.
USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_vita_project (
 id TINYINT UNSIGNED PRIMARY KEY,
 rna_project_id BIGINT UNSIGNED NULL UNIQUE,
 FOREIGN KEY(rna_project_id) REFERENCES hydra_rna_projects(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_vita_project(id) VALUES(1);
CREATE TABLE IF NOT EXISTS hydra_vita_tanks (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(80) NOT NULL,
 capacity DECIMAL(10,1) NOT NULL DEFAULT 25.0,
 created_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(created_by) REFERENCES accounts(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_vita_contents (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 tank_id BIGINT UNSIGNED NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 source_character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 quantity DECIMAL(10,1) NOT NULL,
 preserved_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 INDEX ix_vita_content_tank(tank_id,material_id),
 FOREIGN KEY(tank_id) REFERENCES hydra_vita_tanks(id),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id),
 FOREIGN KEY(source_character_id) REFERENCES characters(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_vita_activity (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 actor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 action VARCHAR(32) NOT NULL,
 detail VARCHAR(300) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(actor_id) REFERENCES accounts(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('197_vita_preservation_tanks');
