USE eclipse_order;
-- Compatible with both MySQL 8 and MariaDB, including repeat setup.
SET @rna_type_exists := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_rna_projects' AND COLUMN_NAME='research_type');
SET @rna_type_ddl := IF(@rna_type_exists=0,'ALTER TABLE hydra_rna_projects ADD COLUMN research_type VARCHAR(80) NOT NULL DEFAULT ''General''','SELECT 1');
PREPARE rna_type_stmt FROM @rna_type_ddl;
EXECUTE rna_type_stmt;
DEALLOCATE PREPARE rna_type_stmt;
CREATE TABLE IF NOT EXISTS hydra_rna_team (
 project_id BIGINT UNSIGNED NOT NULL, account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 PRIMARY KEY(project_id,account_id), FOREIGN KEY(project_id) REFERENCES hydra_rna_projects(id), FOREIGN KEY(account_id) REFERENCES accounts(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_rna_note_revisions (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, note_id BIGINT UNSIGNED NOT NULL, title VARCHAR(160) NOT NULL, detail TEXT NOT NULL,
 editor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(note_id) REFERENCES hydra_rna_notes(id), FOREIGN KEY(editor_id) REFERENCES accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_rna_reviews (
 project_id BIGINT UNSIGNED PRIMARY KEY, state ENUM('pending','approved','returned') NOT NULL,
 reviewer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL, detail TEXT NULL, decided_at DATETIME NULL,
 FOREIGN KEY(project_id) REFERENCES hydra_rna_projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_rna_grants (
 record_id BIGINT UNSIGNED PRIMARY KEY, amount INT UNSIGNED NOT NULL, granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(record_id) REFERENCES hydra_rna_petitions(record_id)
) ENGINE=InnoDB;
ALTER TABLE order_treasury_ledger MODIFY COLUMN category ENUM('trade','daily_pay','mission','front_share','research') NOT NULL;
INSERT IGNORE INTO schema_migrations(version) VALUES('156_hydra_rna_collaboration');
