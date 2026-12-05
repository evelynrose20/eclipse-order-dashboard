USE eclipse_order;
CREATE TABLE IF NOT EXISTS hydra_medical_treatment_links (
 plan_id CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci PRIMARY KEY,
 prescription_entry_id BIGINT UNSIGNED NULL UNIQUE,
 condition_id CHAR(36) NULL,
 FOREIGN KEY(plan_id) REFERENCES hydra_medical_treatment_plans(id) ON DELETE CASCADE,
 FOREIGN KEY(prescription_entry_id) REFERENCES hydra_medical_entries(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO hydra_medical_treatment_links(plan_id,prescription_entry_id)
SELECT p.id,MIN(e.id) FROM hydra_medical_treatment_plans p JOIN hydra_medical_entries e ON e.patient_id=p.patient_id AND e.author_character_id=p.practitioner_id AND e.scope=p.scope AND e.category='medication' AND JSON_UNQUOTE(JSON_EXTRACT(e.payload,'$."Treatment reference"'))=p.id WHERE p.started_at IS NOT NULL GROUP BY p.id;
UPDATE hydra_development_invitations i JOIN hydra_medical_plot_cases c ON c.id=i.case_id AND c.patient_id=i.character_id SET i.state=c.state,i.decided_at=COALESCE(c.closed_at,UTC_TIMESTAMP()) WHERE i.state='accepted' AND c.state IN ('completed','declined','withdrawn');
INSERT IGNORE INTO schema_migrations(version) VALUES('204_hydra_infirmary_integration');
