import {sheetCheck} from './sheet-check.js';
import {abilityArea} from './ability-area.js';
import {attackOutcome} from './combat-hit.js';
import {populateClassCombat} from './combat-class-abilities.js';
import {movementDistance,movementBlocked} from './movement-budget.js';
import {tacticalView,positionOf,visiblePosition,containsOverlay} from './tactical-state.js';
import {evaluateExpression,parseExpression} from './dice-expression.js';
import {randomUUID,randomInt} from 'node:crypto';
import {resolveSession} from './auth.js';
import {err,ok,read,gm,getEvent,canParticipate,hasAccess,int,unpack,text,uuid} from './encounters.js';

function roll(formula){try{return evaluateExpression(formula,sides=>randomInt(1,sides+1))}catch{return null}}
async function createRoll(pool,user,encounterId,b,privateAllowed){
 const r=roll(b?.formula);if(!r)return err(400,'invalid_dice_formula');
 const visibility=b.visibility==='gm_private'?'gm_private':'public';
 if(visibility==='gm_private'&&!privateAllowed)return err(403,'gm_only_roll');
 const kinds=new Set(['custom','attack','damage','healing','ability','saving_throw','skill','contest','concentration']);
 const kind=kinds.has(b.kind)?b.kind:'custom';
 let dc=b.target_dc==null?null:int(b.target_dc,0,99);
 if(b.target_dc!=null&&dc===null)return err(400,'invalid_target_dc');
 if(b.target_id){
  if(!uuid(b.target_id))return err(400,'invalid_target');
  const [targets]=await pool.execute('SELECT ac FROM order_combatants WHERE id=? AND encounter_id=?',[b.target_id,encounterId]);
  if(!targets.length)return err(404,'target_not_found');
  if(kind==='attack')dc=Number(targets[0].ac);
 }
 if(['damage','healing'].includes(kind)&&r.total<0)return err(400,'negative_hp_roll');
 let outcome=null;
 if(dc!==null)outcome=kind==='attack'?attackOutcome(r,dc):r.total>=dc?'success':'failure';
 const [insert]=await pool.execute('INSERT INTO order_encounter_rolls(encounter_id,rolled_by,formula,rolls,total,visibility,kind,target_combatant_id,target_dc,outcome) VALUES(?,?,?,?,?,?,?,?,?,?)',
  [encounterId,user.id,r.formula,JSON.stringify(r.rolls),r.total,visibility,kind,uuid(b.target_id)?b.target_id:null,dc,outcome]);
 return ok({...r,id:insert.insertId,kind,visibility,target_dc:privateAllowed||kind!=='attack'?dc:null,outcome,rolled_by:user.id});
}
export async function rollBlockReason(pool,u,e){
 if(e.archived_at)return 'encounter_archived';
 if(e.status!=='active')return 'encounter_not_active';
 const director=gm(u,e);
 if(!director&&!await canParticipate(pool,u,e))return 'not_in_encounter_party';
 // GM controls are independent of player-character enrollment and personal RP declarations.
 if(director)return null;
 const [prefs]=await pool.execute('SELECT adult_declaration,content_preferences FROM order_profile_preferences WHERE user_id=?',[u.id]);
 if(!prefs[0]?.adult_declaration)return 'rp_declaration_required';
 const categories=prefs[0]?unpack(prefs[0].content_preferences)||{}:{};
 if((unpack(e.themes)||[]).some(t=>categories[t]!==true))return 'event_themes_not_enabled';
 const [paused]=await pool.execute('SELECT 1 FROM order_encounter_pauses WHERE encounter_id=? AND paused=1 LIMIT 1',[e.id]);
 if(paused.length)return 'encounter_participation_paused';
 return null;
}
async function canRoll(pool,u,e){return (await rollBlockReason(pool,u,e))===null}
export async function diceRoute(pool,req,path){
 if(!pool)return err(503,'database_unavailable');
 const u=await resolveSession(pool,req);
 if(!u)return err(401,'not_authenticated');
 const rolls=/^\/encounters\/([a-f0-9-]{36})\/rolls$/.exec(path);
 if(rolls){
  const e=await getEvent(pool,rolls[1]);
  if(!e||!await hasAccess(pool,u,e))return err(404,'encounter_not_found');
  if(req.method==='GET'){
   const [rows]=gm(u,e)?await pool.execute('SELECT r.*,COALESCE(c.character_name,a.display_name) AS roller_name FROM order_encounter_rolls r LEFT JOIN order_roll_requests q ON q.result_roll_id=r.id LEFT JOIN characters c ON c.id=q.character_id LEFT JOIN accounts a ON a.id=r.rolled_by WHERE r.encounter_id=? ORDER BY r.id DESC LIMIT 150',[e.id]):
    await pool.execute('SELECT r.*,COALESCE(c.character_name,a.display_name) AS roller_name FROM order_encounter_rolls r LEFT JOIN order_roll_requests q ON q.result_roll_id=r.id LEFT JOIN characters c ON c.id=q.character_id LEFT JOIN accounts a ON a.id=r.rolled_by WHERE r.encounter_id=? AND r.visibility="public" ORDER BY r.id DESC LIMIT 150',[e.id]);
   return ok(rows.reverse().map(r=>({...r,target_dc:!gm(u,e)&&r.kind==='attack'?null:r.target_dc,rolls:unpack(r.rolls)})));
  }
  if(req.method==='POST'){
   const blocked=await rollBlockReason(pool,u,e);
   if(blocked)return err(blocked==='encounter_not_active'||blocked==='encounter_archived'?409:403,blocked);
   const b=await read(req);
   const director=gm(u,e);
   if(!director&&b?.visibility==='gm_private')return err(403,'gm_only_roll');
   if(b?.sheetCheck){
    const cn=await pool.getConnection();try{await cn.beginTransaction();const [[locked]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[e.id]);if(!locked||await rollBlockReason(cn,u,locked)){await cn.rollback();return err(403,'combat_actions_unavailable')}
    const [[actor]]=await cn.execute('SELECT b.id,c.sheet_json,c.collar_bound,c.player_account_id,c.handler_account_id FROM order_combatants b JOIN characters c ON c.id=b.character_id WHERE b.id=? AND b.encounter_id=?',[b.actorId,e.id]);
    if(!actor||actor.player_account_id!==u.id||(actor.collar_bound&&!['domina','high_command'].includes(u.account_role)&&!(u.account_role==='handler'&&actor.handler_account_id===u.id))){await cn.rollback();return err(403,'character_owner_required')}
    const check=sheetCheck(unpack(actor.sheet_json),b.sheetCheck.kind,b.sheetCheck.key);if(!check){await cn.rollback();return err(400,'invalid_sheet_check')}
    const result=await createRoll(cn,u,e.id,{...check,visibility:'public'},false);if(result.status>=400){await cn.rollback();return result}await cn.commit();return result;
    }catch(error){await cn.rollback();throw error}finally{cn.release()}
   }
   if(!director||b?.abilityIndex!=null){
    const cn=await pool.getConnection();
    try{
     await cn.beginTransaction();
     const [[locked]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[e.id]);
     if(!locked){await cn.rollback();return err(404,'encounter_not_found')}
     const reason=await rollBlockReason(cn,u,locked);
     if(reason){await cn.rollback();return err(403,reason)}
     const state=tacticalView(locked.tactical_state,true);
     const [roster]=await cn.execute('SELECT b.*,c.player_account_id,c.sheet_json FROM order_combatants b LEFT JOIN characters c ON c.id=b.character_id WHERE b.encounter_id=? ORDER BY b.initiative DESC,b.created_at ASC',[e.id]);
     await populateClassCombat(cn,state,roster);
     const active=roster[Number(locked.turn_index)%Math.max(1,roster.length)];
     const ability=b?.abilityIndex!=null;
     let charged=state.actionEconomy===true&&(ability||['attack','damage','healing'].includes(b?.kind));
     const actor=ability?roster.find(c=>c.id===b.actorId):active;
     let meta=actor&&(state.tokens?.[actor.id]||{portrait:'',size:1,facing:0,mp:0,maxMp:0});
     const reaction=ability&&meta?.abilities?.[b.abilityIndex]?.reaction===true;
     if(reaction)charged=false;
     if((ability||charged)&&(!actor||Number(actor.hp)<=0||((actor.kind==='player'?actor.player_account_id!==u.id:!director)||(!reaction&&actor.id!==active?.id)))){await cn.rollback();return err(403,'not_your_turn')}
     const round=Number(locked.round_number),turn=Number(locked.turn_index);
     const used=meta?.actionRound===round&&meta?.actionTurn===turn?meta.actionsUsed||0:0;
     if(charged&&used>=1){await cn.rollback();return err(409,'action_already_used')}
     let cost=0,body=b,entry=null,areaTargets=null,area=null;
     if(ability){
      if(!Number.isInteger(b.abilityIndex)||b.abilityIndex<0){await cn.rollback();return err(400,'invalid_ability')}
      entry=meta.abilities?.[b.abilityIndex];
      if(!entry){await cn.rollback();return err(404,'ability_not_found')}
      if((entry.readyRound||0)>round){await cn.rollback();return err(409,'ability_on_cooldown')}
      if(reaction&&entry.reactionRound===round){await cn.rollback();return err(409,'reaction_already_used')}
      cost=entry.mpCost||0;
      if((meta.mp||0)<cost){await cn.rollback();return err(409,'insufficient_mp')}
      const mode=entry.targetMode??(entry.kind==='attack'?'target':'none');
      const targetId=mode==='self'?actor.id:mode==='target'?b.target_id:null;
      if(mode==='target'&&!targetId){await cn.rollback();return err(400,'target_required')}
      if(mode==='ground'){
       const p=b.ground,cols=locked.map_columns||16,rows=locked.map_rows||10,from=positionOf(actor,cols,rows);
       if(!p||![p.x,p.y].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1)||!from){await cn.rollback();return err(400,'ground_target_required')}
       if(movementDistance(from,p,cols,rows,state.scale)>entry.range||movementBlocked(from,p,state.overlays)){await cn.rollback();return err(409,'ground_target_unreachable')}
       area=abilityArea(entry,from,p,cols,rows,state.scale,director);
       if(!area){await cn.rollback();return err(400,'invalid_ability_area')}
       areaTargets=roster.filter(c=>{const to=positionOf(c,cols,rows);return to&&Number(c.hp)>0&&(entry.kind!=='damage'||c.id!==actor.id)&&containsOverlay(area,to,cols,rows)&&!movementBlocked({x:area.x,y:area.y},to,state.overlays)});
       if(!areaTargets.length&&!(entry.kind==='damage'&&entry.castRounds)){await cn.rollback();return err(409,'no_targets_in_area')}
      }
      if(mode==='target'){
       const victim=roster.find(c=>c.id===targetId),cols=locked.map_columns||16,rows=locked.map_rows||10;
       if(!victim){await cn.rollback();return err(404,'target_not_found')}
       if(entry.range!=null){
        const from=positionOf(actor,cols,rows),to=positionOf(victim,cols,rows);
        if(!from||!to){await cn.rollback();return err(409,'place_both_tokens_first')}
        if(movementDistance(from,to,cols,rows,state.scale)>entry.range+1e-8){await cn.rollback();return err(409,'target_out_of_range')}
        if(movementBlocked(from,to,state.overlays)){await cn.rollback();return err(409,'target_blocked_by_wall')}
       }
      }
      body={...b,target_id:targetId,formula:entry.formula,kind:entry.kind,target_dc:null};
     }
     // Do not accept hidden targets from member-supplied identifiers.
     if(!director&&body.target_id){
      const target=roster.find(c=>c.id===body.target_id);
      const observers=roster.filter(c=>c.player_account_id===u.id).map(c=>{const p=positionOf(c,locked.map_columns||16,locked.map_rows||10);return p&&{...p,vision:state.tokens?.[c.id]?.vision??6}}).filter(Boolean);
      if(!target||(target.player_account_id!==u.id&&(state.tokens?.[target.id]?.hidden||((state.lighting||state.overlays.some(r=>r.kind==='fog'))&&!visiblePosition(positionOf(target,locked.map_columns||16,locked.map_rows||10),observers,state,locked.map_columns||16,locked.map_rows||10))))){await cn.rollback();return err(404,'target_not_found')}
     }
     if(area&&entry.kind==='damage'&&entry.castRounds){
      if(state.overlays.length>=100){await cn.rollback();return err(409,'too_many_map_objects')}
      const result=await createRoll(cn,u,e.id,body,director);if(result.status>=400){await cn.rollback();return result}
      await cn.execute('UPDATE order_encounter_rolls SET hp_applied=1 WHERE id=?',[result.body.id]);
      state.overlays.push({...area,casterId:actor.id,damage:result.body.total,resolveRound:round+entry.castRounds,...(entry.effect?{areaEffect:{name:entry.effect.name,description:entry.effect.description||'',rounds:entry.effect.rounds}}:{})});
      state.tokens[actor.id]={...meta,mp:(meta.mp||0)-cost,abilities:meta.abilities.map((a,i)=>i===b.abilityIndex?{...a,readyRound:round+Math.max(entry.cooldown||0,entry.castRounds),castReady:0}:a),...(charged?{actionRound:round,actionTurn:turn,actionsUsed:used+1}:{})};
      await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),e.id]);await cn.commit();return ok({casting:true,readyRound:round+entry.castRounds});
     }
     // Delayed abilities are prepared first, then manually released on a later turn.
     if(entry?.castRounds&&!entry.castReady){
      meta={...meta,abilities:meta.abilities.map((a,i)=>i===b.abilityIndex?{...a,castReady:round+a.castRounds}:a),...(charged?{actionRound:round,actionTurn:turn,actionsUsed:used+1}:{})};
      state.tokens={...state.tokens,[actor.id]:meta};
      await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),e.id]);await cn.commit();return ok({casting:true,readyRound:round+entry.castRounds});
     }
     if(entry?.castReady>round){await cn.rollback();return err(409,'cast_not_ready')}
     const result=await createRoll(cn,u,e.id,body,director);
     if(result.status>=400){await cn.rollback();return result}
     if(entry){
      const victims=areaTargets||roster.filter(c=>c.id===body.target_id),hit=entry.kind!=='attack'||result.body.outcome==='success';
      if(entry.kind==='attack'&&!hit){result.body.hpDelta=0;result.body.missed=true;}
      for(const victim of victims){if(!hit)continue;
       let hpRoll=result.body,kind=entry.kind;
       if(kind==='attack'&&entry.damageFormula){
        const damage=await createRoll(cn,u,e.id,{formula:entry.damageFormula,kind:'damage',target_id:victim.id,visibility:body.visibility},director);
        if(damage.status>=400){await cn.rollback();return damage}
        hpRoll=damage.body;kind='damage';
       }
       if(['damage','healing'].includes(kind)){
        const delta=kind==='damage'?-hpRoll.total:hpRoll.total;
        await cn.execute('UPDATE order_combatants SET hp=LEAST(max_hp,GREATEST(0,hp+?)) WHERE id=? AND encounter_id=?',[delta,victim.id,e.id]);
        await cn.execute('UPDATE order_encounter_rolls SET hp_applied=1 WHERE id=?',[hpRoll.id]);
        if(!areaTargets)result.body.hpDelta=delta;
       }
       if(entry.effect){
        const effect=entry.effect;
        const targetMeta=state.tokens?.[victim.id]||{portrait:'',size:1,facing:0};
        targetMeta.effects=[...(targetMeta.effects||[]).filter(x=>x.name!==effect.name),{name:effect.name,description:effect.description||'',until:round+effect.rounds}].slice(-20);
        state.tokens={...state.tokens,[victim.id]:targetMeta};
        if(victim.id===actor.id)meta=targetMeta;
        if(effect.persistent&&victim.character_id){
         // Persistent injuries require an explicit GM confirmation, not player rolls.
         if(!director||b.confirmPersistent!==true){await cn.rollback();return err(403,'persistent_condition_requires_gm_approval')}
         await cn.execute('INSERT INTO hydra_character_conditions(id,character_id,encounter_id,source_roll_id,name,description) VALUES(?,?,?,?,?,?)',[randomUUID(),victim.character_id,e.id,result.body.id,effect.name,effect.description]);
        }
        if(!areaTargets)result.body.effect=effect.name;
       }
      }
      meta={...meta,abilities:meta.abilities.map((a,i)=>i===b.abilityIndex?{...a,readyRound:round+(a.cooldown||0),castReady:0,reactionRound:reaction?round:a.reactionRound}:a)};
     }
     if(ability||charged){
      meta={...meta,mp:(meta.mp||0)-cost,...(charged?{actionRound:round,actionTurn:turn,actionsUsed:used+1}:{})};
      state.tokens={...state.tokens,[actor.id]:meta};
      await cn.execute('UPDATE order_encounters SET tactical_state=? WHERE id=?',[JSON.stringify(state),e.id]);
     }
     await cn.commit();return result;
    }catch(error){await cn.rollback();throw error}finally{cn.release()}
   }
   return createRoll(pool,u,e.id,b,director);
  }
 }
 const requests=/^\/encounters\/([a-f0-9-]{36})\/roll-requests$/.exec(path);
 if(requests){
  const e=await getEvent(pool,requests[1]);
  if(!e||!await hasAccess(pool,u,e))return err(404,'encounter_not_found');
  const director=gm(u,e);
  if(req.method==='GET'){
   const [rows]=director?await pool.execute('SELECT r.*,c.character_name AS name,rr.total AS result_total FROM order_roll_requests r JOIN characters c ON c.id=r.character_id LEFT JOIN order_encounter_rolls rr ON rr.id=r.result_roll_id WHERE r.encounter_id=? ORDER BY r.created_at DESC',[e.id]):
    await pool.execute('SELECT r.*,c.character_name AS name,rr.total AS result_total FROM order_roll_requests r JOIN characters c ON c.id=r.character_id LEFT JOIN order_encounter_rolls rr ON rr.id=r.result_roll_id WHERE r.encounter_id=? AND r.player_user_id=? ORDER BY r.created_at DESC',[e.id,u.id]);
   return ok(rows);
  }
  if(req.method==='POST'){
   if(!director||e.status!=='active')return err(403,'active_director_required');
   const b=await read(req);let dice;try{dice={formula:parseExpression(b?.formula).normalized}}catch{}const dc=int(b?.dc,0,99),label=text(b?.label,100);
   if(!dice||!label||dc===null||!uuid(b?.character_id))return err(400,'invalid_roll_request');
   const [chars]=await pool.execute('SELECT player_account_id FROM characters WHERE id=?',[b.character_id]);
   if(!chars[0]?.player_account_id)return err(404,'linked_player_required');
   if(chars[0].player_account_id===e.created_by)return err(403,'event_director_cannot_roll_as_player');
   const [party]=await pool.execute('SELECT id FROM order_combatants WHERE encounter_id=? AND character_id=?',[e.id,b.character_id]);
   if(!party.length)return err(403,'character_not_in_party');
   const id=randomUUID();
   await pool.execute('INSERT INTO order_roll_requests(id,encounter_id,character_id,player_user_id,requested_by,label,kind,formula,dc) VALUES(?,?,?,?,?,?,?,?,?)',
    [id,e.id,b.character_id,chars[0].player_account_id,u.id,label,text(b.kind,30)||'custom',dice.formula,dc]);
   return ok(id,201);
  }
 }
 const action=/^\/roll-requests\/([a-f0-9-]{36})\/(resolve|cancel)$/.exec(path);
 if(action&&req.method==='POST'){
  const [,id,task]=action;
  const [rows]=await pool.execute('SELECT r.*,e.status AS event_status,e.created_by FROM order_roll_requests r JOIN order_encounters e ON e.id=r.encounter_id WHERE r.id=?',[id]);
  const r=rows[0];if(!r)return err(404,'roll_request_missing');
  if(r.state!=='pending')return err(409,'request_not_pending');
  const direct=gm(u,r);
  if(task==='cancel'){
   if(!direct&&r.player_user_id!==u.id)return err(403,'forbidden');
   await pool.execute('UPDATE order_roll_requests SET state="cancelled" WHERE id=? AND state="pending"',[id]);
   return ok({status:'cancelled'});
  }
  if(r.player_user_id===r.created_by)return err(403,'event_director_cannot_roll_as_player');
  if(r.player_user_id!==u.id||r.event_status!=='active')return err(403,'player_must_roll_during_active_encounter');
  const [pauses]=await pool.execute('SELECT 1 FROM order_encounter_pauses WHERE encounter_id=? AND paused=1',[r.encounter_id]);
  if(pauses.length)return err(409,'encounter_paused');
  const cn=await pool.getConnection();
  try{await cn.beginTransaction();
   const [[event]]=await cn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[r.encounter_id]);
   const [[request]]=await cn.execute('SELECT * FROM order_roll_requests WHERE id=? FOR UPDATE',[id]);
   if(!request||request.state!=='pending'||request.player_user_id!==u.id){await cn.rollback();return err(409,'request_not_pending')}
   if(!event){await cn.rollback();return err(404,'encounter_not_found')}
   const reason=await rollBlockReason(cn,u,event);if(reason){await cn.rollback();return err(403,reason)}
   const out=await createRoll(cn,u,r.encounter_id,{formula:request.formula,kind:request.kind,target_dc:request.dc,visibility:'public'},false);
   if(out.status!==200){await cn.rollback();return out}
   await cn.execute('UPDATE order_roll_requests SET state="resolved",result_roll_id=? WHERE id=?',[out.body.id,id]);await cn.commit();
   return ok({roll:out.body,dc:request.dc,success:out.body.total>=request.dc});
  }catch(error){await cn.rollback();throw error}finally{cn.release()}
 }
 const apply=/^\/rolls\/(\d+)\/apply-hp$/.exec(path);
 if(apply&&req.method==='POST'){
  const b=await read(req);
  if(!uuid(b?.combatant_id))return err(400,'combatant_required');
  const [rows]=await pool.execute('SELECT r.*,e.created_by FROM order_encounter_rolls r JOIN order_encounters e ON e.id=r.encounter_id WHERE r.id=?',[Number(apply[1])]);
  const r=rows[0];if(!r||!gm(u,r)||!['damage','healing'].includes(r.kind))return err(403,'damage_or_healing_director_required');
  if(r.hp_applied)return err(409,'already_applied');
  const [targets]=await pool.execute('SELECT id FROM order_combatants WHERE id=? AND encounter_id=?',[b.combatant_id,r.encounter_id]);
  if(!targets.length)return err(404,'target_not_found');
  const cn=await pool.getConnection();
  try{
   await cn.beginTransaction();
   const [claim]=await cn.execute('UPDATE order_encounter_rolls SET hp_applied=1 WHERE id=? AND hp_applied=0',[r.id]);
   if(claim.affectedRows!==1){await cn.rollback();return err(409,'already_applied')}
   await cn.execute('UPDATE order_combatants SET hp=LEAST(max_hp,GREATEST(0,hp+?)) WHERE id=?',
    [r.kind==='healing'?r.total:-r.total,b.combatant_id]);
   const [[hp]]=await cn.execute('SELECT hp FROM order_combatants WHERE id=?',[b.combatant_id]);
   await cn.commit();
   return ok(hp.hp);
  }catch(e){await cn.rollback();throw e}finally{cn.release()}
 }
 return err(404,'not_found');
}
