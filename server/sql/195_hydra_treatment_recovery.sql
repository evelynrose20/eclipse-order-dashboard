USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_medical_treatment_catalogue (
 id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(120) NOT NULL, origin VARCHAR(40) NOT NULL, findings JSON NOT NULL,
 scope ENUM('general','private') NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 equipment_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 recovery_hours INT UNSIGNED NOT NULL, enabled TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO fc_materials(id,name,category,description) VALUES
 ('med-hydration-pack','Hydration supplies','supply','Roleplay medical supply'),
 ('med-nutrition-pack','Nutritional support pack','supply','Roleplay medical supply'),
 ('med-relief-pack','Symptom relief provision','supply','Roleplay medical supply'),
 ('med-infection-pack','Clinical infection care supplies','supply','Roleplay medical supply'),
 ('med-dressing-pack','Wound dressing kit','supply','Roleplay medical supply'),
 ('med-support-pack','Orthopedic support kit','supply','Roleplay medical supply'),
 ('med-aether-pack','Aetheric restoration provision','supply','Roleplay medical supply'),
 ('med-maintenance-pack','Magitek maintenance supplies','supply','Roleplay medical supply'),
 ('med-reserve-pack','Blood reserve support provision','supply','Roleplay medical supply');
INSERT IGNORE INTO fc_recipes(id,name,description,output_material,output_quantity,minimum_level,category_id) VALUES
 ('med-hydration-pack','Prepare Hydration supplies','Medical supply provision','med-hydration-pack',1,1,'medical-equipment'),
 ('med-nutrition-pack','Prepare Nutritional support pack','Medical supply provision','med-nutrition-pack',1,1,'medical-equipment'),
 ('med-relief-pack','Prepare Symptom relief provision','Medical supply provision','med-relief-pack',1,1,'medical-equipment'),
 ('med-infection-pack','Prepare Clinical infection care supplies','Medical supply provision','med-infection-pack',1,1,'medical-equipment'),
 ('med-dressing-pack','Prepare Wound dressing kit','Medical supply provision','med-dressing-pack',1,1,'medical-equipment'),
 ('med-support-pack','Prepare Orthopedic support kit','Medical supply provision','med-support-pack',1,1,'medical-equipment'),
 ('med-aether-pack','Prepare Aetheric restoration provision','Medical supply provision','med-aether-pack',1,1,'medical-equipment'),
 ('med-maintenance-pack','Prepare Magitek maintenance supplies','Medical supply provision','med-maintenance-pack',1,1,'medical-equipment'),
 ('med-reserve-pack','Prepare Blood reserve support provision','Medical supply provision','med-reserve-pack',1,1,'medical-equipment');
INSERT IGNORE INTO fc_recipe_inputs(recipe_id,material_id,quantity) VALUES
 ('med-hydration-pack','silverleaf',2),
 ('med-nutrition-pack','silverleaf',2),
 ('med-relief-pack','silverleaf',2),
 ('med-infection-pack','silverleaf',2),
 ('med-dressing-pack','silverleaf',2),
 ('med-support-pack','silverleaf',2),
 ('med-aether-pack','silverleaf',2),
 ('med-maintenance-pack','iron-ingot',2),
 ('med-reserve-pack','silverleaf',2);
INSERT IGNORE INTO fc_profession_blueprints(kind,blueprint_id,profession_id,required_level,xp_reward) VALUES
 ('recipe','med-hydration-pack','alchemist',1,10),
 ('recipe','med-nutrition-pack','alchemist',1,10),
 ('recipe','med-relief-pack','alchemist',1,10),
 ('recipe','med-infection-pack','alchemist',1,10),
 ('recipe','med-dressing-pack','alchemist',1,10),
 ('recipe','med-support-pack','alchemist',1,10),
 ('recipe','med-aether-pack','alchemist',1,10),
 ('recipe','med-maintenance-pack','alchemist',1,10),
 ('recipe','med-reserve-pack','alchemist',1,10);
INSERT IGNORE INTO fc_advanced_blueprints(kind,blueprint_id,discovery,station_id,station_level,quality_enabled) VALUES
 ('recipe','med-hydration-pack','public','laboratory',1,0),
 ('recipe','med-nutrition-pack','public','laboratory',1,0),
 ('recipe','med-relief-pack','public','laboratory',1,0),
 ('recipe','med-infection-pack','public','laboratory',1,0),
 ('recipe','med-dressing-pack','public','laboratory',1,0),
 ('recipe','med-support-pack','public','laboratory',1,0),
 ('recipe','med-aether-pack','public','laboratory',1,0),
 ('recipe','med-maintenance-pack','public','laboratory',1,0),
 ('recipe','med-reserve-pack','public','laboratory',1,0);
INSERT IGNORE INTO hydra_medical_treatment_catalogue(id,name,origin,findings,scope,material_id,equipment_id,recovery_hours) VALUES
 ('supportive','Supportive care and observation','clinical','["seed-2","seed-3","seed-4","seed-5","seed-6","seed-7","seed-16","seed-18","seed-19","seed-20","seed-22","seed-32","seed-59"]','general',NULL,NULL,12),
 ('hydration','Hydration support','clinical','["seed-3","seed-6","seed-18"]','general','med-hydration-pack','med-medicine-cabinet',12),
 ('blood-support','Blood and nutritional support','clinical','["seed-8","seed-9","seed-11","seed-5"]','general','med-nutrition-pack','med-medicine-cabinet',24),
 ('symptom-relief','Symptom relief plan','clinical','["seed-4","seed-7","seed-13","seed-14","seed-21","seed-29"]','general','med-relief-pack','med-medicine-cabinet',12),
 ('infection-care','Infection management','clinical','["seed-10","seed-12","seed-31","seed-33","seed-38"]','general','med-infection-pack','med-medicine-cabinet',24),
 ('wound-care','Wound and skin care','clinical','["seed-27","seed-28","seed-29","seed-30","seed-45","seed-46"]','general','med-dressing-pack','med-medicine-cabinet',24),
 ('immobilization','Orthopedic support','clinical','["seed-23","seed-24","seed-26"]','general','med-support-pack','med-medicine-cabinet',48),
 ('rehabilitation','Rehabilitation and mobility care','clinical','["seed-15","seed-16","seed-25","seed-26","seed-53"]','general',NULL,NULL,48),
 ('specialist','Confidential specialist care','clinical','["seed-35","seed-36","seed-37","seed-38","seed-39","seed-50"]','private',NULL,NULL,24),
 ('exposure','Exposure assessment and supportive care','clinical','["seed-34","seed-48","seed-55"]','general',NULL,NULL,24),
 ('aether-rest','Aetheric restoration','ffxiv-inspired','["seed-40","seed-41","seed-42","seed-43","seed-44","seed-49"]','general','med-aether-pack','med-medicine-cabinet',24),
 ('aether-review','Foreign aether specialist care','ffxiv-inspired','["seed-47","seed-49","seed-46"]','general',NULL,NULL,48),
 ('augmentation','Augmentation maintenance','ffxiv-inspired','["seed-51","seed-52","seed-53","seed-54","seed-55"]','general','med-maintenance-pack','med-magitek-tools',24),
 ('vampire','Blood reserve restoration','hydra','["seed-56","seed-57","seed-58","seed-59"]','general','med-reserve-pack','med-medicine-cabinet',24),
 ('routine','Routine follow-up','clinical','["seed-1","seed-32","seed-59"]','general',NULL,NULL,12);
CREATE TABLE IF NOT EXISTS hydra_medical_treatment_plans (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 patient_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 practitioner_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 appointment_id BIGINT UNSIGNED NOT NULL,
 evidence_id BIGINT UNSIGNED NOT NULL,
 treatment_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_general_ci NULL,
 snapshot JSON NOT NULL, scope ENUM('general','private') NOT NULL,
 notes VARCHAR(1000) NOT NULL,
 state ENUM('proposed','approved','declined','active','review','completed','withdrawn') NOT NULL DEFAULT 'proposed',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, started_at DATETIME NULL, review_at DATETIME NULL,
 completed_at DATETIME NULL, review_entry_id BIGINT UNSIGNED NULL,
 FOREIGN KEY(patient_id) REFERENCES hydra_medical_records(character_id) ON DELETE CASCADE,
 FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE,
 KEY ix_treatment_patient(patient_id,state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('195_hydra_treatment_recovery');
