USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_enterprise_workers (
 resident_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 front_id BIGINT UNSIGNED NOT NULL,
 assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(resident_id) REFERENCES hydra_household_residents(id) ON DELETE CASCADE,
 FOREIGN KEY(front_id) REFERENCES order_fronts(id),
 INDEX ix_enterprise_workers(front_id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_enterprise_requests (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 front_id BIGINT UNSIGNED NOT NULL,
 offering_id BIGINT UNSIGNED NOT NULL,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 note VARCHAR(900) NOT NULL,
 state ENUM('pending','accepted','declined','completed','withdrawn') NOT NULL DEFAULT 'pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(front_id) REFERENCES order_fronts(id),
 FOREIGN KEY(offering_id) REFERENCES order_front_offerings(id),
 FOREIGN KEY(character_id) REFERENCES characters(id),
 INDEX ix_enterprise_requests(front_id,state)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('151_hydra_enterprise_operations');
