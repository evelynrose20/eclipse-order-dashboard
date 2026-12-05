import {randomInt,randomUUID} from 'node:crypto';
import {equipmentReady} from './medical-equipment.js';
import {procedures} from '../../src/medicalProcedures.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const parse=v=>typeof v==='string'?JSON.parse(v):v;
export function procedureChallenge(d,random=randomInt){
 if(d.mode==='sequence')return {sequence:Array.from({length:6},()=>random(0,4))};
 if(d.mode==='circuit')return {faults:Array.from({length:8},()=>random(0,2)).map((v,i)=>i===0?1:v)};
 if(d.mode==='balance')return {target:random(20,81)};
 if(d.mode==='trace')return {stable:Array.from({length:5},()=>random(0,2)).map((v,i)=>i===2?1:v)};
 return {};
}
export function procedureScore(d,c,answer){
 if(d.mode==='sequence')return Array.isArray(answer)&&answer.length===c.sequence.length&&answer.every(Number.isInteger)?Math.round(100*answer.filter((v,i)=>v===c.sequence[i]).length/c.sequence.length):null;
 if(d.mode==='circuit')return Array.isArray(answer)&&answer.length===c.faults.length&&answer.every(v=>v===0||v===1)?Math.round(100*answer.filter((v,i)=>v===c.faults[i]).length/c.faults.length):null;
 if(d.mode==='balance')return Number.isInteger(answer)&&answer>=0&&answer<=100?Math.max(0,100-4*Math.abs(answer-c.target)):null;
 if(d.mode==='trace')return Number.isInteger(answer)&&answer>=0&&answer<c.stable.length?(c.stable[answer]?100:40):null;
 if(d.mode==='checklist')return Array.isArray(answer)&&answer.length===d.steps.length&&answer.every(v=>v===true)?100:null;
 return d.steps.includes(answer)?100:null;
}
export function procedureReadings(d,readings){
 if(!readings||typeof readings!=='object'||Array.isArray(readings))return null;
 const entries=Object.entries(readings);if(!entries.length||entries.some(([k,v])=>!d.fields.includes(k)||typeof v!=='string'||!v.trim()||v.length>500))return null;
 return Object.fromEntries(entries.map(([k,v])=>[k,v.trim()]));
}
async function authorized(db,actor,id,scope){
 const [[ap]]=await db.execute('SELECT ap.*,p.player_account_id AS patient_owner,d.player_account_id AS doctor_owner,mp.active FROM hydra_medical_appointments ap JOIN characters p ON p.id=ap.patient_id JOIN characters d ON d.id=ap.practitioner_id JOIN hydra_medical_practitioners mp ON mp.character_id=d.id WHERE ap.id=? FOR UPDATE',[id]);
 if(!ap||ap.doctor_owner!==actor.id||!Number(ap.active)||ap.status!=='accepted')return null;
 if(ap.patient_id!==ap.practitioner_id){const [[grant]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access WHERE patient_id=? AND practitioner_id=? AND scope=? FOR UPDATE',[ap.patient_id,ap.practitioner_id,scope]);if(!grant)return null}
 return ap;
}
async function instrument(db,id){
 const [[row]]=await db.execute('SELECT e.enabled,e.minimum_room_level,r.level AS room_level,COALESCE(i.quantity,0) AS installed FROM hydra_medical_equipment e JOIN hydra_medical_rooms r ON r.id=e.room_id LEFT JOIN hydra_medical_installations i ON i.material_id=e.material_id WHERE e.material_id=? FOR UPDATE',[id]);return equipmentReady(row)?row:null;
}
async function stockDelta(db,actor,id,delta,note){
 await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[id]);
 const [[row]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[id]);const next=Number(row.quantity)+delta;if(next<0||next>100000000)return false;
 await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[next,id]);
 await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,'project',?,?)",[id,delta,next,actor.id,note]);return true;
}
export async function clinicalProcedureAction(db,actor,b){
 if(!Number.isSafeInteger(b.appointment_id)||b.appointment_id<1||!Object.hasOwn(procedures,b.kind))return fail(400,'invalid_procedure');
 const d=procedures[b.kind],ap=await authorized(db,actor,b.appointment_id,d.scope);if(!ap)return fail(403,'authorized_checkup_and_record_access_required');
 const item=await instrument(db,d.id);if(!item)return fail(409,'instrument_not_ready');
 if(b.action==='start'){
  const [[existing]]=await db.execute("SELECT id,challenge FROM hydra_medical_procedure_runs WHERE appointment_id=? AND actor_id=? AND kind=? AND state='open' AND created_at>UTC_TIMESTAMP()-INTERVAL 30 MINUTE ORDER BY created_at DESC LIMIT 1",[ap.id,actor.id,b.kind]);if(existing)return ok({id:existing.id,challenge:parse(existing.challenge)});
  const id=randomUUID(),challenge=procedureChallenge(d);await db.execute('INSERT INTO hydra_medical_procedure_runs(id,appointment_id,actor_id,kind,challenge) VALUES(?,?,?,?,?)',[id,ap.id,actor.id,b.kind,JSON.stringify(challenge)]);return ok({id,challenge});
 }
 if(typeof b.id!=='string'||b.id.length!==36)return fail(400,'invalid_procedure_run');
 const [[run]]=await db.execute('SELECT *,created_at>UTC_TIMESTAMP()-INTERVAL 30 MINUTE AS fresh FROM hydra_medical_procedure_runs WHERE id=? AND appointment_id=? AND actor_id=? AND kind=? FOR UPDATE',[b.id,ap.id,actor.id,b.kind]);
 if(!run||run.state!=='open')return fail(409,'procedure_closed');
 if(b.action==='cancel'){await db.execute("UPDATE hydra_medical_procedure_runs SET state='cancelled' WHERE id=?",[run.id]);return ok({saved:true})}
 if(b.action!=='record'||!Number(run.fresh))return fail(409,'procedure_expired');
 const quality=procedureScore(d,parse(run.challenge),b.answer),readings=procedureReadings(d,b.readings);
 if(quality===null||!readings)return fail(400,'invalid_procedure_findings');
 if(quality<80)return ok({recorded:false,quality});
 if(['surgery','repair','medicine','bed'].includes(b.kind)&&ap.patient_owner===actor.id)return fail(403,'independent_practitioner_required');
 if(b.kind==='surgery'){
  if(!await instrument(db,'med-sterilizer'))return fail(409,'sterilizer_required');
  const [[prepared]]=await db.execute("SELECT id FROM hydra_medical_prepared_sets WHERE appointment_id=? AND used_at IS NULL ORDER BY id DESC LIMIT 1 FOR UPDATE",[ap.id]);if(!prepared)return fail(409,'prepare_instruments_first');
  await db.execute('UPDATE hydra_medical_prepared_sets SET used_at=UTC_TIMESTAMP() WHERE id=?',[prepared.id]);
 }
 if(b.kind==='sterilizer')await db.execute('INSERT INTO hydra_medical_prepared_sets(appointment_id) VALUES(?)',[ap.id]);
 if(b.kind==='samples'){
  if(!readings['Sample label'])return fail(400,'sample_label_required');
  if(b.answer==='Register sample'){
   await db.execute('INSERT INTO hydra_medical_samples(appointment_id,patient_id,label,notes) VALUES(?,?,?,?)',[ap.id,ap.patient_id,readings['Sample label'],readings['Storage notes']||'']);
  }else{
   const [[sample]]=await db.execute("SELECT id FROM hydra_medical_samples WHERE appointment_id=? AND label=? AND retrieved_at IS NULL ORDER BY id DESC LIMIT 1 FOR UPDATE",[ap.id,readings['Sample label']]);if(!sample)return fail(409,'sample_not_found');
   await db.execute('UPDATE hydra_medical_samples SET retrieved_at=UTC_TIMESTAMP() WHERE id=?',[sample.id]);
  }
 }
 if(b.kind==='reagents'){
  if(!await stockDelta(db,actor,'moonstone',-1,'Clinical reagent preparation')||!await stockDelta(db,actor,'silverleaf',-2,'Clinical reagent preparation')||!await stockDelta(db,actor,'med-blood-reagent',4,'Clinical reagent preparation'))return fail(409,'insufficient_materials');
 }
 if(['microscope','hormones','fertility'].includes(b.kind)&&!await stockDelta(db,actor,'med-blood-reagent',-1,'Clinical sample analysis'))return fail(409,'insufficient_clinical_reagents');
 const payload={...readings,'Procedure':d.name,'Instrument quality':quality+'%'};
 if(d.mode==='workflow')payload['Requested action']=b.answer;
 const self=ap.patient_id===ap.practitioner_id;
 const [insert]=await db.execute("INSERT INTO hydra_medical_entries(patient_id,appointment_id,author_character_id,author_account_id,category,certainty,scope,payload,state,decided_at) VALUES(?,?,?,?,?,'observed',?,?,?,IF(?='approved',UTC_TIMESTAMP(),NULL))",[ap.patient_id,ap.id,ap.practitioner_id,actor.id,d.category,d.scope,JSON.stringify(payload),self?'approved':'pending',self?'approved':'pending']);
 if(['bed','medicine'].includes(b.kind))await db.execute('INSERT INTO hydra_medical_care_actions(entry_id,appointment_id,kind,action) VALUES(?,?,?,?)',[insert.insertId,ap.id,b.kind,b.answer]);
 await db.execute("UPDATE hydra_medical_procedure_runs SET state='recorded',entry_id=? WHERE id=?",[insert.insertId,run.id]);return ok({recorded:true,quality});
}
export async function approveCareAction(db,actor,entry){
 const [[action]]=await db.execute('SELECT * FROM hydra_medical_care_actions WHERE entry_id=? FOR UPDATE',[entry.id]);if(!action)return null;
 const [[ap]]=await db.execute('SELECT patient_id FROM hydra_medical_appointments WHERE id=? FOR UPDATE',[action.appointment_id]);if(!ap)return fail(409,'appointment_not_found');
 const item=await instrument(db,procedures[action.kind].id);if(!item)return fail(409,'instrument_not_ready');
 if(action.kind==='medicine'){if(!await stockDelta(db,actor,'herbal-tonic',-1,'Patient approved dispensing'))return fail(409,'medicine_unavailable')}
 if(action.kind==='bed'){
  if(action.action==='Request admission'){
   const [[current]]=await db.execute('SELECT patient_id FROM hydra_medical_admissions WHERE patient_id=? AND discharged_at IS NULL FOR UPDATE',[ap.patient_id]);if(current)return fail(409,'patient_already_admitted');
   const [[count]]=await db.query('SELECT COUNT(*) AS occupied FROM hydra_medical_admissions WHERE discharged_at IS NULL');if(Number(count.occupied)>=Number(item.installed))return fail(409,'no_recovery_beds_available');
   await db.execute('INSERT INTO hydra_medical_admissions(patient_id,appointment_id) VALUES(?,?) ON DUPLICATE KEY UPDATE appointment_id=VALUES(appointment_id),admitted_at=UTC_TIMESTAMP(),discharged_at=NULL',[ap.patient_id,action.appointment_id]);
  }else{
   const [changed]=await db.execute('UPDATE hydra_medical_admissions SET discharged_at=UTC_TIMESTAMP() WHERE patient_id=? AND discharged_at IS NULL',[ap.patient_id]);if(!changed.affectedRows)return fail(409,'patient_not_admitted');
  }
 }
 return null;
}
