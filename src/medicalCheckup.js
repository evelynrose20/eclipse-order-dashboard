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
// Repeat examinations retain every original examination section, with fresh findings.
checkupSections["follow-up-checkup"]=[["Interval history",["Changes since last visit",...checkupSections["initial-checkup"][0][1]]],...checkupSections["initial-checkup"].slice(1,-1),["Focused findings",["Examination findings"]],checkupSections["initial-checkup"].at(-1)];
export function seedCheckup(entries,category){
 const fields=new Set(checkupSections[category].flatMap(g=>g[1]));
 const stable=new Set(['Species and age','Medical history','Surgical history','Allergies','Current medications','Family history','Diet and sleep']);
 const payload={};
 for(const e of entries)if(e.state==='approved'&&e.scope==='general')for(const [k,v] of Object.entries(e.payload||{}))if(fields.has(k)&&stable.has(k)&&v&&!Object.hasOwn(payload,k))payload[k]=v;
 return payload;
}
export const isCheckup=category=>Object.hasOwn(checkupSections,category);

export const confidentialCheckupSections={
 'initial-checkup':[
 ['Sexual health & history',['Patient-reported sexual health history','Current sexual health concerns','Previous infections and screening','Relevant relationship or exposure history','Contraception and prevention','Previous examinations or treatments']],
 ['Reproductive health & history',['Reproductive health concerns','Patient-reported fertility history','Previous pregnancies and outcomes','Previous reproductive complications','Cycle or hormonal history','Relevant procedures and treatment history']]
 ],
 'follow-up-checkup':[
 ['Sexual & reproductive follow-up',['Changes in sexual health','New concerns or symptoms','Screening or treatment follow-up','Changes in reproductive health','Follow-up recommendations']]
 ]
};
confidentialCheckupSections['follow-up-checkup']=[...confidentialCheckupSections['initial-checkup'],...confidentialCheckupSections['follow-up-checkup']];
export const confidentialFields=new Set(Object.values(confidentialCheckupSections).flatMap(sections=>sections.flatMap(([,fields])=>fields)));
export function splitCheckupPayload(payload){
 const general={},confidential={};
 for(const [k,v] of Object.entries(payload||{}))if(typeof v==='string'&&v.trim())(confidentialFields.has(k)?confidential:general)[k]=v;
 return {general,confidential};
}
