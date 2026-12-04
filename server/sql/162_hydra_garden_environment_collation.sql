-- Normalize only the two environment enums; retain all garden and lineage records.
USE eclipse_order;
ALTER TABLE fc_garden_cultivars MODIFY COLUMN environment ENUM('temperate','cool','warm') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'temperate';
ALTER TABLE fc_garden_bed_genetics MODIFY COLUMN environment ENUM('temperate','cool','warm') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'temperate';
INSERT INTO schema_migrations(version) VALUES('162_hydra_garden_environment_collation') ON DUPLICATE KEY UPDATE version=VALUES(version);
