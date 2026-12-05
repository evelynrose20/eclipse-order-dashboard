USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_medical_diagnostic_sessions (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 appointment_id BIGINT UNSIGNED NOT NULL,
 actor_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 kind ENUM('vitals','blood','aether') NOT NULL,
 challenge JSON NOT NULL,
 state ENUM('open','recorded','cancelled') NOT NULL DEFAULT 'open',
 entry_id BIGINT UNSIGNED NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 KEY ix_diagnostic_appointment(appointment_id,state),
 FOREIGN KEY(appointment_id) REFERENCES hydra_medical_appointments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO fc_materials(id,name,category,description) VALUES ('med-blood-reagent','Clinical analysis reagent','supply','Fictional reagent for laboratory investigations');
INSERT IGNORE INTO fc_recipes(id,name,description,output_material,output_quantity,minimum_level,category_id) VALUES ('med-blood-reagent','Prepare clinical analysis reagent','Fictional laboratory reagent','med-blood-reagent',4,1,'medical-equipment');
INSERT IGNORE INTO fc_recipe_inputs(recipe_id,material_id,quantity) VALUES ('med-blood-reagent','silverleaf',2),('med-blood-reagent','moonstone',1);
INSERT IGNORE INTO fc_profession_blueprints(kind,blueprint_id,profession_id,required_level,xp_reward) VALUES ('recipe','med-blood-reagent','alchemist',1,10);
INSERT IGNORE INTO fc_advanced_blueprints(kind,blueprint_id,discovery,station_id,station_level,quality_enabled) VALUES ('recipe','med-blood-reagent','public','laboratory',1,0);
INSERT IGNORE INTO schema_migrations(version) VALUES('189_hydra_diagnostics');
