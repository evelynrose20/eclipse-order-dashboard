import {randomInt,randomUUID} from 'node:crypto';
import {GENESIS_RELIABILITY,weeklyObjectives,weekUnlocked} from '../../src/genesisWeeks.js';
import {GENESIS_CHAPTERS,GENESIS_ROLES} from '../../src/genesisCampaign.js';
import {bothApproved} from './second-birth.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
export const researchRoll=(roll,chance)=>roll<=chance;
export const observationDays=21;
export async function liveSeats(db){const [rows]=await db.execute("SELECT s.character_id,c.player_account_id FROM hydra_sovereign_seats s JOIN characters c ON c.id=s.character_id JOIN accounts a ON a.id=c.player_account_id WHERE a.is_active=1 AND a.approval_status='approved' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.archived')),'false') NOT IN ('true','1')");return rows}
export async function finalVote(db,actor){const seats=await liveSeats(db),seat=seats.find(s=>s.player_account_id===actor.id);if(!seat)return false;await db.execute('INSERT INTO hydra_genesis_final_votes(character_id,account_id) VALUES(?,?) ON DUPLICATE KEY UPDATE account_id=VALUES(account_id)',[seat.character_id,actor.id]);const [votes]=await db.execute('SELECT character_id,account_id FROM hydra_genesis_final_votes');return bothApproved(seats,votes)}
export async function caseCounts(db){const [[r]]=await db.execute("SELECT SUM(first_roll IS NOT NULL AND state<>'withdrawn') AS trials,SUM(final_roll IS NOT NULL AND state<>'withdrawn') AS outcomes,SUM(state='successful') AS successes FROM hydra_genesis_trials");return {trials:Number(r.trials||0),outcomes:Number(r.outcomes||0),successes:Number(r.successes||0)}}
export async function consumeResearch(db,actor,note){const [[stock]]=await db.execute("SELECT quantity FROM fc_material_stock WHERE material_id='duskbloom' FOR UPDATE");if(!stock||Number(stock.quantity)<1)return false;const balance=Number(stock.quantity)-1;await db.execute("UPDATE fc_material_stock SET quantity=? WHERE material_id='duskbloom'",[balance]);await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES('duskbloom',-1,?,'genesis_research',?,?)",[balance,actor.id,note]);return true}
export async function researchDetails(db,actor,staff){
 const [npcs]=staff?await db.execute('SELECT id,name FROM hydra_household_residents ORDER BY name'):[[]];
 const [trials]=await db.execute("SELECT id,participant_type,name,chapter,state,first_roll,final_roll,first_chance,final_chance,observation_due,account_id=? AS own,EXISTS (SELECT 1 FROM hydra_genesis_birth_links l WHERE l.trial_id=hydra_genesis_trials.id) AS birth_registered FROM hydra_genesis_trials WHERE "+(staff?"1=1":"account_id=?")+" ORDER BY created_at DESC",[actor.id,...(staff?[]:[actor.id])]);
 const [assignments]=await db.execute('SELECT s.chapter,s.investigation,s.character_id,s.role,c.character_name AS name FROM hydra_genesis_assignments s JOIN characters c ON c.id=s.character_id AND c.player_account_id=s.account_id WHERE '+(staff?'1=1':'s.account_id=?'),staff?[]:[actor.id]);
 const [[stock]]=staff?await db.execute("SELECT quantity FROM fc_material_stock WHERE material_id='duskbloom'"):[[]];
 const seats=await liveSeats(db),[votes]=await db.execute('SELECT character_id,account_id FROM hydra_genesis_final_votes');return {npcs,trials,assignments,stock:staff?Number(stock?.quantity||0):null,counts:await caseCounts(db),votes:seats.filter(s=>votes.some(v=>v.character_id===s.character_id&&v.account_id===s.player_account_id)).length,myVote:seats.some(s=>s.player_account_id===actor.id&&votes.some(v=>v.character_id===s.character_id&&v.account_id===actor.id))};
}
export async function researchAction(db,actor,r,b,staff,seconds){
 const index=Number(r.chapter);
 if(b.action==='trial_withdraw'){
  const [[t]]=await db.execute('SELECT * FROM hydra_genesis_trials WHERE id=? FOR UPDATE',[b.id]);
  if(!t||!(t.account_id===actor.id||(staff&&t.participant_type==='npc')))return fail(403,'participant_required');
  if(!['pending','approved','observing'].includes(t.state))return fail(409,'case_closed');
  await db.execute("UPDATE hydra_genesis_trials SET state='withdrawn' WHERE id=?",[t.id]);return ok({saved:true});
 }
 if(b.action==='assignment_remove'){await db.execute('DELETE FROM hydra_genesis_assignments WHERE chapter=? AND investigation=? AND character_id=? AND account_id=?',[b.chapter,b.investigation,b.character_id,actor.id]);return ok({saved:true})}
 if(r.state!=='active')return fail(409,'campaign_not_active');
 if(b.action==='assignment_join'){
  if(!GENESIS_ROLES.includes(b.role)||!Number.isInteger(b.investigation)||!(GENESIS_CHAPTERS[index].tests[b.investigation]||weeklyObjectives(index).some(o=>o.id===b.investigation))||!weekUnlocked(b.investigation,seconds))return fail(400,'invalid_assignment');
  const [[ch]]=await db.execute("SELECT id FROM characters WHERE id=? AND player_account_id=? AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(sheet_json,'$.archived')),'false') NOT IN ('true','1')",[b.character_id,actor.id]);if(!ch)return fail(403,'character_owner_required');
  await db.execute('INSERT INTO hydra_genesis_assignments(chapter,investigation,character_id,account_id,role) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE role=VALUES(role)',[index,b.investigation,ch.id,actor.id,b.role]);return ok({saved:true});
 }
 if(b.action==='trial_enroll'){
  if(index<4||index>6||!GENESIS_RELIABILITY[index]||b.voluntary!==true||!['npc','player'].includes(b.participant_type))return fail(400,'voluntary_trial_required');
  let participant;if(b.participant_type==='npc'){if(!staff)return fail(403,'staff_required');[[participant]]=await db.execute('SELECT id,name FROM hydra_household_residents WHERE id=? FOR UPDATE',[b.participant_id])}
  else {[[participant]]=await db.execute("SELECT id,character_name AS name FROM characters WHERE id=? AND player_account_id=? AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(sheet_json,'$.archived')),'false') NOT IN ('true','1') FOR UPDATE",[b.participant_id,actor.id])}
  if(!participant)return fail(404,'participant_unavailable');
  const [[prior]]=await db.execute("SELECT id FROM hydra_genesis_trials WHERE participant_type=? AND participant_id=? AND state IN ('pending','approved','observing')",[b.participant_type,participant.id]);if(prior)return fail(409,'case_already_active');
  const chance=GENESIS_RELIABILITY[index];await db.execute("INSERT INTO hydra_genesis_trials(id,participant_type,participant_id,account_id,name,chapter,state,first_chance,final_chance) VALUES(?,?,?,?,?,?,'approved',?,?)",[randomUUID(),b.participant_type,participant.id,b.participant_type==='player'?actor.id:null,participant.name,index,chance.conception,chance.birth]);return ok({saved:true});
 }
 if(b.action==='trial_roll'||b.action==='trial_resolve'){
  if(!staff)return fail(403,'staff_required');const [[t]]=await db.execute('SELECT * FROM hydra_genesis_trials WHERE id=? FOR UPDATE',[b.id]);if(!t)return fail(404,'case_not_found');
  if(t.participant_type==='player'){const [[ch]]=await db.execute("SELECT c.id FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.id=? AND c.player_account_id=? AND a.is_active=1 AND a.approval_status='approved' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.archived')),'false') NOT IN ('true','1')",[t.participant_id,t.account_id]);if(!ch)return fail(409,'participant_unavailable')}
  if(b.action==='trial_roll'){
   if(t.state!=='approved')return fail(409,'case_not_ready');
   if(!await consumeResearch(db,actor,'Genesis case '+t.id))return fail(409,'duskbloom_required');
   const roll=randomInt(1,101),success=researchRoll(roll,t.first_chance);await db.execute('UPDATE hydra_genesis_trials SET first_roll=?,state=?,observation_due=IF(?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 21 DAY),NULL) WHERE id=?',[roll,success?'observing':'inconclusive',success,t.id]);return ok({saved:true});
  }
  if(t.state!=='observing'||!t.observation_due||new Date(t.observation_due).getTime()>Date.now())return fail(409,'observation_period_incomplete');
  const roll=randomInt(1,101);await db.execute('UPDATE hydra_genesis_trials SET final_roll=?,state=? WHERE id=?',[roll,researchRoll(roll,t.final_chance)?'successful':'unsuccessful',t.id]);return ok({saved:true});
 }
 return fail(400,'unknown_research_action');
}
