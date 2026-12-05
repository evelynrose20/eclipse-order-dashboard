import {randomUUID} from 'node:crypto';
import {equipmentReady} from './medical-equipment.js';
import {laboratoryPanels,sampleTypes} from '../../src/laboratoryPanels.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const id=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/i.test(v);
export function validLabFindings(panel,findings){
 if(!findings||typeof findings!=='object'||Array.isArray(findings))return false;
 const keys=Object.keys(findings);return keys.length>0&&keys.every(k=>panel.fields.includes(k)&&typeof findings[k]==='string'&&findings[k].trim().length>0&&findings[k].length<=1000);
}
export function labCanProcess(order,sample,stock,now=Date.now()){
 return order.state==='approved'&&sample.state==='stored'&&Number(sample.units)>0&&Number(stock)>=Number(order.reagent_cost);
}
async function appointment(db,actor,appointmentId,scope){
 const [[a]]=await db.execute('SELECT ap.*,p.player_account_id AS patient_owner,d.player_account_id AS doctor_owner,mp.active FROM hydra_medical_appointments ap JOIN characters p ON p.id=ap.patient_id JOIN characters d ON d.id=ap.practitioner_id LEFT JOIN hydra_medical_practitioners mp ON mp.character_id=d.id WHERE ap.id=? FOR UPDATE',[appointmentId]);
 if(!a)return null;
 const owner=a.patient_owner===actor.id;let doctor=a.doctor_owner===actor.id&&Number(a.active)===1;
 if(doctor&&a.patient_id!==a.practitioner_id){const [[g]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access WHERE patient_id=? AND practitioner_id=? AND scope=? FOR UPDATE',[a.patient_id,a.practitioner_id,scope]);doctor=!!g}
 return owner||doctor?{...a,owner,doctor}:null;
}
async function ready(db,material){
 const [[r]]=await db.execute('SELECT e.enabled,e.minimum_room_level,r.level AS room_level,COALESCE(i.quantity,0) AS installed FROM hydra_medical_equipment e JOIN hydra_medical_rooms r ON r.id=e.room_id LEFT JOIN hydra_medical_installations i ON i.material_id=e.material_id WHERE e.material_id=? FOR UPDATE',[material]);return equipmentReady(r);
}
export async function laboratoryView(db,actor){
 const auth="(p.player_account_id=? OR (d.player_account_id=? AND mp.active=1 AND (ap.patient_id=ap.practitioner_id OR EXISTS(SELECT 1 FROM hydra_medical_access g WHERE g.patient_id=ap.patient_id AND g.practitioner_id=ap.practitioner_id AND g.scope=s.scope))))";
 const joins=" FROM hydra_medical_lab_specimens s JOIN hydra_medical_appointments ap ON ap.id=s.appointment_id JOIN characters p ON p.id=ap.patient_id JOIN characters d ON d.id=ap.practitioner_id LEFT JOIN hydra_medical_practitioners mp ON mp.character_id=d.id";
 const [samples]=await db.execute("SELECT s.*,p.character_name AS patient_name,(p.player_account_id=?) AS owner,(d.player_account_id=? AND mp.active=1 AND (ap.patient_id=ap.practitioner_id OR EXISTS(SELECT 1 FROM hydra_medical_access g WHERE g.patient_id=ap.patient_id AND g.practitioner_id=ap.practitioner_id AND g.scope=s.scope))) AS practitioner"+joins+" WHERE "+auth+" ORDER BY s.collected_at DESC",[actor.id,actor.id,actor.id,actor.id]);
 const [orders]=await db.execute("SELECT o.*,s.label AS sample_label,p.character_name AS patient_name,(p.player_account_id=?) AS owner,(d.player_account_id=? AND mp.active=1) AS practitioner,COALESCE(o.ready_at<=UTC_TIMESTAMP(),0) AS due,e.state AS result_state"+joins+" JOIN hydra_medical_lab_orders o ON o.specimen_id=s.id LEFT JOIN hydra_medical_entries e ON e.id=o.entry_id WHERE "+auth+" AND (o.scope=s.scope) ORDER BY o.created_at DESC",[actor.id,actor.id,actor.id,actor.id]);
 return {samples,orders};
}
export async function laboratoryAction(db,actor,b){
 if(b.action==='collect'){
  if(!Number.isSafeInteger(b.appointment_id)||!sampleTypes.includes(b.sample_type)||!['general','private'].includes(b.scope)||b.sample_type==='reproductive'&&b.scope!=='private'||typeof b.label!=='string'||!b.label.trim()||b.label.length>120)return fail(400,'invalid_specimen');
  const a=await appointment(db,actor,b.appointment_id,b.scope);
  if(!a?.owner||a.status!=='accepted')return fail(403,'patient_authorized_checkup_required');
  if(!await ready(db,'med-sample-cabinet'))return fail(409,'sample_cabinet_required');
  await db.execute('INSERT INTO hydra_medical_lab_specimens(id,appointment_id,patient_id,sample_type,scope,label) VALUES(?,?,?,?,?,?)',[randomUUID(),a.id,a.patient_id,b.sample_type,b.scope,b.label.trim()]);return ok({saved:true});
 }
 if(b.action==='request'||b.action==='discard'){
  if(!id(b.specimen_id))return fail(400,'invalid_specimen');
  const [[s]]=await db.execute('SELECT * FROM hydra_medical_lab_specimens WHERE id=? FOR UPDATE',[b.specimen_id]);if(!s)return fail(404,'specimen_not_found');
  const a=await appointment(db,actor,s.appointment_id,s.scope);if(!a)return fail(404,'specimen_not_found');
  if(b.action==='discard'){
   if(!a.owner)return fail(403,'patient_owner_required');
   const [[active]]=await db.execute("SELECT COUNT(*) AS n FROM hydra_medical_lab_orders WHERE specimen_id=? AND state IN ('requested','approved','processing')",[s.id]);if(Number(active.n))return fail(409,'active_investigations');
   await db.execute("UPDATE hydra_medical_lab_specimens SET state='discarded' WHERE id=?",[s.id]);return ok({saved:true});
  }
  if(!a.doctor||!['accepted','completed'].includes(a.status))return fail(403,'practitioner_access_required');
  const p=Object.hasOwn(laboratoryPanels,b.panel)?laboratoryPanels[b.panel]:null;
  if(!p||p.sample!==s.sample_type||p.scope!==s.scope||s.state!=='stored'||!Number(s.units))return fail(409,'incompatible_specimen');
  const [[active]]=await db.execute("SELECT id FROM hydra_medical_lab_orders WHERE specimen_id=? AND panel=? AND state IN ('requested','approved','processing') LIMIT 1",[s.id,b.panel]);if(active)return fail(409,'panel_already_requested');
  await db.execute('INSERT INTO hydra_medical_lab_orders(id,specimen_id,appointment_id,panel,scope,reagent_cost,duration_minutes,requested_by) VALUES(?,?,?,?,?,?,?,?)',[randomUUID(),s.id,a.id,b.panel,p.scope,p.reagents,p.minutes,actor.id]);return ok({saved:true});
 }
 if(!id(b.order_id))return fail(400,'invalid_investigation');
 const [[o]]=await db.execute('SELECT *,COALESCE(ready_at<=UTC_TIMESTAMP(),0) AS due FROM hydra_medical_lab_orders WHERE id=? FOR UPDATE',[b.order_id]);if(!o)return fail(404,'investigation_not_found');
 const a=await appointment(db,actor,o.appointment_id,o.scope);if(!a)return fail(404,'investigation_not_found');
 const p=laboratoryPanels[o.panel];if(!p)return fail(409,'panel_unavailable');
 if(['approve','decline'].includes(b.action)){
  if(!a.owner||o.state!=='requested')return fail(403,'patient_decision_required');
  await db.execute('UPDATE hydra_medical_lab_orders SET state=? WHERE id=?',[b.action==='approve'?'approved':'declined',o.id]);return ok({saved:true});
 }
 if(b.action==='cancel'){
  if(!['requested','approved','processing'].includes(o.state))return fail(409,'investigation_closed');
  await db.execute("UPDATE hydra_medical_lab_orders SET state='cancelled' WHERE id=?",[o.id]);return ok({saved:true});
 }
 if(!a.doctor||!['accepted','completed'].includes(a.status))return fail(403,'practitioner_access_required');
 if(b.action==='process'){
  if(o.state!=='approved'||!await ready(db,p.equipment)||!await ready(db,'med-sample-cabinet'))return fail(409,'approved_order_and_equipment_required');
  const [[s]]=await db.execute('SELECT * FROM hydra_medical_lab_specimens WHERE id=? FOR UPDATE',[o.specimen_id]);
  const [[stock]]=await db.execute("SELECT quantity FROM fc_material_stock WHERE material_id='med-blood-reagent' FOR UPDATE");
  if(!s||!labCanProcess(o,s,stock?.quantity||0))return fail(409,'insufficient_sample_or_reagents');
  const after=Number(stock.quantity)-Number(o.reagent_cost);
  await db.execute("UPDATE fc_material_stock SET quantity=? WHERE material_id='med-blood-reagent'",[after]);
  await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES('med-blood-reagent',?,?,'project',?,'Laboratory investigation')",[-Number(o.reagent_cost),after,actor.id]);
  await db.execute('UPDATE hydra_medical_lab_specimens SET units=units-1 WHERE id=?',[s.id]);
  await db.execute("UPDATE hydra_medical_lab_orders SET state='processing',ready_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? MINUTE) WHERE id=?",[Number(o.duration_minutes),o.id]);return ok({saved:true});
 }
 if(b.action==='report'){
  if(o.state!=='processing'||!Number(o.due)||!validLabFindings(p,b.findings)||!await ready(db,p.equipment))return fail(409,'investigation_not_ready_or_invalid_findings');
  const self=a.patient_id===a.practitioner_id,payload={...b.findings,'Investigation':p.name,'Specimen reference':o.specimen_id};
  const [r]=await db.execute("INSERT INTO hydra_medical_entries(patient_id,appointment_id,author_character_id,author_account_id,category,certainty,scope,payload,state,decided_at) VALUES(?,?,?,?,?,'observed',?,?,?,IF(?='approved',UTC_TIMESTAMP(),NULL))",[a.patient_id,a.id,a.practitioner_id,actor.id,'laboratory',o.scope,JSON.stringify(payload),self?'approved':'pending',self?'approved':'pending']);
  await db.execute("UPDATE hydra_medical_lab_orders SET state='reported',entry_id=? WHERE id=?",[r.insertId,o.id]);return ok({saved:true});
 }
 return fail(400,'invalid_laboratory_action');
}
