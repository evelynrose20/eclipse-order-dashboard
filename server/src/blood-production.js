import {randomUUID} from 'node:crypto';
import {resolveSession} from './auth.js';
import {reserveAt} from './blood-feeding.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const command=a=>['domina','high_command'].includes(a.account_role);
const uuid=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/i.test(v);
const sheet=r=>typeof r.sheet_json==='string'?JSON.parse(r.sheet_json):r.sheet_json;
export const eligibleThrall=r=>Boolean(r&&Number(r.collar_bound)===1&&r.player_account_id&&!sheet(r).archived&&sheet(r).subclass_id!=='vampire');
export const productionCost=25;
export const minimumRemaining=50;
export const canProduce=reserve=>Number(reserve)>=productionCost+minimumRemaining;
async function read(req){let n=0,parts=[];for await(const p of req){n+=p.length;if(n>16000)throw Object.assign(new Error('request_too_large'),{status:413});parts.push(p)}try{return JSON.parse(Buffer.concat(parts))}catch{return null}}
async function tx(pool,fn){const c=await pool.getConnection();try{await c.beginTransaction();const r=await fn(c);if(r.status===200)await c.commit();else await c.rollback();return r}catch(e){await c.rollback();throw e}finally{c.release()}}
async function stock(c,a,characterId,productionId){
 const [[row]]=await c.execute("SELECT quantity FROM fc_material_stock WHERE material_id='blood-bag' FOR UPDATE");
 if(!row||Number(row.quantity)>=100000000)return false;
 const next=Number(row.quantity)+1;
 await c.execute("UPDATE fc_material_stock SET quantity=? WHERE material_id='blood-bag'",[next]);
 await c.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,character_id,note) VALUES('blood-bag',1,?,'blood_production',?,?,?)",[next,a.id,characterId,'Production '+productionId]);
 return true;
}
async function thrallReserve(c,id){const [[r]]=await c.execute('SELECT reserve_points,TIMESTAMPDIFF(MICROSECOND,updated_at,UTC_TIMESTAMP(3))/3600000000 AS elapsed FROM hydra_blood_reserves WHERE character_id=? FOR UPDATE',[id]);return r?reserveAt(r.reserve_points,r.elapsed):100}
export async function bloodProductionRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');const manage=command(a);
 if(req.method==='GET'&&path==='/blood-production'){
  const [[stockRow]]=await pool.execute("SELECT quantity FROM fc_material_stock WHERE material_id='blood-bag'");
  const [npcs]=manage?await pool.execute('SELECT n.id,n.name,n.active,n.reserve_points,TIMESTAMPDIFF(MICROSECOND,n.updated_at,UTC_TIMESTAMP(3))/3600000000 AS elapsed,COALESCE(h.fed_day=UTC_DATE() AND s.controlling_faction_id='eclipse-order' AND s.strategic_state NOT IN ('destroyed','abandoned'),0) AS fed FROM hydra_blood_npc_donors n LEFT JOIN hydra_resident_homes h ON h.resident_id=n.id LEFT JOIN world_settlements s ON s.id=h.settlement_id WHERE n.id IN (SELECT id FROM hydra_household_residents WHERE assignment='blood') ORDER BY n.name'):[[]];
  const [thralls]=manage?await pool.execute("SELECT c.id,c.character_name AS name FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.collar_bound=1 AND a.is_active=1 AND a.approval_status='approved' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.archived')),'false') NOT IN ('true','1') AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.subclass_id')),'')<>'vampire' ORDER BY c.character_name"):[[]];
  const [records]=await pool.execute("SELECT p.id,p.donor_type,p.state,p.created_at,p.donor_account_id,p.requested_by,COALESCE(c.character_name,n.name) AS name FROM hydra_blood_production p LEFT JOIN characters c ON p.donor_type='thrall' AND c.id=p.donor_id LEFT JOIN hydra_blood_npc_donors n ON p.donor_type='npc' AND n.id=p.donor_id WHERE "+(manage?'1=1':'p.donor_account_id=?')+" ORDER BY (p.state='pending') DESC,p.created_at DESC LIMIT 100",manage?[]:[a.id]);
  return ok({manage,stock:Number(stockRow?.quantity||0),npcs:npcs.map(r=>({id:r.id,name:r.name,active:Boolean(r.active),fed:Boolean(r.fed),reserve:Math.floor(reserveAt(r.reserve_points,r.elapsed))})),thralls,records:records.map(({donor_account_id,requested_by,...r})=>({...r,own:donor_account_id===a.id,requested:requested_by===a.id}))});
 }
 if(req.method!=='POST'||path!=='/blood-production')return fail(404,'not_found');
 const b=await read(req);if(!b||b.confirm!==true)return fail(400,'confirmation_required');
 return tx(pool,async c=>{
  if(b.action==='register')return fail(403,'npc_recruitment_required');
  if(b.action==='npc_collect'||b.action==='npc_retire'){
   if(!manage||!uuid(b.donor_id))return fail(403,'command_required');
   const [[resident]]=await c.execute('SELECT assignment FROM hydra_household_residents WHERE id=? FOR UPDATE',[b.donor_id]);if(resident?.assignment!=='blood')return fail(409,'donor_not_assigned');
   const [[n]]=await c.execute('SELECT *,TIMESTAMPDIFF(MICROSECOND,updated_at,UTC_TIMESTAMP(3))/3600000000 AS elapsed FROM hydra_blood_npc_donors WHERE id=? FOR UPDATE',[b.donor_id]);
   if(!n||!n.active)return fail(409,'npc_unavailable');
   if(b.action==='npc_retire'){await c.execute('UPDATE hydra_blood_npc_donors SET active=0 WHERE id=?',[n.id]);await c.execute("UPDATE hydra_household_residents SET assignment='unassigned' WHERE id=?",[n.id]);return ok({saved:true})}
   const [[home]]=await c.execute("SELECT h.fed_day=UTC_DATE() AS fed FROM hydra_resident_homes h JOIN world_settlements s ON s.id=h.settlement_id WHERE h.resident_id=? AND s.controlling_faction_id='eclipse-order' AND s.strategic_state NOT IN ('destroyed','abandoned') FOR UPDATE",[n.id]);if(!home?.fed)return fail(409,'donor_requires_housing_and_food');
   const remaining=reserveAt(n.reserve_points,n.elapsed);if(!canProduce(remaining))return fail(409,'donor_reserve_insufficient');
   const id=randomUUID();if(!await stock(c,a,null,id))return fail(409,'stock_limit');
   await c.execute('UPDATE hydra_blood_npc_donors SET reserve_points=?,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[remaining-productionCost,n.id]);
   await c.execute("INSERT INTO hydra_blood_production(id,donor_type,donor_id,requested_by,state,resolved_at) VALUES(?,'npc',?,?,'completed',UTC_TIMESTAMP())",[id,n.id,a.id]);return ok({saved:true});
  }
  if(b.action==='request'){
   if(!manage||!uuid(b.donor_id))return fail(403,'command_required');
   const [[d]]=await c.execute('SELECT * FROM characters WHERE id=? FOR UPDATE',[b.donor_id]);if(!eligibleThrall(d))return fail(409,'thrall_required');
   const [[account]]=await c.execute("SELECT id FROM accounts WHERE id=? AND is_active=1 AND approval_status='approved'",[d.player_account_id]);if(!account)return fail(409,'donor_unavailable');
   const [[pending]]=await c.execute("SELECT id FROM hydra_blood_production WHERE donor_id=? AND state='pending' LIMIT 1",[d.id]);if(pending)return fail(409,'production_request_pending');
   await c.execute("INSERT INTO hydra_blood_production(id,donor_type,donor_id,donor_account_id,requested_by,state) VALUES(?,'thrall',?,?,?,'pending')",[randomUUID(),d.id,d.player_account_id,a.id]);return ok({saved:true});
  }
  if(!['accept','decline','withdraw'].includes(b.action)||!uuid(b.record_id))return fail(400,'invalid_action');
  const [[p]]=await c.execute('SELECT * FROM hydra_blood_production WHERE id=? FOR UPDATE',[b.record_id]);if(!p||p.state!=='pending')return fail(409,'request_not_pending');
  if(b.action==='withdraw'?p.requested_by!==a.id:p.donor_account_id!==a.id)return fail(403,'request_permission_required');
  if(b.action!=='accept'){await c.execute('UPDATE hydra_blood_production SET state=?,resolved_at=UTC_TIMESTAMP() WHERE id=?',[b.action==='decline'?'declined':'withdrawn',p.id]);return ok({saved:true})}
  const [[d]]=await c.execute('SELECT * FROM characters WHERE id=? FOR UPDATE',[p.donor_id]);if(!eligibleThrall(d)||d.player_account_id!==a.id)return fail(409,'thrall_required');
  const [encounters]=await c.execute("SELECT 1 FROM order_combatants c JOIN order_encounters e ON e.id=c.encounter_id WHERE c.character_id=? AND e.status IN ('active','paused') LIMIT 1",[d.id]);if(encounters.length)return fail(409,'production_unavailable_during_encounter');
  const remaining=await thrallReserve(c,d.id);if(!canProduce(remaining))return fail(409,'donor_reserve_insufficient');
  if(!await stock(c,a,d.id,p.id))return fail(409,'stock_limit');
  await c.execute('INSERT INTO hydra_blood_reserves(character_id,reserve_points,updated_at) VALUES(?,?,UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE reserve_points=VALUES(reserve_points),updated_at=VALUES(updated_at)',[d.id,remaining-productionCost]);
  await c.execute("UPDATE hydra_blood_production SET state='completed',resolved_at=UTC_TIMESTAMP() WHERE id=?",[p.id]);return ok({saved:true});
 });
}
