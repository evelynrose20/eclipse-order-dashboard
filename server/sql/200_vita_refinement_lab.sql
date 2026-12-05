-- Project VITA IV/V: research-gated refinery, material classification, storage and Workshop products.
USE eclipse_order;
INSERT IGNORE INTO hydra_vita_research_tracks(code,title,description) VALUES
('fractionation','Project VITA IV — Biological Fractionation','Develop an alchemical separation apparatus and refine upper fluid into distinct reagent fractions.'),
('lower-fractionation','Project VITA V — Reproductive Biochemistry','Classify lower-fluid samples and validate distinct refinement procedures for different source types.');
INSERT IGNORE INTO hydra_vita_track_inputs(track_code,phase_index,material_id,required_quantity) VALUES
('fractionation',0,'chamber-breast-milk',2),('fractionation',0,'wild-herbs',3),
('fractionation',1,'iron-ingot',5),('fractionation',1,'moonstone',3),('fractionation',1,'veiled-essence',2),
('fractionation',2,'chamber-breast-milk',2),('fractionation',2,'veiled-essence',3),
('lower-fractionation',0,'chamber-secondary-fluid',2),('lower-fractionation',0,'wild-herbs',3),
('lower-fractionation',1,'moonstone',4),('lower-fractionation',1,'veiled-essence',3),
('lower-fractionation',2,'chamber-secondary-fluid',2),('lower-fractionation',2,'iron-ingot',4);
SET @vita200a := (SELECT IF(COUNT(*)=0,"ALTER TABLE order_chamber_workshop_lots ADD COLUMN material_type VARCHAR(24) NOT NULL DEFAULT 'unclassified'",'DO 0') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='order_chamber_workshop_lots' AND COLUMN_NAME='material_type');
PREPARE vita200a FROM @vita200a; EXECUTE vita200a; DEALLOCATE PREPARE vita200a;
SET @vita200b := (SELECT IF(COUNT(*)=0,"ALTER TABLE hydra_vita_contents ADD COLUMN material_type VARCHAR(24) NOT NULL DEFAULT 'unclassified'",'DO 0') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='hydra_vita_contents' AND COLUMN_NAME='material_type');
PREPARE vita200b FROM @vita200b; EXECUTE vita200b; DEALLOCATE PREPARE vita200b;
UPDATE order_chamber_workshop_lots l JOIN order_thrall_chamber_batches b ON b.id=l.batch_id SET l.material_type=b.material_type WHERE l.material_type='unclassified';
UPDATE hydra_vita_contents SET material_type='milk' WHERE material_id='chamber-breast-milk' AND material_type='unclassified';
CREATE TABLE IF NOT EXISTS hydra_vita_refinery (
 id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
 built_at DATETIME NULL,
 level TINYINT UNSIGNED NOT NULL DEFAULT 0,
 CHECK(level<=3)
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_vita_refinery(id) VALUES(1);
CREATE TABLE IF NOT EXISTS hydra_vita_refine_recipes (
 code VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 branch ENUM('upper','vaginal','seminal') NOT NULL,
 input_quantity INT UNSIGNED NOT NULL,
 reagent_material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 reagent_quantity INT UNSIGNED NOT NULL,
 duration_seconds INT UNSIGNED NOT NULL,
 FOREIGN KEY(reagent_material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_vita_refine_outputs (
 recipe_code VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 amount INT UNSIGNED NOT NULL,
 PRIMARY KEY(recipe_code,material_id),
 FOREIGN KEY(recipe_code) REFERENCES hydra_vita_refine_recipes(code),
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_vita_refine_jobs (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 recipe_code VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 source_kind ENUM('batch','preserved','workshop') NOT NULL,
 source_material_type VARCHAR(24) NOT NULL,
 started_by CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 state ENUM('running','completed') NOT NULL DEFAULT 'running',
 started_at DATETIME(3) NOT NULL,
 ends_at DATETIME(3) NOT NULL,
 completed_at DATETIME(3) NULL,
 INDEX ix_vita_refine_job_status(state,ends_at),
 FOREIGN KEY(recipe_code) REFERENCES hydra_vita_refine_recipes(code),
 FOREIGN KEY(started_by) REFERENCES accounts(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_vita_refine_stock (
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL PRIMARY KEY,
 quantity INT UNSIGNED NOT NULL DEFAULT 0,
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO fc_materials(id,name,category,description) VALUES
('vita-nutrient-fraction','Nutrient Fraction','refined','Fictional biological nutrient concentrate.'),
('vita-protein-concentrate','Protein Concentrate','refined','Processed experimental protein reagent.'),
('vita-immune-fraction','Immune Fraction','refined','Research-grade immune-associated compound.'),
('vita-oligosaccharide','Oligosaccharide Powder','refined','Dried fantasy alchemical carbohydrate fraction.'),
('vita-mucin-concentrate','Mucin Concentrate','refined','Protective experimental gel reagent.'),
('vita-organic-acid','Organic Acid Fraction','refined','Fictional fermentation reagent.'),
('vita-cellular-sample','Cellular Sample','refined','Sealed research cellular sample.'),
('vita-protective-protein','Protective Protein Fraction','refined','Specialized serum research material.'),
('vita-saccharide','Saccharide Fraction','refined','Nutrient-derived experimental concentrate.'),
('vita-enzyme','Enzyme Fraction','refined','Enzyme-related biochemical research reagent.'),
('vita-mineral-powder','Mineral Fraction Powder','refined','Dry fantasy alchemical mineral product.'),
('vita-genetic-sample','Genetic Sample','refined','Controlled fictional bloodline research specimen.'),
('vita-culture-medium','VITA Culture Medium','supply','Experimental growth and culture reagent.'),
('vita-preservation-gel','VITA Preservation Gel','supply','Alchemical sample storage medium.'),
('vita-infirmary-serum','VITA Infirmary Serum','supply','Fictional medical study formulation.'),
('vita-botanical-stimulant','VITA Botanical Reagent','supply','Fantasy greenhouse culture material.'),
('vita-research-vial','VITA Research Vial','supply','Sealed specimen supply used in research.'),
('vita-compatibility-kit','VITA Compatibility Kit','supply','Fictional inheritance analysis kit.');
INSERT IGNORE INTO hydra_vita_refine_recipes(code,name,branch,input_quantity,reagent_material_id,reagent_quantity,duration_seconds) VALUES
('vita-nutrient-separation','Nutrient Separation','upper',4,'wild-herbs',2,90),
('vita-protein-isolation','Protein Isolation','upper',4,'moonstone',1,100),
('vita-immune-concentration','Immune Concentration','upper',5,'veiled-essence',2,120),
('vita-oligo-drying','Oligosaccharide Drying','upper',4,'iron-ingot',1,150),
('vita-mucin-isolation','Mucin Isolation','vaginal',4,'wild-herbs',2,120),
('vita-acid-distillation','Organic Acid Separation','vaginal',4,'veiled-essence',1,110),
('vita-cellular-culture','Cellular Sample Isolation','vaginal',5,'moonstone',2,160),
('vita-protective-protein','Protective Protein Recovery','vaginal',4,'iron-ingot',1,130),
('vita-saccharide-isolation','Saccharide Isolation','seminal',4,'wild-herbs',2,100),
('vita-enzyme-isolation','Enzyme Isolation','seminal',4,'veiled-essence',2,120),
('vita-mineral-reduction','Mineral Reduction','seminal',4,'moonstone',2,150),
('vita-genetic-isolation','Genetic Sample Isolation','seminal',5,'iron-ingot',2,170);
INSERT IGNORE INTO hydra_vita_refine_outputs(recipe_code,material_id,amount) VALUES
('vita-nutrient-separation','vita-nutrient-fraction',2),
('vita-nutrient-separation','vita-protein-concentrate',1),
('vita-protein-isolation','vita-protein-concentrate',2),
('vita-protein-isolation','vita-oligosaccharide',1),
('vita-immune-concentration','vita-immune-fraction',2),
('vita-immune-concentration','vita-nutrient-fraction',1),
('vita-oligo-drying','vita-oligosaccharide',2),
('vita-oligo-drying','vita-protein-concentrate',1),
('vita-mucin-isolation','vita-mucin-concentrate',2),
('vita-mucin-isolation','vita-protective-protein',1),
('vita-acid-distillation','vita-organic-acid',2),
('vita-acid-distillation','vita-mucin-concentrate',1),
('vita-cellular-culture','vita-cellular-sample',1),
('vita-cellular-culture','vita-protective-protein',1),
('vita-protective-protein','vita-protective-protein',2),
('vita-protective-protein','vita-organic-acid',1),
('vita-saccharide-isolation','vita-saccharide',2),
('vita-saccharide-isolation','vita-enzyme',1),
('vita-enzyme-isolation','vita-enzyme',2),
('vita-enzyme-isolation','vita-saccharide',1),
('vita-mineral-reduction','vita-mineral-powder',2),
('vita-mineral-reduction','vita-enzyme',1),
('vita-genetic-isolation','vita-genetic-sample',1),
('vita-genetic-isolation','vita-saccharide',1);
INSERT IGNORE INTO fc_recipes(id,name,description,output_material,output_quantity) VALUES
('vita-culture-medium','Prepare VITA Culture Medium','Combine refined nutrient and culture reagents.','vita-culture-medium',1),
('vita-preservation-gel','Prepare VITA Preservation Gel','Produce a sealed alchemical sample medium.','vita-preservation-gel',1),
('vita-infirmary-serum','Prepare Infirmary Serum','Prepare a fictional clinical research formulation.','vita-infirmary-serum',1),
('vita-botanical-stimulant','Prepare Botanical Reagent','Make a specialty greenhouse reagent.','vita-botanical-stimulant',1),
('vita-research-vial','Assemble Research Vials','Pack refined research material into sealed vials.','vita-research-vial',2),
('vita-compatibility-kit','Assemble Compatibility Kit','Prepare fictional hereditary compatibility supplies.','vita-compatibility-kit',1);
INSERT IGNORE INTO fc_recipe_inputs(recipe_id,material_id,quantity) VALUES
('vita-culture-medium','vita-nutrient-fraction',2),('vita-culture-medium','vita-oligosaccharide',1),('vita-culture-medium','wild-herbs',2),
('vita-preservation-gel','vita-protein-concentrate',2),('vita-preservation-gel','vita-mucin-concentrate',1),('vita-preservation-gel','veiled-essence',1),
('vita-infirmary-serum','vita-immune-fraction',1),('vita-infirmary-serum','vita-protective-protein',1),('vita-infirmary-serum','moonstone',1),
('vita-botanical-stimulant','vita-organic-acid',1),('vita-botanical-stimulant','vita-saccharide',1),('vita-botanical-stimulant','duskbloom',1),
('vita-research-vial','vita-cellular-sample',1),('vita-research-vial','iron-ingot',1),
('vita-compatibility-kit','vita-genetic-sample',1),('vita-compatibility-kit','vita-enzyme',1),('vita-compatibility-kit','moonstone',1);
INSERT IGNORE INTO schema_migrations(version) VALUES('200_vita_refinement_lab');
