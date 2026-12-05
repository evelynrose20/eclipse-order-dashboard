export const treatmentStates=['proposed','approved','declined','active','review','completed','withdrawn'];
export function treatmentEvidenceFits(e,p){return !!e&&e.state==='approved'&&e.patient_id===p.patient_id&&e.scope===p.scope&&e.author_character_id===p.practitioner_id&&!!e.appointment_id}
export function validCustomTreatment(b){return typeof b.name==='string'&&b.name.trim().length>0&&b.name.length<=120&&Number.isSafeInteger(b.hours)&&b.hours>=1&&b.hours<=168}
export const recoveryCategories=['follow-up-checkup','examination','laboratory','aetheric-health','augmentations','combat-treatment','confidential-checkup'];
export function eligibleReview(e,p){return treatmentEvidenceFits(e,p)&&recoveryCategories.includes(e.category)&&String(e.id)!==String(p.evidence_id)&&!!p.started_at&&new Date(e.created_at).getTime()>=new Date(p.started_at).getTime()}
export function recoveryMatches(e,p){if(!eligibleReview(e,p))return false;const payload=typeof e.payload==='string'?JSON.parse(e.payload):e.payload;return payload?.['Recovery plan reference']===p.id&&(!p.condition_id||payload['Combat condition ID']===p.condition_id)}
