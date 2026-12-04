import {actionTypes,executeScene,executeOutcome} from './encounter-actions.js';
import {recordApprovedConception} from './character-reproduction.js';
import {randomInt,createHash} from 'node:crypto';
import {resolveSession} from './auth.js';
import {graphErrors,playerScene,resolveChoice} from './encounter-graph.js';
import {workshopCharacterAllowed} from './workshop-eligibility.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const valid=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const numeric=v=>Number.isSafeInteger(Number(v))&&Number(v)>0;
async function read(req){let s='';for await(const c of req){s+=c;if(s.length>800000)return null}try{return JSON.parse(s)}catch{return null}}
const view=r=>({id:r.id,title:r.title,character_id:r.character_id,state:r.state,revision:r.revision,combat_id:parse(r.quest_flags||'{}')['combat:'+r.node_id]||null,scene:['active','completed'].includes(r.state)?playerScene(parse(r.graph),r.node_id):null});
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
  const [materials]=await pool.query('SELECT m.id,m.name,m.category,m.description,COALESCE(s.quantity,0) AS quantity FROM fc_materials m LEFT JOIN fc_material_stock s ON s.material_id=m.id ORDER BY m.name');
  const [assignments]=await pool.query('SELECT id,encounter_id,character_id,state,title,quest_flags,node_id,revision,graph FROM hydra_studio_assignments ORDER BY id DESC LIMIT 200');
  return ok({materials,encounters:encounters.map(r=>({...r,graph:parse(r.graph)})),npcs:npcs.map(r=>({...r,profile:parse(r.profile)})),characters,assignments:assignments.map(({graph,...a})=>({...a,scene_type:parse(graph).nodes.find(n=>n.id===a.node_id)?.type,quest_flags:Object.fromEntries(Object.entries(parse(a.quest_flags||'{}')).filter(([k])=>!k.includes(':')&&k!=='last_combat'))}))});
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
   else if(b.action==='choose'&&r.state==='active'&&Number(r.revision)===b.revision&&await workshopCharacterAllowed(c,actor,r.character_id)){
    const g=parse(r.graph),n=g.nodes.find(n=>n.id===r.node_id);
    let flags=parse(r.quest_flags||'{}'),resolved;
    if(!n)out=fail(409,'scene_missing');
    else if(n.type==='family_planning'){
     if(![0,1].includes(b.index))out=fail(400,'invalid_choice');
     else if(b.index===1)resolved={choice:n.choices[2]};
     else if(b.approve_family_planning!==true)out=fail(400,'explicit_approval_required');
     else{
      const [[character]]=await c.execute("SELECT c.id,c.player_account_id,c.collar_bound,c.created_at,cor.rank_code FROM characters c LEFT JOIN character_order_ranks cor ON cor.character_id=c.id AND cor.rank_code IN (SELECT code FROM order_rank_catalog WHERE track='servitude') WHERE c.id=? FOR UPDATE",[r.character_id]);
      if(!character||character.player_account_id!==actor.id)out=fail(403,'character_owner_required');
      else{
       const hash=createHash('sha256').update('studio-family:'+r.id+':'+n.id).digest('hex');
       const event_key=hash.slice(0,8)+'-'+hash.slice(8,12)+'-4'+hash.slice(13,16)+'-8'+hash.slice(17,20)+'-'+hash.slice(20,32);
       const result=await recordApprovedConception(c,character,actor,{event_key,ic_event_date:new Date().toISOString().slice(0,10)});
       if(result.status!==200)out=result;
       else resolved={choice:n.choices[Number(result.body.roll.success)?0:1],familyResult:Boolean(Number(result.body.roll.success))};
      }
     }
    }
    else if(actionTypes.includes(n.type)){
     if(b.index!==0)out=fail(400,'invalid_choice');
     else{const effect=await executeScene(c,r,n,actor);if(effect.error)out=fail(409,effect.error);else{flags=effect.flags;if(effect.waiting){await c.execute('UPDATE hydra_studio_assignments SET quest_flags=?,revision=revision+1 WHERE id=?',[JSON.stringify(flags),r.id]);out=ok({waiting:true,combat_id:effect.combat})}else resolved={choice:n.choices[effect.index]}}}
    }else resolved=resolveChoice(n,b.index,flags,()=>randomInt(0,1000000)/1000000);
    if(!out){const next=resolved?.choice&&g.nodes.find(n=>n.id===resolved.choice.target);if(!next)out=fail(400,'invalid_choice');else{const outcome=await executeOutcome(c,r,n,n.choices.indexOf(resolved.choice),flags,actor);if(outcome.error)out=fail(409,outcome.error);else{flags=outcome.flags;await c.execute('UPDATE hydra_studio_assignments SET node_id=?,state=?,quest_flags=?,revision=revision+1 WHERE id=?',[next.id,next.type==='end'?'completed':'active',JSON.stringify(flags),r.id]);await c.execute('INSERT INTO hydra_studio_history(assignment_id,from_node,to_node,roll) VALUES(?,?,?,?)',[r.id,n.id,next.id,resolved.roll??null]);out=ok({saved:true,roll:resolved.roll??null,...(resolved.familyResult===undefined?{}:{family_planning_result:resolved.familyResult})})}}}
   }
   else out=fail(409,'action_not_available');
   if(out.status===200)await c.commit();else await c.rollback();return out;
  }catch(e){await c.rollback();throw e}finally{c.release()}
 }
 if(!staff)return fail(403,'command_required');
 if(path!=='/workshop/studio')return fail(404,'not_found');
 if(b.action==='release_staff'){
  if(!numeric(b.assignment_id)||!Number.isInteger(b.revision))return fail(400,'invalid_assignment');
  const db=await pool.getConnection();try{await db.beginTransaction();const [[a]]=await db.execute('SELECT * FROM hydra_studio_assignments WHERE id=? FOR UPDATE',[b.assignment_id]);const g=a&&parse(a.graph),n=g?.nodes.find(n=>n.id===a.node_id),next=n?.type==='staff'&&g.nodes.find(x=>x.id===n.choices[0]?.target);
  if(!next||a.state!=='active'||Number(a.revision)!==b.revision){await db.rollback();return fail(409,'assignment_changed')}
  const effect=await executeOutcome(db,a,n,0,parse(a.quest_flags||'{}'),{id:a.account_id});if(effect.error){await db.rollback();return fail(409,effect.error)}
  await db.execute('UPDATE hydra_studio_assignments SET node_id=?,state=?,quest_flags=?,revision=revision+1 WHERE id=?',[next.id,next.type==='end'?'completed':'active',JSON.stringify(effect.flags),a.id]);await db.execute('INSERT INTO hydra_studio_history(assignment_id,from_node,to_node,roll) VALUES(?,?,?,NULL)',[a.id,n.id,next.id]);await db.commit();return ok({saved:true})}catch(e){await db.rollback();throw e}finally{db.release()}
 }
 if(b.action==='set_flag'){
  if(!numeric(b.assignment_id)||typeof b.flag!=='string'||b.flag==='last_combat'||!/^[a-zA-Z0-9_-]{1,64}$/.test(b.flag)||typeof b.value!=='boolean')return fail(400,'invalid_flag');
  const db=await pool.getConnection();try{await db.beginTransaction();const [[a]]=await db.execute('SELECT quest_flags FROM hydra_studio_assignments WHERE id=? FOR UPDATE',[b.assignment_id]);if(!a){await db.rollback();return fail(404,'not_found')}const flags=Object.assign(Object.create(null),parse(a.quest_flags||'{}'));if(b.value)flags[b.flag]=true;else delete flags[b.flag];if(Object.keys(flags).filter(k=>!k.includes(':')&&k!=='last_combat').length>100){await db.rollback();return fail(400,'too_many_flags')}await db.execute('UPDATE hydra_studio_assignments SET quest_flags=?,revision=revision+1 WHERE id=?',[JSON.stringify(flags),b.assignment_id]);await db.commit();return ok({saved:true})}catch(e){await db.rollback();throw e}finally{db.release()}
 }
 if(b.action==='save_npc'){
  if(!valid(b.name,120)||!b.profile||!['description','role','location','disposition','notes'].every(k=>typeof b.profile[k]==='string'&&b.profile[k].length<=4000))return fail(400,'invalid_npc');
  const p=b.profile,profileData=Object.fromEntries(['description','role','location','disposition','notes'].map(k=>[k,p[k]]));
  const bounds={strength:[1,30,10],dexterity:[1,30,10],constitution:[1,30,10],intelligence:[1,30,10],wisdom:[1,30,10],charisma:[1,30,10],level:[1,100,1],hp:[1,100000,10],ac:[1,50,10],speed:[0,200,30],initiative:[-20,30,0]};
  for(const [k,[min,max,initial]] of Object.entries(bounds)){const v=p[k]??initial;if(!Number.isInteger(v)||v<min||v>max)return fail(400,'invalid_npc_stat');profileData[k]=v}
  if(typeof (p.race??'')!=='string'||(p.race??'').length>120)return fail(400,'invalid_race');profileData.race=p.race??'';
  const attacks=p.attacks??[];if(!Array.isArray(attacks)||attacks.length>20||attacks.some(a=>!a||!valid(a.name,120)||!Number.isInteger(a.bonus)||a.bonus< -30||a.bonus>50||typeof a.damage!=='string'||!/^\d{1,2}d\d{1,3}(?:[+-]\d{1,3})?$/i.test(a.damage)||typeof a.description!=='string'||a.description.length>500))return fail(400,'invalid_attack');profileData.attacks=attacks.map(({name,bonus,damage,description})=>({name,bonus,damage,description}));
  const loot=p.loot??[];
  if(!Array.isArray(loot)||loot.length>20||new Set(loot.map(x=>x?.material_id)).size!==loot.length||loot.some(x=>!x||typeof x.material_id!=='string'||!Number.isInteger(x.chance)||x.chance<1||x.chance>100||!Number.isInteger(x.min)||!Number.isInteger(x.max)||x.min<1||x.max<x.min||x.max>100))return fail(400,'invalid_loot');
  for(const item of loot){const [[m]]=await pool.execute('SELECT id FROM fc_materials WHERE id=?',[item.material_id]);if(!m)return fail(400,'unknown_loot_material')}
  profileData.loot=loot.map(({material_id,chance,min,max})=>({material_id,chance,min,max}));
  const profile=JSON.stringify(profileData);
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
  else{const g=parse(r.graph);await c.execute('INSERT INTO hydra_studio_assignments(encounter_id,account_id,character_id,graph,title,node_id,director_id) VALUES(?,?,?,?,?,?,?)',[r.id,target.player_account_id,target.id,JSON.stringify(g),r.title,g.start,actor.id]);out=ok({id:r.id})}
 }else out=fail(409,'action_not_available');
 if(out.status===200)await c.commit();else await c.rollback();return out;
 }catch(e){await c.rollback();throw e}finally{c.release()}
}
