export const treatmentStates=['proposed','approved','declined','active','review','completed','withdrawn'];
export function treatmentEvidenceFits(e,p){return !!e&&e.state==='approved'&&e.patient_id===p.patient_id&&e.scope===p.scope&&e.author_character_id===p.practitioner_id&&!!e.appointment_id}
export function validCustomTreatment(b){return typeof b.name==='string'&&b.name.trim().length>0&&b.name.length<=120&&Number.isSafeInteger(b.hours)&&b.hours>=1&&b.hours<=168}
export function eligibleReview(e,p){return treatmentEvidenceFits(e,p)&&String(e.id)!==String(p.evidence_id)&&new Date(e.created_at).getTime()>=new Date(p.started_at).getTime()}
