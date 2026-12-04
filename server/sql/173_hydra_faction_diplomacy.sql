USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_faction_records (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 faction_id VARCHAR(45) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 kind ENUM('agreement','representative','intelligence','development','profile') NOT NULL,
 title VARCHAR(140) NOT NULL,
 details TEXT NOT NULL,
 category VARCHAR(40) NOT NULL DEFAULT '',
 status VARCHAR(24) NOT NULL DEFAULT 'active',
 starts_on DATE NULL, ends_on DATE NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX ix_hydra_faction_records(faction_id,kind,status),
 FOREIGN KEY(faction_id) REFERENCES order_factions(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations(version) VALUES('173_hydra_faction_diplomacy');
