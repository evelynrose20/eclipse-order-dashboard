-- Preserve the historical foreign key while retiring self-diplomacy.
USE eclipse_order;
ALTER TABLE order_factions ADD COLUMN IF NOT EXISTS control_type ENUM('household','player','npc') NOT NULL DEFAULT 'player';
UPDATE order_factions SET name='Hydra',leader='The Sovereigns',control_type='household',trade_enabled=0 WHERE id='eclipse-order';
UPDATE hydra_faction_records SET status='archived' WHERE faction_id='eclipse-order' AND kind='development' AND status<>'archived';
UPDATE hydra_faction_records SET details=REPLACE(details,' Staff review is required before this becomes a recorded development.','') WHERE kind='development' AND details LIKE '% Staff review is required before this becomes a recorded development.';
UPDATE order_faction_events SET details=REPLACE(details,' Staff review is required before this becomes a recorded development.','') WHERE details LIKE '% Staff review is required before this becomes a recorded development.';
UPDATE fc_trade_contracts SET status='paused' WHERE faction_id='eclipse-order' AND status='open';
INSERT IGNORE INTO schema_migrations(version) VALUES('174_hydra_faction_control');
