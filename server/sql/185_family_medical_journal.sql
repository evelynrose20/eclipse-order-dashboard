USE eclipse_order;
ALTER TABLE character_reproductive_profiles ADD COLUMN IF NOT EXISTS medical_event_frequency ENUM('off','occasional','frequent') NOT NULL DEFAULT 'off';
CREATE TABLE IF NOT EXISTS character_pregnancy_observations (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 pregnancy_anchor DATE NOT NULL, pregnancy_slot INT NOT NULL, observation VARCHAR(120) NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(character_id,pregnancy_anchor,pregnancy_slot),
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
ALTER TABLE order_dependent_care_events MODIFY COLUMN action ENUM('nursing','bottle','meal','comfort','hygiene','sleep','play','restock_milk','restock_food','reading','walk','learning','memory','milestone','checkup') NOT NULL;
INSERT IGNORE INTO schema_migrations(version) VALUES('185_family_medical_journal');
