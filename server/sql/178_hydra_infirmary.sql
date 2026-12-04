USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_medical_rooms (
 id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(120) NOT NULL, description VARCHAR(500) NOT NULL,
 level TINYINT UNSIGNED NOT NULL DEFAULT 0, max_level TINYINT UNSIGNED NOT NULL DEFAULT 5,
 duration_hours INT UNSIGNED NOT NULL DEFAULT 24, requirements JSON NOT NULL,
 ready_at DATETIME NULL, started_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO hydra_medical_rooms(id,name,description,duration_hours,requirements) VALUES
 ('examination','Examination room','Consultations and routine examinations',24,'[{"material_id":"iron-ingot","quantity":10}]'),
 ('ward','Recovery ward','Inpatient beds and observation',48,'[{"material_id":"iron-ingot","quantity":20}]'),
 ('surgery','Surgical theatre','Specialized procedures',72,'[{"material_id":"iron-ingot","quantity":30}]'),
 ('laboratory','Medical laboratory','Clinical investigations',48,'[{"material_id":"iron-ingot","quantity":20}]'),
 ('dispensary','Dispensary','Storage and preparation of medical supplies',24,'[{"material_id":"iron-ingot","quantity":10}]'),
 ('reproductive','Reproductive care suite','Private specialist consultations',48,'[{"material_id":"iron-ingot","quantity":20}]'),
 ('magitek','Magitek treatment room','Augmentation diagnostics',48,'[{"material_id":"iron-ingot","quantity":25}]');
CREATE TABLE IF NOT EXISTS hydra_medical_construction (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 room_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 target_level TINYINT UNSIGNED NOT NULL, requirements JSON NOT NULL,
 started_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, ready_at DATETIME NOT NULL, completed_at DATETIME NULL,
 FOREIGN KEY(room_id) REFERENCES hydra_medical_rooms(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_practitioners (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 specialty VARCHAR(120) NOT NULL, active TINYINT(1) NOT NULL DEFAULT 1,
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_records (
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(character_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_access (
 patient_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 practitioner_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 scope ENUM('general','private') NOT NULL,
 granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(patient_id,practitioner_id,scope),
 FOREIGN KEY(patient_id) REFERENCES hydra_medical_records(character_id) ON DELETE CASCADE,
 FOREIGN KEY(practitioner_id) REFERENCES hydra_medical_practitioners(character_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_appointments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 patient_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 practitioner_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 location ENUM('field','examination') NOT NULL,
 scheduled_at DATETIME NOT NULL, reason VARCHAR(500) NOT NULL,
 status ENUM('requested','accepted','declined','cancelled','completed') NOT NULL DEFAULT 'requested',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(patient_id) REFERENCES hydra_medical_records(character_id) ON DELETE CASCADE,
 FOREIGN KEY(practitioner_id) REFERENCES hydra_medical_practitioners(character_id) ON DELETE CASCADE,
 KEY ix_medical_appointment(patient_id,status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_entries (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 patient_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 appointment_id BIGINT UNSIGNED NULL,
 author_character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 author_account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 category VARCHAR(40) NOT NULL, certainty ENUM('reported','observed','suspected','confirmed','historical','disputed') NOT NULL,
 scope ENUM('general','private') NOT NULL DEFAULT 'general',
 payload JSON NOT NULL, state ENUM('pending','approved','declined','withdrawn') NOT NULL,
 amends_id BIGINT UNSIGNED NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, decided_at DATETIME NULL,
 FOREIGN KEY(patient_id) REFERENCES hydra_medical_records(character_id) ON DELETE CASCADE,
 FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE SET NULL,
 KEY ix_medical_entries(patient_id,state,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('178_hydra_infirmary');
