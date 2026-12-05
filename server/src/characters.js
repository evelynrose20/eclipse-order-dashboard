import {validCombatPortrait} from './combat-token-portrait.js';
import {randomUUID} from 'node:crypto';
import {resolveSession} from './auth.js';
import {createProgression,classArmor,abilityModifier,skillProficiencyCount,MAX_SKILL_PROFICIENCIES} from './progression.js';
import {loadClassCatalog,schoolSlots} from './class-catalog.js';

import {RETIRED_GENERIC_CLASSES,vampireStatus,vampireAction} from './vampire.js';

const commands=new Set(['domina','high_command']);
// Old catalog codes remain available to read historical assignments, but only
// these five specimen grades may be assigned going forward.
const SPECIMEN_CODES=['unmarked','marked_thrall','bound_serpent','eclipse_attendant','silken_thrall'];
const limit=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
const U=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ranks=new Map([
 ['Rank I: Fresh Intake / Unbroken','rank_i'],
 ['Rank II: Initiate / Indentured','rank_ii'],
 ['Rank III: Trusted / Specialized','rank_iii'],
 ['Rank IV: Elite / Favor of the Imperatrix','rank_iv']
]);
const labels=Object.fromEntries([...ranks].map(([name,id])=>[id,name]));
async function payload(req){
 let length=0,parts=[];
 for await(const part of req){length+=part.length;if(length>65536)throw Object.assign(new Error('Request too large'),{status:413});parts.push(part);}
 try{return JSON.parse(Buffer.concat(parts).toString('utf8'))}
 catch{throw Object.assign(new Error('Invalid JSON'),{status:400})}
}
const err=(status,error)=>({status,body:{error}});
function view(row,account){
 const data=typeof row.sheet_json==='string'?JSON.parse(row.sheet_json):row.sheet_json;
 const record={...data,archived:Boolean(data.archived),id:row.id,name:row.character_name,player_user_id:row.player_account_id,
  handler_user_id:row.handler_account_id,collar_bound:Boolean(row.collar_bound),
  rank:row.collar_bound?(row.servitude_title||labels[row.bound_rank]||'Bound · Unranked'):'Unbound: Free',
  servitude_rank:row.collar_bound?(row.servitude_rank||null):null};
 const full=commands.has(account.account_role)||(account.account_role==='handler'&&row.handler_account_id===account.id)||!row.collar_bound;
 if(full){const {gil,...visible}=record;return {...visible,vampire_status:vampireStatus(data),view_mode:'full'};}
 return {id:record.id,name:record.name,archived:record.archived,player:record.player||'',owner:record.owner||'',specialty:record.specialty||'',
  rank:record.rank,hp:record.hp,collar_bound:true,player_user_id:row.player_account_id,view_mode:'bound'};
}
export async function characterRoute(pool,req,path){
 if(!pool)return err(503,'database_unavailable');
 const actor=await resolveSession(pool,req);
 if(!actor)return err(401,'not_authenticated');
 if(path==='/characters/servitude-ranks'&&req.method==='GET'){
  const [rows]=await pool.query("SELECT code,title,sort_order FROM order_rank_catalog WHERE track='servitude' AND code IN ('unmarked','marked_thrall','bound_serpent','eclipse_attendant','silken_thrall') ORDER BY sort_order");
  return {status:200,body:{ranks:rows}};
 }
 if(path==='/characters'&&req.method==='GET'){
  let rows;
  if(commands.has(actor.account_role)) [rows]=await pool.execute('SELECT * FROM characters ORDER BY updated_at DESC');
  else if(actor.account_role==='handler') [rows]=await pool.execute(
   'SELECT * FROM characters WHERE player_account_id=? OR handler_account_id=? ORDER BY updated_at DESC',[actor.id,actor.id]);
  else [rows]=await pool.execute('SELECT * FROM characters WHERE player_account_id=? ORDER BY updated_at DESC',[actor.id]);
  if(!rows.length)return {status:200,body:[]};
  const [assigned]=await pool.query("SELECT cor.character_id,cor.rank_code,cat.title FROM character_order_ranks cor JOIN order_rank_catalog cat ON cat.code=cor.rank_code WHERE cat.track='servitude'");
  const byId=new Map(assigned.map(r=>[r.character_id,r]));
  return {status:200,body:rows.map(r=>{const rank=byId.get(r.id);return view({...r,servitude_rank:rank?.rank_code,servitude_title:rank?.title},actor)})};
 }
 if(path==='/characters'&&req.method==='POST'){
  if(!['member','handler','high_command','domina'].includes(actor.account_role))return err(403,'character_creation_not_allowed');
  const data=await payload(req);
  const name=limit(data?.name,120);
  if(!name||!data||typeof data!=='object'||Array.isArray(data))return err(400,'invalid_character');
  if(data.combat_token_portrait!==undefined&&!validCombatPortrait(data.combat_token_portrait))return err(400,'invalid_combat_token_portrait');
  // The account that creates a character owns it. Never trust a submitted owner ID.
  const owner=actor.id;
  // Ordinary members may create only their own sheets, never assign handlers.
  const handler=commands.has(actor.account_role)&&typeof data.handler_user_id==='string'&&U.test(data.handler_user_id)?data.handler_user_id:null;
  // Character creation is always unbound; IC binding requires player approval later.
  if(data.collar_bound)return err(403,'player_approval_required');
  const bound=false;
  if(name.split(/\s+/).filter(Boolean).length<2)return err(400,'first_and_last_name_required');
  const rank=bound?ranks.get(data.rank)||'rank_i':null;
  const id=randomUUID();
  const catalog=await loadClassCatalog(pool);
  if(RETIRED_GENERIC_CLASSES.has(data.class_id)||!catalog[data.class_id])return err(400,'choose_active_job');
  if(data.subclass_id!=null&&data.subclass_id!=='')return err(403,'subclass_requires_leadership_assignment');
  const {blood_thirst:ignoredThirst,blood_thirst_at:ignoredThirstTime,vampire_status:ignoredStatus,...creationData}=data;
  const initial=createProgression({...creationData,subclass_id:''},catalog[data.class_id]);
  if(initial.error)return err(400,initial.error);
  const {gil:discardedGil,player_user_id:ignoredOwner,handler_user_id:ignoredHandler,...cleanInitial}=initial;
  const saved={...cleanInitial,id,name,collar_bound:bound,rank:bound?labels[rank]:'Unbound: Free'};
  await pool.execute(
   'INSERT INTO characters(id,character_name,player_account_id,handler_account_id,collar_bound,bound_rank,sheet_json) VALUES(?,?,?,?,?,?,?)',
   [id,name,owner,handler,bound?1:0,rank,JSON.stringify(saved)]);
  return {status:201,body:{id}};
 }
 const bloodAction=/^\/characters\/([a-f0-9-]{36})\/vampire$/.exec(path);
 if(bloodAction&&req.method==='POST'){
  const body=await payload(req),id=bloodAction[1],cn=await pool.getConnection();
  try{
   await cn.beginTransaction();
   const [[row]]=await cn.execute('SELECT player_account_id,collar_bound,sheet_json FROM characters WHERE id=? FOR UPDATE',[id]);
   if(!row){await cn.rollback();return err(404,'character_not_found')}
   const owner=row.player_account_id===actor.id&&!row.collar_bound;
   if(!owner&&!commands.has(actor.account_role)){await cn.rollback();return err(403,'forbidden')}
   let sheet=typeof row.sheet_json==='string'?JSON.parse(row.sheet_json):row.sheet_json;
   if(sheet.archived){await cn.rollback();return err(409,'character_archived')}
   if(body?.action==='assign'){
    if(actor.account_role!=='domina'||body.subclass_id!=='vampire'){await cn.rollback();return err(403,'second_birth_required')}
    const [[seat]]=await cn.execute('SELECT seat_number FROM hydra_sovereign_seats WHERE character_id=?',[id]);
    if(!seat){await cn.rollback();return err(403,'second_birth_required')}
    if(sheet.subclass_id!=='vampire')sheet={...sheet,subclass_id:'vampire',blood_thirst:0,blood_thirst_at:new Date().toISOString()};
   }else{
    if(!owner){await cn.rollback();return err(403,'character_owner_required')}
    if(body?.confirm!==true){await cn.rollback();return err(400,'confirmation_required')}
    const [ongoing]=await cn.execute('SELECT 1 FROM order_combatants c JOIN order_encounters e ON e.id=c.encounter_id WHERE c.character_id=? AND e.status IN ("active","paused") LIMIT 1',[id]);
    if(ongoing.length){await cn.rollback();return err(409,'action_unavailable_during_active_encounter')}
    if(body.action!=='recover'){await cn.rollback();return err(400,'choose_feeding_source')}
    const result=vampireAction(sheet,body.action);
    if(result.error){await cn.rollback();return err(409,result.error)}
    sheet=result.sheet;
   }
   await cn.execute('UPDATE characters SET sheet_json=? WHERE id=?',[JSON.stringify(sheet),id]);
   await cn.execute('INSERT INTO audit_log(actor_account_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?)',[actor.id,'vampire_'+body.action,'character',id,JSON.stringify({thirst:vampireStatus(sheet)?.thirst})]);
   await cn.commit();return {status:200,body:{vampire_status:vampireStatus(sheet)}};
  }catch(e){await cn.rollback().catch(()=>{});throw e}finally{cn.release()}
 }
 const spellAction=/^\/characters\/([a-f0-9-]{36})\/(cast|rest)$/.exec(path);
 if(spellAction&&req.method==='POST'){
  const [,id,operation]=spellAction,body=await payload(req);
  const cn=await pool.getConnection();
  try{
   await cn.beginTransaction();
   const [rows]=await cn.execute('SELECT player_account_id,collar_bound,sheet_json FROM characters WHERE id=? FOR UPDATE',[id]);
   const row=rows[0];
   if(!row){await cn.rollback();return err(404,'character_not_found')}
   if(row.collar_bound||row.player_account_id!==actor.id){await cn.rollback();return err(403,'character_owner_required')}
   const sheet=typeof row.sheet_json==='string'?JSON.parse(row.sheet_json):row.sheet_json;
   if(sheet.progression_version!==1){await cn.rollback();return err(409,'character_not_progression_managed')}
   const catalog=await loadClassCatalog(cn),klass=catalog[sheet.class_id];
   if(!klass){await cn.rollback();return err(409,'class_unavailable')}
   const cap=schoolSlots(klass.casting,sheet.level),oldCap=Number.isInteger(sheet.max_spell_points)?sheet.max_spell_points:cap;
   let remaining=Math.min(cap,Number.isInteger(sheet.spell_points)?sheet.spell_points:oldCap);
   let details;
   if(operation==='cast'){
    const spell=klass.spells.find(s=>s.id===body?.spell_id&&s.level<=Number(sheet.level));
    if(!spell){await cn.rollback();return err(403,'spell_not_unlocked')}
    if(remaining<spell.cost){await cn.rollback();return err(409,'insufficient_spell_points')}
    remaining-=spell.cost;
    details={spell_id:spell.id,spell_name:spell.name,cost:spell.cost,remaining};
   }else{
    if(body?.confirm!==true){await cn.rollback();return err(400,'rest_confirmation_required')}
    const [ongoing]=await cn.execute('SELECT 1 FROM order_combatants c JOIN order_encounters e ON e.id=c.encounter_id WHERE c.character_id=? AND e.status IN ("active","paused") LIMIT 1',[id]);
    if(ongoing.length){await cn.rollback();return err(409,'rest_unavailable_during_active_encounter')}
    remaining=cap;
    details={restored_spell_points:cap};
   }
   sheet.spell_points=remaining;sheet.max_spell_points=cap;
   await cn.execute('UPDATE characters SET sheet_json=? WHERE id=?',[JSON.stringify(sheet),id]);
   await cn.execute('INSERT INTO audit_log(actor_account_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?)',
    [actor.id,operation==='cast'?'cast_class_spell':'long_rest','character',id,JSON.stringify(details)]);
   await cn.commit();return {status:200,body:{...details,remaining,max:cap}};
  }catch(error){await cn.rollback().catch(()=>{});throw error}finally{cn.release()}
 }
 const allocation=/^\/characters\/([a-f0-9-]{36})\/ability$/.exec(path);
 if(allocation&&req.method==='POST'){
  const data=await payload(req),ability=data?.ability;
  if(!['str','dex','con','int','wis','cha'].includes(ability))return err(400,'invalid_ability');
  const cn=await pool.getConnection();
  try{
   await cn.beginTransaction();
   const [rows]=await cn.execute('SELECT player_account_id,collar_bound,sheet_json FROM characters WHERE id=? FOR UPDATE',[allocation[1]]);
   const row=rows[0];
   if(!row){await cn.rollback();return err(404,'character_not_found')}
   if(!commands.has(actor.account_role)&&(row.player_account_id!==actor.id||row.collar_bound)){
    await cn.rollback();return err(403,'forbidden');
   }
   const sheet=typeof row.sheet_json==='string'?JSON.parse(row.sheet_json):row.sheet_json;
   if(sheet.progression_version!==1||!Number.isInteger(sheet.ability_points)||sheet.ability_points<1){
    await cn.rollback();return err(409,'no_ability_points_available');
   }
   if(!Number.isInteger(sheet[ability])||sheet[ability]>=20){
    await cn.rollback();return err(409,'ability_at_maximum');
   }
   const previousModifier=abilityModifier(sheet[ability]);
   sheet[ability]+=1;sheet.ability_points-=1;
   if(ability==='con'){
    const modifierIncrease=abilityModifier(sheet.con)-previousModifier;
    if(modifierIncrease>0){
     const hpIncrease=modifierIncrease*Math.max(1,Math.min(20,Number(sheet.level)||1));
     sheet.max_hp=Math.max(1,Number(sheet.max_hp)||1)+hpIncrease;
     sheet.hp=Math.min(sheet.max_hp,Math.max(0,Number(sheet.hp)||0)+hpIncrease);
    }
   }
   if(ability==='dex'){
    const catalog=await loadClassCatalog(cn);
    sheet.armor_class=classArmor(sheet,catalog[sheet.class_id]);
   }
   await cn.execute('UPDATE characters SET sheet_json=? WHERE id=?',[JSON.stringify(sheet),allocation[1]]);
   await cn.execute('INSERT INTO audit_log(actor_account_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?)',
    [actor.id,'spend_ability_point','character',allocation[1],JSON.stringify({ability,new_value:sheet[ability]})]);
   await cn.commit();return {status:200,body:{ability,score:sheet[ability],remaining:sheet.ability_points}};
  }catch(error){await cn.rollback().catch(()=>{});throw error}finally{cn.release()}
 }
 const promotion=/^\/characters\/([a-f0-9-]{36})\/rank$/.exec(path);
 if(promotion&&req.method==='POST'){
  if(!commands.has(actor.account_role))return err(403,'command_required');
  const data=await payload(req),rankId=data?.rank;
  if(typeof rankId!=='string'||!SPECIMEN_CODES.includes(rankId))return err(400,'invalid_rank');
  const cn=await pool.getConnection();
  try{
   await cn.beginTransaction();
   const [catalog]=await cn.execute("SELECT code,title FROM order_rank_catalog WHERE code=? AND track='servitude' LIMIT 1",[rankId]);
   if(!catalog.length){await cn.rollback();return err(400,'invalid_rank')}
   const [rows]=await cn.execute('SELECT collar_bound,sheet_json FROM characters WHERE id=? FOR UPDATE',[promotion[1]]);
   if(!rows.length){await cn.rollback();return err(404,'character_not_found')}
   if(!rows[0].collar_bound){await cn.rollback();return err(409,'rank_requires_bound_character')}
   const sheet=typeof rows[0].sheet_json==='string'?JSON.parse(rows[0].sheet_json):rows[0].sheet_json;
   const display=catalog[0].title;sheet.rank=display;
   await cn.execute('INSERT INTO character_order_ranks(character_id,rank_code) VALUES(?,?) ON DUPLICATE KEY UPDATE rank_code=VALUES(rank_code),assigned_at=CURRENT_TIMESTAMP',[promotion[1],rankId]);
   await cn.execute('UPDATE characters SET sheet_json=? WHERE id=?',[JSON.stringify(sheet),promotion[1]]);
   await cn.execute('INSERT INTO audit_log(actor_account_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?)',
    [actor.id,'change_bound_rank','character',promotion[1],JSON.stringify({rank:rankId})]);
   await cn.commit();return {status:200,body:{rank:display}};
  }catch(error){await cn.rollback().catch(()=>{});throw error}finally{cn.release()}
 }
 const assignment=/^\/characters\/([a-f0-9-]{36})\/assign$/.exec(path);
 if(assignment&&req.method==='POST'){
  if(!commands.has(actor.account_role))return err(403,'command_required');
  const data=await payload(req);
  const player=data?.player_user_id||null,handler=data?.handler_user_id||null;
  if((player&&!U.test(player))||(handler&&!U.test(handler)))return err(400,'invalid_account');
  const [characters]=await pool.execute('SELECT player_account_id,collar_bound FROM characters WHERE id=?',[assignment[1]]);
  if(!characters.length)return err(404,'character_not_found');
  if(characters[0].collar_bound&&player!==characters[0].player_account_id)return err(403,'cannot_reassign_bound_character');
  for(const id of [player,handler].filter(Boolean)){
   const [members]=await pool.execute('SELECT id,account_role FROM accounts WHERE id=? AND is_active=1 AND approval_status="approved"',[id]);
   if(!members.length)return err(400,'approved_account_required');
   if(id===handler&&!['domina','high_command','handler'].includes(members[0].account_role))return err(400,'invalid_handler_role');
  }
  await pool.execute('UPDATE characters SET player_account_id=?,handler_account_id=? WHERE id=?',[player,handler,assignment[1]]);
  return {status:200,body:{status:'assigned'}};
 }
 const archiveAction=/^\/characters\/([a-f0-9-]{36})\/(archive|restore)$/.exec(path);
 if(archiveAction&&req.method==='POST'){
  const [,id,operation]=archiveAction;
  const cn=await pool.getConnection();
  try{
   await cn.beginTransaction();
   const [rows]=await cn.execute('SELECT player_account_id,collar_bound,sheet_json FROM characters WHERE id=? FOR UPDATE',[id]);
   if(!rows.length){await cn.rollback();return err(404,'character_not_found')}
   const row=rows[0];
   if(!commands.has(actor.account_role)&&row.player_account_id!==actor.id){await cn.rollback();return err(403,'forbidden')}
   const sheet=typeof row.sheet_json==='string'?JSON.parse(row.sheet_json):row.sheet_json;
   const archived=operation==='archive';
   if(Boolean(sheet.archived)===archived){await cn.rollback();return {status:200,body:{status:archived?'archived':'active'}}}
   sheet.archived=archived;
   await cn.execute('UPDATE characters SET sheet_json=? WHERE id=?',[JSON.stringify(sheet),id]);
   await cn.execute('INSERT INTO audit_log(actor_account_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?)',[actor.id,archived?'archive_character':'restore_character','character',id,JSON.stringify({archived})]);
   await cn.commit();
   return {status:200,body:{status:archived?'archived':'active'}};
  }catch(error){await cn.rollback().catch(()=>{});throw error}finally{cn.release()}
 }
 const match=/^\/characters\/([a-f0-9-]{36})$/.exec(path);
 if(match&&req.method==='PUT'){
  const id=match[1];
  const [rows]=await pool.execute('SELECT * FROM characters WHERE id=?',[id]);
  if(rows.length!==1)return err(404,'character_not_found');
  const row=rows[0];
  const full=commands.has(actor.account_role)||(actor.account_role==='handler'&&row.handler_account_id===actor.id)||(!row.collar_bound&&row.player_account_id===actor.id);
  if(!full)return err(403,'forbidden');
  const body=await payload(req);
  if(!body||typeof body!=='object'||Array.isArray(body))return err(400,'invalid_character');
  const old=typeof row.sheet_json==='string'?JSON.parse(row.sheet_json):row.sheet_json;
  // Never accept ownership, handler assignment, collar or bound-rank changes through normal sheet save.
  const blocked=new Set(['id','player_user_id','handler_user_id','collar_bound','rank','view_mode','gil','hp','max_hp','armor_class','class_id','class_name','subclass_id','blood_thirst','blood_thirst_at','vampire_status']);
  if(old.progression_version===1){
   for(const key of ['progression_version','class_features','ability_points','level','experience','class_id','class_name','proficiency_bonus','hit_dice','max_hp','gil','saving_throws','spell_points','max_spell_points'])blocked.add(key);
   // Levelled ability growth must be granted by server rules, not arbitrary sheet edits.
   for(const key of ['str','dex','con','int','wis','cha'])blocked.add(key);
  }
  if(body.skills!==undefined&&skillProficiencyCount(body.skills)>MAX_SKILL_PROFICIENCIES)return err(400,'max_three_skill_proficiencies');
  if(body.combat_token_portrait!==undefined&&!validCombatPortrait(body.combat_token_portrait))return err(400,'invalid_combat_token_portrait');
  const fields=Object.fromEntries(Object.entries(body).filter(([key])=>!blocked.has(key)));
  const next={...old,...fields};
  const name=limit(next.name,120);
  if(!name)return err(400,'invalid_character_name');
  next.name=name;
  await pool.execute('UPDATE characters SET character_name=?,sheet_json=? WHERE id=?',
   [name,JSON.stringify(next),id]);
  return {status:200,body:{status:'saved'}};
 }
 return err(404,'not_found');
}
