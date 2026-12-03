-- Additive household records. Existing imperial governance remains untouched.
USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_household_records (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 kind ENUM('branch','petition','appointment','decree','charter') NOT NULL,
 title VARCHAR(160) NOT NULL,
 detail TEXT NOT NULL,
 category VARCHAR(40) NOT NULL DEFAULT '',
 state ENUM('submitted','approved','rejected','withdrawn','archived') NOT NULL DEFAULT 'submitted',
 author_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 character_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 reviewer_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 decision_note TEXT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 decided_at DATETIME NULL,
 INDEX ix_hydra_kind_state(kind,state,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_household_votes (
 record_id BIGINT UNSIGNED NOT NULL,
 account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 vote ENUM('yes','no','abstain') NOT NULL,
 PRIMARY KEY(record_id,account_id),
 FOREIGN KEY(record_id) REFERENCES hydra_household_records(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_household_comments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 record_id BIGINT UNSIGNED NOT NULL,
 author_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 detail TEXT NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(record_id) REFERENCES hydra_household_records(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES ('139_hydra_household_affairs');
