USE eclipse_order;
CREATE TABLE IF NOT EXISTS order_dependent_belongings (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 dependent_id BIGINT UNSIGNED NOT NULL,
 name VARCHAR(120) NOT NULL,
 category ENUM('toy','book','clothing','keepsake','other') NOT NULL,
 quantity INT UNSIGNED NOT NULL DEFAULT 1,
 notes VARCHAR(250) NOT NULL DEFAULT '',
 FOREIGN KEY(dependent_id) REFERENCES order_dependents(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('186_family_belongings');
