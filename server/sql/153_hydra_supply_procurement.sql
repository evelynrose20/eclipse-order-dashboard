CREATE TABLE IF NOT EXISTS hydra_supply_shipments (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(160) NOT NULL, supplier VARCHAR(160) NOT NULL, destination VARCHAR(160) NOT NULL,
 transport ENUM('caravan','airship','courier','collection') NOT NULL,
 cargo TEXT NOT NULL, notes TEXT NOT NULL, due_at DATETIME NOT NULL,
 state ENUM('planned','in_transit','held','delivered','cancelled') NOT NULL DEFAULT 'planned',
 actor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, delivered_at DATETIME NULL,
 KEY ix_hydra_supply_state(state,due_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS hydra_supply_history (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 shipment_id BIGINT UNSIGNED NOT NULL, state VARCHAR(20) NOT NULL,
 note VARCHAR(500) NOT NULL, actor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY ix_hydra_supply_history(shipment_id,id),
 FOREIGN KEY(shipment_id) REFERENCES hydra_supply_shipments(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO schema_migrations(version) VALUES('153_hydra_supply_procurement') ON DUPLICATE KEY UPDATE version=VALUES(version);
