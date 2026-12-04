import {resolveSession} from './auth.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const valid=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=n;
const categories=['funding','business','research','expedition','branch','appointment','clearance','dispute','other'];
const kinds=['branch','petition','appointment','decree','charter'];
const idValid=v=>/^[0-9]+$/.test(String(v))&&Number.isSafeInteger(Number(v))&&Number(v)>0;
async function read(req){let size=0;const chunks=[];for await(const p of req){size+=p.length;if(size>32000)throw Object.assign(new Error('request_too_large'),{status:413});chunks.push(p)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return null}}
export function canAssignSovereign(actor){return actor.account_role==='domina'}
export function householdDecisionAllowed(actor,row){return actor.account_role==='domina'&&row.state==='submitted'&&row.author_id!==actor.id}
export function householdCanRead(actor,row,court=false){return actor.account_role==='domina'||row.author_id===actor.id||(row.kind==='petition'?court&&row.category!=='dispute'&&row.category!=='clearance':row.state==='approved'||row.kind==='charter'&&row.state==='archived')}
async function isCourt(pool,actor){const [[r]]=await pool.execute("SELECT 1 AS eligible FROM hydra_household_records h JOIN characters c ON c.id=h.character_id WHERE h.kind='appointment' AND h.category='court' AND h.state='approved' AND c.player_account_id=? LIMIT 1",[actor.id]);return !!r}
async function tx(pool,fn){const conn=await pool.getConnection();try{await conn.beginTransaction();const result=await fn(conn);if(result.status===200)await conn.commit();else await conn.rollback();return result}catch(e){await conn.rollback();throw e}finally{conn.release()}}
export async function householdAffairsRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const actor=await resolveSession(pool,req);if(!actor)return fail(401,'not_authenticated');
 const manage=actor.account_role==='domina',court=await isCourt(pool,actor);
 const seatMatch=/^\/household-affairs\/sovereigns\/([12])$/.exec(path);
 if(seatMatch&&req.method==='POST'){
  if(!canAssignSovereign(actor))return fail(403,'household_authority_required');
  const b=await read(req);
  if(!b||!(b.character_id===null||typeof b.character_id==='string'&&/^[a-f0-9-]{36}$/i.test(b.character_id)))return fail(400,'invalid_character_appointment');
  return tx(pool,async conn=>{
   const [seats]=await conn.execute('SELECT seat_number,character_id FROM hydra_sovereign_seats ORDER BY seat_number FOR UPDATE');
   const seat=seats.find(s=>Number(s.seat_number)===Number(seatMatch[1]));
   if(!seat)return fail(409,'sovereign_seat_unavailable');
   if(seat.character_id===b.character_id)return ok({saved:true});
   if(b.character_id){
    if(seats.some(s=>s.character_id===b.character_id))return fail(409,'character_already_holds_sovereign_seat');
    const [[eligible]]=await conn.execute("SELECT c.id FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.id=? AND a.is_active=1 AND a.approval_status='approved'",[b.character_id]);
    if(!eligible)return fail(400,'character_not_eligible');
   }
   await conn.execute('UPDATE hydra_sovereign_seats SET character_id=? WHERE seat_number=?',[b.character_id,seat.seat_number]);
   await conn.execute('INSERT INTO hydra_sovereign_history(seat_number,previous_character_id,new_character_id,actor_id) VALUES(?,?,?,?)',[seat.seat_number,seat.character_id,b.character_id,actor.id]);
   return ok({saved:true});
  });
 }
 if(path==='/household-affairs'&&req.method==='GET'){
  const [sovereigns]=await pool.execute('SELECT s.seat_number,s.character_id,c.character_name FROM hydra_sovereign_seats s LEFT JOIN characters c ON c.id=s.character_id ORDER BY s.seat_number');
  const [all]=await pool.execute("SELECT h.*,c.character_name FROM hydra_household_records h LEFT JOIN characters c ON c.id=h.character_id ORDER BY h.id DESC LIMIT 1000");
  const rows=all.filter(r=>householdCanRead(actor,r,court));
  const ids=rows.map(r=>Number(r.id));let comments=[],votes=[];
  if(ids.length){const marks=ids.map(()=>'?').join(',');[comments]=await pool.execute('SELECT id,record_id,detail,created_at,author_id FROM hydra_household_comments WHERE record_id IN ('+marks+') ORDER BY id',ids);[votes]=await pool.execute('SELECT record_id,vote,account_id FROM hydra_household_votes WHERE record_id IN ('+marks+')',ids)}
  const [characters]=manage?await pool.execute("SELECT c.id,c.character_name AS name FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE a.is_active=1 AND a.approval_status='approved' ORDER BY c.character_name"):[[]];
  return ok({manage,court,characters,sovereigns,records:rows.map(r=>({id:r.id,kind:r.kind,title:r.title,detail:r.detail,category:r.category,state:r.state,character_name:r.character_name,created_at:r.created_at,decided_at:r.decided_at,decision_note:r.decision_note,own:r.author_id===actor.id,comments:comments.filter(c=>Number(c.record_id)===Number(r.id)).map(c=>({id:c.id,detail:c.detail,created_at:c.created_at,own:c.author_id===actor.id})),votes:['yes','no','abstain'].map(v=>({vote:v,count:votes.filter(x=>Number(x.record_id)===Number(r.id)&&x.vote===v).length})),my_vote:votes.find(x=>Number(x.record_id)===Number(r.id)&&x.account_id===actor.id)?.vote||null}))});
 }
 if(path==='/household-affairs'&&req.method==='POST'){
  const b=await read(req);if(!kinds.includes(b?.kind)||!valid(b?.title,160)||!valid(b?.detail,12000))return fail(400,'invalid_household_record');
  if(b.kind!=='petition'&&!manage)return fail(403,'household_authority_required');
  if(b.kind==='petition'&&!categories.includes(b.category))return fail(400,'invalid_petition_category');
  if(b.kind==='appointment'&&(!['court','office'].includes(b.category)||!valid(b.character_id,36)))return fail(400,'invalid_appointment');
  return tx(pool,async conn=>{
   if(b.kind==='appointment'){const [[c]]=await conn.execute("SELECT c.id FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.id=? AND a.is_active=1 AND a.approval_status='approved'",[b.character_id]);if(!c)return fail(400,'character_not_eligible')}
   if(b.kind==='charter'){await conn.execute("UPDATE hydra_household_records SET state='archived' WHERE kind='charter' AND state='approved'")}
   const [r]=await conn.execute('INSERT INTO hydra_household_records(kind,title,detail,category,state,author_id,character_id) VALUES(?,?,?,?,?,?,?)',[b.kind,b.title.trim(),b.detail.trim(),b.kind==='petition'||b.kind==='appointment'?b.category:'',b.kind==='petition'?'submitted':'approved',actor.id,b.kind==='appointment'?b.character_id:null]);
   return ok({id:r.insertId});
  });
 }
 const match=/^\/household-affairs\/(\d+)\/(decision|comment|vote|withdraw|archive)$/.exec(path);
 if(!match||!idValid(match[1])||req.method!=='POST')return fail(404,'not_found');
 const b=await read(req);if(!b)return fail(400,'invalid_request');
 return tx(pool,async conn=>{
  const [[r]]=await conn.execute('SELECT * FROM hydra_household_records WHERE id=? FOR UPDATE',[match[1]]);
  if(!r||!householdCanRead(actor,r,court))return fail(404,'not_found');
  const action=match[2];
  if(action==='decision'){
   if(r.kind!=='petition'||!householdDecisionAllowed(actor,r))return fail(403,'decision_not_allowed');
   if(!['approved','rejected'].includes(b.state)||!valid(b.note,4000))return fail(400,'decision_note_required');
   if(b.state==='approved'&&r.category==='funding'){
    const [[fund]]=await conn.execute('SELECT f.*,c.state AS commission_state FROM hydra_workshop_funding f JOIN hydra_workshop_commissions c ON c.id=f.commission_id WHERE f.record_id=? FOR UPDATE',[r.id]);
    if(fund){
     if(fund.commission_state!=='open'||Number(fund.approved_gil)>0)return fail(409,'funding_unavailable');
     const amount=Number(fund.requested_gil);
     const [[cash]]=await conn.execute('SELECT balance FROM order_treasury WHERE id=1 FOR UPDATE');
     if(!cash||Number(cash.balance)<amount)return fail(409,'insufficient_household_funds');
     const after=Number(cash.balance)-amount;
     await conn.execute('UPDATE order_treasury SET balance=? WHERE id=1',[after]);
     await conn.execute("INSERT INTO order_treasury_ledger(direction,category,amount,balance_after,account_id,source_id,note) VALUES('expense','research',?,?,?,?,?)",[amount,after,actor.id,'workshop:'+r.id,'Workshop procurement grant #'+r.id]);
     await conn.execute('UPDATE hydra_workshop_funding SET approved_gil=? WHERE record_id=?',[amount,r.id]);
    }
   }
   if(b.state==='approved'&&r.category==='research'){
    const [[grant]]=await conn.execute('SELECT p.requested_gil,g.record_id AS funded FROM hydra_rna_petitions p LEFT JOIN hydra_rna_grants g ON g.record_id=p.record_id WHERE p.record_id=?',[r.id]);
    if(grant&&!grant.funded&&Number(grant.requested_gil)>0){
     const amount=Number(grant.requested_gil);
     const [[cash]]=await conn.execute('SELECT balance FROM order_treasury WHERE id=1 FOR UPDATE');
     if(!cash||Number(cash.balance)<amount)return fail(409,'insufficient_household_funds');
     const after=Number(cash.balance)-amount;
     await conn.execute('UPDATE order_treasury SET balance=? WHERE id=1',[after]);
     await conn.execute("INSERT INTO order_treasury_ledger(direction,category,amount,balance_after,account_id,source_id,note) VALUES('expense','research',?,?,?,?,?)",[amount,after,actor.id,'rna:'+r.id,'Research grant #'+r.id]);
     await conn.execute('INSERT INTO hydra_rna_grants(record_id,amount) VALUES(?,?)',[r.id,amount]);
    }
   }
   await conn.execute('UPDATE hydra_household_records SET state=?,reviewer_id=?,decision_note=?,decided_at=UTC_TIMESTAMP() WHERE id=?',[b.state,actor.id,b.note.trim(),r.id]);
  }else if(action==='withdraw'){
   if(r.kind!=='petition'||r.state!=='submitted'||r.author_id!==actor.id)return fail(403,'withdrawal_not_allowed');
   await conn.execute("UPDATE hydra_household_records SET state='withdrawn' WHERE id=?",[r.id]);
  }else if(action==='archive'){
   if(!manage||r.state!=='approved'||!['branch','appointment','decree'].includes(r.kind))return fail(403,'archive_not_allowed');
   await conn.execute("UPDATE hydra_household_records SET state='archived',reviewer_id=?,decided_at=UTC_TIMESTAMP() WHERE id=?",[actor.id,r.id]);
  }else if(action==='comment'){
   if(r.kind!=='petition'||r.state!=='submitted'||!valid(b.detail,4000))return fail(400,'comment_not_allowed');
   await conn.execute('INSERT INTO hydra_household_comments(record_id,author_id,detail) VALUES(?,?,?)',[r.id,actor.id,b.detail.trim()]);
  }else if(action==='vote'){
   if(!court||r.kind!=='petition'||r.state!=='submitted'||r.author_id===actor.id||['dispute','clearance'].includes(r.category)||!['yes','no','abstain'].includes(b.vote))return fail(403,'advisory_vote_not_allowed');
   await conn.execute('INSERT INTO hydra_household_votes(record_id,account_id,vote) VALUES(?,?,?) ON DUPLICATE KEY UPDATE vote=VALUES(vote)',[r.id,actor.id,b.vote]);
  }
  return ok({saved:true});
 });
}
