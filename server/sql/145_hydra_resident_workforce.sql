USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_resident_homes (
 resident_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 settlement_id BIGINT UNSIGNED NOT NULL,
 facility_id BIGINT UNSIGNED NULL,
 fed_day DATE NULL,
 INDEX ix_resident_home(settlement_id),
 INDEX ix_resident_facility(facility_id),
 FOREIGN KEY(resident_id) REFERENCES hydra_household_residents(id) ON DELETE CASCADE,
 FOREIGN KEY(settlement_id) REFERENCES world_settlements(id) ON DELETE CASCADE,
 FOREIGN KEY(facility_id) REFERENCES world_industry_facilities(id) ON DELETE SET NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('145_hydra_resident_workforce');
