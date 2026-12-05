USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_medical_lab_specimens (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 appointment_id BIGINT UNSIGNED NOT NULL,
 patient_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 sample_type ENUM('blood','tissue','reproductive') NOT NULL,
 scope ENUM('general','private') NOT NULL,
 label VARCHAR(120) NOT NULL, units INT UNSIGNED NOT NULL DEFAULT 3,
 state ENUM('stored','discarded') NOT NULL DEFAULT 'stored',
 collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE,
 KEY ix_lab_specimen(patient_id,state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_lab_orders (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 specimen_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 appointment_id BIGINT UNSIGNED NOT NULL,
 panel VARCHAR(40) NOT NULL, scope ENUM('general','private') NOT NULL,
 state ENUM('requested','approved','declined','processing','reported','cancelled') NOT NULL DEFAULT 'requested',
 reagent_cost INT UNSIGNED NOT NULL, duration_minutes INT UNSIGNED NOT NULL,
 requested_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 ready_at DATETIME NULL, entry_id BIGINT UNSIGNED NULL,
 FOREIGN KEY(specimen_id) REFERENCES hydra_medical_lab_specimens(id),
 FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE,
 KEY ix_lab_order(appointment_id,state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('191_hydra_laboratory');
