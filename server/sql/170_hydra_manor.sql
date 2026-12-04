USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_manor (
 id TINYINT UNSIGNED PRIMARY KEY,
 housing_capacity INT UNSIGNED NOT NULL DEFAULT 20,
 school_level TINYINT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_manor(id) VALUES(1);
CREATE TABLE IF NOT EXISTS hydra_manor_residents (
 resident_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 housed TINYINT(1) NOT NULL DEFAULT 0,
 fed_day DATE NULL,
 pupil TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_manor_food (
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 kind ENUM('ingredient','meal') NOT NULL,
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_manor_farms (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(120) NOT NULL,
 crop_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 level TINYINT UNSIGNED NOT NULL DEFAULT 1,
 ready_at DATETIME NOT NULL,
 FOREIGN KEY(crop_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS hydra_manor_menu (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 meal_day DATE NOT NULL,
 title VARCHAR(120) NOT NULL,
 material_id VARCHAR(48) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 servings INT UNSIGNED NOT NULL,
 state ENUM('planned','served','cancelled') NOT NULL DEFAULT 'planned',
 FOREIGN KEY(material_id) REFERENCES fc_materials(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO hydra_manor_residents(resident_id,housed,fed_day)
 SELECT r.id,IF(h.resident_id IS NULL,0,1),h.fed_day FROM hydra_household_residents r LEFT JOIN hydra_resident_homes h ON h.resident_id=r.id WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE version='170_hydra_manor');
UPDATE hydra_manor SET housing_capacity=GREATEST(housing_capacity,(SELECT COUNT(*) FROM hydra_manor_residents WHERE housed=1)) WHERE id=1;
INSERT IGNORE INTO fc_materials(id,name,category,description) VALUES
 ('manor-rice','Rice','botanical','Household grain'),('manor-daikon','Daikon','botanical','Garden root vegetable'),('manor-mushroom','Shiitake mushrooms','botanical','Mountain mushrooms'),('manor-fish','Salted fish','supply','Preserved fish'),('manor-miso','Miso paste','supply','Fermented seasoning'),('manor-onigiri','Salted fish rice balls','supply','Prepared meal servings'),('manor-soup','Mountain vegetable soup','supply','Prepared meal servings');
INSERT IGNORE INTO hydra_manor_food(material_id,kind) VALUES ('manor-rice','ingredient'),('manor-daikon','ingredient'),('manor-mushroom','ingredient'),('manor-fish','ingredient'),('manor-miso','ingredient'),('manor-onigiri','meal'),('manor-soup','meal');
INSERT IGNORE INTO fc_recipe_categories(id,name,description,sort_order) VALUES('manor-cooking','Manor cooking','Household meals',90);
INSERT IGNORE INTO fc_recipes(id,name,description,output_material,output_quantity,minimum_level,category_id) VALUES
 ('manor-onigiri','Salted fish rice balls','Four servings for the manor','manor-onigiri',4,1,'manor-cooking'),
 ('manor-soup','Mountain vegetable soup','Six servings for the manor','manor-soup',6,1,'manor-cooking');
INSERT IGNORE INTO fc_recipe_inputs(recipe_id,material_id,quantity) VALUES ('manor-onigiri','manor-rice',2),('manor-onigiri','manor-fish',1),('manor-soup','manor-daikon',2),('manor-soup','manor-mushroom',2),('manor-soup','manor-miso',1);
INSERT IGNORE INTO fc_profession_blueprints(kind,blueprint_id,profession_id,required_level,xp_reward) VALUES ('recipe','manor-onigiri','culinarian',1,10),('recipe','manor-soup','culinarian',1,10);
INSERT IGNORE INTO fc_advanced_blueprints(kind,blueprint_id,discovery,station_id,station_level,quality_enabled) VALUES ('recipe','manor-onigiri','public','kitchen',1,1),('recipe','manor-soup','public','kitchen',1,1);
INSERT IGNORE INTO schema_migrations(version) VALUES('170_hydra_manor');
