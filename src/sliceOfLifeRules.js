export const developmentCategories=['medical','vampiric','magitek','personal','household','profession','social','positive','mystery'];
export const developmentFrequencies={daily:1,weekly:7,biweekly:14,monthly:30};
export const developmentSeverity=['minor','moderate','severe'];
export const everydayDevelopments=[
  {
    "id": "old-acquaintance",
    "category": "personal",
    "name": "An old acquaintance",
    "description": "An old acquaintance might reach out. Would you like to explore a reunion?",
    "severity": "minor"
  },
  {
    "id": "household-help",
    "category": "household",
    "name": "A helping hand",
    "description": "A household member might welcome company or assistance.",
    "severity": "minor"
  },
  {
    "id": "research-note",
    "category": "profession",
    "name": "An unexpected discovery",
    "description": "A curious observation might inspire a new research project.",
    "severity": "minor"
  },
  {
    "id": "invitation",
    "category": "social",
    "name": "An unexpected invitation",
    "description": "An invitation could lead to a new conversation or friendship.",
    "severity": "minor"
  },
  {
    "id": "renewed-inspiration",
    "category": "positive",
    "name": "Renewed inspiration",
    "description": "Your character could discover a renewed enthusiasm for a familiar pursuit.",
    "severity": "minor"
  },
  {
    "id": "unusual-dream",
    "category": "mystery",
    "name": "An unusual dream",
    "description": "A mysterious dream could provide a starting point for a story.",
    "severity": "minor"
  }
];
export function validDevelopmentPreferences(b){return typeof b.enabled==='boolean'&&Object.hasOwn(developmentFrequencies,b.frequency)&&developmentSeverity.includes(b.severity)&&Array.isArray(b.categories)&&b.categories.length<=developmentCategories.length&&new Set(b.categories).size===b.categories.length&&b.categories.every(c=>developmentCategories.includes(c))&&(!b.enabled||b.categories.length>0)}
export function eligibleDevelopments(p,items,excluded=[]){return items.filter(t=>p.categories.includes(t.category)&&developmentSeverity.indexOf(t.severity)>=0&&developmentSeverity.indexOf(t.severity)<=developmentSeverity.indexOf(p.severity)&&!excluded.includes(t.id))}
export function medicalDevelopmentCategory(t){return t.id==='magitek'?'magitek':t.id==='blood'||t.origin==='hydra'?'vampiric':'medical'}
