CREATE TABLE IF NOT EXISTS hydra_ticket_settings (
 id TINYINT PRIMARY KEY, config JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_tickets (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 applicant VARCHAR(25) NOT NULL, kind VARCHAR(32) NOT NULL,
 channel_id VARCHAR(25) UNIQUE, control_id VARCHAR(25),
 status VARCHAR(24) NOT NULL DEFAULT 'creating',
 answers JSON NOT NULL, trial_start BIGINT, trial_end BIGINT,
 notified TINYINT NOT NULL DEFAULT 0, welcome_id VARCHAR(25),
 transcript LONGTEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 active_key VARCHAR(64) UNIQUE,
 INDEX ix_hydra_ticket_due(status,trial_end)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_ticket_log (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 ticket_id BIGINT UNSIGNED NOT NULL, actor VARCHAR(80) NOT NULL,
 action VARCHAR(32) NOT NULL, detail TEXT,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX ix_hydra_ticket_log(ticket_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('161_hydra_recruitment_tickets');
