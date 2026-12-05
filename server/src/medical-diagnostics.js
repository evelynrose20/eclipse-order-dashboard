import {randomInt,randomUUID} from 'node:crypto';
import {equipmentReady} from './medical-equipment.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
export const instruments={vitals:'med-vital-kit',blood:'med-blood-analyzer',aether:'med-aether-scanner'};
export const panels=['General blood panel','Blood reserves','Aetheric composition','Fictional infection screening','Magitek contamination'];
export const readingFields={vitals:['Pulse','Blood pressure','Temperature','Respiration','Oxygenation'],blood:panels,aether:['Aetheric stability','Aetheric composition']};
const parse=x=>typeof x==='string'?JSON.parse(x):x;
export function challengeFor(kind,level=1,rng=randomInt){
 if(kind==='blood')return {signature:Array.from({length:5},()=>rng(0,4)),level};
 if(kind==='vitals')return {stable:Array.from({length:5},()=>rng(0,2)).map((v,i)=>i===2?1:v),level};
 return {frequency:rng(20,81),strength:rng(20,81),level};
}
export function diagnosticQuality(kind,c,answer){
 if(kind==='blood'){if(!Array.isArray(answer)||answer.length!==5||answer.some(x=>!Number.isInteger(x)||x<0||x>3))return null;return Math.min(100,answer.filter((v,i)=>v===c.signature[i]).length*20+Math.max(0,c.level-1)*3)}
 if(kind==='vitals'){if(!Number.isInteger(answer)||answer<0||answer>=5)return null;return c.stable[answer]?100:40}
 if(!answer||!['frequency','strength'].every(k=>Number.isInteger(answer[k])&&answer[k]>=0&&answer[k]<=100))return null;
 return Math.max(0,Math.min(100,100-Math.abs(answer.frequency-c.frequency)*2-Math.abs(answer.strength-c.strength)*2+Math.max(0,c.level-1)*5));
}
export function validatedReadings(kind,readings){
 if(!readings||typeof readings!=='object'||Array.isArray(readings))return null;
 const allowed=readingFields[kind];if(!allowed)return null;
 const entries=Object.entries(readings);
 if(!entries.length||entries.some(([k,v])=>!allowed.includes(k)||typeof v!=='string'||!v.trim()||v.length>250))return null;
 return Object.fromEntries(entries.map(([k,v])=>[k,v.trim()]));
}
async function authorized(db,actor,id){
 const [[ap]]=await db.execute('SELECT ap.*,p.player_account_id AS patient_owner,d.player_account_id AS doctor_owner,mp.active FROM hydra_medical_appointments ap JOIN characters p ON p.id=ap.patient_id JOIN characters d ON d.id=ap.practitioner_id JOIN hydra_medical_practitioners mp ON mp.character_id=d.id WHERE ap.id=? FOR UPDATE',[id]);
 if(!ap||ap.doctor_owner!==actor.id||!Number(ap.active)||ap.status!=='accepted')return null;
 if(ap.patient_id!==ap.practitioner_id){const [[grant]]=await db.execute("SELECT 1 AS allowed FROM hydra_medical_access WHERE patient_id=? AND practitioner_id=? AND scope='general' FOR UPDATE",[ap.patient_id,ap.practitioner_id]);if(!grant)return null}
 return ap;
}
async function ready(db,kind){
 const [[item]]=await db.execute('SELECT e.enabled,e.minimum_room_level,r.level AS room_level,COALESCE(i.quantity,0) AS installed FROM hydra_medical_equipment e JOIN hydra_medical_rooms r ON r.id=e.room_id LEFT JOIN hydra_medical_installations i ON i.material_id=e.material_id WHERE e.material_id=? FOR UPDATE',[instruments[kind]]);
 return equipmentReady(item)?item:null;
}
export async function diagnosticAction(db,actor,b){
 if(!Number.isSafeInteger(b.appointment_id)||b.appointment_id<1||!Object.hasOwn(instruments,b.kind))return fail(400,'invalid_diagnostic_request');
 const ap=await authorized(db,actor,b.appointment_id);if(!ap)return fail(403,'authorized_active_checkup_required');
 if(b.action==='start'){
  const item=await ready(db,b.kind);if(!item)return fail(409,'instrument_not_ready');
  const [[existing]]=await db.execute("SELECT id,challenge FROM hydra_medical_diagnostic_sessions WHERE appointment_id=? AND actor_id=? AND kind=? AND state='open' AND created_at>UTC_TIMESTAMP()-INTERVAL 30 MINUTE ORDER BY created_at DESC LIMIT 1",[ap.id,actor.id,b.kind]);
  if(existing)return ok({id:existing.id,challenge:parse(existing.challenge)});
  const id=randomUUID(),challenge=challengeFor(b.kind,Number(item.room_level));
  await db.execute('INSERT INTO hydra_medical_diagnostic_sessions(id,appointment_id,actor_id,kind,challenge) VALUES(?,?,?,?,?)',[id,ap.id,actor.id,b.kind,JSON.stringify(challenge)]);return ok({id,challenge});
 }
 if(typeof b.id!=='string'||b.id.length!==36)return fail(400,'invalid_diagnostic_session');
 const [[session]]=await db.execute('SELECT *,created_at>UTC_TIMESTAMP()-INTERVAL 30 MINUTE AS fresh FROM hydra_medical_diagnostic_sessions WHERE id=? AND appointment_id=? AND actor_id=? AND kind=? FOR UPDATE',[b.id,ap.id,actor.id,b.kind]);
 if(!session||session.state!=='open')return fail(409,'diagnostic_session_closed');
 if(b.action==='cancel'){await db.execute("UPDATE hydra_medical_diagnostic_sessions SET state='cancelled' WHERE id=?",[b.id]);return ok({saved:true})}
 if(b.action!=='record'||!Number(session.fresh))return fail(409,'diagnostic_session_expired');
 if(!await ready(db,b.kind))return fail(409,'instrument_not_ready');
 const quality=diagnosticQuality(b.kind,parse(session.challenge),b.answer),readings=validatedReadings(b.kind,b.readings);
 if(quality===null||!readings)return fail(400,'invalid_diagnostic_readings');
 if(quality<70)return ok({quality,recorded:false});
 if(b.kind==='blood'){
  const quantity=Object.keys(readings).length;
  const [[stock]]=await db.execute("SELECT quantity FROM fc_material_stock WHERE material_id='med-blood-reagent' FOR UPDATE");
  if(!stock||Number(stock.quantity)<quantity)return fail(409,'insufficient_clinical_reagents');
  const after=Number(stock.quantity)-quantity;
  await db.execute("UPDATE fc_material_stock SET quantity=? WHERE material_id='med-blood-reagent'",[after]);
  await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES('med-blood-reagent',?,?,'project',?,'Clinical blood analysis')",[-quantity,after,actor.id]);
 }
 const category=b.kind==='vitals'?'vitals':b.kind==='blood'?'laboratory':'aetheric-health',self=ap.patient_id===ap.practitioner_id;
 const payload={...readings,'Instrument quality':quality+'%','Investigation':b.kind==='blood'?'Blood analysis':b.kind==='vitals'?'Vital-sign monitoring':'Aetheric scan'};
 const [insert]=await db.execute("INSERT INTO hydra_medical_entries(patient_id,appointment_id,author_character_id,author_account_id,category,certainty,scope,payload,state,decided_at) VALUES(?,?,?,?,?,'observed','general',?,?,IF(?='approved',UTC_TIMESTAMP(),NULL))",[ap.patient_id,ap.id,ap.practitioner_id,actor.id,category,JSON.stringify(payload),self?'approved':'pending',self?'approved':'pending']);
 await db.execute("UPDATE hydra_medical_diagnostic_sessions SET state='recorded',entry_id=? WHERE id=?",[insert.insertId,b.id]);return ok({quality,recorded:true,entry_id:insert.insertId});
}
