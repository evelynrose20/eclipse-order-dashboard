USE eclipse_order;
-- Starter listings are fictional RP properties, not occupied player businesses.
-- Run once: never recreate a listing that an administrator has deliberately removed.
INSERT INTO hydra_enterprise_properties(name,location,tenure,price,daily_rent,initial_level,max_level,furnishings_allowed)
SELECT seed.name,seed.location,seed.tenure,seed.price,seed.rent,seed.lvl,seed.lvl,seed.furnishings
FROM (
 SELECT 'Hingan Market Stall' AS name,'Kugane' AS location,'rent' AS tenure,0 AS price,4 AS rent,1 AS lvl,0 AS furnishings
 UNION ALL SELECT 'Hingan Commercial Shop','Kugane','rent',0,8,1,1
 UNION ALL SELECT 'Hingan Merchant Residence','Kugane','purchase',250,0,2,1
 UNION ALL SELECT 'Sapphire Avenue Stall','Ul''dah','rent',0,5,1,0
 UNION ALL SELECT 'Sapphire Avenue Storefront','Ul''dah','purchase',180,0,1,1
 UNION ALL SELECT 'Steps of Thal Commercial Hall','Ul''dah','purchase',420,0,2,1
 UNION ALL SELECT 'Doman Village Shop','Doma','rent',0,3,1,1
 UNION ALL SELECT 'Doman Artisan House','Doma','purchase',150,0,1,1
 UNION ALL SELECT 'Doman Merchant Hall','Doma','purchase',350,0,2,1
) seed
WHERE NOT EXISTS(SELECT 1 FROM schema_migrations WHERE version='150_hydra_enterprise_property_catalog')
AND NOT EXISTS(SELECT 1 FROM hydra_enterprise_properties p WHERE p.name=seed.name AND p.location=seed.location);
INSERT IGNORE INTO schema_migrations(version) VALUES('150_hydra_enterprise_property_catalog');
