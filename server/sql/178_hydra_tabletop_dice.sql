USE eclipse_order;
ALTER TABLE order_encounter_rolls MODIFY COLUMN formula VARCHAR(120) NOT NULL;
ALTER TABLE order_roll_requests MODIFY COLUMN formula VARCHAR(120) NOT NULL;
INSERT IGNORE INTO schema_migrations(version) VALUES('178_hydra_tabletop_dice');
