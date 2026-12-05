-- VITA VI: fictional medicinal alchemy, crop media, residue recovery, and commerce.
USE eclipse_order;
INSERT IGNORE INTO hydra_vita_research_tracks(code,title,description)
 VALUES('applied-alchemy','Project VITA VI — Applied Alchemy','Develop labeled experimental medicines, Garden treatments, refined reagents and licensed-or-discreet contracts for finished household supplies.');
INSERT IGNORE INTO hydra_vita_track_inputs(track_code,phase_index,material_id,required_quantity) VALUES
('applied-alchemy',0,'vita-nutrient-fraction',2),
('applied-alchemy',0,'vita-immune-fraction',1),
('applied-alchemy',0,'wild-herbs',3),
('applied-alchemy',1,'vita-protein-concentrate',2),
('applied-alchemy',1,'vita-oligosaccharide',2),
('applied-alchemy',1,'moonstone',3),
('applied-alchemy',2,'vita-culture-medium',2),
('applied-alchemy',2,'veiled-essence',3),
('applied-alchemy',2,'iron-ingot',4);
INSERT IGNORE INTO fc_materials(id,name,category,description) VALUES
('vita-inert-residue','Inert Biological Residue','refined','Sealed dry byproduct of fantasy VITA fractionation; recoverable through alchemy.'),
('vita-reclaimed-medium','Reclaimed Culture Medium','supply','Low-grade cultivation substrate reclaimed from spent reagents. Not a medicine.'),
('vita-therapeutic-tonic','VITA Restorative Tonic','supply','Fictional experimental household recuperation tonic; efficacy is an RP narrative choice.'),
('vita-nutrient-draught','VITA Nutrient Draught','supply','Packed nutrient treatment for fictional infirmary contracts.'),
('vita-dermal-gel','VITA Dermal Dressing','supply','Experimental wound dressing for RP medical supplies.'),
('vita-immune-serum','VITA Protective Serum','supply','Fictional research serum sold as a specialist medical supply.'),
('vita-regeneration-balm','VITA Regeneration Balm','supply','Gothic alchemical restorative; never guaranteed to heal in RP.'),
('vita-quarantine-vials','VITA Quarantine Vials','supply','Sealed clinical samples and preservation reagents.'),
('vita-garden-culture','VITA Garden Culture','supply','Experimental botanical growth media.'),
('vita-root-treatment','VITA Root Treatment','supply','Cultivation reagent for rare household greenhouse plants.'),
('vita-bio-catalyst','VITA Bio-Catalyst','supply','A refined alchemical preparation for RNA and Garden experiments.');
-- All processing runs produce one unit of reclaimable residue.
INSERT IGNORE INTO hydra_vita_refine_outputs(recipe_code,material_id,amount)
 SELECT code,'vita-inert-residue',1 FROM hydra_vita_refine_recipes;
INSERT IGNORE INTO fc_recipes(id,name,description,output_material,output_quantity,category_id) VALUES
('vita-reclaim-medium','Recycle VITA Residue','Reclaim inert byproduct into an experimental Garden substrate.','vita-reclaimed-medium',2,'alchemy'),
('vita-craft-tonic','Brew Restorative Tonic','Fictional experimental tonic using refined biological fractions.','vita-therapeutic-tonic',2,'tonics'),
('vita-craft-nutrient','Compound Nutrient Draught','A sealed nutrition-themed alchemical supply for infirmaries.','vita-nutrient-draught',2,'tonics'),
('vita-craft-dressing','Prepare Dermal Dressing','Package research-grade dressing for fictional medical treatment.','vita-dermal-gel',2,'tonics'),
('vita-craft-immune','Prepare Protective Serum','Develop controlled experimental protective serum for fictional clinical use.','vita-immune-serum',1,'tonics'),
('vita-craft-balm','Blend Regeneration Balm','Brew a specialized vampiric restorative balm for RP medical contracts.','vita-regeneration-balm',1,'tonics'),
('vita-craft-quarantine','Pack Quarantine Vials','Package sample preservation and containment kits.','vita-quarantine-vials',2,'alchemy'),
('vita-craft-garden','Prepare Garden Culture','Prepare experimental nutrient-rich medium for rare botanical cultures.','vita-garden-culture',3,'alchemy'),
('vita-craft-roots','Prepare Root Treatment','Blend a specialty botanical treatment for Garden plots.','vita-root-treatment',2,'alchemy'),
('vita-craft-catalyst','Prepare Bio-Catalyst','Combine powdered fractions and alchemical reagents.','vita-bio-catalyst',2,'alchemy');
INSERT IGNORE INTO fc_recipe_inputs(recipe_id,material_id,quantity) VALUES
('vita-reclaim-medium','vita-inert-residue',3),('vita-reclaim-medium','wild-herbs',2),
('vita-craft-tonic','vita-nutrient-fraction',2),('vita-craft-tonic','vita-protein-concentrate',1),('vita-craft-tonic','wild-herbs',2),
('vita-craft-nutrient','vita-nutrient-fraction',2),('vita-craft-nutrient','vita-oligosaccharide',1),('vita-craft-nutrient','vita-culture-medium',1),
('vita-craft-dressing','vita-mucin-concentrate',2),('vita-craft-dressing','vita-protein-concentrate',1),('vita-craft-dressing','silverleaf',1),
('vita-craft-immune','vita-immune-fraction',2),('vita-craft-immune','vita-protective-protein',1),('vita-craft-immune','moonstone',1),
('vita-craft-balm','vita-protein-concentrate',2),('vita-craft-balm','vita-enzyme',1),('vita-craft-balm','veiled-essence',2),
('vita-craft-quarantine','vita-preservation-gel',1),('vita-craft-quarantine','vita-inert-residue',2),('vita-craft-quarantine','iron-ingot',1),
('vita-craft-garden','vita-oligosaccharide',2),('vita-craft-garden','vita-nutrient-fraction',1),('vita-craft-garden','duskbloom',2),
('vita-craft-roots','vita-reclaimed-medium',2),('vita-craft-roots','vita-organic-acid',1),('vita-craft-roots','silverleaf',2),
('vita-craft-catalyst','vita-mineral-powder',2),('vita-craft-catalyst','vita-enzyme',1),('vita-craft-catalyst','moonstone',2);
-- Use Hydra's native crafting quality and laboratory skill system rather than duplicating it.
INSERT IGNORE INTO fc_advanced_blueprints(kind,blueprint_id,discovery,station_id,station_level,quality_enabled)
 SELECT 'recipe',id,'public','laboratory',1,1 FROM fc_recipes WHERE id LIKE 'vita-%';
INSERT IGNORE INTO schema_migrations(version) VALUES('201_vita_applied_alchemy');
