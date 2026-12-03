USE eclipse_order;
INSERT IGNORE INTO fc_materials(id,name,category,description) VALUES ('blood-bag','Blood Bag','supply','Sealed blood reserve for vampire sustenance.');
INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES ('blood-bag',0);
ALTER TABLE character_reserved_material_ledger MODIFY action ENUM('craft','release','front_delivery','blood_issue','blood_consume') NOT NULL;
CREATE TABLE IF NOT EXISTS hydra_blood_requests (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 vampire_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 donor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 requester_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 donor_account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 state ENUM('pending','completed','declined','withdrawn') NOT NULL DEFAULT 'pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 resolved_at DATETIME NULL,
 INDEX ix_blood_donor(donor_account_id,state),
 INDEX ix_blood_requester(requester_id,state)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_blood_reserves (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 reserve_points DECIMAL(8,4) NOT NULL DEFAULT 100,
 updated_at DATETIME(3) NOT NULL,
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('141_hydra_blood_feeding');
