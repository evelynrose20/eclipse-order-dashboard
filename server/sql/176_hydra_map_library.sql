USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_battle_maps (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 encounter_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 name VARCHAR(100) NOT NULL,
 layout_json JSON NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_battle_maps_encounter(encounter_id),
 FOREIGN KEY(encounter_id) REFERENCES order_encounters(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_map_templates (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 layout_json JSON NOT NULL,
 created_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('176_hydra_map_library');
