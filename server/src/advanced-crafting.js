import {randomInt} from 'node:crypto';
import {professionProgress} from './professions.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const key=v=>typeof v==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)&&v.length<=48;
const uuid=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/i.test(v);
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const kindValid=k=>['recipe','equipment'].includes(k);
const blueprintTable=k=>k==='recipe'?'fc_recipes':'fc_equipment_templates';
export function craftQuality(level,stationLevel,roll){
 const score=roll+Math.max(0,level-1)*2+Math.max(0,stationLevel-1)*4;
 return score>=120?'masterwork':score>=100?'exceptional':score>=80?'superior':score>=55?'fine':'normal';
}
export async function advancedGate(conn,kind,id,characterId){
 const [[rule]]=await conn.execute('SELECT discovery,station_id,station_level,quality_enabled FROM fc_advanced_blueprints WHERE kind=? AND blueprint_id=? FOR UPDATE',[kind,id]);
 if(!rule)return {allowed:true,rule:null,stationLevel:1};
 if(rule.discovery!=='public'){
  const [[known]]=await conn.execute('SELECT character_id FROM character_blueprint_knowledge WHERE character_id=? AND kind=? AND blueprint_id=?',[characterId,kind,id]);
  if(!known)return {allowed:false,error:'blueprint_not_learned'};
 }
 let stationLevel=1;
 if(rule.station_id){
  const [[station]]=await conn.execute('SELECT level,enabled FROM fc_crafting_stations WHERE id=? FOR UPDATE',[rule.station_id]);
  if(!station||!station.enabled||Number(station.level)<Number(rule.station_level))return {allowed:false,error:'crafting_station_required'};
  stationLevel=Number(station.level);
 }
 return {allowed:true,rule,stationLevel};
}
export async function recordCraftQuality(conn,gate,kind,id,characterId,quantity,level=1,itemId=null){
 if(!gate.rule?.quality_enabled)return null;
 const quality=craftQuality(level,gate.stationLevel,randomInt(1,101));
 await conn.execute('INSERT INTO fc_craft_quality_log(character_id,kind,blueprint_id,quantity,quality,equipment_item_id) VALUES(?,?,?,?,?,?)',[characterId,kind,id,quantity,quality,itemId]);
 return quality;
}
export async function advancedState(pool,accountId){
 const [[stations],[rules],[knowledge],[lessons],[history],[recipients]]=await Promise.all([
  pool.query('SELECT id,name,level,enabled FROM fc_crafting_stations ORDER BY name'),
  pool.query('SELECT kind,blueprint_id,discovery,station_id,station_level,quality_enabled FROM fc_advanced_blueprints'),
  pool.execute('SELECT k.* FROM character_blueprint_knowledge k JOIN characters c ON c.id=k.character_id WHERE c.player_account_id=?',[accountId]),
  pool.execute('SELECT l.*,m.character_name AS mentor_name,s.character_name AS student_name FROM fc_crafting_lessons l JOIN characters m ON m.id=l.mentor_id JOIN characters s ON s.id=l.student_id WHERE m.player_account_id=? OR s.player_account_id=? ORDER BY l.id DESC LIMIT 100',[accountId,accountId]),
  pool.execute('SELECT q.* FROM fc_craft_quality_log q JOIN characters c ON c.id=q.character_id WHERE c.player_account_id=? ORDER BY q.id DESC LIMIT 100',[accountId]),
  pool.query('SELECT id,character_name AS name FROM characters WHERE player_account_id IS NOT NULL ORDER BY character_name')
 ]);
 return {stations,rules,knowledge,lessons,history,recipients};
}
async function professionEligible(conn,characterId,kind,id,extra=0){
 const [[r]]=await conn.execute('SELECT profession_id,required_level FROM fc_profession_blueprints WHERE kind=? AND blueprint_id=?',[kind,id]);
 if(!r)return false;
 const [[p]]=await conn.execute('SELECT xp FROM character_professions WHERE character_id=? AND profession_id=?',[characterId,r.profession_id]);
 return !!p&&professionProgress(p.xp).level>=Math.min(20,Number(r.required_level)+extra);
}
export async function advancedAction(conn,user,command,action,b,checkCharacter){
 const owns=async id=>{if(!uuid(id))return false;const [[owned]]=await conn.execute('SELECT id FROM characters WHERE id=? AND player_account_id=?',[id,user.id]);return !!owned&&await checkCharacter(conn,user,id,{wilderness:true})};
 if(action==='station'){
  if(!command)return fail(403,'command_required');
  if(!key(b?.id)||typeof b.name!=='string'||!b.name.trim()||b.name.length>100||!integer(b.level,1,5)||typeof b.enabled!=='boolean')return fail(400,'invalid_station');
  await conn.execute('INSERT INTO fc_crafting_stations(id,name,level,enabled) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),level=VALUES(level),enabled=VALUES(enabled)',[b.id,b.name.trim(),b.level,b.enabled?1:0]);return ok({status:'saved'});
 }
 if(['rule','study','grant','offer'].includes(action)){
  if(!kindValid(b?.kind)||!key(b.blueprint_id))return fail(400,'invalid_blueprint');
  const [[blueprint]]=await conn.execute('SELECT id FROM '+blueprintTable(b.kind)+' WHERE id=?',[b.blueprint_id]);if(!blueprint)return fail(404,'blueprint_not_found');
 }
 if(action==='rule'){
  if(!command)return fail(403,'command_required');
  if(!['public','study','taught'].includes(b.discovery)||!integer(b.station_level,1,5)||typeof b.quality_enabled!=='boolean'||(b.station_id!==null&&!key(b.station_id)))return fail(400,'invalid_advanced_rule');
  if(b.station_id){const [[s]]=await conn.execute('SELECT id FROM fc_crafting_stations WHERE id=?',[b.station_id]);if(!s)return fail(404,'station_not_found')}
  if(b.discovery!=='public'){const [[p]]=await conn.execute('SELECT profession_id FROM fc_profession_blueprints WHERE kind=? AND blueprint_id=?',[b.kind,b.blueprint_id]);if(!p)return fail(409,'assign_profession_first')}
  await conn.execute('INSERT INTO fc_advanced_blueprints(kind,blueprint_id,discovery,station_id,station_level,quality_enabled) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE discovery=VALUES(discovery),station_id=VALUES(station_id),station_level=VALUES(station_level),quality_enabled=VALUES(quality_enabled)',[b.kind,b.blueprint_id,b.discovery,b.station_id,b.station_level,b.quality_enabled?1:0]);return ok({status:'saved'});
 }
 if(action==='study'||action==='grant'){
  if(action==='grant'&&!command)return fail(403,'command_required');
  if(!uuid(b.character_id))return fail(400,'invalid_character');
  if(action==='study'&&!await owns(b.character_id))return fail(403,'character_owner_required');
  const [[c]]=await conn.execute('SELECT id FROM characters WHERE id=? AND player_account_id IS NOT NULL',[b.character_id]);if(!c)return fail(404,'character_not_found');
  if(action==='study'){
   const [[r]]=await conn.execute('SELECT discovery FROM fc_advanced_blueprints WHERE kind=? AND blueprint_id=?',[b.kind,b.blueprint_id]);
   if(r?.discovery!=='study'||!await professionEligible(conn,b.character_id,b.kind,b.blueprint_id))return fail(403,'study_requirements_not_met');
  }
  await conn.execute('INSERT IGNORE INTO character_blueprint_knowledge(character_id,kind,blueprint_id) VALUES(?,?,?)',[b.character_id,b.kind,b.blueprint_id]);return ok({status:'learned'});
 }
 if(action==='offer'){
  if(!await owns(b.mentor_id)||!uuid(b.student_id)||b.student_id===b.mentor_id)return fail(403,'invalid_mentor_or_student');
  const [[s]]=await conn.execute('SELECT id FROM characters WHERE id=? AND player_account_id IS NOT NULL',[b.student_id]);if(!s)return fail(404,'student_not_found');
  const [[r]]=await conn.execute('SELECT discovery FROM fc_advanced_blueprints WHERE kind=? AND blueprint_id=?',[b.kind,b.blueprint_id]);
  const [[known]]=await conn.execute('SELECT character_id FROM character_blueprint_knowledge WHERE character_id=? AND kind=? AND blueprint_id=?',[b.mentor_id,b.kind,b.blueprint_id]);
  if(r?.discovery!=='taught'||!known||!await professionEligible(conn,b.mentor_id,b.kind,b.blueprint_id,2))return fail(403,'mentor_requirements_not_met');
  await conn.execute('INSERT IGNORE INTO fc_crafting_lessons(mentor_id,student_id,kind,blueprint_id) VALUES(?,?,?,?)',[b.mentor_id,b.student_id,b.kind,b.blueprint_id]);return ok({status:'offered'});
 }
 if(action==='respond'){
  if(!integer(b?.lesson_id,1,Number.MAX_SAFE_INTEGER)||!['accepted','declined'].includes(b.state))return fail(400,'invalid_lesson');
  const [[l]]=await conn.execute('SELECT * FROM fc_crafting_lessons WHERE id=? FOR UPDATE',[b.lesson_id]);
  if(!l||l.state!=='pending'||!await owns(l.student_id))return fail(403,'lesson_unavailable');
  if(b.state==='accepted'){
   if(!await professionEligible(conn,l.student_id,l.kind,l.blueprint_id))return fail(403,'student_profession_level_required');
   await conn.execute('INSERT IGNORE INTO character_blueprint_knowledge(character_id,kind,blueprint_id) VALUES(?,?,?)',[l.student_id,l.kind,l.blueprint_id]);
  }
  await conn.execute('UPDATE fc_crafting_lessons SET state=? WHERE id=?',[b.state,b.lesson_id]);return ok({status:b.state});
 }
 return fail(404,'unknown_advanced_action');
}
