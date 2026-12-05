USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_medical_plot_templates (
 id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 name VARCHAR(120) NOT NULL, origin ENUM('clinical','ffxiv-inspired','hydra','custom') NOT NULL,
 severity ENUM('minor','moderate','severe') NOT NULL,
 scope ENUM('general','private') NOT NULL,
 description VARCHAR(1000) NOT NULL, stages JSON NOT NULL, enabled TINYINT(1) NOT NULL DEFAULT 1,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO hydra_medical_plot_templates(id,name,origin,severity,scope,description,stages,enabled) VALUES
 ('fatigue','Unexplained fatigue','clinical','minor','general','A recurring loss of energy invites a routine investigation.','[{"name":"Initial consultation","description":"Discuss agreed symptoms and history.","categories":["initial-checkup","follow-up-checkup","examination"],"suggestion":"Fatigue"},{"name":"Blood investigation","description":"Review approved blood findings.","categories":["laboratory"],"suggestion":"Low hemoglobin"},{"name":"Diagnostic review","description":"Discuss a possible explanation or leave the case inconclusive.","categories":["clinical-note","laboratory"],"suggestion":""}]',1),
 ('aether','Unstable aetheric signature','ffxiv-inspired','moderate','general','Intermittent aetheric disturbances warrant investigation.','[{"name":"Clinical assessment","description":"Record agreed symptoms.","categories":["examination","initial-checkup","follow-up-checkup"],"suggestion":"Aetheric exhaustion"},{"name":"Aetheric investigation","description":"Review an approved aetheric scan or laboratory report.","categories":["aetheric-health","laboratory"],"suggestion":"Aetheric instability"},{"name":"Diagnostic review","description":"Agree an interpretation with the patient.","categories":["aetheric-health","clinical-note"],"suggestion":""}]',1),
 ('blood','Declining blood reserves','hydra','moderate','general','A vampiric character may choose a storyline about changing blood reserves.','[{"name":"Intake","description":"Discuss agreed changes in wellbeing.","categories":["examination","initial-checkup","follow-up-checkup"],"suggestion":"Blood reserve depletion"},{"name":"Reserve analysis","description":"Review a blood investigation.","categories":["laboratory","vitals"],"suggestion":"Blood reserves"},{"name":"Review","description":"Agree whether reserves are recovering or require further care.","categories":["clinical-note","laboratory"],"suggestion":""}]',1),
 ('magitek','Intermittent augmentation fault','ffxiv-inspired','moderate','general','An augmented character investigates an intermittent component issue.','[{"name":"Assessment","description":"Record the reported mechanical concern.","categories":["augmentations","examination"],"suggestion":"Prosthetic damage"},{"name":"Component diagnostics","description":"Review approved augmentation findings.","categories":["augmentations"],"suggestion":"Servo degradation"},{"name":"Review","description":"Agree a maintenance recommendation without changing equipment automatically.","categories":["augmentations","clinical-note"],"suggestion":""}]',1),
 ('injury','Persistent injury symptoms','clinical','minor','general','A character explores an existing agreed injury through follow-up care.','[{"name":"Examination","description":"Document the agreed symptoms.","categories":["examination","initial-checkup","follow-up-checkup"],"suggestion":"Restricted movement"},{"name":"Follow-up","description":"Review an approved examination.","categories":["examination","follow-up-checkup"],"suggestion":"Muscle weakness"},{"name":"Review","description":"Agree the next step without resolving combat conditions.","categories":["clinical-note","examination"],"suggestion":""}]',1),
 ('contamination','Unfamiliar aetheric trace','ffxiv-inspired','moderate','general','An unusual signature prompts a cautious investigation.','[{"name":"Assessment","description":"Record agreed observations.","categories":["examination","aetheric-health"],"suggestion":"Foreign aether signature"},{"name":"Screening","description":"Review an approved laboratory investigation.","categories":["laboratory"],"suggestion":"Voidsent contamination"},{"name":"Review","description":"Agree whether the trace is understood or remains unexplained.","categories":["clinical-note","aetheric-health","laboratory"],"suggestion":""}]',1);
CREATE TABLE IF NOT EXISTS hydra_medical_plot_cases (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 patient_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 practitioner_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 template_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 snapshot JSON NOT NULL, scope ENUM('general','private') NOT NULL,
 state ENUM('offered','active','paused','declined','withdrawn','completed') NOT NULL DEFAULT 'offered',
 stage_index INT UNSIGNED NOT NULL DEFAULT 0,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 accepted_at DATETIME NULL, closed_at DATETIME NULL,
 FOREIGN KEY(patient_id) REFERENCES hydra_medical_records(character_id) ON DELETE CASCADE,
 FOREIGN KEY(practitioner_id) REFERENCES hydra_medical_practitioners(character_id),
 FOREIGN KEY(template_id) REFERENCES hydra_medical_plot_templates(id),
 KEY ix_medical_plot_patient(patient_id,state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS hydra_medical_plot_progress (
 id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 case_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
 stage_index INT UNSIGNED NOT NULL,
 evidence_id BIGINT UNSIGNED NOT NULL,
 outcome ENUM('observed','suspected','confirmed','inconclusive','ruled-out') NOT NULL,
 notes VARCHAR(1000) NOT NULL,
 state ENUM('pending','approved','declined','withdrawn') NOT NULL DEFAULT 'pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, decided_at DATETIME NULL,
 FOREIGN KEY(case_id) REFERENCES hydra_medical_plot_cases(id) ON DELETE CASCADE,
 FOREIGN KEY(evidence_id) REFERENCES hydra_medical_entries(id),
 KEY ix_medical_plot_progress(case_id,stage_index,state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO schema_migrations(version) VALUES('193_hydra_medical_plots');
