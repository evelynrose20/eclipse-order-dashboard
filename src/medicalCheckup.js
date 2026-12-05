export const checkupSections={
  "initial-checkup": [
    [
      "Patient intake",
      [
        "Presenting concern",
        "Species and age",
        "Height and weight",
        "Physique (optional)",
        "Medical history",
        "Surgical history",
        "Allergies",
        "Current medications",
        "Family history",
        "Diet and sleep"
      ]
    ],
    [
      "Vital signs",
      [
        "Pulse",
        "Blood pressure",
        "Temperature",
        "Respiration",
        "Oxygenation",
        "Pain assessment"
      ]
    ],
    [
      "Head-to-toe examination",
      [
        "General appearance",
        "Head and neck",
        "Eyes and ears",
        "Oral health",
        "Cardiovascular",
        "Respiratory",
        "Abdomen",
        "Skin",
        "Musculoskeletal",
        "Neurological"
      ]
    ],
    [
      "Specialist observations",
      [
        "Aetheric stability",
        "Blood reserves",
        "Augmentation integrity"
      ]
    ],
    [
      "Assessment",
      [
        "Clinical impression",
        "Follow-up recommendation"
      ]
    ]
  ],
  "follow-up-checkup": [
    [
      "Interval history",
      [
        "Presenting concern",
        "Changes since last visit",
        "Current medications",
        "Pain assessment"
      ]
    ],
    [
      "Focused examination",
      [
        "Pulse",
        "Blood pressure",
        "Temperature",
        "Respiration",
        "Examination findings",
        "Aetheric stability",
        "Augmentation integrity"
      ]
    ],
    [
      "Assessment",
      [
        "Clinical impression",
        "Follow-up recommendation"
      ]
    ]
  ]
};
export function seedCheckup(entries,category){
 const fields=new Set(checkupSections[category].flatMap(g=>g[1]));
 const stable=new Set(['Species and age','Height and weight','Physique (optional)','Medical history','Surgical history','Allergies','Current medications','Family history','Diet and sleep']);
 const payload={};
 for(const e of entries)if(e.state==='approved'&&e.scope==='general')for(const [k,v] of Object.entries(e.payload||{}))if(fields.has(k)&&stable.has(k)&&v&&!Object.hasOwn(payload,k))payload[k]=v;
 return payload;
}
export const isCheckup=category=>Object.hasOwn(checkupSections,category);
