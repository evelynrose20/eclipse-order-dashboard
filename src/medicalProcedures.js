export const procedures={
  "exam": {
    "id": "med-exam-table",
    "name": "Examination table",
    "room": "examination",
    "scope": "general",
    "category": "examination",
    "mode": "checklist",
    "fields": [
      "General appearance",
      "Head and neck",
      "Eyes and ears",
      "Oral health",
      "Skin",
      "Musculoskeletal",
      "Neurological"
    ],
    "steps": [
      "Review patient concerns",
      "Record agreed observations",
      "Review findings"
    ]
  },
  "scale": {
    "id": "med-clinical-scale",
    "name": "Clinical scale",
    "room": "examination",
    "scope": "general",
    "category": "vitals",
    "mode": "balance",
    "fields": [
      "Weight",
      "Height",
      "Measurement notes"
    ],
    "steps": []
  },
  "bed": {
    "id": "med-recovery-bed",
    "name": "Recovery bed",
    "room": "ward",
    "scope": "general",
    "category": "clinical-note",
    "mode": "workflow",
    "fields": [
      "Admission reason",
      "Care plan",
      "Expected follow-up"
    ],
    "steps": [
      "Request admission",
      "Discharge"
    ]
  },
  "monitor": {
    "id": "med-monitor",
    "name": "Patient monitor",
    "room": "ward",
    "scope": "general",
    "category": "vitals",
    "mode": "trace",
    "fields": [
      "Pulse",
      "Blood pressure",
      "Temperature",
      "Respiration",
      "Oxygenation",
      "Care observations"
    ],
    "steps": []
  },
  "surgery": {
    "id": "med-surgical-kit",
    "name": "Surgical instrument set",
    "room": "surgery",
    "scope": "general",
    "category": "clinical-note",
    "mode": "sequence",
    "fields": [
      "Agreed procedure",
      "Procedure observations",
      "Follow-up recommendation"
    ],
    "steps": []
  },
  "sterilizer": {
    "id": "med-sterilizer",
    "name": "Instrument sterilizer",
    "room": "surgery",
    "scope": "general",
    "category": "clinical-note",
    "mode": "checklist",
    "fields": [
      "Preparation notes"
    ],
    "steps": [
      "Inspect instrument set",
      "Run preparation cycle",
      "Verify readiness"
    ]
  },
  "microscope": {
    "id": "med-microscope",
    "name": "Clinical microscope",
    "room": "laboratory",
    "scope": "general",
    "category": "laboratory",
    "mode": "sequence",
    "fields": [
      "Sample observations",
      "Analysis findings"
    ],
    "steps": []
  },
  "samples": {
    "id": "med-sample-cabinet",
    "name": "Sample storage cabinet",
    "room": "laboratory",
    "scope": "general",
    "category": "laboratory",
    "mode": "workflow",
    "fields": [
      "Sample label",
      "Storage notes"
    ],
    "steps": [
      "Register sample",
      "Retrieve sample"
    ]
  },
  "reagents": {
    "id": "med-reagent-station",
    "name": "Reagent preparation station",
    "room": "dispensary",
    "scope": "general",
    "category": "laboratory",
    "mode": "sequence",
    "fields": [
      "Preparation notes"
    ],
    "steps": []
  },
  "medicine": {
    "id": "med-medicine-cabinet",
    "name": "Medicine cabinet",
    "room": "dispensary",
    "scope": "general",
    "category": "medication",
    "mode": "workflow",
    "fields": [
      "Medication plan",
      "Dispensing notes"
    ],
    "steps": [
      "Dispense restorative provision"
    ]
  },
  "repro-exam": {
    "id": "med-repro-exam-table",
    "name": "Specialist examination table",
    "room": "reproductive",
    "scope": "private",
    "category": "reproductive-history",
    "mode": "checklist",
    "fields": [
      "Clinical concerns",
      "Agreed examination findings",
      "Follow-up recommendation"
    ],
    "steps": [
      "Confirm scope of examination",
      "Record agreed findings",
      "Review with patient"
    ]
  },
  "ultrasound": {
    "id": "med-ultrasound",
    "name": "Aetheric ultrasound apparatus",
    "room": "reproductive",
    "scope": "private",
    "category": "reproductive-history",
    "mode": "balance",
    "fields": [
      "Imaging findings",
      "Clinical interpretation"
    ],
    "steps": []
  },
  "hormones": {
    "id": "med-hormone-analyzer",
    "name": "Hormonal analysis station",
    "room": "reproductive",
    "scope": "private",
    "category": "reproductive-history",
    "mode": "sequence",
    "fields": [
      "Endocrine panel",
      "Clinical interpretation"
    ],
    "steps": []
  },
  "fertility": {
    "id": "med-fertility-lab",
    "name": "Reproductive sample analysis kit",
    "room": "reproductive",
    "scope": "private",
    "category": "reproductive-history",
    "mode": "sequence",
    "fields": [
      "Fertility investigation",
      "Agreed findings"
    ],
    "steps": []
  },
  "pelvic": {
    "id": "med-pelvic-kit",
    "name": "Pelvic examination instrument set",
    "room": "reproductive",
    "scope": "private",
    "category": "reproductive-history",
    "mode": "checklist",
    "fields": [
      "Agreed clinical findings",
      "Follow-up recommendation"
    ],
    "steps": [
      "Confirm examination scope",
      "Record agreed clinical findings",
      "Review with patient"
    ]
  },
  "urogenital": {
    "id": "med-urogenital-scanner",
    "name": "Urogenital diagnostic scanner",
    "room": "reproductive",
    "scope": "private",
    "category": "reproductive-history",
    "mode": "balance",
    "fields": [
      "Diagnostic findings",
      "Clinical interpretation"
    ],
    "steps": []
  },
  "magitek": {
    "id": "med-magitek-diagnostic",
    "name": "Magitek diagnostic station",
    "room": "magitek",
    "scope": "general",
    "category": "augmentations",
    "mode": "circuit",
    "fields": [
      "Component",
      "Fault findings",
      "Integrity observation"
    ],
    "steps": []
  },
  "repair": {
    "id": "med-magitek-tools",
    "name": "Augmentation maintenance tools",
    "room": "magitek",
    "scope": "general",
    "category": "augmentations",
    "mode": "circuit",
    "fields": [
      "Component",
      "Agreed maintenance work",
      "Follow-up recommendation"
    ],
    "steps": []
  }
};
