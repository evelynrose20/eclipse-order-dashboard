-- Project VITA / phase one: both chamber fluids spoil after 72 hours, including Workshop stock.
-- Existing inventory gets a one-time 72-hour grace period on installation.
USE eclipse_order;
SET @s168a := (SELECT IF(COUNT(*)=0,'ALTER TABLE order_thrall_chamber ADD COLUMN upper_expires_at DATETIME(3) NULL','DO 0') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='order_thrall_chamber' AND COLUMN_NAME='upper_expires_at');
PREPARE s168a FROM @s168a; EXECUTE s168a; DEALLOCATE PREPARE s168a;
SET @s168b := (SELECT IF(COUNT(*)=0,'ALTER TABLE order_thrall_chamber ADD COLUMN lower_expires_at DATETIME(3) NULL','DO 0') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='order_thrall_chamber' AND COLUMN_NAME='lower_expires_at');
PREPARE s168b FROM @s168b; EXECUTE s168b; DEALLOCATE PREPARE s168b;
SET @s168c := (SELECT IF(COUNT(*)=0,'ALTER TABLE order_thrall_chamber_batches ADD COLUMN expires_at DATETIME(3) NULL','DO 0') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='order_thrall_chamber_batches' AND COLUMN_NAME='expires_at');
PREPARE s168c FROM @s168c; EXECUTE s168c; DEALLOCATE PREPARE s168c;
UPDATE order_thrall_chamber SET upper_expires_at=DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 72 HOUR) WHERE upper_volume>0 AND upper_expires_at IS NULL;
UPDATE order_thrall_chamber SET lower_expires_at=DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 72 HOUR) WHERE lower_volume>0 AND lower_expires_at IS NULL;
UPDATE order_thrall_chamber_batches SET expires_at=DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 72 HOUR) WHERE quantity>0 AND expires_at IS NULL;
CREATE TABLE IF NOT EXISTS order_chamber_workshop_lots (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 batch_id BIGINT UNSIGNED NULL,
 quantity INT UNSIGNED NOT NULL,
 expires_at DATETIME(3) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_cwl_expiry(material_id,expires_at,id),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id),
 FOREIGN KEY(batch_id) REFERENCES order_thrall_chamber_batches(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS order_vita_spoilage_log (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 location ENUM('reservoir','batch','workshop') NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 reference_id BIGINT UNSIGNED NULL,
 quantity DECIMAL(12,1) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_vita_spoilage_time(created_at)
) ENGINE=InnoDB;
-- Give existing, otherwise untracked Workshop inventory a finite shelf life too.
INSERT INTO order_chamber_workshop_lots(material_id,batch_id,quantity,expires_at)
SELECT s.material_id,NULL,s.quantity,DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 72 HOUR)
FROM fc_material_stock s
WHERE s.material_id IN ('chamber-breast-milk','chamber-secondary-fluid') AND s.quantity>0
AND NOT EXISTS(SELECT 1 FROM order_chamber_workshop_lots l WHERE l.material_id=s.material_id);
INSERT IGNORE INTO schema_migrations(version) VALUES('196_vita_fluid_spoilage');
