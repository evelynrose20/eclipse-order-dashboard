USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_workshop_funding_closures (
 record_id BIGINT UNSIGNED PRIMARY KEY,
 spent_gil INT UNSIGNED NOT NULL,
 refunded_gil INT UNSIGNED NOT NULL,
 closed_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 closed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(record_id) REFERENCES hydra_workshop_funding(record_id),
 FOREIGN KEY(closed_by) REFERENCES accounts(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('168_hydra_grant_refunds');
