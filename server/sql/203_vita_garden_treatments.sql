-- Garden applications of VITA culture media (one per plot per UTC day).
USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_vita_garden_treatments (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 plot_id TINYINT UNSIGNED NOT NULL,
 treatment_date DATE NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 growth_gain TINYINT UNSIGNED NOT NULL,
 health_gain TINYINT UNSIGNED NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_vita_garden_daily(plot_id,treatment_date),
 INDEX ix_vita_garden_date(treatment_date),
 FOREIGN KEY(plot_id) REFERENCES fc_garden_plots(id) ON DELETE CASCADE,
 FOREIGN KEY(material_id) REFERENCES fc_materials(id),
 FOREIGN KEY(character_id) REFERENCES characters(id),
 FOREIGN KEY(account_id) REFERENCES accounts(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO schema_migrations(version) VALUES('203_vita_garden_treatments');
