USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_account_standing (
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 clearance TINYINT UNSIGNED NOT NULL DEFAULT 1,
 rna_rank TINYINT UNSIGNED NOT NULL DEFAULT 0,
 thorn_rank TINYINT UNSIGNED NOT NULL DEFAULT 0,
 FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('172_hydra_account_clearances');
