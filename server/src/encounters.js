import {withdrawalQualities} from './workshop-production.js';
import {applyCharacterPortrait,validCombatPortrait} from './combat-token-portrait.js';
import {populateClassCombat} from './combat-class-abilities.js';
import {parseExpression} from './dice-expression.js';
import {movementDistance,movementRemaining,movementBlocked} from './movement-budget.js';
import {visibleCombatant} from './battle-map-access.js';
import {validateTacticalState,tacticalView,positionOf,containsOverlay,visiblePosition} from './tactical-state.js';
import {randomUUID,randomInt} from 'node:crypto';
import {resolveSession} from './auth.js';
import {readEventStory,sanitizeEventStory} from './event-story.js';
import {normalizedPosition,validateWaymarks} from './map-state.js';

export const err=(status,error)=>({status,body:{error}});
export const ok=(body,status=200)=>({status,body});
export const unpack=v=>typeof v==='string'?JSON.parse(v):v;
export const command=u=>['domina','high_command'].includes(u.account_role);
export const gm=(u,e)=>command(u)||(u.account_role==='handler'&&e.created_by===u.id);
export async function read(req,limit=24000){
 let n=0;const chunks=[];
 for await(const c of req){n+=c.length;if(n>limit)throw Object.assign(new Error('request_too_large'),{status:413});chunks.push(c)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(new Error('invalid_json'),{status:400})}
}
export const uuid=s=>/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(s||'');
export const text=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
export const int=(x,min,max)=>Number.isInteger(Number(x))&&Number(x)>=min&&Number(x)<=max?Number(x):null;
export async function getEvent(pool,id){const [rows]=await pool.execute('SELECT * FROM order_encounters WHERE id=?',[id]);return rows[0]||null}
export async function hasAccess(pool,u,event){
 if(!event)return false;
 if(gm(u,event))return true;
 if(event.archived_at)return false;
 if(event.published)return true;
 const [party]=await pool.execute('SELECT 1 FROM order_combatants b JOIN characters c ON c.id=b.character_id WHERE b.encounter_id=? AND c.player_account_id=? LIMIT 1',[event.id,u.id]);
 return party.length>0;
}
export async function canParticipate(pool,u,event){
 const [party]=await pool.execute('SELECT 1 FROM order_combatants b JOIN characters c ON c.id=b.character_id WHERE b.encounter_id=? AND c.player_account_id=? LIMIT 1',[event.id,u.id]);
 return party.length>0;
}
export function movementEligibility(e,prefs,paused){
 if(e.archived_at||e.status!=='active'||!tacticalView(e.tactical_state,true).playerMove)return false;
 return !paused&&Boolean(prefs?.adult_declaration)&&(unpack(e.themes)||[]).every(t=>unpack(prefs.content_preferences)?.[t]===true);
}
async function shape(pool,u,e){
 const [combatants]=await pool.execute('SELECT b.*,c.sheet_json FROM order_combatants b LEFT JOIN characters c ON c.id=b.character_id WHERE b.encounter_id=? ORDER BY b.initiative DESC,b.created_at ASC',[e.id]);
 const [approved]=await pool.execute('SELECT COUNT(*) AS n FROM order_event_signups WHERE encounter_id=? AND status="approved"',[e.id]);
 const [pending]=gm(u,e)?await pool.execute('SELECT COUNT(*) AS n FROM order_event_signups WHERE encounter_id=? AND status="requested"',[e.id]):[[{n:0}]];
 const director=gm(u,e);
 const owned=new Set((await pool.execute('SELECT b.id FROM order_combatants b JOIN characters c ON c.id=b.character_id WHERE b.encounter_id=? AND c.player_account_id=?',[e.id,u.id]))[0].map(r=>r.id));
 const [prefs]=!director&&owned.size?await pool.execute('SELECT adult_declaration,content_preferences FROM order_profile_preferences WHERE user_id=?',[u.id]):[[]];
 const [pauses]=!director&&owned.size?await pool.execute('SELECT paused FROM order_encounter_pauses WHERE encounter_id=? AND user_id=?',[e.id,u.id]):[[]];
 const eligible=movementEligibility(e,prefs[0],Boolean(pauses[0]?.paused));
 const state=tacticalView(e.tactical_state,true),cols=e.map_columns||16,rows=e.map_rows||10;
 await populateClassCombat(pool,state,combatants.filter(c=>director||owned.has(c.id)));
 state.tokens={...state.tokens};
 for(const c of combatants){if(c.character_id){const meta=state.tokens[c.id]||{portrait:'',size:1,facing:0};state.tokens[c.id]=applyCharacterPortrait(meta,c.sheet_json)}}
 const conditionIds=[...new Set(combatants.filter(c=>owned.has(c.id)).map(c=>c.character_id).filter(Boolean))];
 const [persistent]=conditionIds.length?await pool.execute('SELECT id,character_id,name,description FROM hydra_character_conditions WHERE resolved_at IS NULL AND character_id IN ('+conditionIds.map(()=>'?').join(',')+')',conditionIds):[[]];
 const observers=combatants.filter(c=>owned.has(c.id)).map(c=>{const p=positionOf(c,cols,rows);return p&&{...p,vision:state.tokens?.[c.id]?.vision??6}}).filter(Boolean);
 const active=combatants[Number(e.turn_index)%Math.max(1,combatants.length)];
 const visible=combatants.filter(c=>director||owned.has(c.id)||(!state.tokens?.[c.id]?.hidden&&(!state.lighting&&!state.overlays.some(r=>r.kind==='fog')||visiblePosition(positionOf(c,cols,rows),observers,state,cols,rows))));
 const activeId=visible.some(c=>c.id===active?.id)?active?.id:null;
 const obscured=[];
 if(!director&&(state.lighting||state.overlays.some(r=>r.kind==='fog')))for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!visiblePosition({x:(x+.5)/cols,y:(y+.5)/rows},observers,state,cols,rows))obscured.push(y*cols+x);
 return {id:e.id,name:e.name,notes:gm(u,e)?e.notes:'',themes:unpack(e.themes),created_by:e.created_by,
  status:e.status,archived_at:e.archived_at||null,turn_index:e.turn_index,round_number:e.round_number,active_combatant_id:activeId,
  tactical_state:tacticalView(state,gm(u,e)),obscured_cells:obscured,map_columns:e.map_columns,map_rows:e.map_rows,map_style:e.map_style,map_image_url:typeof e.map_image_url==='string'&&e.map_image_url.startsWith('https://')?e.map_image_url:null,waymarks:unpack(e.waymarks)||{},
  starts_at:e.starts_at,location:e.location,description:e.description,capacity:e.capacity,published:Boolean(e.published),
  event_story:e.event_story?readEventStory(e.event_story):null,
  signup_count:Number(approved[0].n),pending_count:Number(pending[0].n),combatants:visible.map(c=>visibleCombatant({...c,sheet_json:undefined,conditions:unpack(c.conditions)},{...e,tactical_state:state},director,owned.has(c.id),eligible&&!u.preview&&c.id===active?.id)).filter(Boolean).map(c=>owned.has(c.id)?{...c,persistent_conditions:persistent.filter(p=>p.character_id===c.character_id).map(({id,name,description})=>({id,name,description}))}:c)};
}
function npcProfile(raw){
 const id='00000000-0000-0000-0000-000000000000';
 const m=raw??{};
 if(!m||typeof m!=='object'||Array.isArray(m)||!validCombatPortrait(m.portrait??''))return null;
 const profile={portrait:m.portrait??'',size:Number(m.size??1),facing:0,mp:Number(m.maxMp??0),maxMp:Number(m.maxMp??0),moveLimit:Number(m.moveLimit??30),abilities:(m.abilities??[])};
 if(!Array.isArray(profile.abilities))return null;
 profile.abilities=profile.abilities.map(a=>({...a,readyRound:0,castReady:0,reactionRound:0,classKey:undefined}));
 return validateTacticalState({snap:false,unit:'yalms',scale:5,overlays:[],tokens:{[id]:profile}})?.tokens[id]??null;
}
export async function encounterRoute(pool,req,path){
 if(!pool)return err(503,'database_unavailable');
 const session=await resolveSession(pool,req);
 const preview=new URL(req.url||path,'http://localhost').searchParams.get('preview')==='member';
 if(preview&&req.method!=='GET')return err(403,'preview_read_only');
 const u=preview&&session?{...session,account_role:'member',preview:true}:session;
 if(!u)return err(401,'not_authenticated');
 if(path==='/encounters/macros'){
  if(u.preview)return err(403,'preview_read_only');
  const [rows]=await pool.execute('SELECT macros_json FROM hydra_dice_macros WHERE account_id=?',[u.id]);
  if(req.method==='GET')return ok({exists:!!rows.length,macros:rows.length?unpack(rows[0].macros_json):[]});
  if(req.method!=='POST')return err(405,'method_not_allowed');
  const b=await read(req);
  if(!Array.isArray(b?.macros)||b.macros.length>30)return err(400,'invalid_macros');
  let macros;try{macros=b.macros.map(m=>{const name=text(m?.name,40);if(!name)throw Error();return {name,formula:parseExpression(m.formula).normalized}})}catch{return err(400,'invalid_macros')}
  await pool.execute('INSERT INTO hydra_dice_macros(account_id,macros_json) VALUES(?,?) ON DUPLICATE KEY UPDATE macros_json=VALUES(macros_json)',[u.id,JSON.stringify(macros)]);
  return ok({macros});
 }
 if(path==='/encounters'&&req.method==='GET'){
  const [all]=await pool.query('SELECT * FROM order_encounters ORDER BY created_at DESC LIMIT 100');
  const visible=[];
  for(const e of all)if(await hasAccess(pool,u,e))visible.push(await shape(pool,u,e));
  return ok(visible);
 }
 if(path==='/encounters'&&req.method==='POST'){
  if(!['domina','high_command','handler'].includes(u.account_role))return err(403,'director_required');
  const b=await read(req);
  const name=text(b?.name,140);
  if(name.length<2||!Array.isArray(b.themes)||b.themes.length>30)return err(400,'invalid_encounter');
  const id=randomUUID();
  await pool.execute('INSERT INTO order_encounters(id,name,notes,themes,created_by,description) VALUES(?,?,?,?,?,?)',
   [id,name,text(b.notes,5000),JSON.stringify(b.themes.filter(x=>typeof x==='string').slice(0,30)),u.id,text(b.notes,2400)]);
  return ok(id,201);
 }
 const route=/^\/encounters\/([a-f0-9-]{36})(?:\/(turn|map|image|waymarks|tactical|plan|state|check|pause|initiative|archive|restore|maps|journal|handouts|reorder|initiative-roll|status-effect|consumables))?$/.exec(path);
 if(route){
  const [,id,action]=route,e=await getEvent(pool,id);
  if(!e||!await hasAccess(pool,u,e))return err(404,'encounter_not_found');
  const director=gm(u,e);
  if(!action&&req.method==='GET')return ok(await shape(pool,u,e));
  if(action==='consumables'){
   if(u.preview)return err(403,'preview_read_only');
   if(req.method==='GET'){
    const [items]=await pool.execute('SELECT b.id AS combatant_id,r.material_id AS id,m.name,m.category,m.description,r.quantity FROM order_combatants b JOIN characters c ON c.id=b.character_id JOIN character_reserved_materials r ON r.character_id=c.id JOIN fc_materials m ON m.id=r.material_id WHERE b.encounter_id=? AND c.player_account_id=? AND r.material_id=? AND r.quantity>0',[id,u.id,'combat-ether']);
    return ok(items);
   }
   if(req.method!=='POST')return err(405,'method_not_allowed');
   const b=await read(req);
   if(!uuid(b?.combatant_id)||b.material_id!=='combat-ether')return err(400,'invalid_consumable');
   const cn=await pool.getConnection();
   try{
    await cn.beginTransaction();
    const [[event]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[id]);
    if(!event||event.archived_at||event.status!=='active'){await cn.rollback();return err(409,'encounter_not_active')}
    const [roster]=await cn.execute('SELECT b.*,c.player_account_id,c.sheet_json FROM order_combatants b LEFT JOIN characters c ON c.id=b.character_id WHERE b.encounter_id=? ORDER BY b.initiative DESC,b.created_at ASC',[id]);
    const actor=roster[Number(event.turn_index)%Math.max(1,roster.length)];
    if(!actor||actor.id!==b.combatant_id||actor.player_account_id!==u.id||Number(actor.hp)<=0){await cn.rollback();return err(403,'not_your_turn')}
    if(!director){
     const [prefs]=await cn.execute('SELECT adult_declaration,content_preferences FROM order_profile_preferences WHERE user_id=?',[u.id]);
     const [paused]=await cn.execute('SELECT 1 FROM order_encounter_pauses WHERE encounter_id=? AND paused=1 LIMIT 1',[id]);
     if(!prefs[0]?.adult_declaration||paused.length||(unpack(event.themes)||[]).some(t=>unpack(prefs[0].content_preferences)?.[t]!==true)){await cn.rollback();return err(403,'participant_required')}
    }
    const state=tacticalView(event.tactical_state,true);await populateClassCombat(cn,state,[actor]);
    const meta=state.tokens?.[actor.id],round=Number(event.round_number),turn=Number(event.turn_index);
    if(!meta||Number(meta.mp)>=Number(meta.maxMp)){await cn.rollback();return err(409,'mp_already_full')}
    const used=meta.actionRound===round&&meta.actionTurn===turn?meta.actionsUsed||0:0;
    if(state.actionEconomy&&used>=1){await cn.rollback();return err(409,'action_already_used')}
    const [[stock]]=await cn.execute('SELECT quantity FROM character_reserved_materials WHERE character_id=? AND material_id=? FOR UPDATE',[actor.character_id,b.material_id]);
    if(!stock||Number(stock.quantity)<1){await cn.rollback();return err(409,'reserved_stock_insufficient')}
    const [qualities]=await cn.execute('SELECT quality,quantity FROM character_reserved_quality_stock WHERE character_id=? AND material_id=? FOR UPDATE',[actor.character_id,b.material_id]);
    const consumed=withdrawalQualities(stock.quantity,qualities,1);
    for(const [quality,quantity] of Object.entries(consumed))if(quality!=='normal')await cn.execute('UPDATE character_reserved_quality_stock SET quantity=quantity-? WHERE character_id=? AND material_id=? AND quality=?',[quantity,actor.character_id,b.material_id,quality]);
    const remaining=Number(stock.quantity)-1,restored=Math.min(5,Number(meta.maxMp)-Number(meta.mp));
    await cn.execute('UPDATE character_reserved_materials SET quantity=? WHERE character_id=? AND material_id=?',[remaining,actor.character_id,b.material_id]);
    await cn.execute('INSERT INTO character_reserved_material_ledger(character_id,material_id,action,quantity,balance_after) VALUES(?,?,"consume",1,?)',[actor.character_id,b.material_id,remaining]);
    state.tokens[actor.id]={...meta,mp:Number(meta.mp)+restored,...(state.actionEconomy?{actionRound:round,actionTurn:turn,actionsUsed:used+1}:{})};
    await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),id]);
    await cn.commit();return ok({restored,remaining,mp:Number(meta.mp)+restored});
   }catch(error){await cn.rollback();throw error}finally{cn.release()}
  }
  if(action==='check'&&req.method==='GET'){
   const [paused]=await pool.execute('SELECT paused FROM order_encounter_pauses WHERE encounter_id=? AND user_id=?',[id,u.id]);
   const [prefs]=await pool.execute('SELECT adult_declaration,content_preferences FROM order_profile_preferences WHERE user_id=?',[u.id]);
   const adult=Boolean(prefs[0]?.adult_declaration),content=prefs[0]?unpack(prefs[0].content_preferences):{};
   const missing=(unpack(e.themes)||[]).filter(theme=>content?.[theme]!==true);
   return ok({adult_declaration:adult,paused:!!paused[0]?.paused,missing_themes:missing,can_direct:director,eligible:await canParticipate(pool,u,e),is_director:e.created_by===u.id});
  }
  if(action==='pause'&&req.method==='POST'){
   if(!await canParticipate(pool,u,e))return err(403,'participant_required');
   const b=await read(req);
   if(typeof b?.paused!=='boolean')return err(400,'invalid_pause');
   await pool.execute('INSERT INTO order_encounter_pauses(encounter_id,user_id,paused) VALUES(?,?,?) ON DUPLICATE KEY UPDATE paused=VALUES(paused)',[id,u.id,b.paused?1:0]);
   return ok({status:'saved'});
  }
  if(action==='maps'&&req.method==='GET'){
   if(!director)return err(403,'director_required');
   const [pages]=await pool.execute('SELECT id,name FROM hydra_battle_maps WHERE encounter_id=? ORDER BY created_at',[id]);
   const [templates]=await pool.execute('SELECT id,name FROM hydra_map_templates WHERE created_by=? ORDER BY name',[u.id]);
   return ok({pages,templates});
  }
  if(action==='journal'){
   if(u.preview)return err(403,'preview_read_only');
   const b=req.method==='POST'?await read(req):null;
   const characterId=b?.characterId||new URL(req.url,'http://localhost').searchParams.get('characterId');
   if(!uuid(characterId))return err(400,'invalid_character');
   const [owned]=await pool.execute('SELECT c.id FROM characters c JOIN order_combatants b ON b.character_id=c.id WHERE c.id=? AND c.player_account_id=? AND b.encounter_id=?',[characterId,u.id,id]);
   if(!owned.length)return err(403,'character_owner_required');
   if(req.method==='GET'){const [rows]=await pool.execute('SELECT notes FROM hydra_character_journals WHERE account_id=? AND character_id=?',[u.id,characterId]);return ok({notes:rows[0]?.notes||''})}
   if(req.method!=='POST'||typeof b?.notes!=='string'||b.notes.length>10000)return err(400,'invalid_journal');
   await pool.execute('INSERT INTO hydra_character_journals(account_id,character_id,notes) VALUES(?,?,?) ON DUPLICATE KEY UPDATE notes=VALUES(notes)',[u.id,characterId,b.notes]);return ok({saved:true});
  }
  if(action==='handouts'){
   if(req.method==='GET'){const [rows]=await pool.execute('SELECT id,title,body,revealed FROM hydra_encounter_handouts WHERE encounter_id=?'+(director?'':' AND revealed=1')+' ORDER BY created_at',[id]);return ok(rows)}
   if(!director||e.archived_at)return err(403,'director_required');
   if(req.method!=='POST')return err(405,'method_not_allowed');
   const b=await read(req);
   if(b.task==='create'){const title=text(b.title,120),body=text(b.body,10000);if(!title||!body)return err(400,'invalid_handout');await pool.execute('INSERT INTO hydra_encounter_handouts(id,encounter_id,title,body,revealed) VALUES(?,?,?,?,?)',[randomUUID(),id,title,body,b.revealed===true?1:0]);return ok({saved:true})}
   if(!uuid(b.id))return err(400,'invalid_handout');
   if(b.task==='reveal')await pool.execute('UPDATE hydra_encounter_handouts SET revealed=? WHERE id=? AND encounter_id=?',[b.revealed===true?1:0,b.id,id]);
   else if(b.task==='delete')await pool.execute('DELETE FROM hydra_encounter_handouts WHERE id=? AND encounter_id=?',[b.id,id]);
   else return err(400,'invalid_handout_action');
   return ok({saved:true});
  }
  if(action==='initiative-roll'&&req.method==='POST'){
   if(!director)return err(403,'director_required');
   if(e.archived_at||e.status!=='draft')return err(409,'initiative_already_started');
   const b=await read(req);
   if(!uuid(b?.combatantId))return err(400,'invalid_combatant');
   const cn=await pool.getConnection();
   try{
    await cn.beginTransaction();
    const [[event]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[id]);
    if(!event||event.archived_at||event.status!=='draft'){await cn.rollback();return err(409,'initiative_already_started')}
    const [rows]=await cn.execute('SELECT b.id,b.kind,c.player_account_id,m.initiative_bonus FROM order_combatants b LEFT JOIN characters c ON c.id=b.character_id LEFT JOIN order_monster_templates m ON m.id=b.monster_template_id WHERE b.encounter_id=? AND b.id=?',[id,b.combatantId]);
    const actor=rows[0];
    if(!actor){await cn.rollback();return err(404,'combatant_not_found')}
    const state=tacticalView(event.tactical_state,true),meta=state.tokens?.[actor.id]||{};
    const bonus=Number(meta.initiativeBonus??actor.initiative_bonus??0),die=randomInt(1,21),total=Math.max(-100,Math.min(100,die+bonus));
    await cn.execute('UPDATE order_combatants SET initiative=? WHERE id=? AND encounter_id=?',[total,actor.id,id]);

    await cn.commit();return ok({total,rolls:[die],formula:'1d20'+(bonus>=0?'+':'')+bonus,kind:'initiative'});
   }catch(error){await cn.rollback();throw error}finally{cn.release()}
  }
  if(!director&&!(action==='turn'&&req.method==='POST'))return err(403,'director_required');
  if(!action&&req.method==='DELETE'){
   if(!e.archived_at)return err(409,'archive_before_delete');
   const [result]=await pool.execute('DELETE FROM order_encounters WHERE id=? AND archived_at IS NOT NULL',[id]);
   return result.affectedRows?ok({status:'deleted'}):err(409,'scene_changed_retry');
  }
  if(req.method!=='POST')return err(405,'method_not_allowed');
  if(action==='archive'){
   if(e.archived_at)return err(409,'already_archived');
   if(['active','paused'].includes(e.status))return err(409,'finish_encounter_before_archive');
   const [result]=await pool.execute('UPDATE order_encounters SET archived_at=UTC_TIMESTAMP() WHERE id=? AND archived_at IS NULL AND status NOT IN ("active","paused")',[id]);
   return result.affectedRows?ok({status:'archived'}):err(409,'scene_changed_retry');
  }
  if(action==='restore'){
   if(!e.archived_at)return err(409,'scene_not_archived');
   await pool.execute('UPDATE order_encounters SET archived_at=NULL WHERE id=? AND archived_at IS NOT NULL',[id]);
   return ok({status:'restored'});
  }
  if(e.archived_at)return err(409,'encounter_archived');
  const b=await read(req);
  if(action==='plan'){
   const name=text(b?.name,140),description=text(b?.description,2400),location=text(b?.location,160);
   const capacity=int(b?.capacity,1,60);
   const eventStory=sanitizeEventStory(b?.event_story??readEventStory(e.event_story));
   if(!eventStory)return err(400,'invalid_event_story');
   if(name.length<2||capacity===null||!Array.isArray(b?.themes)||b.themes.length>30)return err(400,'invalid_event_details');
   const when=b.starts_at?new Date(b.starts_at):null;
   if(when&&!Number.isFinite(when.getTime()))return err(400,'invalid_event_date');
   await pool.execute('UPDATE order_encounters SET name=?,description=?,location=?,starts_at=?,capacity=?,published=?,themes=?,event_story=? WHERE id=?',
    [name,description,location,when?when.toISOString().slice(0,19).replace('T',' '):null,capacity,b.published?1:0,JSON.stringify(b.themes),JSON.stringify(eventStory),id]);
   return ok({status:'saved'});
  }
  if(action==='state'){
   if(!['draft','active','paused','completed'].includes(b?.state))return err(400,'invalid_state');
   if(e.status==='completed'||b.state==='completed')return err(409,'use_finish_action_to_complete_event');
   const allowed={draft:[],active:['paused'],paused:['active']};
   if(!allowed[e.status]?.includes(b.state))return err(409,'invalid_event_state_transition');
   await pool.execute('UPDATE order_encounters SET status=? WHERE id=?',[b.state,id]);
   return ok({status:'saved'});
  }
  if(action==='turn'){
   if(!director){
    if(b?.action!=='next'||e.status!=='active'||e.archived_at)return err(403,'director_required');
    const [turns]=await pool.execute('SELECT b.id,c.player_account_id FROM order_combatants b LEFT JOIN characters c ON c.id=b.character_id WHERE b.encounter_id=? ORDER BY b.initiative DESC,b.created_at ASC',[id]);
    if(!turns.length||turns[Number(e.turn_index)%turns.length]?.player_account_id!==u.id)return err(403,'not_your_turn');
    const [prefs]=await pool.execute('SELECT adult_declaration,content_preferences FROM order_profile_preferences WHERE user_id=?',[u.id]);
    const [pauses]=await pool.execute('SELECT 1 FROM order_encounter_pauses WHERE encounter_id=? AND paused=1 LIMIT 1',[id]);
    if(!prefs[0]?.adult_declaration||pauses.length||(unpack(e.themes)||[]).some(t=>unpack(prefs[0].content_preferences)?.[t]!==true))return err(403,'participant_required');
    if(b.expectedTurn!==Number(e.turn_index)||b.expectedRound!==Number(e.round_number))return err(409,'turn_changed');
   }
   if(!['next','previous','reset','start','finish'].includes(b?.action))return err(400,'invalid_turn_action');
   if(b.action==='finish'){
    if(!['active','paused'].includes(e.status))return err(409,'start_event_before_finishing');
    await pool.execute('UPDATE order_encounters SET status="completed" WHERE id=? AND status IN ("active","paused")',[id]);
    return ok({status:'completed'});
   }
   if(e.status==='completed')return err(409,'event_already_completed');
   if(b.action==='start'){
    if(e.status!=='draft')return err(409,'already_started');
    const [existing]=await pool.execute('SELECT id FROM order_combatants WHERE encounter_id=? LIMIT 1',[id]);
    if(!existing.length)return err(409,'no_combatants');
    await pool.execute('UPDATE order_encounters SET status="active",turn_index=0,round_number=1 WHERE id=?',[id]);
    return ok({status:'active'});
   }
   const [combatants]=await pool.execute('SELECT id,hp FROM order_combatants WHERE encounter_id=? ORDER BY initiative DESC,created_at ASC',[id]);
   const n=combatants.length;
   if(!n)return err(409,'no_combatants');
   const current=Number(e.turn_index);
   let next=b.action==='reset'?0:b.action==='previous'?(current+n-1)%n:(current+1)%n;
   if(b.action==='next'&&combatants.some(c=>Number(c.hp)>0)){for(let i=0;i<n&&Number(combatants[next].hp)<=0;i++)next=(next+1)%n;}
   const round=b.action==='reset'?1:b.action==='next'&&next<=current?Number(e.round_number)+1:Math.max(1,Number(e.round_number)-(b.action==='previous'&&current===0?1:0));
   const cn=await pool.getConnection();
   try{
    await cn.beginTransaction();
    const [[locked]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[id]);
    if(!locked||locked.status!=='active'||Number(locked.turn_index)!==current||Number(locked.round_number)!==Number(e.round_number)){await cn.rollback();return err(409,'turn_changed')}
    if(b.action==='next'&&round>Number(e.round_number)){
     const state=tacticalView(locked.tactical_state,true);
     for(const m of Object.values(state.tokens||{}))if(m.effects)m.effects=m.effects.filter(effect=>effect.until>round);
     const due=state.overlays.filter(r=>r.resolveRound!=null&&r.resolveRound<=round);
     if(due.length){
      const [targets]=await cn.execute('SELECT * FROM order_combatants WHERE encounter_id=? FOR UPDATE',[id]);
      for(const target of targets){
       const p=positionOf(target,locked.map_columns||16,locked.map_rows||10);
       const hits=due.filter(r=>r.casterId!==target.id&&Number(target.hp)>0&&(!r.casterId||targets.some(c=>c.id===r.casterId&&Number(c.hp)>0))&&containsOverlay(r,p,locked.map_columns||16,locked.map_rows||10)&&(!r.areaAbility||!movementBlocked({x:r.x,y:r.y},p,state.overlays)));
       const damage=hits.reduce((sum,r)=>sum+(r.damage||0),0);
       for(const hit of hits){if(!hit.areaEffect)continue;const effect=hit.areaEffect,meta=state.tokens?.[target.id]||{portrait:'',size:1,facing:0};meta.effects=[...(meta.effects||[]).filter(e=>e.name!==effect.name),{name:effect.name,description:effect.description,until:round+effect.rounds}].slice(-20);state.tokens={...state.tokens,[target.id]:meta};}
       if(damage)await cn.execute('UPDATE order_combatants SET hp=GREATEST(0,hp-?) WHERE id=?',[damage,target.id]);
      }
      state.overlays=state.overlays.filter(r=>r.resolveRound==null||r.resolveRound>round);
     }
     await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),id]);
    }
    const [fresh]=await cn.execute('SELECT tactical_state FROM order_encounters WHERE id=?',[id]);
    const budgetState=tacticalView(fresh[0].tactical_state,true);
    if(budgetState.tokens?.[combatants[next]?.id]){const meta=budgetState.tokens[combatants[next].id];meta.moveSpent=0;meta.moveRound=round;meta.moveTurn=next;meta.actionsUsed=0;meta.actionRound=round;meta.actionTurn=next;await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(budgetState),id])}
    await cn.execute('UPDATE order_encounters SET turn_index=?,round_number=? WHERE id=?',[next,round,id]);await cn.commit();
   }catch(error){await cn.rollback();throw error}finally{cn.release()}
   return ok({turn_index:next,round_number:round});
  }
  if(action==='maps'){
   const name=text(b?.name,100);
   if(['save','template','save_wave'].includes(b?.task)){
    if(!name)return err(400,'map_name_required');
    const layout={columns:e.map_columns,rows:e.map_rows,style:e.map_style,image:e.map_image_url,waymarks:unpack(e.waymarks)||{},tactical:tacticalView(e.tactical_state,true)};
    if(b.task==='save_wave'){const [actors]=await pool.execute('SELECT id,kind,hp FROM order_combatants WHERE encounter_id=?',[id]);const [positions]=await pool.execute('SELECT id,pos_x,pos_y,tile_x,tile_y FROM order_combatants WHERE encounter_id=?',[id]);layout.placements=actors.filter(a=>a.kind!=='player'&&Number(a.hp)>0).map(a=>({id:a.id,point:positionOf(positions.find(p=>p.id===a.id),layout.columns,layout.rows)})).filter(a=>a.point);}
    // Reusable terrain must not carry encounter-specific token metadata or effects.
    delete layout.tactical.tokens;layout.tactical.overlays=layout.tactical.overlays.filter(r=>r.resolveRound==null);
    const pageId=randomUUID();
    if(b.task==='save'||b.task==='save_wave')await pool.execute('INSERT INTO hydra_battle_maps(id,encounter_id,name,layout_json) VALUES(?,?,?,?)',[pageId,id,name,JSON.stringify(layout)]);
    else await pool.execute('INSERT INTO hydra_map_templates(id,name,layout_json,created_by) VALUES(?,?,?,?)',[pageId,name,JSON.stringify(layout),u.id]);
    return ok({id:pageId});
   }
   if(!uuid(b?.mapId)||!['load','load_template','delete'].includes(b?.task))return err(400,'invalid_map_action');
   if(b.task==='delete'){await pool.execute('DELETE FROM hydra_battle_maps WHERE id=? AND encounter_id=?',[b.mapId,id]);return ok({status:'deleted'})}
   const [saved]=b.task==='load_template'?await pool.execute('SELECT layout_json FROM hydra_map_templates WHERE id=? AND created_by=?',[b.mapId,u.id]):await pool.execute('SELECT layout_json FROM hydra_battle_maps WHERE id=? AND encounter_id=?',[b.mapId,id]);
   if(!saved.length)return err(404,'map_not_found');
   const layout=unpack(saved[0].layout_json),tactical=validateTacticalState({...layout.tactical,tokens:tacticalView(e.tactical_state,true).tokens||{}});
   const marks=validateWaymarks(layout.waymarks);
   if(!tactical||marks===null||!int(layout.columns,8,30)||!int(layout.rows,6,20)||!['dungeon','forest','parchment'].includes(layout.style))return err(400,'invalid_map');
   if(layout.image&&(typeof layout.image!=='string'||layout.image.length>1200||!layout.image.startsWith('https://')))return err(400,'invalid_map_image');
   const cn=await pool.getConnection();
   try{await cn.beginTransaction();await cn.execute('UPDATE order_encounters SET map_columns=?,map_rows=?,map_style=?,map_image_url=?,waymarks=?,tactical_state=? WHERE id=?',[layout.columns,layout.rows,layout.style,layout.image||null,JSON.stringify(marks),JSON.stringify(tactical),id]);await cn.execute('UPDATE order_combatants SET pos_x=NULL,pos_y=NULL,tile_x=NULL,tile_y=NULL WHERE encounter_id=?',[id]);for(const a of layout.placements||[]){const p=normalizedPosition(a.point?.x,a.point?.y);if(uuid(a.id)&&p&&p.x!=null)await cn.execute('UPDATE order_combatants SET pos_x=?,pos_y=? WHERE id=? AND encounter_id=? AND kind<>"player" AND hp>0',[p.x,p.y,a.id,id])}await cn.commit()}catch(error){await cn.rollback();throw error}finally{cn.release()}
   return ok({status:'loaded'});
  }
  if(action==='map'){
   const columns=int(b?.columns,8,30),rows=int(b?.rows,6,20);
   if(columns===null||rows===null||!['dungeon','forest','parchment'].includes(b?.style))return err(400,'invalid_map');
   await pool.execute('UPDATE order_encounters SET map_columns=?,map_rows=?,map_style=? WHERE id=?',[columns,rows,b.style,id]);
   return ok({status:'saved'});
  }
  if(action==='status-effect'){
   if(!uuid(b?.combatant_id)||!['apply','remove'].includes(b?.operation)||typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>50)return err(400,'invalid_status_effect');
   const name=b.name.trim(),duration=int(b.rounds,1,100),description=b.description??'';
   if(typeof description!=='string'||description.length>1000||typeof (b.persistent??false)!=='boolean')return err(400,'invalid_status_description');
   if(b.persistent&&(!description.trim()||b.confirmPersistent!==true))return err(403,'persistent_condition_requires_gm_approval');
   if(b.operation==='apply'&&duration===null)return err(400,'invalid_status_duration');
   const cn=await pool.getConnection();
   try{await cn.beginTransaction();const [[locked]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[id]);
    if(!locked||locked.archived_at||!['draft','active','paused'].includes(locked.status)){await cn.rollback();return err(409,'encounter_not_editable')}
    const [[target]]=await cn.execute('SELECT id,character_id FROM order_combatants WHERE id=? AND encounter_id=?',[b.combatant_id,id]);
    if(!target){await cn.rollback();return err(404,'combatant_not_found')}
    const state=tacticalView(locked.tactical_state,true),meta=state.tokens?.[target.id]||{portrait:'',size:1,facing:0};
    const effects=(meta.effects||[]).filter(x=>x.name!==name&&x.until>Number(locked.round_number));
    if(b.operation==='apply'){if(effects.length>=20){await cn.rollback();return err(409,'too_many_status_effects')}effects.push({name,description:description.trim(),until:Number(locked.round_number)+duration});if(b.persistent){if(!target.character_id){await cn.rollback();return err(400,'linked_character_required')}await cn.execute('INSERT INTO hydra_character_conditions(id,character_id,encounter_id,source_roll_id,name,description) VALUES(?,?,?,NULL,?,?)',[randomUUID(),target.character_id,id,name,description.trim()])}}
    state.tokens={...state.tokens,[target.id]:{...meta,effects}};
    await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),id]);await cn.commit();return ok({effects});
   }catch(error){await cn.rollback();throw error}finally{cn.release()}
  }
  if(action==='tactical'){
   const state=validateTacticalState(b);
   if(!state)return err(400,'invalid_tactical_state');
   if(state.overlays.some(o=>o.casterId)){const [actors]=await pool.execute('SELECT id FROM order_combatants WHERE encounter_id=?',[id]);if(state.overlays.some(o=>o.casterId&&!actors.some(a=>a.id===o.casterId)))return err(400,'invalid_overlay_caster');}
   await pool.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),id]);
   return ok({status:'saved'});
  }
  if(action==='waymarks'){
   const waymarks=validateWaymarks(b?.waymarks);
   if(waymarks===null)return err(400,'invalid_waymarks');
   await pool.execute('UPDATE order_encounters SET waymarks=? WHERE id=?',[JSON.stringify(waymarks),id]);
   return ok({waymarks});
  }
  if(action==='image'){
   const image=b?.image_url||'';
   if(typeof image!=='string'||image.length>1200)return err(400,'invalid_map_image');
   if(image&&!/^https:\/\/[^\s"'<>]+$/.test(image))return err(400,'https_image_required');
   await pool.execute('UPDATE order_encounters SET map_image_url=? WHERE id=?',[image||null,id]);
   return ok({status:'saved'});
  }
  if(action==='reorder'){
   if(!Array.isArray(b?.order)||b.order.length>200||new Set(b.order).size!==b.order.length)return err(400,'invalid_order');
   const cn=await pool.getConnection();
   try{await cn.beginTransaction();const [[locked]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[id]);
    const [rows]=await cn.execute('SELECT id FROM order_combatants WHERE encounter_id=? ORDER BY initiative DESC,created_at ASC',[id]);
    if(!locked||locked.archived_at||!['draft','active','paused'].includes(locked.status)||rows.length!==b.order.length||b.order.some(x=>!rows.some(r=>r.id===x))){await cn.rollback();return err(409,'roster_changed')}
    const active=rows[Number(locked.turn_index)%Math.max(1,rows.length)]?.id;
    for(let i=0;i<b.order.length;i++)await cn.execute('UPDATE order_combatants SET initiative=? WHERE id=? AND encounter_id=?',[100-i,b.order[i],id]);
    const next=Math.max(0,b.order.indexOf(active)),state=tacticalView(locked.tactical_state,true);
    if(state.tokens?.[active]){const meta=state.tokens[active];if(meta.moveRound===Number(locked.round_number)&&meta.moveTurn===Number(locked.turn_index))meta.moveTurn=next;if(meta.actionRound===Number(locked.round_number)&&meta.actionTurn===Number(locked.turn_index))meta.actionTurn=next}
    await cn.execute('UPDATE order_encounters SET turn_index=?,tactical_state=? WHERE id=?',[next,JSON.stringify(state),id]);await cn.commit();return ok({saved:true})
   }catch(error){await cn.rollback();throw error}finally{cn.release()}
  }
  if(action==='initiative'){
   const cn=await pool.getConnection();
   try{await cn.beginTransaction();const [[locked]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[id]);
    if(!locked||locked.archived_at||locked.status!=='draft'){await cn.rollback();return err(409,'initiative_already_started')}
    const [rows]=await cn.execute('SELECT b.id,m.initiative_bonus FROM order_combatants b LEFT JOIN order_monster_templates m ON m.id=b.monster_template_id WHERE b.encounter_id=?',[id]);
    const meta=tacticalView(locked.tactical_state,true).tokens||{},results=[];
    for(const c of rows){const bonus=Number(meta[c.id]?.initiativeBonus??c.initiative_bonus??0),die=randomInt(1,21),total=Math.max(-100,Math.min(100,die+bonus));await cn.execute('UPDATE order_combatants SET initiative=? WHERE id=?',[total,c.id]);results.push({id:c.id,die,bonus,total})}
    await cn.execute('UPDATE order_encounters SET turn_index=0,round_number=1 WHERE id=?',[id]);await cn.commit();return ok({status:'rolled',results});
   }catch(error){await cn.rollback();throw error}finally{cn.release()}
  }
 }
 if(path==='/combatants'&&req.method==='POST'){
  const b=await read(req),e=await getEvent(pool,b?.encounter_id);
  if(!e||!gm(u,e))return err(403,'director_required');
  if(e.archived_at)return err(409,'encounter_archived');
  const name=text(b?.name,120),hp=int(b?.hp,1,999999),ac=int(b?.ac,0,99),initiative=randomInt(1,21);
  if(!name||hp===null||ac===null||initiative===null||!['npc','player','ally'].includes(b?.kind))return err(400,'invalid_combatant');
  let charId=null;
  if(b.kind==='player'){
   const [characters]=await pool.execute('SELECT id,player_account_id FROM characters WHERE id=?',[b.character_id]);
   if(!characters.length||!characters[0].player_account_id)return err(400,'linked_character_required');
   charId=characters[0].id;
  }
  const id=randomUUID();
  await pool.execute('INSERT INTO order_combatants(id,encounter_id,name,kind,character_id,initiative,hp,max_hp,ac,conditions) VALUES(?,?,?,?,?,?,?,?,?,?)',
   [id,e.id,name,b.kind,charId,initiative,hp,hp,ac,'[]']);
  return ok(id,201);
 }
 const combat=/^\/combatants\/([a-f0-9-]{36})(?:\/(move|hp))?$/.exec(path);
 if(combat){
  const [,id,action]=combat;
  const [rows]=await pool.execute('SELECT c.*,e.created_by,e.archived_at FROM order_combatants c JOIN order_encounters e ON e.id=c.encounter_id WHERE c.id=?',[id]);
  const c=rows[0];if(!c)return err(403,'director_required');
  const director=gm(u,c);let playerEvent=null;
  if(!director){
   if(action!=='move'||req.method!=='POST'||c.kind!=='player')return err(403,'director_required');
   playerEvent=await getEvent(pool,c.encounter_id);
   if(!playerEvent||playerEvent.archived_at||playerEvent.status!=='active'||!tacticalView(playerEvent.tactical_state,true).playerMove)return err(403,'player_movement_disabled');
   const [owners]=await pool.execute('SELECT id FROM characters WHERE id=? AND player_account_id=?',[c.character_id,u.id]);
   const [pauses]=await pool.execute('SELECT paused FROM order_encounter_pauses WHERE encounter_id=? AND user_id=?',[c.encounter_id,u.id]);
   const [prefs]=await pool.execute('SELECT adult_declaration,content_preferences FROM order_profile_preferences WHERE user_id=?',[u.id]);
   if(!owners.length||!movementEligibility(playerEvent,prefs[0],Boolean(pauses[0]?.paused)))return err(403,'participant_required');
  }
  if(c.archived_at)return err(409,'encounter_archived');
  if(req.method!=='POST'&&req.method!=='DELETE')return err(405,'method_not_allowed');
  if(req.method==='DELETE'){await pool.execute('DELETE FROM order_combatants WHERE id=?',[id]);return ok({status:'deleted'})}
  const b=await read(req);
  if(action==='move'){
   const point=normalizedPosition(b?.x,b?.y);
   if(!point)return err(400,'invalid_coordinates');
   const cn=await pool.getConnection();
   try{
    await cn.beginTransaction();
    const [[event]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[c.encounter_id]);
    if(!event||event.archived_at||!['draft','active','paused'].includes(event.status)){await cn.rollback();return err(409,'encounter_not_editable')}
    // Draft placement is preparation, not a combat action.
    if(director&&event.status==='draft'){
     await cn.execute('UPDATE order_combatants SET pos_x=?,pos_y=?,tile_x=NULL,tile_y=NULL WHERE id=?',[point.x,point.y,id]);
     await cn.commit();return ok({status:'saved'});
    }
    const [order]=await cn.execute('SELECT * FROM order_combatants WHERE encounter_id=? ORDER BY initiative DESC,created_at ASC',[c.encounter_id]);
    const deploying=order.find(actor=>actor.id===id);
    if(director&&deploying&&point.x!==null&&!positionOf(deploying,event.map_columns||16,event.map_rows||10)){
     await cn.execute('UPDATE order_combatants SET pos_x=?,pos_y=?,tile_x=NULL,tile_y=NULL WHERE id=?',[point.x,point.y,id]);
     await cn.commit();return ok({status:'saved'});
    }
    const active=order[Number(event.turn_index)%Math.max(1,order.length)];
    if(event.status!=='active'||active?.id!==id||Number(active.hp)<=0){await cn.rollback();return err(403,'not_your_turn')}
    if(active.kind==='player'){
     const [owners]=await cn.execute('SELECT id FROM characters WHERE id=? AND player_account_id=?',[active.character_id,u.id]);
     if(!owners.length){await cn.rollback();return err(403,'combatant_not_owned')}
    }else if(!director){await cn.rollback();return err(403,'director_required')}
    const state=tacticalView(event.tactical_state,true),cols=event.map_columns||16,rows=event.map_rows||10,from=positionOf(active,cols,rows);
    if((active.kind==='player'&&!state.playerMove)||!from||point.x===null){await cn.rollback();return err(403,'movement_not_permitted')}
    const meta=state.tokens?.[id]||{portrait:'',size:1,facing:0};
    const round=Number(event.round_number),turn=Number(event.turn_index),remaining=movementRemaining(meta,round,turn);
    const distance=movementDistance(from,point,cols,rows,state.scale);
    if(distance>remaining+1e-8){await cn.rollback();return err(409,'movement_budget_exceeded')}
    if(movementBlocked(from,point,state.overlays)){await cn.rollback();return err(409,'movement_blocked_by_wall')}
    const spent=Math.round(((meta.moveLimit??30)-remaining+distance)*100)/100;
    state.tokens={...state.tokens,[id]:{...meta,moveSpent:spent,moveRound:round,moveTurn:turn}};
    await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),event.id]);
    await cn.execute('UPDATE order_combatants SET pos_x=?,pos_y=?,tile_x=NULL,tile_y=NULL WHERE id=?',[point.x,point.y,id]);
    await cn.commit();return ok({status:'saved',remaining:Math.max(0,remaining-distance)});
   }catch(error){await cn.rollback();throw error}finally{cn.release()}

  }
  if(action==='hp'){
   const delta=int(b?.delta,-999999,999999);
   if(delta===null)return err(400,'invalid_delta');
   await pool.execute('UPDATE order_combatants SET hp=LEAST(max_hp,GREATEST(0,hp+?)) WHERE id=?',[delta,id]);
   return ok({status:'saved'});
  }
  const hp=int(b?.hp,0,999999),initiative=int(b?.initiative,-100,100),ac=int(b?.ac,0,99);
  if(hp===null||initiative===null||ac===null||!Array.isArray(b?.conditions)||b.conditions.length>30)return err(400,'invalid_combatant');
  await pool.execute('UPDATE order_combatants SET hp=?,initiative=?,ac=?,conditions=? WHERE id=?',
   [hp,initiative,ac,JSON.stringify(b.conditions.filter(x=>typeof x==='string'&&x.length<50)),id]);
  return ok({status:'saved'});
 }
 const monsterEditor=['domina','high_command','handler'].includes(u.account_role);
 if(path==='/monsters'&&req.method==='GET'){
  if(!monsterEditor)return err(403,'director_required');
  const [rows]=await pool.query('SELECT * FROM order_monster_templates ORDER BY name LIMIT 200');
  return ok(rows);
 }
 if(path==='/monsters'&&req.method==='POST'){
  if(!monsterEditor)return err(403,'director_required');
  const b=await read(req);
  const name=text(b?.name,120),hp=int(b?.hit_points,1,999999),ac=int(b?.armor_class,0,99),bonus=int(b?.initiative_bonus,-100,100);
  if(!name||hp===null||ac===null||bonus===null)return err(400,'invalid_monster');
  const profile=b.token_profile===undefined?undefined:npcProfile(b.token_profile);if(profile===null)return err(400,'invalid_npc_profile');
  const id=randomUUID();
  await pool.execute('INSERT INTO order_monster_templates(id,name,challenge,hit_points,armor_class,initiative_bonus,actions,notes,created_by,token_profile) VALUES(?,?,?,?,?,?,?,?,?,?)',
   [id,name,text(b.challenge,40)||'Custom',hp,ac,bonus,text(b.actions,5000),text(b.notes,5000),u.id,profile===undefined?null:JSON.stringify(profile)]);
  return ok(id,201);
 }
 const monsterRoute=/^\/monsters\/([a-f0-9-]{36})$/.exec(path);
 if(monsterRoute){
  if(!monsterEditor)return err(403,'director_required');
  const [owned]=await pool.execute('SELECT created_by FROM order_monster_templates WHERE id=?',[monsterRoute[1]]);
  if(!owned.length)return err(404,'monster_not_found');
  if(!command(u)&&owned[0].created_by!==u.id)return err(403,'monster_owner_required');
  if(req.method==='DELETE'){
   await pool.execute('DELETE FROM order_monster_templates WHERE id=?',[monsterRoute[1]]);
   return ok({status:'deleted'});
  }
  if(req.method!=='PUT')return err(405,'method_not_allowed');
  const b=await read(req);
  const name=text(b?.name,120),hp=int(b?.hit_points,1,999999),ac=int(b?.armor_class,0,99),bonus=int(b?.initiative_bonus,-100,100);
  if(!name||hp===null||ac===null||bonus===null)return err(400,'invalid_monster');
  const profile=b.token_profile===undefined?undefined:npcProfile(b.token_profile);if(profile===null)return err(400,'invalid_npc_profile');
  await pool.execute('UPDATE order_monster_templates SET name=?,challenge=?,hit_points=?,armor_class=?,initiative_bonus=?,actions=?,notes=?,token_profile=COALESCE(?,token_profile) WHERE id=?',
   [name,text(b.challenge,40)||'Custom',hp,ac,bonus,text(b.actions,5000),text(b.notes,5000),profile===undefined?null:JSON.stringify(profile),monsterRoute[1]]);
  return ok({status:'saved'});
 }
 const addMonster=/^\/encounters\/([a-f0-9-]{36})\/monsters\/([a-f0-9-]{36})$/.exec(path);
 if(addMonster&&req.method==='POST'){
  const e=await getEvent(pool,addMonster[1]);
  if(!e||!gm(u,e))return err(403,'director_required');
  if(e.archived_at)return err(409,'encounter_archived');
  const b=await read(req);
  const kind=b?.kind==='ally'?'ally':b?.kind==='npc'||b?.kind===undefined?'npc':null;
  if(!kind)return err(400,'invalid_combatant');
  const [monsters]=await pool.execute('SELECT * FROM order_monster_templates WHERE id=?',[addMonster[2]]);
  const m=monsters[0];if(!m)return err(404,'monster_not_found');
  const id=randomUUID();
  const profile=npcProfile(unpack(m.token_profile));if(!profile)return err(400,'invalid_npc_profile');
  const cn=await pool.getConnection();
  try{await cn.beginTransaction();const [[locked]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[e.id]);
   if(!locked||locked.archived_at){await cn.rollback();return err(409,'encounter_archived')}
  await cn.execute('INSERT INTO order_combatants(id,encounter_id,name,kind,initiative,hp,max_hp,ac,conditions,monster_template_id,actions,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
   [id,e.id,m.name,kind,Math.max(-100,Math.min(100,randomInt(1,21)+Number(m.initiative_bonus||0))),m.hit_points,m.hit_points,m.armor_class,'[]',m.id,m.actions,m.notes]);
   const state=tacticalView(locked.tactical_state,true);state.tokens={...state.tokens,[id]:profile};
   if(!validateTacticalState(state)){await cn.rollback();return err(400,'invalid_tactical_state')}
   await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),e.id]);await cn.commit();
  }catch(error){await cn.rollback();throw error}finally{cn.release()}
  return ok(id,201);
 }
 return err(404,'not_found');
}
