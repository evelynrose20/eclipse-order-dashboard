USE eclipse_order;
-- Keep stable identifiers and historical assignments; do not promote characters.
UPDATE order_rank_catalog SET title=CASE code
 WHEN 'unmarked' THEN 'Thrall Rank I'
 WHEN 'marked_thrall' THEN 'Thrall Rank II'
 WHEN 'bound_serpent' THEN 'Thrall Rank III'
 WHEN 'eclipse_attendant' THEN 'Thrall Rank IV'
 WHEN 'silken_thrall' THEN 'Thrall Rank V'
 ELSE title END
WHERE track='servitude' AND code IN ('unmarked','marked_thrall','bound_serpent','eclipse_attendant','silken_thrall');
INSERT INTO schema_migrations(version) VALUES('155_hydra_thrall_ranks') ON DUPLICATE KEY UPDATE version=VALUES(version);
