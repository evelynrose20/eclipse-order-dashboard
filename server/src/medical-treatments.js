import {randomUUID} from 'node:crypto';
import {resolveCharacterCondition} from './character-conditions.js';
import {equipmentReady} from './medical-equipment.js';
import {treatmentEvidenceFits,validCustomTreatment,eligibleReview,recoveryMatches} from '../../src/medicalTreatmentRules.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const positive=v=>Number.isSafeInteger(v)&&v>0;
async function access(db,actor,p){
 const [[r]]=await db.execute('SELECT c.player_account_id AS owner,d.player_account_id AS clinician,mp.active FROM characters c JOIN characters d ON d.id=? JOIN hydra_medical_practitioners mp ON mp.character_id=d.id WHERE c.id=?',[p.practitioner_id,p.patient_id]);
 if(!r)return {};
 let doctor=r.clinician===actor.id&&r.owner!==actor.id&&Number(r.active)===1;
 if(doctor){const [[g]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access WHERE patient_id=? AND practitioner_id=? AND scope=?',[p.patient_id,p.practitioner_id,p.scope]);doctor=!!g}
 return {owner:r.owner===actor.id,doctor};
}
async function evidence(db,p,id){const [[e]]=await db.execute("SELECT e.* FROM hydra_medical_entries e JOIN hydra_medical_appointments ap ON ap.id=e.appointment_id WHERE e.id=? AND ap.patient_id=e.patient_id AND ap.practitioner_id=e.author_character_id AND ap.status IN ('accepted','completed') FOR UPDATE",[id]);return treatmentEvidenceFits(e,p)?e:null}
export async function treatmentView(db,actor){
 const [catalogue]=await db.query("SELECT t.*,m.name AS material_name,COALESCE(s.quantity,0) AS stock FROM hydra_medical_treatment_catalogue t LEFT JOIN fc_materials m ON m.id=t.material_id LEFT JOIN fc_material_stock s ON s.material_id=t.material_id WHERE t.enabled=1 ORDER BY t.name");
 const [plans]=await db.execute("SELECT t.*,l.prescription_entry_id,l.condition_id,p.character_name AS patient_name,d.character_name AS practitioner_name,COALESCE(t.review_at<=UTC_TIMESTAMP(),0) AS due FROM hydra_medical_treatment_plans t LEFT JOIN hydra_medical_treatment_links l ON l.plan_id=t.id JOIN characters p ON p.id=t.patient_id JOIN characters d ON d.id=t.practitioner_id WHERE p.player_account_id=? OR d.player_account_id=? ORDER BY t.created_at DESC",[actor.id,actor.id]);
 const output=[];
 for(const p of plans){const a=await access(db,actor,p);if(!a.owner&&!a.doctor)continue;let reviews=[];
  if(a.doctor&&p.state==='active'&&Number(p.due)){const [r]=await db.execute("SELECT e.id,e.patient_id,e.author_character_id,e.category,e.scope,e.state,e.appointment_id,e.created_at,e.payload FROM hydra_medical_entries e JOIN hydra_medical_appointments ap ON ap.id=e.appointment_id WHERE e.patient_id=? AND e.author_character_id=? AND e.scope=? AND e.state='approved' AND e.created_at>=? AND ap.patient_id=e.patient_id AND ap.practitioner_id=e.author_character_id AND ap.status IN ('accepted','completed') ORDER BY e.created_at DESC",[p.patient_id,p.practitioner_id,p.scope,p.started_at]);reviews=r.filter(e=>recoveryMatches(e,p))}
  output.push({...p,...a,snapshot:parse(p.snapshot),reviews});
 }
 const [records]=await db.execute("SELECT e.id,e.patient_id,e.author_character_id,e.category,e.scope,e.appointment_id,e.created_at,e.payload,p.character_name AS patient_name FROM hydra_medical_entries e JOIN characters p ON p.id=e.patient_id JOIN characters d ON d.id=e.author_character_id JOIN hydra_medical_practitioners mp ON mp.character_id=d.id AND mp.active=1 JOIN hydra_medical_appointments ap ON ap.id=e.appointment_id JOIN hydra_medical_access g ON g.patient_id=e.patient_id AND g.practitioner_id=e.author_character_id AND g.scope=e.scope WHERE d.player_account_id=? AND p.player_account_id<>d.player_account_id AND e.state='approved' AND ap.patient_id=e.patient_id AND ap.practitioner_id=e.author_character_id AND ap.status IN ('accepted','completed') ORDER BY e.created_at DESC",[actor.id]);
 const [conditions]=await db.execute("SELECT DISTINCT c.id,c.character_id,c.name,c.description FROM hydra_character_conditions c JOIN hydra_medical_access g ON g.patient_id=c.character_id AND g.scope='general' JOIN characters d ON d.id=g.practitioner_id JOIN hydra_medical_practitioners mp ON mp.character_id=d.id AND mp.active=1 WHERE d.player_account_id=? AND c.resolved_at IS NULL",[actor.id]);
 return {conditions,catalogue:catalogue.map(t=>({...t,findings:parse(t.findings)})),plans:output,records:records.map(e=>({...e,payload:parse(e.payload)}))};
}
export async function treatmentAction(db,actor,b){
 if(b.action==='propose'){
  if(!positive(b.evidence_id)||!['general','private'].includes(b.scope)||!uuid(b.patient_id)||!uuid(b.practitioner_id)||typeof b.notes!=='string'||!b.notes.trim()||b.notes.length>1000)return fail(400,'invalid_treatment');
  const p={patient_id:b.patient_id,practitioner_id:b.practitioner_id,scope:b.scope};if(!(await access(db,actor,p)).doctor)return fail(403,'independent_practitioner_required');
  const e=await evidence(db,p,b.evidence_id);if(!e)return fail(409,'approved_evidence_required');
  let snapshot,treatmentId=null;
  if(b.treatment_id==='custom'){if(!validCustomTreatment(b))return fail(400,'invalid_custom_treatment');snapshot={name:b.name.trim(),recovery_hours:b.hours,material_id:null,equipment_id:null}}
  else{const [[t]]=await db.execute('SELECT * FROM hydra_medical_treatment_catalogue WHERE id=? AND enabled=1',[b.treatment_id]);if(!t||t.scope!==p.scope)return fail(409,'treatment_scope_mismatch');snapshot={...t,findings:parse(t.findings)};treatmentId=t.id}
  const [[existing]]=await db.execute("SELECT id FROM hydra_medical_treatment_plans WHERE patient_id=? AND evidence_id=? AND state IN ('proposed','approved','active','review') LIMIT 1",[p.patient_id,e.id]);if(existing)return fail(409,'treatment_already_open');
  let condition=null;
  if(b.condition_id){if(p.scope!=='general'||!uuid(b.condition_id))return fail(400,'invalid_condition');const [[c]]=await db.execute('SELECT id FROM hydra_character_conditions WHERE id=? AND character_id=? AND resolved_at IS NULL FOR UPDATE',[b.condition_id,p.patient_id]);if(!c)return fail(409,'condition_not_active');condition=c.id}
  const planId=randomUUID();
  await db.execute('INSERT INTO hydra_medical_treatment_plans(id,patient_id,practitioner_id,appointment_id,evidence_id,treatment_id,snapshot,scope,notes) VALUES(?,?,?,?,?,?,?,?,?)',[planId,p.patient_id,p.practitioner_id,e.appointment_id,e.id,treatmentId,JSON.stringify(snapshot),p.scope,b.notes.trim()]);await db.execute('INSERT INTO hydra_medical_treatment_links(plan_id,condition_id) VALUES(?,?)',[planId,condition]);return ok({saved:true});
 }
 if(!uuid(b.id))return fail(400,'invalid_plan');
 const [[p]]=await db.execute('SELECT *,COALESCE(review_at<=UTC_TIMESTAMP(),0) AS due FROM hydra_medical_treatment_plans WHERE id=? FOR UPDATE',[b.id]);if(!p)return fail(404,'plan_not_found');
 const a=await access(db,actor,p);if(!a.owner&&!a.doctor)return fail(404,'plan_not_found');
 const [[link]]=await db.execute('SELECT * FROM hydra_medical_treatment_links WHERE plan_id=? FOR UPDATE',[p.id]);Object.assign(p,link||{});
 const t=parse(p.snapshot);
 if(['approve','decline','withdraw'].includes(b.action)){
  if(!a.owner)return fail(403,'patient_decision_required');
  if(b.action==='withdraw'?!['proposed','approved','active','review'].includes(p.state):p.state!=='proposed')return fail(409,'invalid_plan_state');
  if(b.action==='approve'){const [[g]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access g JOIN hydra_medical_practitioners mp ON mp.character_id=g.practitioner_id AND mp.active=1 WHERE g.patient_id=? AND g.practitioner_id=? AND g.scope=?',[p.patient_id,p.practitioner_id,p.scope]);if(!g)return fail(403,'medical_access_revoked')}
  await db.execute('UPDATE hydra_medical_treatment_plans SET state=? WHERE id=?',[{approve:'approved',decline:'declined',withdraw:'withdrawn'}[b.action],p.id]);return ok({saved:true});
 }
 if(b.action==='start'){
  if(!a.doctor||p.state!=='approved')return fail(403,'approved_plan_required');
  if(!await evidence(db,p,Number(p.evidence_id)))return fail(409,'approved_evidence_required');
  if(t.equipment_id){const [[r]]=await db.execute('SELECT e.enabled,e.minimum_room_level,r.level AS room_level,COALESCE(i.quantity,0) AS installed FROM hydra_medical_equipment e JOIN hydra_medical_rooms r ON r.id=e.room_id LEFT JOIN hydra_medical_installations i ON i.material_id=e.material_id WHERE e.material_id=? FOR UPDATE',[t.equipment_id]);if(!equipmentReady(r))return fail(409,'treatment_equipment_required')}
  if(t.material_id){const [[s]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[t.material_id]);if(!s||Number(s.quantity)<1)return fail(409,'treatment_supply_unavailable');const after=Number(s.quantity)-1;await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[after,t.material_id]);await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,-1,?,'project',?,'Approved medical treatment')",[t.material_id,after,actor.id])}
  const [entry]=await db.execute("INSERT INTO hydra_medical_entries(patient_id,appointment_id,author_character_id,author_account_id,category,certainty,scope,payload,state,decided_at) VALUES(?,?,?,?,?,'observed',?,?,'approved',UTC_TIMESTAMP())",[p.patient_id,p.appointment_id,p.practitioner_id,actor.id,'medication',p.scope,JSON.stringify({'Treatment plan':t.name,'Care notes':p.notes,'Treatment reference':p.id})]);
  await db.execute('INSERT INTO hydra_medical_treatment_links(plan_id,prescription_entry_id) VALUES(?,?) ON DUPLICATE KEY UPDATE prescription_entry_id=VALUES(prescription_entry_id)',[p.id,entry.insertId]);
  await db.execute("UPDATE hydra_medical_treatment_plans SET state='active',started_at=UTC_TIMESTAMP(),review_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? HOUR) WHERE id=?",[Number(t.recovery_hours),p.id]);return ok({saved:true});
 }
 if(b.action==='record-followup'){
  if(!a.doctor||p.state!=='active'||typeof b.notes!=='string'||!b.notes.trim()||b.notes.length>1000)return fail(400,'invalid_recovery_findings');
  const [[ap]]=await db.execute("SELECT id FROM hydra_medical_appointments WHERE patient_id=? AND practitioner_id=? AND status IN ('accepted','completed') ORDER BY scheduled_at DESC,id DESC LIMIT 1",[p.patient_id,p.practitioner_id]);if(!ap)return fail(409,'appointment_required');
  const payload={'Recovery plan reference':p.id,'Recovery findings':b.notes.trim()};if(p.condition_id)payload['Combat condition ID']=p.condition_id;
  await db.execute("INSERT INTO hydra_medical_entries(patient_id,appointment_id,author_character_id,author_account_id,category,certainty,scope,payload,state) VALUES(?,?,?,?,?,'observed',?,?,'pending')",[p.patient_id,ap.id,p.practitioner_id,actor.id,p.condition_id?'combat-treatment':p.scope==='private'?'confidential-checkup':'follow-up-checkup',p.scope,JSON.stringify(payload)]);return ok({saved:true});
 }
 if(b.action==='review'){
  if(!a.doctor||p.state!=='active'||!Number(p.due)||!positive(b.entry_id))return fail(409,'recovery_review_not_ready');
  const e=await evidence(db,p,b.entry_id);if(!recoveryMatches(e,p))return fail(409,'approved_followup_required');
  await db.execute("UPDATE hydra_medical_treatment_plans SET state='review',review_entry_id=? WHERE id=?",[e.id,p.id]);return ok({saved:true});
 }
 if(b.action==='complete'){
  if(!a.owner||p.state!=='review')return fail(403,'patient_review_required');
  const e=await evidence(db,p,Number(p.review_entry_id));if(!recoveryMatches(e,p))return fail(409,'approved_followup_required');
  const [[grant]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access g JOIN hydra_medical_practitioners mp ON mp.character_id=g.practitioner_id AND mp.active=1 WHERE g.patient_id=? AND g.practitioner_id=? AND g.scope=?',[p.patient_id,p.practitioner_id,p.scope]);if(!grant)return fail(403,'medical_access_revoked');
  if(p.condition_id&&b.resolve_condition===true){if(e.category!=='combat-treatment'||e.author_account_id===actor.id)return fail(409,'approved_combat_treatment_required');if(!await resolveCharacterCondition(db,p.patient_id,p.condition_id)){const [[condition]]=await db.execute('SELECT resolved_at FROM hydra_character_conditions WHERE id=? AND character_id=?',[p.condition_id,p.patient_id]);if(!condition?.resolved_at)return fail(409,'condition_not_active')}}
  await db.execute("UPDATE hydra_medical_treatment_plans SET state='completed',completed_at=UTC_TIMESTAMP() WHERE id=?",[p.id]);return ok({saved:true});
 }
 return fail(400,'invalid_treatment_action');
}
