import {randomUUID} from 'node:crypto';
import {validPlotTemplate,evidenceFits,nextPlotStage,plotOutcomes} from '../../src/medicalPlotRules.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const integer=v=>Number.isSafeInteger(v)&&v>0;
const shape=t=>({...t,stages:parse(t.stages),enabled:!!Number(t.enabled)});
async function access(db,actor,c){
 const [[r]]=await db.execute('SELECT p.player_account_id AS patient_owner,d.player_account_id AS doctor_owner,mp.active FROM characters p JOIN characters d ON d.id=? LEFT JOIN hydra_medical_practitioners mp ON mp.character_id=d.id WHERE p.id=?',[c.practitioner_id,c.patient_id]);
 if(!r)return {owner:false,doctor:false};
 const owner=r.patient_owner===actor.id;let doctor=r.doctor_owner===actor.id&&Number(r.active)===1&&r.patient_owner!==actor.id;
 if(doctor){const [[g]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access WHERE patient_id=? AND practitioner_id=? AND scope=?',[c.patient_id,c.practitioner_id,c.scope]);doctor=!!g}
 return {owner,doctor};
}
export async function medicalPlotView(db,actor,manage){
 const [templates]=await db.query('SELECT * FROM hydra_medical_plot_templates '+(manage?'':'WHERE enabled=1 ')+'ORDER BY name');
 const [cases]=await db.execute("SELECT c.*,p.character_name AS patient_name,d.character_name AS practitioner_name FROM hydra_medical_plot_cases c JOIN characters p ON p.id=c.patient_id JOIN characters d ON d.id=c.practitioner_id LEFT JOIN hydra_medical_practitioners mp ON mp.character_id=d.id WHERE p.player_account_id=? OR (d.player_account_id=? AND mp.active=1 AND p.player_account_id<>d.player_account_id AND EXISTS(SELECT 1 FROM hydra_medical_access g WHERE g.patient_id=c.patient_id AND g.practitioner_id=c.practitioner_id AND g.scope=c.scope)) ORDER BY c.created_at DESC",[actor.id,actor.id]);
 const output=[];
 for(const c of cases){const a=await access(db,actor,c);if(!a.owner&&!a.doctor)continue;const snapshot=parse(c.snapshot);
  const [progress]=await db.execute('SELECT id,stage_index,evidence_id,outcome,notes,state,created_at,decided_at FROM hydra_medical_plot_progress WHERE case_id=? ORDER BY created_at,id',[c.id]);
  let evidence=[];
  if(c.state==='active'&&a.doctor&&snapshot.stages[c.stage_index]){
   const [rows]=await db.execute("SELECT e.id,e.patient_id,e.author_character_id,e.category,e.scope,e.state,e.appointment_id,e.created_at,e.payload FROM hydra_medical_entries e JOIN hydra_medical_appointments ap ON ap.id=e.appointment_id WHERE e.patient_id=? AND e.author_character_id=? AND e.scope=? AND e.state='approved' AND e.created_at>=? AND ap.patient_id=e.patient_id AND ap.practitioner_id=e.author_character_id AND ap.status IN ('accepted','completed') AND NOT EXISTS(SELECT 1 FROM hydra_medical_plot_progress pr WHERE pr.case_id=? AND pr.evidence_id=e.id AND pr.state='approved') ORDER BY e.created_at DESC LIMIT 100",[c.patient_id,c.practitioner_id,c.scope,c.accepted_at,c.id]);
   evidence=rows.filter(e=>evidenceFits(c,snapshot.stages[c.stage_index],e)).map(e=>({id:e.id,category:e.category,created_at:e.created_at,payload:parse(e.payload)}));
  }
  output.push({...c,snapshot,owner:a.owner,doctor:a.doctor,progress,evidence});
 }
 return {templates:templates.map(shape),cases:output};
}
export async function medicalPlotAction(db,actor,b,manage){
 if(b.action==='template'){
  if(!manage)return fail(403,'command_required');if(!validPlotTemplate(b))return fail(400,'invalid_plot_template');
  const id=b.id||randomUUID();if(typeof id!=='string'||id.length>64)return fail(400,'invalid_template_id');
  if(b.id){const [[old]]=await db.execute('SELECT id FROM hydra_medical_plot_templates WHERE id=? FOR UPDATE',[id]);if(!old)return fail(404,'template_not_found')}
  await db.execute('INSERT INTO hydra_medical_plot_templates(id,name,origin,severity,scope,description,stages,enabled) VALUES(?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),origin=VALUES(origin),severity=VALUES(severity),scope=VALUES(scope),description=VALUES(description),stages=VALUES(stages),enabled=VALUES(enabled)',[id,b.name.trim(),b.origin,b.severity,b.scope,b.description.trim(),JSON.stringify(b.stages),b.enabled?1:0]);return ok({saved:true});
 }
 if(b.action==='offer'){
  if(!uuid(b.patient_id)||!uuid(b.practitioner_id)||typeof b.template_id!=='string')return fail(400,'invalid_plot_offer');
  const [[t]]=await db.execute('SELECT * FROM hydra_medical_plot_templates WHERE id=? AND enabled=1',[b.template_id]);if(!t)return fail(404,'template_not_found');
  const c={patient_id:b.patient_id,practitioner_id:b.practitioner_id,scope:t.scope},a=await access(db,actor,c);
  if(!a.owner&&!a.doctor)return fail(403,'plot_access_required');
  const [[record]]=await db.execute('SELECT character_id FROM hydra_medical_records WHERE character_id=? FOR UPDATE',[c.patient_id]);if(!record)return fail(409,'medical_record_required');
  const [[pr]]=await db.execute('SELECT p.active,d.player_account_id AS doctor_owner,x.player_account_id AS patient_owner FROM hydra_medical_practitioners p JOIN characters d ON d.id=p.character_id JOIN characters x ON x.id=? WHERE p.character_id=?',[c.patient_id,c.practitioner_id]);if(!Number(pr?.active)||!pr.doctor_owner||pr.doctor_owner===pr.patient_owner)return fail(403,'independent_practitioner_required');
  const [[g]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access WHERE patient_id=? AND practitioner_id=? AND scope=?',[c.patient_id,c.practitioner_id,c.scope]);if(!g)return fail(403,'medical_access_required');
  const [[duplicate]]=await db.execute("SELECT id FROM hydra_medical_plot_cases WHERE patient_id=? AND template_id=? AND state IN ('offered','active','paused')",[c.patient_id,t.id]);if(duplicate)return fail(409,'plot_already_open');
  await db.execute('INSERT INTO hydra_medical_plot_cases(id,patient_id,practitioner_id,template_id,snapshot,scope) VALUES(?,?,?,?,?,?)',[randomUUID(),c.patient_id,c.practitioner_id,t.id,JSON.stringify(shape(t)),t.scope]);return ok({saved:true});
 }
 if(!uuid(b.case_id))return fail(400,'invalid_plot_case');
 const [[c]]=await db.execute('SELECT * FROM hydra_medical_plot_cases WHERE id=? FOR UPDATE',[b.case_id]);if(!c)return fail(404,'case_not_found');
 const a=await access(db,actor,c);if(!a.owner&&!a.doctor)return fail(404,'case_not_found');
 const snapshot=parse(c.snapshot),stage=snapshot.stages[c.stage_index];
 if(['accept','decline','pause','resume','withdraw'].includes(b.action)){
  if(!a.owner)return fail(403,'patient_decision_required');
  const transitions={accept:['offered','active'],decline:['offered','declined'],pause:['active','paused'],resume:['paused','active'],withdraw:[['offered','active','paused'],'withdrawn']};
  const [from,to]=transitions[b.action];if(!(Array.isArray(from)?from.includes(c.state):from===c.state))return fail(409,'invalid_case_state');
  if(['accept','resume'].includes(b.action)){
   const [[g]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access g JOIN hydra_medical_practitioners p ON p.character_id=g.practitioner_id AND p.active=1 WHERE g.patient_id=? AND g.practitioner_id=? AND g.scope=?',[c.patient_id,c.practitioner_id,c.scope]);if(!g)return fail(403,'medical_access_required');
  }
  await db.execute('UPDATE hydra_medical_plot_cases SET state=?,accepted_at=IF(?=\'accept\',UTC_TIMESTAMP(),accepted_at),closed_at=IF(? IN (\'declined\',\'withdrawn\'),UTC_TIMESTAMP(),closed_at) WHERE id=?',[to,b.action,to,c.id]);
  if(['declined','withdrawn'].includes(to))await db.execute("UPDATE hydra_development_invitations SET state=?,decided_at=UTC_TIMESTAMP() WHERE case_id=? AND character_id=? AND state='accepted'",[to,c.id,c.patient_id]);
  if(to==='withdrawn')await db.execute("UPDATE hydra_medical_plot_progress SET state='withdrawn',decided_at=UTC_TIMESTAMP() WHERE case_id=? AND state='pending'",[c.id]);return ok({saved:true});
 }
 if(c.state!=='active'||!stage)return fail(409,'case_not_active');
 if(b.action==='propose-stage'){
  if(!a.doctor||!integer(b.evidence_id)||!plotOutcomes.includes(b.outcome)||typeof b.notes!=='string'||!b.notes.trim()||b.notes.length>1000)return fail(400,'invalid_stage_proposal');
  const [[pending]]=await db.execute("SELECT id FROM hydra_medical_plot_progress WHERE case_id=? AND stage_index=? AND state='pending'",[c.id,c.stage_index]);if(pending)return fail(409,'stage_already_pending');
  const [[e]]=await db.execute("SELECT e.* FROM hydra_medical_entries e JOIN hydra_medical_appointments ap ON ap.id=e.appointment_id WHERE e.id=? AND ap.patient_id=e.patient_id AND ap.practitioner_id=e.author_character_id AND ap.status IN ('accepted','completed') FOR UPDATE",[b.evidence_id]);
  if(!evidenceFits(c,stage,e))return fail(409,'approved_stage_evidence_required');
  const [[used]]=await db.execute("SELECT id FROM hydra_medical_plot_progress WHERE case_id=? AND evidence_id=? AND state='approved'",[c.id,e.id]);if(used)return fail(409,'evidence_already_used');
  await db.execute('INSERT INTO hydra_medical_plot_progress(id,case_id,stage_index,evidence_id,outcome,notes) VALUES(?,?,?,?,?,?)',[randomUUID(),c.id,c.stage_index,e.id,b.outcome,b.notes.trim()]);return ok({saved:true});
 }
 if(['approve-stage','decline-stage','withdraw-stage'].includes(b.action)){
  if(!uuid(b.progress_id))return fail(400,'invalid_stage_proposal');
  const [[p]]=await db.execute("SELECT * FROM hydra_medical_plot_progress WHERE id=? AND case_id=? AND stage_index=? AND state='pending' FOR UPDATE",[b.progress_id,c.id,c.stage_index]);if(!p)return fail(409,'stage_not_pending');
  if(b.action==='withdraw-stage'?!a.doctor:!a.owner)return fail(403,'stage_decision_not_allowed');
  if(b.action==='approve-stage'){
   const [[grant]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access g JOIN hydra_medical_practitioners mp ON mp.character_id=g.practitioner_id AND mp.active=1 WHERE g.patient_id=? AND g.practitioner_id=? AND g.scope=?',[c.patient_id,c.practitioner_id,c.scope]);if(!grant)return fail(403,'medical_access_revoked');
   const [[e]]=await db.execute('SELECT * FROM hydra_medical_entries WHERE id=? FOR UPDATE',[p.evidence_id]);if(!evidenceFits(c,stage,e))return fail(409,'approved_stage_evidence_required');
   const next=nextPlotStage(Number(c.stage_index),snapshot.stages.length);await db.execute("UPDATE hydra_medical_plot_cases SET stage_index=?,state=?,closed_at=IF(?='completed',UTC_TIMESTAMP(),NULL) WHERE id=?",[next.stage_index,next.state,next.state,c.id]);
   if(next.state==='completed')await db.execute("UPDATE hydra_development_invitations SET state='completed',decided_at=UTC_TIMESTAMP() WHERE case_id=? AND character_id=? AND state='accepted'",[c.id,c.patient_id]);
  }
  await db.execute('UPDATE hydra_medical_plot_progress SET state=?,decided_at=UTC_TIMESTAMP() WHERE id=?',[b.action==='approve-stage'?'approved':b.action==='decline-stage'?'declined':'withdrawn',p.id]);return ok({saved:true});
 }
 return fail(400,'invalid_plot_action');
}
