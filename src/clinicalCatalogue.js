export const findingCategories=["general","blood","neurological","cardiovascular","respiratory","musculoskeletal","skin","infection","toxicology","reproductive","aether","magitek","vampiric"];
export const measurementUnits={'Red blood cell count':'×10¹²/L','White blood cell count':'×10⁹/L','Hemoglobin':'g/dL','Hematocrit':'%','Platelet count':'×10⁹/L','Blood glucose':'mg/dL','Aetheric saturation':'%','Blood reserves':'%','Aetheric stability':'%','Augmentation integrity':'%','Pulse':'bpm','Temperature':'°C','Respiration':'breaths/min','Oxygenation':'%'};
export function catalogueOptions(rows,scope,category,search=''){
 const q=search.trim().toLowerCase();
 return rows.filter(r=>Number(r.enabled)&& (scope==='private'||r.scope==='general') && (!category||r.category===category||r.category==='general')&&(!q||[r.name,r.description,r.origin].join(' ').toLowerCase().includes(q)));
}
export function findingText(name,severity,certainty){return [name.trim(),severity&&'Severity: '+severity,certainty&&'Certainty: '+certainty].filter(Boolean).join(' · ')}
export function measurementHistory(entries,measurement,scope='general'){
 return entries.filter(e=>e.state==='approved'&&e.scope===scope).flatMap(e=>{const raw=e.payload?.[measurement];if(typeof raw!=='string'||!/^[-+]?\d+(?:\.\d+)?$/.test(raw.trim()))return [];const value=Number(raw);return Number.isFinite(value)?[{id:e.id,date:e.created_at,value}]:[]}).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
}
export function fieldCategory(name){
 const n=name.toLowerCase();
 if(/reproduc|fertil|hormon|endocrine|sexual|pelvic/.test(n))return 'reproductive';
 if(/blood|hemoglobin|hematocrit|platelet|glucose/.test(n))return 'blood';
 if(/aether/.test(n))return 'aether';
 if(/magitek|augment|component|contamination|fault/.test(n))return 'magitek';
 if(/infection|screening/.test(n))return 'infection';
 if(/skin/.test(n))return 'skin';
 if(/neurolog/.test(n))return 'neurological';
 if(/cardio|pulse|pressure/.test(n))return 'cardiovascular';
 if(/respirat|oxygen/.test(n))return 'respiratory';
 if(/musculo/.test(n))return 'musculoskeletal';
 return '';
}
