import {treatmentView,treatmentAction} from './medical-treatments.js';
import {developmentView,developmentAction} from './slice-of-life.js';
import {medicalPlotView,medicalPlotAction} from './medical-plots.js';
import {catalogueView,catalogueAction} from './medical-catalogue.js';
import {laboratoryView,laboratoryAction} from './medical-laboratory.js';
import {clinicalProcedureAction,approveCareAction} from './medical-procedures.js';
import {diagnosticAction} from './medical-diagnostics.js';
import {medicalEquipmentList,changeMedicalEquipment} from './medical-equipment.js';
import {listCharacterConditions,resolveCharacterCondition} from './character-conditions.js';
import {resolveSession} from './auth.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const command=a=>['domina','high_command'].includes(a.account_role);
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const sqlDate=d=>d.toISOString().slice(0,19).replace('T',' ');
export const categories=['intake','vitals','medical-history','surgical-history','allergies','medication','family-history','lifestyle','mental-health','sexual-health','reproductive-history','augmentations','aetheric-health','examination','laboratory','clinical-note','initial-checkup','follow-up-checkup','combat-treatment','confidential-checkup'];
export const privateCategories=new Set(['sexual-health','reproductive-history','mental-health','confidential-checkup']);
export const validManifest=items=>Array.isArray(items)&&items.length>=1&&items.length<=30&&new Set(items.map(i=>i?.material_id)).size===items.length&&items.every(i=>i&&typeof i.material_id==='string'&&i.material_id.length<=48&&integer(i.quantity,1,100000));
export function roomCost(requirements,level){return requirements.map(i=>({...i,quantity:i.quantity*(Number(level)+1)})).sort((a,b)=>a.material_id.localeCompare(b.material_id))}
const confidentialCheckupFields=new Set(["Patient-reported sexual health history","Current sexual health concerns","Previous infections and screening","Relevant relationship or exposure history","Contraception and prevention","Previous examinations or treatments","Reproductive health concerns","Patient-reported fertility history","Previous pregnancies and outcomes","Previous reproductive complications","Cycle or hormonal history","Relevant procedures and treatment history","Changes in sexual health","New concerns or symptoms","Screening or treatment follow-up","Changes in reproductive health","Follow-up recommendations"]);
export function entryValid(b){return !!b&&categories.includes(b.category)&&['reported','observed','suspected','confirmed','historical','disputed'].includes(b.certainty)&&['general','private'].includes(b.scope)&&(!privateCategories.has(b.category)||b.scope==='private')&&b.payload&&typeof b.payload==='object'&&!Array.isArray(b.payload)&&(b.scope==='private'||!Object.keys(b.payload).some(k=>confidentialCheckupFields.has(k)))&&Object.keys(b.payload).length>0&&Object.keys(b.payload).length<=40&&Object.entries(b.payload).every(([k,v])=>text(k,80)&&typeof v==='string'&&v.length<=4000)&&JSON.stringify(b.payload).length<=12000}
export function independentTreatment(entry,patientOwner,conditionId){
 return !!entry&&entry.category==='combat-treatment'&&entry.state==='approved'&&entry.scope==='general'&&entry.author_account_id!==patientOwner&&entry.author_character_id!==entry.patient_id&&!!entry.appointment_id&&parse(entry.payload)?.['Combat condition ID']===conditionId;
}
async function body(req){let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>24000)return null;chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return null}}
async function owned(db,id,actor){if(!uuid(id))return false;const [[r]]=await db.execute('SELECT player_account_id FROM characters WHERE id=?',[id]);return r?.player_account_id===actor.id}
async function practitioner(db,id,actor){if(!await owned(db,id,actor))return false;const [[r]]=await db.execute('SELECT active FROM hydra_medical_practitioners WHERE character_id=?',[id]);return Number(r?.active)===1}
async function scopeAllowed(db,patient,clinician,scope){const [[r]]=await db.execute('SELECT 1 AS allowed FROM hydra_medical_access WHERE patient_id=? AND practitioner_id=? AND scope=?',[patient,clinician,scope]);return !!r}
async function settle(db){
 await db.execute('UPDATE hydra_medical_construction SET completed_at=UTC_TIMESTAMP() WHERE completed_at IS NULL AND ready_at<=UTC_TIMESTAMP()');
 await db.execute('UPDATE hydra_medical_rooms SET level=level+1,ready_at=NULL WHERE ready_at IS NOT NULL AND ready_at<=UTC_TIMESTAMP()');
}
async function tx(pool,fn){const db=await pool.getConnection();try{await db.beginTransaction();const result=await fn(db);if(result.status===200)await db.commit();else await db.rollback();return result}catch(e){await db.rollback();throw e}finally{db.release()}}
export async function infirmaryRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');
 const preview=new URL(req.url||path,'http://localhost').searchParams.get('preview')==='member',manage=command(a)&&!preview;
 if(preview&&req.method!=='GET')return fail(403,'preview_read_only');
 if(path==='/infirmary/treatments'&&req.method==='GET')return ok(await treatmentView(pool,a));
 if(path==='/infirmary/developments'&&req.method==='GET')return ok(await developmentView(pool,a));
 if(path==='/infirmary/plots'&&req.method==='GET')return ok(await medicalPlotView(pool,a,manage));
 if(path==='/infirmary/laboratory'&&req.method==='GET')return ok(await laboratoryView(pool,a));
 if(path==='/infirmary/pediatric'&&req.method==='GET'){
  const [appointments]=await pool.execute(`SELECT ap.*,d.name AS dependent_name,c.character_name AS practitioner_name,
   (d.guardian_account_id=?) AS guardian_owned,(c.player_account_id=?) AS practitioner_owned
   FROM order_pediatric_appointments ap JOIN order_dependents d ON d.id=ap.dependent_id
   JOIN characters c ON c.id=ap.practitioner_id
   WHERE d.guardian_account_id=? OR (c.player_account_id=? AND EXISTS(SELECT 1 FROM hydra_medical_practitioners mp WHERE mp.character_id=ap.practitioner_id AND mp.active=1))
   ORDER BY ap.scheduled_at DESC,ap.id DESC`,[a.id,a.id,a.id,a.id]);
  const [staff]=await pool.query("SELECT p.character_id AS id,c.character_name AS name,p.specialty FROM hydra_medical_practitioners p JOIN characters c ON c.id=p.character_id JOIN accounts a ON a.id=c.player_account_id WHERE p.active=1 AND a.is_active=1 AND a.approval_status='approved' ORDER BY c.character_name");
  return ok({appointments,staff});
 }
 if(path==='/infirmary'&&req.method==='GET'){
  await tx(pool,async db=>{await settle(db);return ok({})});
  const [rooms]=await pool.query('SELECT * FROM hydra_medical_rooms ORDER BY id');
  const [history]=await pool.query('SELECT id,room_id,target_level,requirements,started_at,ready_at,completed_at FROM hydra_medical_construction ORDER BY id DESC LIMIT 100');
  const [staff]=await pool.query('SELECT p.character_id,c.character_name AS name,p.specialty,p.active FROM hydra_medical_practitioners p JOIN characters c ON c.id=p.character_id JOIN accounts a ON a.id=c.player_account_id WHERE a.is_active=1 AND a.approval_status="approved" AND p.active=1 ORDER BY c.character_name');
  const [own]=await pool.execute('SELECT id,character_name AS name FROM characters WHERE player_account_id=? ORDER BY character_name',[a.id]);
  const [records]=await pool.execute('SELECT r.character_id,c.character_name AS name,1 AS owned FROM hydra_medical_records r JOIN characters c ON c.id=r.character_id WHERE c.player_account_id=? UNION SELECT DISTINCT r.character_id,c.character_name AS name,0 AS owned FROM hydra_medical_records r JOIN characters c ON c.id=r.character_id JOIN hydra_medical_access g ON g.patient_id=r.character_id JOIN hydra_medical_practitioners p ON p.character_id=g.practitioner_id AND p.active=1 JOIN characters d ON d.id=p.character_id WHERE d.player_account_id=? AND (c.player_account_id IS NULL OR c.player_account_id<>?)',[a.id,a.id,a.id]);
  const [appointments]=await pool.execute('SELECT ap.*,p.character_name AS patient_name,d.character_name AS practitioner_name,(p.player_account_id=?) AS patient_owned,(d.player_account_id=?) AS practitioner_owned FROM hydra_medical_appointments ap JOIN characters p ON p.id=ap.patient_id JOIN characters d ON d.id=ap.practitioner_id WHERE p.player_account_id=? OR (d.player_account_id=? AND EXISTS(SELECT 1 FROM hydra_medical_practitioners mp WHERE mp.character_id=ap.practitioner_id AND mp.active=1)) ORDER BY ap.scheduled_at DESC,ap.id DESC',[a.id,a.id,a.id,a.id]);
  const [materials]=manage?await pool.query('SELECT m.id,m.name,m.category,COALESCE(s.quantity,0) AS quantity FROM fc_materials m LEFT JOIN fc_material_stock s ON s.material_id=m.id ORDER BY m.name'):[[]];
  const [candidates]=manage?await pool.query('SELECT c.id,c.character_name AS name FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE a.is_active=1 AND a.approval_status="approved" ORDER BY c.character_name'):[[]];
  const equipment=await medicalEquipmentList(pool);
  const [equipmentHistory]=await pool.query('SELECT h.id,h.material_id,h.action,h.quantity,h.created_at,m.name FROM hydra_medical_equipment_history h JOIN fc_materials m ON m.id=h.material_id ORDER BY h.id DESC LIMIT 100');
  const catalogue=await catalogueView(pool,manage);
  return ok({catalogue,equipment,equipmentHistory,manage,rooms:rooms.map(r=>({...r,requirements:parse(r.requirements),cost:roomCost(parse(r.requirements),r.level)})),history:history.map(r=>({...r,requirements:parse(r.requirements)})),staff,own,records,appointments,materials,candidates});
 }
 const record=/^\/infirmary\/records\/([a-f0-9-]{36})$/.exec(path);
 if(record&&req.method==='GET'){
  const id=record[1],owner=await owned(pool,id,a);
  const [grants]=await pool.execute('SELECT g.*,c.character_name AS practitioner_name FROM hydra_medical_access g JOIN characters c ON c.id=g.practitioner_id WHERE g.patient_id=?',[id]);
  const scopes=new Set();
  for(const g of grants)if(await practitioner(pool,g.practitioner_id,a))scopes.add(g.scope);
  if(!owner&&!scopes.size)return fail(404,'medical_record_not_found');
  const [[r]]=await pool.execute('SELECT r.*,c.character_name AS name FROM hydra_medical_records r JOIN characters c ON c.id=r.character_id WHERE r.character_id=?',[id]);
  if(!r)return fail(404,'medical_record_not_found');
  const [rows]=await pool.execute('SELECT e.*,c.character_name AS author_name FROM hydra_medical_entries e LEFT JOIN characters c ON c.id=e.author_character_id WHERE e.patient_id=? ORDER BY e.created_at DESC,e.id DESC',[id]);
  const combatConditions=owner||scopes.has('general')?await listCharacterConditions(pool,id):[];
  return ok({combatConditions,record:r,owner,grants:owner?grants:[],entries:rows.filter(e=>owner||(scopes.has(e.scope)&&(e.state==='approved'||e.author_account_id===a.id))).map(e=>({...e,payload:parse(e.payload)})),scopes:[...scopes]});
 }
 if(req.method!=='POST')return fail(405,'method_not_allowed');
 const b=await body(req);if(!b||typeof b!=='object')return fail(400,'invalid_request');
 return tx(pool,async db=>{
  if(path==='/infirmary/pediatric'){
   if(b.action==='request'){
    if(!integer(b.dependent_id,1,Number.MAX_SAFE_INTEGER)||!uuid(b.practitioner_id)||!text(b.reason,500))return fail(400,'invalid_checkup');
    const [[child]]=await db.execute('SELECT guardian_account_id FROM order_dependents WHERE id=? FOR UPDATE',[b.dependent_id]);
    if(!child||child.guardian_account_id!==a.id)return fail(403,'guardian_required');
    const [[p]]=await db.execute("SELECT p.active FROM hydra_medical_practitioners p JOIN characters c ON c.id=p.character_id JOIN accounts a ON a.id=c.player_account_id WHERE p.character_id=? AND a.is_active=1 AND a.approval_status='approved'",[b.practitioner_id]);
    const when=new Date(b.scheduled_at);if(!Number(p?.active)||!Number.isFinite(when.getTime())||when.getTime()<Date.now()-60000)return fail(400,'invalid_checkup_time_or_practitioner');
    await db.execute('INSERT INTO order_pediatric_appointments(dependent_id,practitioner_id,scheduled_at,reason) VALUES(?,?,?,?)',[b.dependent_id,b.practitioner_id,sqlDate(when),b.reason.trim()]);return ok({saved:true});
   }
   if(!integer(b.id,1,Number.MAX_SAFE_INTEGER))return fail(400,'invalid_appointment');
   const [[ap]]=await db.execute('SELECT ap.*,d.guardian_account_id FROM order_pediatric_appointments ap JOIN order_dependents d ON d.id=ap.dependent_id WHERE ap.id=? FOR UPDATE',[b.id]);
   if(!ap)return fail(404,'appointment_not_found');
   const guardian=ap.guardian_account_id===a.id,doctor=await practitioner(db,ap.practitioner_id,a);
   if(b.action==='state'){
    const allowed=ap.status==='requested'&&doctor&&['accepted','declined'].includes(b.status)||['requested','accepted'].includes(ap.status)&&(guardian||doctor)&&b.status==='cancelled'||ap.status==='accepted'&&doctor&&b.status==='completed'&&ap.findings_state==='approved';
    if(!allowed)return fail(403,'appointment_transition_not_allowed');
    await db.execute('UPDATE order_pediatric_appointments SET status=? WHERE id=?',[b.status,b.id]);return ok({saved:true});
   }
   if(b.action==='findings'){
    if(!doctor||ap.status!=='accepted'||!['none','declined'].includes(ap.findings_state)||!text(b.findings,2000))return fail(403,'findings_not_allowed');
    await db.execute("UPDATE order_pediatric_appointments SET findings=?,findings_state='pending' WHERE id=?",[b.findings.trim(),b.id]);return ok({saved:true});
   }
   if(b.action==='decision'){
    if(!guardian||ap.status!=='accepted'||ap.findings_state!=='pending'||!['approved','declined'].includes(b.state))return fail(403,'guardian_decision_required');
    await db.execute('UPDATE order_pediatric_appointments SET findings_state=? WHERE id=?',[b.state,b.id]);return ok({saved:true});
   }
   return fail(400,'invalid_checkup_action');
  }
  if(path==='/infirmary/treatments')return treatmentAction(db,a,b);
  if(path==='/infirmary/developments')return developmentAction(db,a,b);
  if(path==='/infirmary/plots')return medicalPlotAction(db,a,b,manage);
  if(path==='/infirmary/catalogue')return catalogueAction(db,b,manage);
  if(path==='/infirmary/laboratory')return laboratoryAction(db,a,b);
  if(path==='/infirmary/procedures')return clinicalProcedureAction(db,a,b);
  if(path==='/infirmary/diagnostics')return diagnosticAction(db,a,b);
  if(path==='/infirmary/equipment'){if(!manage)return fail(403,'command_required');return changeMedicalEquipment(db,a,b);}
  if(path==='/infirmary/room'){
   if(!manage)return fail(403,'command_required');
   const [[r]]=await db.execute('SELECT * FROM hydra_medical_rooms WHERE id=? FOR UPDATE',[b.id]);
   if(!r)return fail(404,'room_not_found');
   if(r.ready_at)return fail(409,'construction_in_progress_refresh');
   if(b.action==='configure'){
    if(!integer(b.duration_hours,1,720)||!integer(b.max_level,Math.max(1,Number(r.level)),10)||!validManifest(b.requirements))return fail(400,'invalid_blueprint');
    for(const i of b.requirements){const [[m]]=await db.execute('SELECT id FROM fc_materials WHERE id=?',[i.material_id]);if(!m)return fail(400,'unknown_material')}
    await db.execute('UPDATE hydra_medical_rooms SET requirements=?,duration_hours=?,max_level=? WHERE id=?',[JSON.stringify(b.requirements),b.duration_hours,b.max_level,r.id]);return ok({saved:true});
   }
   if(b.action!=='build'||Number(r.level)>=Number(r.max_level))return fail(409,'room_level_limit');
   if(r.id!=='examination'){const [[exam]]=await db.execute("SELECT level FROM hydra_medical_rooms WHERE id='examination'");if(!Number(exam?.level))return fail(409,'build_examination_room_first')}
   const cost=roomCost(parse(r.requirements),r.level);
   for(const i of cost){await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[i.material_id]);const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[i.material_id]);const after=Number(stock.quantity)-i.quantity;if(after<0)return fail(409,'insufficient_materials');await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[after,i.material_id]);await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,'project',?,?)",[i.material_id,-i.quantity,after,a.id,'Infirmary: '+r.name+' level '+(Number(r.level)+1)])}
   const ready=sqlDate(new Date(Date.now()+Number(r.duration_hours)*3600000));
   await db.execute('UPDATE hydra_medical_rooms SET ready_at=?,started_by=? WHERE id=?',[ready,a.id,r.id]);
   await db.execute('INSERT INTO hydra_medical_construction(room_id,target_level,requirements,started_by,ready_at) VALUES(?,?,?,?,?)',[r.id,Number(r.level)+1,JSON.stringify(cost),a.id,ready]);return ok({saved:true});
  }
  if(path==='/infirmary/practitioner'){
   if(!manage)return fail(403,'command_required');
   if(!uuid(b.character_id)||!text(b.specialty,120)||typeof b.active!=='boolean')return fail(400,'invalid_practitioner');
   const [[c]]=await db.execute('SELECT c.id FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.id=? AND a.is_active=1 AND a.approval_status="approved"',[b.character_id]);
   if(!c)return fail(404,'character_not_found');
   await db.execute('INSERT INTO hydra_medical_practitioners(character_id,specialty,active) VALUES(?,?,?) ON DUPLICATE KEY UPDATE specialty=VALUES(specialty),active=VALUES(active)',[b.character_id,b.specialty.trim(),b.active?1:0]);return ok({saved:true});
  }
  if(path==='/infirmary/record'){
   if(!await owned(db,b.patient_id,a))return fail(403,'patient_owner_required');
   await db.execute('INSERT IGNORE INTO hydra_medical_records(character_id) VALUES(?)',[b.patient_id]);return ok({saved:true});
  }
  if(path==='/infirmary/access'){
   if(!await owned(db,b.patient_id,a)||!uuid(b.practitioner_id)||!['general','private'].includes(b.scope)||typeof b.grant!=='boolean')return fail(403,'patient_owner_required');
   if(b.grant){const [[p]]=await db.execute('SELECT active FROM hydra_medical_practitioners WHERE character_id=?',[b.practitioner_id]);if(!Number(p?.active))return fail(409,'practitioner_unavailable');await db.execute('INSERT IGNORE INTO hydra_medical_access(patient_id,practitioner_id,scope) VALUES(?,?,?)',[b.patient_id,b.practitioner_id,b.scope])}
   else await db.execute('DELETE FROM hydra_medical_access WHERE patient_id=? AND practitioner_id=? AND scope=?',[b.patient_id,b.practitioner_id,b.scope]);
   return ok({saved:true});
  }
  if(path==='/infirmary/appointment'){
   if(!await owned(db,b.patient_id,a)||!uuid(b.practitioner_id)||!['field','examination'].includes(b.location)||!text(b.reason,500))return fail(400,'invalid_appointment');
   const when=new Date(b.scheduled_at);if(!Number.isFinite(when.getTime())||when.getTime()<Date.now()-60000)return fail(400,'invalid_appointment_time');
   const [[p]]=await db.execute('SELECT active FROM hydra_medical_practitioners WHERE character_id=?',[b.practitioner_id]);if(!Number(p?.active))return fail(409,'practitioner_unavailable');
   if(b.location==='examination'){const [[r]]=await db.execute("SELECT level FROM hydra_medical_rooms WHERE id='examination'");if(!Number(r?.level))return fail(409,'examination_room_unbuilt')}
   const [[r]]=await db.execute('SELECT character_id FROM hydra_medical_records WHERE character_id=?',[b.patient_id]);if(!r)return fail(409,'create_medical_record_first');
   await db.execute('INSERT INTO hydra_medical_appointments(patient_id,practitioner_id,location,scheduled_at,reason) VALUES(?,?,?,?,?)',[b.patient_id,b.practitioner_id,b.location,sqlDate(when),b.reason.trim()]);return ok({saved:true});
  }
  if(path==='/infirmary/appointment-state'){
   if(!integer(b.id,1,Number.MAX_SAFE_INTEGER))return fail(400,'invalid_appointment');
   const [[r]]=await db.execute('SELECT * FROM hydra_medical_appointments WHERE id=? FOR UPDATE',[b.id]);if(!r)return fail(404,'appointment_not_found');
   const owner=await owned(db,r.patient_id,a),doctor=await practitioner(db,r.practitioner_id,a);
   const allowed=r.status==='requested'&&doctor&&['accepted','declined'].includes(b.status)||['requested','accepted'].includes(r.status)&&(owner||doctor)&&b.status==='cancelled'||r.status==='accepted'&&doctor&&b.status==='completed';
   if(!allowed)return fail(403,'appointment_transition_not_allowed');
   await db.execute('UPDATE hydra_medical_appointments SET status=? WHERE id=?',[b.status,r.id]);return ok({saved:true});
  }
  if(path==='/infirmary/entry'){
   if(!uuid(b.patient_id)||!uuid(b.author_character_id)||!entryValid(b))return fail(400,'invalid_medical_entry');
   const owner=await owned(db,b.patient_id,a),self=owner&&b.author_character_id===b.patient_id;
   const treatment=b.category==='combat-treatment'||Object.hasOwn(b.payload,'Combat condition ID');
   if(treatment&&(owner||b.category!=='combat-treatment'||b.scope!=='general'||!uuid(b.payload['Combat condition ID'])))return fail(403,'independent_practitioner_required');
   if(treatment){const conditions=await listCharacterConditions(db,b.patient_id);if(!conditions.some(c=>c.id===b.payload['Combat condition ID']&&!c.resolved_at))return fail(409,'condition_not_active');}
   if(Object.hasOwn(b.payload,'Recovery plan reference')){
    const plan=b.payload['Recovery plan reference'];if(!uuid(plan)||self)return fail(400,'invalid_recovery_reference');
    const [[p]]=await db.execute('SELECT p.*,l.condition_id FROM hydra_medical_treatment_plans p LEFT JOIN hydra_medical_treatment_links l ON l.plan_id=p.id WHERE p.id=? FOR UPDATE',[plan]);
    if(!p||p.state!=='active'||p.patient_id!==b.patient_id||p.practitioner_id!==b.author_character_id||p.scope!==b.scope||!['follow-up-checkup','examination','laboratory','aetheric-health','augmentations','combat-treatment','confidential-checkup'].includes(b.category)||(p.condition_id&&b.payload['Combat condition ID']!==p.condition_id))return fail(409,'invalid_recovery_reference');
   }
   const checkup=['initial-checkup','follow-up-checkup','confidential-checkup'].includes(b.category);
   if(checkup&&(!await practitioner(db,b.author_character_id,a)||!integer(b.appointment_id,1,Number.MAX_SAFE_INTEGER)||b.scope!==(b.category==='confidential-checkup'?'private':'general')))return fail(403,'practitioner_checkup_required');
   if(!self&&(!await practitioner(db,b.author_character_id,a)||!await scopeAllowed(db,b.patient_id,b.author_character_id,b.scope)))return fail(403,'medical_access_required');
   if(!self&&(!integer(b.appointment_id,1,Number.MAX_SAFE_INTEGER)))return fail(400,'appointment_required');
   if(b.appointment_id){const [[ap]]=await db.execute('SELECT * FROM hydra_medical_appointments WHERE id=?',[b.appointment_id]);if(!ap||ap.patient_id!==b.patient_id||!['accepted','completed'].includes(ap.status)||(!self||checkup)&&ap.practitioner_id!==b.author_character_id)return fail(403,'appointment_required')}
   if(b.amends_id){const [[old]]=await db.execute('SELECT patient_id,scope,state FROM hydra_medical_entries WHERE id=?',[b.amends_id]);if(!old||old.patient_id!==b.patient_id||old.scope!==b.scope||old.state!=='approved')return fail(400,'invalid_amendment')}
   await db.execute('INSERT INTO hydra_medical_entries(patient_id,appointment_id,author_character_id,author_account_id,category,certainty,scope,payload,state,amends_id,decided_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',[b.patient_id,b.appointment_id||null,b.author_character_id,a.id,b.category,b.certainty,b.scope,JSON.stringify(b.payload),self?'approved':'pending',b.amends_id||null,self?sqlDate(new Date()):null]);return ok({saved:true});
  }
  if(path==='/infirmary/combat-condition'){
   if(!uuid(b.patient_id)||!uuid(b.condition_id)||!await owned(db,b.patient_id,a))return fail(403,'patient_owner_required');
   if(b.action==='resolve'){
    if(!integer(b.entry_id,1,Number.MAX_SAFE_INTEGER))return fail(400,'approved_treatment_required');
    const [[entry]]=await db.execute('SELECT * FROM hydra_medical_entries WHERE id=? AND patient_id=? AND state="approved" AND scope="general"',[b.entry_id,b.patient_id]);
    if(!independentTreatment(entry,a.id,b.condition_id)||!await scopeAllowed(db,b.patient_id,entry.author_character_id,'general'))return fail(409,'approved_treatment_required');
    const [[doctor]]=await db.execute('SELECT p.active,c.player_account_id FROM hydra_medical_practitioners p JOIN characters c ON c.id=p.character_id WHERE p.character_id=?',[entry.author_character_id]);
    if(!Number(doctor?.active)||doctor.player_account_id===a.id||doctor.player_account_id!==entry.author_account_id)return fail(403,'independent_practitioner_required');
    const [[ap]]=await db.execute('SELECT patient_id,practitioner_id,status FROM hydra_medical_appointments WHERE id=?',[entry.appointment_id]);
    if(!ap||ap.patient_id!==b.patient_id||ap.practitioner_id!==entry.author_character_id||!['accepted','completed'].includes(ap.status))return fail(409,'approved_treatment_required');
    if(!await resolveCharacterCondition(db,b.patient_id,b.condition_id))return fail(409,'condition_not_active');
    return ok({saved:true});
   }
   return fail(400,'invalid_condition_action');
  }
  if(path==='/infirmary/entry-state'){
   if(!integer(b.id,1,Number.MAX_SAFE_INTEGER))return fail(400,'invalid_entry');
   const [[e]]=await db.execute('SELECT * FROM hydra_medical_entries WHERE id=? FOR UPDATE',[b.id]);if(!e||e.state!=='pending')return fail(409,'entry_not_pending');
   const owner=await owned(db,e.patient_id,a);
   if(!(owner&&['approved','declined'].includes(b.state)||e.author_account_id===a.id&&b.state==='withdrawn'))return fail(403,'entry_decision_not_allowed');
   if(b.state==='approved'){const [[p]]=await db.execute('SELECT active FROM hydra_medical_practitioners WHERE character_id=?',[e.author_character_id]);if(!Number(p?.active)||!await scopeAllowed(db,e.patient_id,e.author_character_id,e.scope))return fail(409,'medical_access_revoked')}
   if(b.state==='approved'){const care=await approveCareAction(db,a,e);if(care)return care;}
   await db.execute('UPDATE hydra_medical_entries SET state=?,decided_at=UTC_TIMESTAMP() WHERE id=?',[b.state,e.id]);return ok({saved:true});
  }
  return fail(404,'not_found');
 });
}
