import {resolveSession} from './auth.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const valid=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=n;
export const supplyTransitions={planned:['in_transit','cancelled'],in_transit:['held','delivered','cancelled'],held:['in_transit','cancelled'],delivered:[],cancelled:[]};
export function canManageSupply(actor){return ['domina','high_command'].includes(actor?.account_role)}
async function read(req){let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>24000)return null;chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return null}}
export async function hydraSupplyRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const actor=await resolveSession(pool,req);if(!actor)return fail(401,'not_authenticated');
 if(!canManageSupply(actor))return fail(403,'household_authority_required');
 if(path==='/hydra-supply'&&req.method==='GET'){
  const [shipments]=await pool.execute('SELECT id,title,supplier,destination,transport,cargo,notes,due_at,state,created_at,delivered_at FROM hydra_supply_shipments ORDER BY id DESC');
  const [history]=await pool.execute('SELECT id,shipment_id,state,note,created_at FROM hydra_supply_history ORDER BY id DESC LIMIT 1000');
  return ok({shipments,history});
 }
 const b=await read(req);if(!b)return fail(400,'invalid_request');
 const db=await pool.getConnection();
 try{
  await db.beginTransaction();
  let result;
  if(path==='/hydra-supply'&&req.method==='POST'){
   const due=new Date(b.due_at);
   if(!valid(b.title,160)||!valid(b.supplier,160)||!valid(b.destination,160)||!valid(b.cargo,4000)||!['caravan','airship','courier','collection'].includes(b.transport)||typeof b.notes!=='string'||b.notes.length>4000||!Number.isFinite(due.getTime())||due.getTime()<=Date.now())result=fail(400,'invalid_shipment');
   else{
    const [r]=await db.execute('INSERT INTO hydra_supply_shipments(title,supplier,destination,transport,cargo,notes,due_at,actor_id) VALUES(?,?,?,?,?,?,?,?)',[b.title.trim(),b.supplier.trim(),b.destination.trim(),b.transport,b.cargo.trim(),b.notes.trim(),due.toISOString().slice(0,19).replace('T',' '),actor.id]);
    await db.execute("INSERT INTO hydra_supply_history(shipment_id,state,note,actor_id) VALUES(?,'planned','Shipment arranged',?)",[r.insertId,actor.id]);result=ok({id:r.insertId});
   }
  }else{
   const m=/^\/hydra-supply\/(\d+)\/state$/.exec(path);
   if(!m||req.method!=='POST')result=fail(404,'not_found');
   else{
    const [[r]]=await db.execute('SELECT id,state,due_at FROM hydra_supply_shipments WHERE id=? FOR UPDATE',[m[1]]);
    if(!r)result=fail(404,'not_found');
    else if(!supplyTransitions[r.state]?.includes(b.state))result=fail(409,'invalid_shipment_transition');
    else if(b.state==='delivered'&&new Date(r.due_at).getTime()>Date.now())result=fail(409,'shipment_not_due');
    else if(typeof b.note!=='string'||b.note.length>500)result=fail(400,'invalid_note');
    else{
     await db.execute("UPDATE hydra_supply_shipments SET state=?,delivered_at=IF(?='delivered',UTC_TIMESTAMP(),delivered_at) WHERE id=?",[b.state,b.state,r.id]);
     await db.execute('INSERT INTO hydra_supply_history(shipment_id,state,note,actor_id) VALUES(?,?,?,?)',[r.id,b.state,b.note.trim(),actor.id]);result=ok({saved:true});
    }
   }
  }
  if(result.status===200)await db.commit();else await db.rollback();return result;
 }catch(e){await db.rollback();throw e}finally{db.release()}
}
