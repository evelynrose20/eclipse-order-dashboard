USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_medical_procedure_runs (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 appointment_id BIGINT UNSIGNED NOT NULL,actor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,kind VARCHAR(40) NOT NULL,
 challenge JSON NOT NULL,state ENUM('open','recorded','cancelled') NOT NULL DEFAULT 'open',entry_id BIGINT UNSIGNED NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 KEY ix_procedure(appointment_id,kind,state),FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_prepared_sets (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,appointment_id BIGINT UNSIGNED NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,used_at DATETIME NULL,FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_medical_samples (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,appointment_id BIGINT UNSIGNED NOT NULL,patient_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,label VARCHAR(500) NOT NULL,notes VARCHAR(500) NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,retrieved_at DATETIME NULL,FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_care_actions (entry_id BIGINT UNSIGNED PRIMARY KEY,appointment_id BIGINT UNSIGNED NOT NULL,kind ENUM('bed','medicine') NOT NULL,action VARCHAR(80) NOT NULL,FOREIGN KEY(entry_id) REFERENCES hydra_medical_entries(id) ON DELETE CASCADE,FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_medical_admissions (patient_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,appointment_id BIGINT UNSIGNED NOT NULL,admitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,discharged_at DATETIME NULL,FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('190_hydra_clinical_procedures');
