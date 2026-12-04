USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_workshop_commissions (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(160) NOT NULL, description VARCHAR(2000) NOT NULL DEFAULT '',
 state ENUM('open','fulfilled','closed') NOT NULL DEFAULT 'open',
 created_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_workshop_commission_items (
 commission_id BIGINT UNSIGNED NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 required_quantity INT UNSIGNED NOT NULL, contributed_quantity INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(commission_id,material_id),
 FOREIGN KEY(commission_id) REFERENCES hydra_workshop_commissions(id),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_workshop_commission_contributions (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 commission_id BIGINT UNSIGNED NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 quantity INT UNSIGNED NOT NULL, account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(commission_id,material_id) REFERENCES hydra_workshop_commission_items(commission_id,material_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO schema_migrations(version) VALUES('154_hydra_workshop_commissions') ON DUPLICATE KEY UPDATE version=VALUES(version);
