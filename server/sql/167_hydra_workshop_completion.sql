USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_supply_materials (
 shipment_id BIGINT UNSIGNED NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 quantity INT UNSIGNED NOT NULL,
 PRIMARY KEY(shipment_id,material_id),
 FOREIGN KEY(shipment_id) REFERENCES hydra_supply_shipments(id),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_workshop_funding (
 record_id BIGINT UNSIGNED PRIMARY KEY,
 commission_id BIGINT UNSIGNED NOT NULL,
 requested_gil INT UNSIGNED NOT NULL,
 approved_gil INT UNSIGNED NOT NULL DEFAULT 0,
 FOREIGN KEY(record_id) REFERENCES hydra_household_records(id),
 FOREIGN KEY(commission_id) REFERENCES hydra_workshop_commissions(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_workshop_procurement (
 shipment_id BIGINT UNSIGNED PRIMARY KEY,
 funding_id BIGINT UNSIGNED NOT NULL,
 cost INT UNSIGNED NOT NULL,
 FOREIGN KEY(shipment_id) REFERENCES hydra_supply_shipments(id),
 FOREIGN KEY(funding_id) REFERENCES hydra_workshop_funding(record_id)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('167_hydra_workshop_completion');
