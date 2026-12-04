USE eclipse_order;
CREATE TABLE IF NOT EXISTS fc_profession_apprenticeships (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 mentor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 student_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 profession_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 state ENUM('pending','accepted','declined') NOT NULL DEFAULT 'pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY apprenticeship_once(mentor_id,student_id,profession_id),
 FOREIGN KEY(mentor_id) REFERENCES characters(id) ON DELETE CASCADE,
 FOREIGN KEY(student_id) REFERENCES characters(id) ON DELETE CASCADE,
 FOREIGN KEY(profession_id) REFERENCES fc_professions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS fc_research_blueprints (
 kind ENUM('recipe','equipment') NOT NULL,
 blueprint_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 project_id BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(kind,blueprint_id),
 FOREIGN KEY(project_id) REFERENCES hydra_rna_projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations(version) VALUES('165_hydra_workshop_integration');
