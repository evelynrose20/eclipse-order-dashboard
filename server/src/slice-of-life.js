import {randomUUID,randomInt} from 'node:crypto';
import {medicalPlotAction} from './medical-plots.js';
import {validDevelopmentPreferences,developmentFrequencies,eligibleDevelopments,everydayDevelopments,medicalDevelopmentCategory} from '../../src/sliceOfLifeRules.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
async function owned(db,actor,id){const [[c]]=await db.execute('SELECT id FROM characters WHERE id=? AND player_account_id=? FOR UPDATE',[id,actor.id]);return !!c}
export async function developmentView(db,actor){
 const [characters]=await db.execute('SELECT c.id,c.character_name AS name,p.enabled,p.frequency,p.severity,p.categories,p.next_offer_at FROM characters c LEFT JOIN hydra_development_preferences p ON p.character_id=c.id WHERE c.player_account_id=? ORDER BY c.character_name',[actor.id]);
 const [invites]=await db.execute("SELECT i.*,c.character_name AS character_name,COALESCE(i.remind_at<=UTC_TIMESTAMP(),1) AS due,pc.state AS case_state FROM hydra_development_invitations i JOIN characters c ON c.id=i.character_id LEFT JOIN hydra_medical_plot_cases pc ON pc.id=i.case_id WHERE c.player_account_id=? ORDER BY i.created_at DESC",[actor.id]);
 const [appointments]=await db.execute("SELECT ap.id,ap.patient_id,ap.practitioner_id,d.character_name AS practitioner_name,g.scope FROM hydra_medical_appointments ap JOIN characters p ON p.id=ap.patient_id JOIN characters d ON d.id=ap.practitioner_id JOIN hydra_medical_practitioners mp ON mp.character_id=d.id AND mp.active=1 JOIN hydra_medical_access g ON g.patient_id=ap.patient_id AND g.practitioner_id=ap.practitioner_id WHERE p.player_account_id=? AND d.player_account_id<>p.player_account_id AND ap.status IN ('accepted','completed') ORDER BY ap.scheduled_at DESC",[actor.id]);
 return {characters:characters.map(c=>({...c,enabled:!!Number(c.enabled),frequency:c.frequency||'weekly',severity:c.severity||'minor',categories:parse(c.categories)||[]})),invitations:invites.map(i=>({...i,snapshot:parse(i.snapshot)})),appointments};
}
async function generate(db,actor){
 const [rows]=await db.execute("SELECT p.* FROM hydra_development_preferences p JOIN characters c ON c.id=p.character_id WHERE c.player_account_id=? AND p.enabled=1 AND (p.next_offer_at IS NULL OR p.next_offer_at<=UTC_TIMESTAMP()) ORDER BY p.character_id FOR UPDATE",[actor.id]);
 const [templates]=await db.query("SELECT id,name,description,origin,severity,scope FROM hydra_medical_plot_templates WHERE enabled=1 AND scope='general'");
 const items=[...everydayDevelopments,...templates.map(t=>({...t,id:'medical:'+t.id,template_id:t.id,category:medicalDevelopmentCategory(t)}))];
 for(const p of rows){
  const [[active]]=await db.execute("SELECT id FROM hydra_development_invitations WHERE character_id=? AND state IN ('offered','accepted') LIMIT 1",[p.character_id]);if(active)continue;
  const [[medical]]=await db.execute("SELECT id FROM hydra_medical_plot_cases WHERE patient_id=? AND state IN ('offered','active','paused') LIMIT 1",[p.character_id]);if(medical)continue;
  const [recent]=await db.execute("SELECT development_key FROM hydra_development_invitations WHERE character_id=? ORDER BY created_at DESC LIMIT 3",[p.character_id]);
  const prefs={...p,categories:parse(p.categories)};let choices=eligibleDevelopments(prefs,items,recent.map(r=>r.development_key));if(!choices.length)choices=eligibleDevelopments(prefs,items);if(!choices.length)continue;
  const t=choices[randomInt(choices.length)];await db.execute('INSERT INTO hydra_development_invitations(id,character_id,development_key,snapshot) VALUES(?,?,?,?)',[randomUUID(),p.character_id,t.id,JSON.stringify(t)]);
  await db.execute('UPDATE hydra_development_preferences SET next_offer_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? DAY) WHERE character_id=?',[developmentFrequencies[p.frequency],p.character_id]);
 }
 return ok({saved:true});
}
export async function developmentAction(db,actor,b){
 if(b.action==='generate')return generate(db,actor);
 if(b.action==='preferences'){
  if(!uuid(b.character_id)||!validDevelopmentPreferences(b))return fail(400,'invalid_development_preferences');
  if(!await owned(db,actor,b.character_id))return fail(403,'character_owner_required');
  await db.execute('INSERT INTO hydra_development_preferences(character_id,enabled,frequency,severity,categories,next_offer_at) VALUES(?,?,?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? DAY)) ON DUPLICATE KEY UPDATE enabled=VALUES(enabled),frequency=VALUES(frequency),severity=VALUES(severity),categories=VALUES(categories),next_offer_at=VALUES(next_offer_at)',[b.character_id,b.enabled?1:0,b.frequency,b.severity,JSON.stringify(b.categories),developmentFrequencies[b.frequency]]);
  const [offers]=await db.execute("SELECT id,snapshot FROM hydra_development_invitations WHERE character_id=? AND state='offered' FOR UPDATE",[b.character_id]);
  for(const o of offers)if(!b.enabled||!eligibleDevelopments(b,[parse(o.snapshot)]).length)await db.execute("UPDATE hydra_development_invitations SET state='withdrawn',decided_at=UTC_TIMESTAMP() WHERE id=?",[o.id]);
  return ok({saved:true});
 }
 if(!uuid(b.id))return fail(400,'invalid_invitation');
 const [[i]]=await db.execute('SELECT i.* FROM hydra_development_invitations i JOIN characters c ON c.id=i.character_id WHERE i.id=? AND c.player_account_id=? FOR UPDATE',[b.id,actor.id]);if(!i)return fail(404,'invitation_not_found');
 if(b.action==='later'){
  if(i.state!=='offered')return fail(409,'invitation_closed');
  await db.execute('UPDATE hydra_development_invitations SET remind_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL 1 DAY) WHERE id=?',[i.id]);return ok({saved:true});
 }
 if(['accept','decline','withdraw','complete'].includes(b.action)){
  const allowed=b.action==='withdraw'?['offered','accepted']:b.action==='complete'?['accepted']:['offered'];
  if(!allowed.includes(i.state))return fail(409,'invitation_closed');
  if(i.case_id&&['withdraw','complete'].includes(b.action)){const [[c]]=await db.execute('SELECT state FROM hydra_medical_plot_cases WHERE id=?',[i.case_id]);if(c&&!['completed','declined','withdrawn'].includes(c.state))return fail(409,'close_linked_medical_storyline_first')}
  const state={accept:'accepted',decline:'declined',withdraw:'withdrawn',complete:'completed'}[b.action];
  await db.execute('UPDATE hydra_development_invitations SET state=?,decided_at=UTC_TIMESTAMP() WHERE id=?',[state,i.id]);return ok({saved:true});
 }
 if(b.action==='link-medical'){
  const t=parse(i.snapshot);
  if(i.state!=='accepted'||i.case_id||!t.template_id||!uuid(b.practitioner_id))return fail(409,'accepted_medical_invitation_required');
  const [[ap]]=await db.execute("SELECT id FROM hydra_medical_appointments WHERE patient_id=? AND practitioner_id=? AND status IN ('accepted','completed') LIMIT 1",[i.character_id,b.practitioner_id]);if(!ap)return fail(409,'accepted_checkup_required');
  const result=await medicalPlotAction(db,actor,{action:'offer',patient_id:i.character_id,practitioner_id:b.practitioner_id,template_id:t.template_id},false);if(result.status!==200)return result;
  const [[c]]=await db.execute("SELECT id FROM hydra_medical_plot_cases WHERE patient_id=? AND practitioner_id=? AND template_id=? AND state='offered' ORDER BY created_at DESC LIMIT 1 FOR UPDATE",[i.character_id,b.practitioner_id,t.template_id]);if(!c)return fail(409,'case_not_created');
  await db.execute('UPDATE hydra_development_invitations SET case_id=? WHERE id=?',[c.id,i.id]);return ok({saved:true});
 }
 return fail(400,'invalid_development_action');
}
