// Stable legacy investigation IDs 0–2 are retained; weekly objectives begin at 3.
export const GENESIS_WEEKS=[
  [
    [
      "The Forgotten Archives",
      "Recover an account of the first bloodline",
      "Compare a surviving family chronicle",
      "Authenticate an ancestral manuscript"
    ],
    [
      "Blood of the Sovereigns",
      "Obtain voluntary blood samples from Suki and Kaede",
      "Compare the two archival accounts of inheritance",
      "Record hereditary markers from agreed observations"
    ],
    [
      "The Missing Generation",
      "Trace a missing ancestral branch",
      "Reconcile conflicting dates",
      "Summarize the three recovered accounts"
    ]
  ],
  [
    [
      "The Twin Signatures",
      "Establish a compatibility baseline",
      "Compare the two founding blood signatures",
      "Document an independent compatibility study"
    ],
    [
      "The Discordant Echo",
      "Review the second compatibility study",
      "Investigate discordant resonance",
      "Document a third compatibility study"
    ],
    [
      "Blood Without Boundaries",
      "Compare hereditary roles in a symbolic model",
      "Review flexible parentage findings",
      "Validate compatibility criteria"
    ]
  ],
  [
    [
      "Gathering the Ingredients",
      "Survey existing Workshop materials",
      "Review historical catalyst descriptions",
      "Record a preliminary alchemical trial"
    ],
    [
      "The Crimson Matrix",
      "Compare the first matrix trial",
      "Document a second matrix trial",
      "Evaluate a third trial"
    ],
    [
      "The Broken Formula",
      "Investigate unstable simulated results",
      "Document a fourth trial",
      "Compare alternative symbolic matrices"
    ],
    [
      "The First Stable Prototype",
      "Document a fifth trial",
      "Repeat the stable simulation",
      "Approve the preliminary research report"
    ]
  ],
  [
    [
      "The Living Vessel",
      "Review volunteer participation agreements",
      "Document first voluntary assessment",
      "Establish agreed observation criteria"
    ],
    [
      "Mortal and Immortal",
      "Compare simulated mortal resonance",
      "Document second voluntary assessment",
      "Review compatibility limitations"
    ],
    [
      "The Balanced Signature",
      "Compare gestational roles in a symbolic model",
      "Document third voluntary assessment",
      "Assess hereditary stability"
    ],
    [
      "Approval of the Prototype",
      "Review participant feedback",
      "Validate independent research findings",
      "Present prototype for review"
    ]
  ],
  [
    [
      "The First Volunteers",
      "Review agreed adult volunteer storylines",
      "Prepare a symbolic prototype record",
      "Review outcome boundaries"
    ],
    [
      "The Uncertain Beginning",
      "Document an agreed fictional outcome",
      "Compare predicted and observed resonance",
      "Review the first case report"
    ],
    [
      "Signs of Instability",
      "Investigate an inconclusive case",
      "Compare alternate interpretations",
      "Document a revised hypothesis"
    ],
    [
      "The Second Approach",
      "Review additional compatibility findings",
      "Document a second agreed outcome",
      "Compare independent observations"
    ],
    [
      "Proof of Genesis",
      "Document a third agreed outcome",
      "Review prototype reliability",
      "Present proof-of-concept findings"
    ]
  ],
  [
    [
      "The Developing Legacy",
      "Review agreed longitudinal observations",
      "Compare historical developmental accounts",
      "Document the first outcome review"
    ],
    [
      "Aetheric Discord",
      "Investigate unexpected hereditary variation",
      "Compare stable and unstable simulations",
      "Document the second outcome review"
    ],
    [
      "Hope and Loss",
      "Review an agreed fictional case outcome",
      "Document the third outcome review",
      "Reconcile inconsistent findings"
    ],
    [
      "The Stabilized Bloodline",
      "Compare revised stability markers",
      "Validate a repeat simulation",
      "Present the longitudinal review"
    ]
  ],
  [
    [
      "Children of the Blood",
      "Review confirmed hereditary records",
      "Compare inherited symbolic characteristics",
      "Document family recognition criteria"
    ],
    [
      "The Growing Family",
      "Review approved parenthood records",
      "Verify the first registered descendant",
      "Verify the second registered descendant"
    ],
    [
      "The Ancestral Record",
      "Review genealogy accuracy",
      "Reconcile family records",
      "Present the succession register"
    ]
  ],
  [
    [
      "The Final Formula",
      "Repeat independent validation",
      "Review remaining research discrepancies",
      "Compile the final research dossier"
    ],
    [
      "The Covenant",
      "Review the findings with leadership",
      "Present the succession covenant",
      "Record the final research recommendation"
    ]
  ]
];
export const weeklyObjectives=(chapter)=>GENESIS_WEEKS[chapter].flatMap((w,week)=>w.slice(1).map((title,i)=>({id:3+week*3+i,week,title})));
export const objectiveWeek=(id)=>id<3?0:Math.floor((id-3)/3);
export const weekUnlocked=(id,seconds)=>seconds>=objectiveWeek(id)*7*86400;
export const GENESIS_RELIABILITY=[null,null,null,{conception:25,birth:40},{conception:45,birth:60},{conception:65,birth:75},{conception:85,birth:90},{conception:100,birth:100}];
export const GENESIS_MILESTONES=[
 {label:'Historical accounts recovered',count:3,ids:[3,4,5]},
 {label:'Compatibility studies',count:3,ids:[5,6,8]},
 {label:'Alchemical trials',count:5,ids:[5,6,7,8,10,12]},
 {label:'Voluntary assessments',count:3,ids:[4,7,10]},
 {label:'Agreed fictional outcomes reviewed',count:3,ids:[6,12,15]},
 {label:'Longitudinal outcome reviews',count:3,ids:[5,8,10]},
 {label:'Confirmed descendants',count:2,ids:[]},
 {label:'Final validation',count:3,ids:[3,4,5]}
];
export function milestoneCount(index,findings,descendants=0){const m=GENESIS_MILESTONES[index];return index===6?descendants:m.ids.filter(id=>findings.some(f=>Number(f.investigation)===id&&f.outcome!=='setback')).length}
