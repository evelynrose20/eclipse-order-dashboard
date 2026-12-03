import {randomUUID} from 'node:crypto';
import {resolveSession} from './auth.js';
import {vampireStatus,vampireAction,vampireThirst} from './vampire.js';
const uuid=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/i.test(v);
const fail=(status,error)=>({status,body:{error}}),ok=body=>({status:200,body});
const sheet=r=>typeof r.sheet_json==='string'?JSON.parse(r.sheet_json):r.sheet_json;
const command=a=>['domina','high_command'].includes(a.account_role);
const owner=(a,r)=>r?.player_account_id===a.id;
export const reserveAt=(value=100,elapsed=0,isVampire=false)=>Math.min(100,Math.max(0,Number(value))+(isVampire?0:Math.max(0,Number(elapsed)||0)*2));
export const canResolveFeeding=(a,r)=>r.state==='pending'&&a.id===r.donor_account_id;
async function read(req){let n=0,chunks=[];for await(const p of req){n+=p.length;if(n>16384)throw Object.assign(new Error('request_too_large'),{status:413});chunks.push(p)}try{return JSON.parse(Buffer.concat(chunks))}catch{return null}}
async function tx(pool,fn){const c=await pool.getConnection();try{await c.beginTransaction();const r=await fn(c);if(r.status===200)await c.commit();else await c.rollback();return r}catch(e){await c.rollback();throw e}finally{c.release()}}
async function lock(c,id){const [[r]]=await c.execute('SELECT * FROM characters WHERE id=? FOR UPDATE',[id]);return r}
async function activeEncounter(c,ids){const [r]=await c.execute('SELECT 1 FROM order_combatants c JOIN order_encounters e ON e.id=c.encounter_id WHERE c.character_id IN ('+ids.map(()=>'?').join(',')+') AND e.status IN ("active","paused") LIMIT 1',ids);return r.length>0}
async function reserve(c,id,write=false,isVampire=false){const [[r]]=await c.execute('SELECT reserve_points,TIMESTAMPDIFF(MICROSECOND,updated_at,UTC_TIMESTAMP(3))/3600000000 AS elapsed FROM hydra_blood_reserves WHERE character_id=?'+(write?' FOR UPDATE':''),[id]);return r?reserveAt(r.reserve_points,r.elapsed,isVampire):100}
async function replenishVampireReserve(c,id,amount){const current=await reserve(c,id,true,true);await c.execute('INSERT INTO hydra_blood_reserves(character_id,reserve_points,updated_at) VALUES(?,?,UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE reserve_points=VALUES(reserve_points),updated_at=VALUES(updated_at)',[id,Math.min(100,current+amount)])}
async function audit(c,a,id,action,details){await c.execute('INSERT INTO audit_log(actor_account_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?)',[a.id,action,'character',id,JSON.stringify(details)])}
export async function bloodFeedingRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');
 const m=/^\/characters\/([a-f0-9-]{36})\/blood-feeding$/.exec(path);if(!m)return fail(404,'not_found');const id=m[1];
 if(req.method==='GET'){
  const [[r]]=await pool.execute('SELECT * FROM characters WHERE id=?',[id]);if(!r||!owner(a,r)&&!command(a))return fail(404,'character_not_found');
  const own=owner(a,r),vampire=own&&!r.collar_bound&&sheet(r).subclass_id==='vampire'&&!sheet(r).archived;
  const [[bag]]=await pool.execute("SELECT quantity FROM character_reserved_materials WHERE character_id=? AND material_id='blood-bag'",[id]);
  const [[stock]]=command(a)?await pool.execute("SELECT quantity FROM fc_material_stock WHERE material_id='blood-bag'"):[[null]];
  const [requests]=own?await pool.execute("SELECT q.id,q.state,q.vampire_id,q.donor_id,v.character_name AS vampire_name,d.character_name AS donor_name FROM hydra_blood_requests q JOIN characters v ON v.id=q.vampire_id JOIN characters d ON d.id=q.donor_id WHERE (q.vampire_id=? AND q.requester_id=?) OR (q.donor_id=? AND q.donor_account_id=?) ORDER BY q.created_at DESC LIMIT 100",[id,a.id,id,a.id]):[[]];
  const [targets]=vampire?await pool.execute("SELECT c.id,c.character_name AS name,c.collar_bound FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.id<>? AND c.player_account_id<>? AND a.is_active=1 AND a.approval_status='approved' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.archived')),'false') NOT IN ('true','1') ORDER BY c.character_name",[id,a.id]):[[]];
  return ok({bags:Number(bag?.quantity||0),stock:command(a)?Number(stock?.quantity||0):null,reserve:own?Math.round(await reserve(pool,id,false,sheet(r).subclass_id==='vampire')):null,reserve_regenerates:own?sheet(r).subclass_id!=='vampire':null,requests,targets,vampire});
 }
 if(req.method!=='POST')return fail(404,'not_found');const b=await read(req);if(!b||b.confirm!==true)return fail(400,'confirmation_required');
 return tx(pool,async c=>{
  if(['accept','decline','withdraw'].includes(b.action)){
   if(!uuid(b.request_id))return fail(400,'invalid_request');
   const [[q]]=await c.execute('SELECT * FROM hydra_blood_requests WHERE id=? FOR UPDATE',[b.request_id]);
   if(!q||q.state!=='pending')return fail(409,'request_not_pending');
   const donorSide=id===q.donor_id&&canResolveFeeding(a,q),sourceSide=id===q.vampire_id&&a.id===q.requester_id;
   if(b.action==='withdraw'?!sourceSide:!donorSide)return fail(403,'request_permission_required');
   if(b.action!=='accept'){await c.execute('UPDATE hydra_blood_requests SET state=?,resolved_at=UTC_TIMESTAMP() WHERE id=?',[b.action==='decline'?'declined':'withdrawn',q.id]);return ok({saved:true})}
   const sorted=[q.vampire_id,q.donor_id].sort(),rows={};for(const key of sorted)rows[key]=await lock(c,key);
   const v=rows[q.vampire_id],d=rows[q.donor_id];if(!v||!d||v.player_account_id!==q.requester_id||d.player_account_id!==a.id||v.collar_bound||sheet(v).archived||sheet(d).archived)return fail(409,'character_unavailable');
   if(await activeEncounter(c,sorted))return fail(409,'feeding_unavailable_during_encounter');
   const vs=sheet(v),ds=sheet(d),now=Date.now();if(!vampireStatus(vs,now)||vampireThirst(vs.blood_thirst,vs.blood_thirst_at,now)<35)return fail(409,'insufficient_thirst');
   const remaining=await reserve(c,d.id,true,ds.subclass_id==='vampire');if(remaining<35)return fail(409,'donor_reserve_insufficient');
   vs.blood_thirst=vampireThirst(vs.blood_thirst,vs.blood_thirst_at,now)-35;vs.blood_thirst_at=new Date(now).toISOString();
   await c.execute('UPDATE characters SET sheet_json=? WHERE id=?',[JSON.stringify(vs),v.id]);
   await replenishVampireReserve(c,v.id,35);
   await c.execute('INSERT INTO hydra_blood_reserves(character_id,reserve_points,updated_at) VALUES(?,?,UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE reserve_points=VALUES(reserve_points),updated_at=VALUES(updated_at)',[d.id,remaining-35]);
   await c.execute("UPDATE hydra_blood_requests SET state='completed',resolved_at=UTC_TIMESTAMP() WHERE id=?",[q.id]);
   await audit(c,a,v.id,'vampire_donor_feeding',{request_id:q.id});return ok({saved:true});
  }
  const r=await lock(c,id);if(!r||sheet(r).archived)return fail(404,'character_not_found');
  if(b.action==='stock'){
   if(!command(a)||!Number.isInteger(b.quantity)||b.quantity<1||b.quantity>100||typeof b.note!=='string'||!b.note.trim()||b.note.length>200)return fail(400,'stock_receipt_requires_authority_and_note');
   const [[stock]]=await c.execute("SELECT quantity FROM fc_material_stock WHERE material_id='blood-bag' FOR UPDATE");const next=Number(stock?.quantity||0)+b.quantity;if(!stock||next>100000000)return fail(409,'stock_limit');
   await c.execute("UPDATE fc_material_stock SET quantity=? WHERE material_id='blood-bag'",[next]);
   await c.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,character_id,note) VALUES('blood-bag',?,?,'blood_receipt',?,NULL,?)",[b.quantity,next,a.id,b.note.trim()]);return ok({saved:true});
  }
  if(b.action==='issue'){
   if(!command(a)||!Number.isInteger(b.quantity)||b.quantity<1||b.quantity>100)return fail(403,'invalid_issue');
   const [[stock]]=await c.execute("SELECT quantity FROM fc_material_stock WHERE material_id='blood-bag' FOR UPDATE");if(Number(stock?.quantity||0)<b.quantity)return fail(409,'blood_bag_stock_insufficient');
   await c.execute("INSERT IGNORE INTO character_reserved_materials(character_id,material_id,quantity) VALUES(?,'blood-bag',0)",[id]);
   const [[bag]]=await c.execute("SELECT quantity FROM character_reserved_materials WHERE character_id=? AND material_id='blood-bag' FOR UPDATE",[id]);
   const next=Number(bag.quantity)+b.quantity;if(next>100000000)return fail(409,'reserved_stock_limit');
   await c.execute("UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id='blood-bag'",[b.quantity]);
   await c.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,character_id,note) VALUES('blood-bag',?,?,'blood_issue',?,?,'Issued to character')",[-b.quantity,Number(stock.quantity)-b.quantity,a.id,id]);
   await c.execute("UPDATE character_reserved_materials SET quantity=? WHERE character_id=? AND material_id='blood-bag'",[next,id]);
   await c.execute("INSERT INTO character_reserved_material_ledger(character_id,material_id,action,quantity,balance_after) VALUES(?,'blood-bag','blood_issue',?,?)",[id,b.quantity,next]);
   await audit(c,a,id,'blood_bag_issue',{quantity:b.quantity});return ok({saved:true});
  }
  if(!owner(a,r)||r.collar_bound||!vampireStatus(sheet(r)))return fail(403,'vampire_owner_required');
  if(b.action==='request'){
   if(!uuid(b.donor_id)||b.donor_id===id)return fail(400,'invalid_donor');
   const [[d]]=await c.execute("SELECT c.* FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.id=? AND a.is_active=1 AND a.approval_status='approved'",[b.donor_id]);
   if(!d||d.player_account_id===a.id||sheet(d).archived)return fail(409,'donor_unavailable');
   const [[pending]]=await c.execute("SELECT id FROM hydra_blood_requests WHERE vampire_id=? AND state='pending' LIMIT 1",[id]);if(pending)return fail(409,'feeding_request_pending');
   if(vampireStatus(sheet(r)).thirst<35)return fail(409,'insufficient_thirst');
   await c.execute('INSERT INTO hydra_blood_requests(id,vampire_id,donor_id,requester_id,donor_account_id) VALUES(?,?,?,?,?)',[randomUUID(),id,d.id,a.id,d.player_account_id]);return ok({saved:true});
  }
  if(b.action==='bag'){
   if(await activeEncounter(c,[id]))return fail(409,'feeding_unavailable_during_encounter');
   const result=vampireAction(sheet(r),'feed');if(result.error)return fail(409,result.error);
   const [[bag]]=await c.execute("SELECT quantity FROM character_reserved_materials WHERE character_id=? AND material_id='blood-bag' FOR UPDATE",[id]);if(!bag||Number(bag.quantity)<1)return fail(409,'blood_bag_required');
   const next=Number(bag.quantity)-1;await c.execute("UPDATE character_reserved_materials SET quantity=? WHERE character_id=? AND material_id='blood-bag'",[next,id]);
   await c.execute("INSERT INTO character_reserved_material_ledger(character_id,material_id,action,quantity,balance_after) VALUES(?,'blood-bag','blood_consume',1,?)",[id,next]);
   await c.execute('UPDATE characters SET sheet_json=? WHERE id=?',[JSON.stringify(result.sheet),id]);await replenishVampireReserve(c,id,25);await audit(c,a,id,'vampire_blood_bag',{remaining:next});return ok({saved:true});
  }
  return fail(400,'invalid_action');
 });
}
