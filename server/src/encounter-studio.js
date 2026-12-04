import {resolveSession} from './auth.js';
import {graphErrors,playerScene} from './encounter-graph.js';
import {workshopCharacterAllowed} from './workshop-eligibility.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const valid=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const numeric=v=>Number.isSafeInteger(Number(v))&&Number(v)>0;
async function read(req){let s='';for await(const c of req){s+=c;if(s.length>800000)return null}try{return JSON.parse(s)}catch{return null}}
const view=r=>({id:r.id,title:r.title,character_id:r.character_id,state:r.state,revision:r.revision,scene:['active','completed'].includes(r.state)?playerScene(parse(r.graph),r.node_id):null});
export async function encounterStudioRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const actor=await resolveSession(pool,req);if(!actor)return fail(401,'not_authenticated');
 const staff=['domina','high_command'].includes(actor.account_role);
 if(req.method==='GET'){
  if(path==='/workshop/studio/player'){
   const [rows]=await pool.execute('SELECT * FROM hydra_studio_assignments WHERE account_id=? ORDER BY id DESC',[actor.id]);return ok({assignments:rows.map(view)});
  }
  if(!staff)return fail(403,'command_required');
  if(path!=='/workshop/studio')return fail(404,'not_found');
  const [encounters]=await pool.query('SELECT * FROM hydra_studio_encounters ORDER BY id DESC');
  const [npcs]=await pool.query('SELECT * FROM hydra_studio_npcs ORDER BY name');
  const [characters]=await pool.query("SELECT c.id,a.display_name FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE a.is_active=1 AND a.approval_status='approved' ORDER BY a.display_name,c.id");
  const [assignments]=await pool.query('SELECT id,encounter_id,character_id,state,title FROM hydra_studio_assignments ORDER BY id DESC LIMIT 200');
  return ok({encounters:encounters.map(r=>({...r,graph:parse(r.graph)})),npcs:npcs.map(r=>({...r,profile:parse(r.profile)})),characters,assignments});
 }
 if(req.method!=='POST')return fail(404,'not_found');
 const b=await read(req);if(!b)return fail(400,'invalid_request');
 if(path==='/workshop/studio/player'){
  if(!numeric(b.id)||!['accept','decline','withdraw','choose'].includes(b.action))return fail(400,'invalid_action');
  const c=await pool.getConnection();try{await c.beginTransaction();const [[r]]=await c.execute('SELECT * FROM hydra_studio_assignments WHERE id=? AND account_id=? FOR UPDATE',[b.id,actor.id]);let out;
   if(!r)out=fail(404,'not_found');
   else if(b.action==='withdraw'&&['offered','active'].includes(r.state)){await c.execute("UPDATE hydra_studio_assignments SET state='withdrawn',revision=revision+1 WHERE id=?",[r.id]);out=ok({saved:true})}
   else if(b.action==='decline'&&r.state==='offered'){await c.execute("UPDATE hydra_studio_assignments SET state='declined',revision=revision+1 WHERE id=?",[r.id]);out=ok({saved:true})}
   else if(b.action==='accept'&&r.state==='offered'&&await workshopCharacterAllowed(c,actor,r.character_id)){const n=playerScene(parse(r.graph),r.node_id);await c.execute('UPDATE hydra_studio_assignments SET state=?,revision=revision+1 WHERE id=?',[n.type==='end'?'completed':'active',r.id]);out=ok({saved:true})}
   else if(b.action==='choose'&&r.state==='active'&&Number(r.revision)===b.revision&&await workshopCharacterAllowed(c,actor,r.character_id)){const g=parse(r.graph),n=g.nodes.find(n=>n.id===r.node_id),choice=Number.isInteger(b.index)?n.choices[b.index]:null;const next=choice&&g.nodes.find(n=>n.id===choice.target);if(!next)out=fail(400,'invalid_choice');else{await c.execute('UPDATE hydra_studio_assignments SET node_id=?,state=?,revision=revision+1 WHERE id=?',[next.id,next.type==='end'?'completed':'active',r.id]);out=ok({saved:true})}}
   else out=fail(409,'action_not_available');
   if(out.status===200)await c.commit();else await c.rollback();return out;
  }catch(e){await c.rollback();throw e}finally{c.release()}
 }
 if(!staff)return fail(403,'command_required');
 if(path!=='/workshop/studio')return fail(404,'not_found');
 if(b.action==='save_npc'){
  if(!valid(b.name,120)||!b.profile||!['description','role','location','disposition','notes'].every(k=>typeof b.profile[k]==='string'&&b.profile[k].length<=4000))return fail(400,'invalid_npc');
  const profile=JSON.stringify(Object.fromEntries(['description','role','location','disposition','notes'].map(k=>[k,b.profile[k]])));
  if(numeric(b.id)){await pool.execute('UPDATE hydra_studio_npcs SET name=?,profile=? WHERE id=?',[b.name.trim(),profile,b.id]);return ok({id:b.id})}
  const [r]=await pool.execute('INSERT INTO hydra_studio_npcs(name,profile) VALUES(?,?)',[b.name.trim(),profile]);return ok({id:r.insertId});
 }
 if(b.action==='save'){
  if(!valid(b.title,160)||graphErrors(b.graph).length)return fail(400,'invalid_graph');
  if(numeric(b.id)){const [r]=await pool.execute("UPDATE hydra_studio_encounters SET title=?,graph=?,revision=revision+1 WHERE id=? AND state='draft' AND revision=?",[b.title.trim(),JSON.stringify(b.graph),b.id,b.revision]);return r.affectedRows?ok({id:b.id}):fail(409,'draft_changed_or_published')}
  const [r]=await pool.execute('INSERT INTO hydra_studio_encounters(title,graph) VALUES(?,?)',[b.title.trim(),JSON.stringify(b.graph)]);return ok({id:r.insertId});
 }
 if(!numeric(b.id))return fail(400,'invalid_encounter');
 const c=await pool.getConnection();try{await c.beginTransaction();const [[r]]=await c.execute('SELECT * FROM hydra_studio_encounters WHERE id=? FOR UPDATE',[b.id]);let out;
 if(!r)out=fail(404,'not_found');
 else if(b.action==='publish'&&r.state==='draft'&&Number(r.revision)===b.revision){const errors=graphErrors(parse(r.graph),{publish:true});if(errors.length)out=fail(400,errors.join(' '));else{await c.execute("UPDATE hydra_studio_encounters SET state='published' WHERE id=?",[r.id]);out=ok({id:r.id})}}
 else if(b.action==='archive'&&r.state!=='archived'){await c.execute("UPDATE hydra_studio_encounters SET state='archived' WHERE id=?",[r.id]);out=ok({id:r.id})}
 else if(b.action==='assign'&&r.state==='published'){
  const [[target]]=await c.execute("SELECT c.id,c.player_account_id FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.id=? AND a.is_active=1 AND a.approval_status='approved'",[String(b.character_id||'')]);
  if(!target||!await workshopCharacterAllowed(c,{id:target.player_account_id},target.id))out=fail(400,'character_not_eligible');
  else{const g=parse(r.graph);await c.execute('INSERT INTO hydra_studio_assignments(encounter_id,account_id,character_id,graph,title,node_id) VALUES(?,?,?,?,?,?)',[r.id,target.player_account_id,target.id,JSON.stringify(g),r.title,g.start]);out=ok({id:r.id})}
 }else out=fail(409,'action_not_available');
 if(out.status===200)await c.commit();else await c.rollback();return out;
 }catch(e){await c.rollback();throw e}finally{c.release()}
}
