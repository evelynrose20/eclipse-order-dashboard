USE eclipse_order;
ALTER TABLE hydra_character_conditions MODIFY COLUMN source_roll_id BIGINT NULL;
INSERT IGNORE INTO schema_migrations(version) VALUES('182_hydra_manual_combat_conditions');
