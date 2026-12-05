USE eclipse_order;
ALTER TABLE character_reserved_material_ledger MODIFY COLUMN action ENUM('craft','release','front_delivery','consume') NOT NULL;
INSERT IGNORE INTO fc_materials(id,name,category,description) VALUES('combat-ether','Ether','supply','Restores 5 MP during combat.');
INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES('combat-ether',0);
INSERT IGNORE INTO fc_recipes(id,name,description,output_material,output_quantity) VALUES('brew-combat-ether','Brew Ether','Prepare a restorative aether potion.','combat-ether',1);
INSERT IGNORE INTO fc_recipe_inputs(recipe_id,material_id,quantity) VALUES('brew-combat-ether','silverleaf',2),('brew-combat-ether','moonstone',1);
INSERT IGNORE INTO schema_migrations(version) VALUES('184_hydra_combat_consumables');
