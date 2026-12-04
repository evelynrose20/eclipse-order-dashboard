USE eclipse_order;
-- Existing stock remains the authoritative total. Untracked units are Normal.
CREATE TABLE IF NOT EXISTS fc_material_quality_stock (
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 quality ENUM('fine','superior','exceptional','masterwork') NOT NULL,
 quantity INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(material_id,quality),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS character_reserved_quality_stock (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 quality ENUM('fine','superior','exceptional','masterwork') NOT NULL,
 quantity INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(character_id,material_id,quality),
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE,
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS fc_equipment_quality (
 item_id BIGINT UNSIGNED PRIMARY KEY,
 quality ENUM('normal','fine','superior','exceptional','masterwork') NOT NULL,
 bonus TINYINT UNSIGNED NOT NULL DEFAULT 0,
 FOREIGN KEY(item_id) REFERENCES character_equipment_items(id) ON DELETE CASCADE
) ENGINE=InnoDB;
INSERT IGNORE INTO fc_equipment_quality(item_id,quality,bonus)
 SELECT i.id,q.quality,CASE q.quality WHEN 'masterwork' THEN 3 WHEN 'exceptional' THEN 2 WHEN 'superior' THEN 1 ELSE 0 END
 FROM character_equipment_items i JOIN fc_craft_quality_log q ON q.equipment_item_id=i.id
 WHERE q.kind='equipment';
CREATE TABLE IF NOT EXISTS fc_assembly_jobs (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 title VARCHAR(100) NOT NULL,
 state ENUM('queued','completed','cancelled') NOT NULL DEFAULT 'queued',
 next_stage INT UNSIGNED NOT NULL DEFAULT 0,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS fc_assembly_stages (
 job_id BIGINT UNSIGNED NOT NULL,
 stage_index INT UNSIGNED NOT NULL,
 recipe_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 quantity INT UNSIGNED NOT NULL,
 result_json JSON NULL,
 PRIMARY KEY(job_id,stage_index),
 FOREIGN KEY(job_id) REFERENCES fc_assembly_jobs(id) ON DELETE CASCADE,
 FOREIGN KEY(recipe_id) REFERENCES fc_recipes(id)
) ENGINE=InnoDB;
-- Reconcile every legacy withdrawal, including trade, commissions and upgrades.
DROP TRIGGER IF EXISTS hydra_shared_quality_withdraw;
CREATE TRIGGER hydra_shared_quality_withdraw AFTER UPDATE ON fc_material_stock FOR EACH ROW
 UPDATE fc_material_quality_stock q JOIN
 (SELECT COALESCE(SUM(quantity),0) AS total FROM fc_material_quality_stock WHERE material_id=NEW.material_id) s
 SET q.quantity=LEAST(q.quantity,GREATEST(0,CAST(NEW.quantity AS SIGNED)-GREATEST(0,CAST(s.total AS SIGNED)-CAST(q.quantity AS SIGNED))))
 WHERE q.material_id=NEW.material_id AND NEW.quantity<OLD.quantity AND s.total>NEW.quantity;
-- The trigger above conservatively trims tagged stock; replace with precise lowest-tier-first
-- accounting in a single ordered set update using cumulative higher-tier quantities.
DROP TRIGGER IF EXISTS hydra_shared_quality_withdraw;
CREATE TRIGGER hydra_shared_quality_withdraw AFTER UPDATE ON fc_material_stock FOR EACH ROW
 UPDATE fc_material_quality_stock q
 JOIN (SELECT material_id,
 SUM(CASE WHEN quality='masterwork' THEN quantity ELSE 0 END) AS masterwork,
 SUM(CASE WHEN quality='exceptional' THEN quantity ELSE 0 END) AS exceptional,
 SUM(CASE WHEN quality='superior' THEN quantity ELSE 0 END) AS superior
 FROM fc_material_quality_stock GROUP BY material_id) s ON s.material_id=q.material_id
 SET q.quantity=LEAST(q.quantity,GREATEST(0,CAST(NEW.quantity AS SIGNED)-
 CASE q.quality WHEN 'masterwork' THEN 0 WHEN 'exceptional' THEN s.masterwork WHEN 'superior' THEN s.masterwork+s.exceptional ELSE s.masterwork+s.exceptional+s.superior END))
 WHERE q.material_id=NEW.material_id AND NEW.quantity<OLD.quantity;
DROP TRIGGER IF EXISTS hydra_reserved_quality_withdraw;
CREATE TRIGGER hydra_reserved_quality_withdraw AFTER UPDATE ON character_reserved_materials FOR EACH ROW
 UPDATE character_reserved_quality_stock q
 JOIN (SELECT character_id,material_id,
 SUM(CASE WHEN quality='masterwork' THEN quantity ELSE 0 END) AS masterwork,
 SUM(CASE WHEN quality='exceptional' THEN quantity ELSE 0 END) AS exceptional,
 SUM(CASE WHEN quality='superior' THEN quantity ELSE 0 END) AS superior
 FROM character_reserved_quality_stock GROUP BY character_id,material_id) s ON s.character_id=q.character_id AND s.material_id=q.material_id
 SET q.quantity=LEAST(q.quantity,GREATEST(0,CAST(NEW.quantity AS SIGNED)-
 CASE q.quality WHEN 'masterwork' THEN 0 WHEN 'exceptional' THEN s.masterwork WHEN 'superior' THEN s.masterwork+s.exceptional ELSE s.masterwork+s.exceptional+s.superior END))
 WHERE q.character_id=NEW.character_id AND q.material_id=NEW.material_id AND NEW.quantity<OLD.quantity;
INSERT IGNORE INTO schema_migrations(version) VALUES('166_hydra_workshop_production');
