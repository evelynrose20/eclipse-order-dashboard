USE eclipse_order;
SET @has_thrall := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_household_residents' AND COLUMN_NAME='is_thrall');
SET @ddl := IF(@has_thrall=0,'ALTER TABLE hydra_household_residents ADD COLUMN is_thrall TINYINT(1) NOT NULL DEFAULT 0','SELECT 1');
PREPARE npc_wage_stmt FROM @ddl; EXECUTE npc_wage_stmt; DEALLOCATE PREPARE npc_wage_stmt;
SET @has_daily_wage := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_household_residents' AND COLUMN_NAME='daily_wage');
SET @ddl := IF(@has_daily_wage=0,'ALTER TABLE hydra_household_residents ADD COLUMN daily_wage INT UNSIGNED NULL DEFAULT NULL','SELECT 1');
PREPARE npc_wage_stmt FROM @ddl; EXECUTE npc_wage_stmt; DEALLOCATE PREPARE npc_wage_stmt;
CREATE TABLE IF NOT EXISTS hydra_npc_wage_settings (
 id TINYINT UNSIGNED PRIMARY KEY,
 daily_wage INT UNSIGNED NOT NULL DEFAULT 5,
 reset_hour_utc TINYINT UNSIGNED NOT NULL DEFAULT 15,
 enabled TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_npc_wage_settings(id) VALUES(1);
CREATE TABLE IF NOT EXISTS hydra_npc_wage_runs (
 cycle_date DATE PRIMARY KEY,
 available_before BIGINT UNSIGNED NOT NULL,
 requested_total BIGINT UNSIGNED NOT NULL,
 paid_total BIGINT UNSIGNED NOT NULL,
 recipients INT UNSIGNED NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_npc_wage_records (
 cycle_date DATE NOT NULL,
 resident_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 scheduled_amount INT UNSIGNED NOT NULL,
 paid_amount INT UNSIGNED NOT NULL,
 PRIMARY KEY(cycle_date,resident_id)
) ENGINE=InnoDB;
UPDATE order_payroll_settings SET enabled=0 WHERE id=1;
INSERT IGNORE INTO schema_migrations(version) VALUES('207_hydra_npc_wages');
