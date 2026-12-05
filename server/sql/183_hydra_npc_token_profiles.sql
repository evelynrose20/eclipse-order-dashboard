USE eclipse_order;
ALTER TABLE order_monster_templates ADD COLUMN IF NOT EXISTS token_profile JSON NULL;
INSERT IGNORE INTO schema_migrations(version) VALUES('183_hydra_npc_token_profiles');
