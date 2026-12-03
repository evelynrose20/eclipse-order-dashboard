import {randomUUID} from 'node:crypto';
import {resolveSession} from './auth.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const uuid=s=>typeof s==='string'&&/^[0-9a-f-]{36}$/i.test(s);
const json=v=>typeof v==='string'?JSON.parse(v):v;
export const STAGES=['The Choosing','The Severance','The Dying','The Long Night','The Awakening','The Recognition'];
export function bothApproved(seats,votes){return seats.length===2&&seats.every(s=>s.character_id&&s.player_account_id)&&seats[0].player_account_id!==seats[1].player_account_id&&seats.every(s=>votes.some(v=>v.character_id===s.character_id&&v.account_id===s.player_account_id))}
async function seats(c){const [r]=await c.execute("SELECT s.seat_number,s.character_id,c.player_account_id FROM hydra_sovereign_seats s JOIN characters c ON c.id=s.character_id JOIN accounts a ON a.id=c.player_account_id WHERE a.is_active=1 AND a.approval_status='approved' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.archived')),'false') NOT IN ('true','1') ORDER BY s.seat_number");return r}
async function read(req){let n=0,parts=[];for await(const p of req){n+=p.length;if(n>16000)throw Object.assign(new Error('request_too_large'),{status:413});parts.push(p)}try{return JSON.parse(Buffer.concat(parts))}catch{return null}}
async function tx(pool,fn){const c=await pool.getConnection();try{await c.beginTransaction();const r=await fn(c);if(r.status===200)await c.commit();else await c.rollback();return r}catch(e){await c.rollback();throw e}finally{c.release()}}
export async function secondBirthRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');
 const current=await seats(pool),seat=current.find(s=>s.player_account_id===a.id);
 if(path==='/second-birth'&&req.method==='GET'){
  const [own]=await pool.execute('SELECT id,character_name AS name,sheet_json,collar_bound FROM characters WHERE player_account_id=?',[a.id]);
  const sources=own.filter(r=>!r.collar_bound&&!json(r.sheet_json).archived&&json(r.sheet_json).subclass_id==='vampire').map(({id,name})=>({id,name}));
  const [targets]=sources.length?await pool.execute("SELECT c.id,c.character_name AS name FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.player_account_id<>? AND a.is_active=1 AND a.approval_status='approved' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.archived')),'false') NOT IN ('true','1') AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.subclass_id')),'')<>'vampire' ORDER BY c.character_name",[a.id]):[[]];
  const [rows]=await pool.execute("SELECT r.*,c.character_name AS candidate_name,s.character_name AS sponsor_name FROM hydra_second_birth r JOIN characters c ON c.id=r.candidate_id JOIN characters s ON s.id=r.sponsor_id WHERE "+(seat?'1=1':'(r.candidate_account_id=? OR r.sponsor_account_id=?)')+" ORDER BY r.updated_at DESC",seat?[]:[a.id,a.id]);
  return ok({sources,targets,sovereign:Boolean(seat),records:rows.map(r=>({id:r.id,candidate_id:r.candidate_id,sponsor_id:r.sponsor_id,candidate_name:r.candidate_name,sponsor_name:r.sponsor_name,stage:Number(r.stage),state:r.state,own:r.candidate_account_id===a.id,sponsor:r.sponsor_account_id===a.id,approved:current.filter(s=>json(r.approvals).some(v=>v.character_id===s.character_id&&v.account_id===s.player_account_id)).length,myApproval:json(r.approvals).some(v=>v.account_id===a.id&&v.character_id===seat?.character_id)}))});
 }
 if(req.method!=='POST')return fail(404,'not_found');const b=await read(req);if(!b||b.confirm!==true)return fail(400,'confirmation_required');
 return tx(pool,async c=>{
  if(path==='/second-birth'&&b.action==='request'){
   if(!uuid(b.sponsor_id)||!uuid(b.candidate_id)||b.sponsor_id===b.candidate_id)return fail(400,'invalid_characters');
   const [rows]=await c.execute('SELECT * FROM characters WHERE id IN (?,?) ORDER BY id FOR UPDATE',[b.sponsor_id,b.candidate_id]);const s=rows.find(r=>r.id===b.sponsor_id),d=rows.find(r=>r.id===b.candidate_id);
   if(!s||!d||s.player_account_id!==a.id||s.collar_bound||d.player_account_id===a.id||!d.player_account_id||json(s.sheet_json).subclass_id!=='vampire'||json(d.sheet_json).subclass_id==='vampire'||json(s.sheet_json).archived||json(d.sheet_json).archived)return fail(403,'candidate_unavailable');
   const [[existing]]=await c.execute("SELECT id FROM hydra_second_birth WHERE candidate_id=? AND state IN ('pending','active','paused') LIMIT 1",[d.id]);if(existing)return fail(409,'rite_already_pending');
   await c.execute('INSERT INTO hydra_second_birth(id,candidate_id,sponsor_id,candidate_account_id,sponsor_account_id,approvals) VALUES(?,?,?,?,?,?)',[randomUUID(),d.id,s.id,d.player_account_id,a.id,'[]']);return ok({saved:true});
  }
  const m=/^\/second-birth\/([a-f0-9-]{36})$/.exec(path);if(!m)return fail(404,'not_found');
  const [[r]]=await c.execute('SELECT * FROM hydra_second_birth WHERE id=? FOR UPDATE',[m[1]]);if(!r)return fail(404,'not_found');
  const [[d]]=await c.execute('SELECT * FROM characters WHERE id=? FOR UPDATE',[r.candidate_id]);if(!d||d.player_account_id!==r.candidate_account_id)return fail(409,'candidate_changed');
  const own=r.candidate_account_id===a.id,sponsor=r.sponsor_account_id===a.id,stage=Number(r.stage);const liveSeats=await seats(c),voter=liveSeats.find(s=>s.player_account_id===a.id);
  if(!own&&!sponsor&&!voter)return fail(404,'not_found');
  let state=r.state,next=stage,votes=json(r.approvals);
  if(b.action==='withdraw'&&own&&['pending','active','paused'].includes(state)){state='withdrawn';votes=[]}
  else if(b.action==='decline'&&own&&state==='pending'){state='declined'}
  else if(b.action==='consent'&&own&&state==='pending'){state='active'}
  else if(b.action==='pause'&&own&&state==='active'){state='paused';votes=[]}
  else if(b.action==='resume'&&own&&state==='paused'){state='active'}
  else if(b.action==='withdraw'&&sponsor&&state==='pending'){state='withdrawn'}
  else if(b.action==='refuse'&&voter&&state==='active'&&[1,6].includes(stage)){state='declined';votes=[]}
  else if(b.action==='approve'&&voter&&state==='active'&&[1,6].includes(stage)){
   if(own)return fail(403,'candidate_cannot_approve');
   votes=votes.filter(v=>v.account_id!==a.id);votes.push({character_id:voter.character_id,account_id:a.id});
   if(bothApproved(liveSeats,votes)){
    if(stage===1){next=2;votes=[]}
    else{
     if(d.collar_bound)return fail(409,'complete_consented_unbinding_first');
     const data=json(d.sheet_json);if(data.archived||data.subclass_id==='vampire')return fail(409,'candidate_unavailable');
     await c.execute('UPDATE characters SET sheet_json=? WHERE id=?',[JSON.stringify({...data,subclass_id:'vampire',blood_thirst:0,blood_thirst_at:new Date().toISOString()}),d.id]);state='completed';
    }
   }
  }else if(b.action==='advance'&&voter&&state==='active'&&stage>=2&&stage<6){next=stage+1;votes=[]}
  else if(b.action==='failed'&&own&&state==='active'&&[3,4,5].includes(stage)){state='failed';votes=[]}
  else return fail(403,'rite_action_not_allowed');
  await c.execute('UPDATE hydra_second_birth SET stage=?,state=?,approvals=? WHERE id=?',[next,state,JSON.stringify(votes),r.id]);
  await c.execute('INSERT INTO audit_log(actor_account_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?)',[a.id,'second_birth_'+b.action,'character',d.id,JSON.stringify({rite_id:r.id,stage:next,state})]);return ok({saved:true});
 });
}
