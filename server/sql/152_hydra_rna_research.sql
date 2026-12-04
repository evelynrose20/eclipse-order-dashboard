USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_rna_projects (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 owner_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 title VARCHAR(160) NOT NULL, description TEXT NOT NULL,
 visibility ENUM('private','rna','household') NOT NULL DEFAULT 'private',
 state ENUM('draft','active','paused','completed','failed','archived') NOT NULL DEFAULT 'draft',
 plan JSON NOT NULL, phase_index INT UNSIGNED NOT NULL DEFAULT 0,
 elapsed_seconds BIGINT UNSIGNED NOT NULL DEFAULT 0, active_since DATETIME NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(owner_id) REFERENCES accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_rna_notes (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, project_id BIGINT UNSIGNED NULL,
 author_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 title VARCHAR(160) NOT NULL, detail TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(project_id) REFERENCES hydra_rna_projects(id), FOREIGN KEY(author_id) REFERENCES accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_rna_findings (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, project_id BIGINT UNSIGNED NOT NULL,
 phase_index INT UNSIGNED NOT NULL, objective_index INT UNSIGNED NOT NULL,
 actor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 roll TINYINT UNSIGNED NULL, success TINYINT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(project_id) REFERENCES hydra_rna_projects(id), INDEX(project_id,phase_index,objective_index)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_rna_petitions (
 record_id BIGINT UNSIGNED PRIMARY KEY, project_id BIGINT UNSIGNED NOT NULL,
 requested_gil INT UNSIGNED NOT NULL DEFAULT 0,
 FOREIGN KEY(record_id) REFERENCES hydra_household_records(id), FOREIGN KEY(project_id) REFERENCES hydra_rna_projects(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('152_hydra_rna_research');
