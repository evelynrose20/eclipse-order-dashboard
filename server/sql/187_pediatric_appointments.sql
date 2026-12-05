USE eclipse_order;
CREATE TABLE IF NOT EXISTS order_pediatric_appointments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 dependent_id BIGINT UNSIGNED NOT NULL,
 practitioner_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 scheduled_at DATETIME NOT NULL,
 reason VARCHAR(500) NOT NULL,
 status ENUM('requested','accepted','declined','cancelled','completed') NOT NULL DEFAULT 'requested',
 findings VARCHAR(2000) NOT NULL DEFAULT '',
 findings_state ENUM('none','pending','approved','declined') NOT NULL DEFAULT 'none',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(dependent_id) REFERENCES order_dependents(id) ON DELETE CASCADE,
 FOREIGN KEY(practitioner_id) REFERENCES characters(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('187_pediatric_appointments');
