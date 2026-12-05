export const laboratoryPanels={
  "blood": {
    "name": "General blood panel",
    "sample": "blood",
    "scope": "general",
    "equipment": "med-blood-analyzer",
    "minutes": 15,
    "reagents": 1,
    "fields": [
      "Blood panel findings",
      "Blood reserves",
      "Red blood cell count",
      "White blood cell count",
      "Hemoglobin",
      "Hematocrit",
      "Platelet count",
      "Blood glucose"
    ]
  },
  "aether": {
    "name": "Aetheric composition",
    "sample": "blood",
    "scope": "general",
    "equipment": "med-blood-analyzer",
    "minutes": 20,
    "reagents": 1,
    "fields": [
      "Aetheric composition",
      "Aetheric stability",
      "Aetheric saturation",
      "Foreign aether signature"
    ]
  },
  "infection": {
    "name": "Fictional infection screening",
    "sample": "blood",
    "scope": "general",
    "equipment": "med-blood-analyzer",
    "minutes": 30,
    "reagents": 2,
    "fields": [
      "Screening findings",
      "Clinical interpretation"
    ]
  },
  "microscopy": {
    "name": "Microscopic examination",
    "sample": "tissue",
    "scope": "general",
    "equipment": "med-microscope",
    "minutes": 10,
    "reagents": 1,
    "fields": [
      "Sample observations",
      "Microscopic findings"
    ]
  },
  "contamination": {
    "name": "Magitek contamination",
    "sample": "blood",
    "scope": "general",
    "equipment": "med-blood-analyzer",
    "minutes": 25,
    "reagents": 2,
    "fields": [
      "Contamination findings",
      "Clinical interpretation"
    ]
  },
  "hormones": {
    "name": "Hormonal panel",
    "sample": "blood",
    "scope": "private",
    "equipment": "med-hormone-analyzer",
    "minutes": 30,
    "reagents": 2,
    "fields": [
      "Endocrine findings",
      "Clinical interpretation"
    ]
  },
  "fertility": {
    "name": "Reproductive sample analysis",
    "sample": "reproductive",
    "scope": "private",
    "equipment": "med-fertility-lab",
    "minutes": 30,
    "reagents": 2,
    "fields": [
      "Fertility findings",
      "Clinical interpretation"
    ]
  }
};
export const sampleTypes=['blood','tissue','reproductive'];
