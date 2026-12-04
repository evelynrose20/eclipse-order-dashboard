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
  const [materials]=await pool.query('SELECT s.*,m.name FROM hydra_supply_materials s JOIN fc_materials m ON m.id=s.material_id');
  const [funding]=await pool.query("SELECT f.record_id,f.commission_id,f.approved_gil,c.title,COALESCE((SELECT SUM(p.cost) FROM hydra_workshop_procurement p JOIN hydra_supply_shipments s ON s.id=p.shipment_id WHERE p.funding_id=f.record_id AND s.state<>'cancelled'),0) AS committed FROM hydra_workshop_funding f JOIN hydra_household_records h ON h.id=f.record_id JOIN hydra_workshop_commissions c ON c.id=f.commission_id WHERE h.state='approved' AND NOT EXISTS(SELECT 1 FROM hydra_workshop_funding_closures z WHERE z.record_id=f.record_id)");
  return ok({shipments:shipments.map(s=>({...s,materials:materials.filter(m=>String(m.shipment_id)===String(s.id))})),history,funding});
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
    const items=b.materials??[];
    if(!Array.isArray(items)||items.length>30||new Set(items.map(i=>i?.material_id)).size!==items.length||items.some(i=>!i||typeof i.material_id!=='string'||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>1000000)){await db.rollback();return fail(400,'invalid_material_manifest')}
    for(const i of items){const [[m]]=await db.execute('SELECT id FROM fc_materials WHERE id=?',[i.material_id]);if(!m){await db.rollback();return fail(400,'unknown_material')}}
    const fundingId=b.funding_id?Number(b.funding_id):null,cost=Number(b.cost||0);
    if(!Number.isSafeInteger(cost)||cost<0||cost>100000000||(!fundingId&&cost)|| (fundingId&&(!Number.isSafeInteger(fundingId)||cost<1||!items.length))){await db.rollback();return fail(400,'invalid_procurement_cost')}
    if(fundingId){
     const [[fund]]=await db.execute("SELECT f.approved_gil FROM hydra_workshop_funding f JOIN hydra_household_records h ON h.id=f.record_id WHERE f.record_id=? AND h.state='approved' FOR UPDATE",[fundingId]);
     const [[closed]]=await db.execute('SELECT record_id FROM hydra_workshop_funding_closures WHERE record_id=? FOR UPDATE',[fundingId]);
     if(closed){await db.rollback();return fail(409,'funding_already_closed')}
     const [[used]]=await db.execute("SELECT COALESCE(SUM(p.cost),0) AS n FROM hydra_workshop_procurement p JOIN hydra_supply_shipments s ON s.id=p.shipment_id WHERE p.funding_id=? AND s.state<>'cancelled'",[fundingId]);
     if(!fund||cost>Number(fund.approved_gil)-Number(used.n)){await db.rollback();return fail(409,'procurement_budget_insufficient')}
    }
    const [r]=await db.execute('INSERT INTO hydra_supply_shipments(title,supplier,destination,transport,cargo,notes,due_at,actor_id) VALUES(?,?,?,?,?,?,?,?)',[b.title.trim(),b.supplier.trim(),b.destination.trim(),b.transport,b.cargo.trim(),b.notes.trim(),due.toISOString().slice(0,19).replace('T',' '),actor.id]);
    for(const i of items)await db.execute('INSERT INTO hydra_supply_materials(shipment_id,material_id,quantity) VALUES(?,?,?)',[r.insertId,i.material_id,i.quantity]);
    if(fundingId)await db.execute('INSERT INTO hydra_workshop_procurement(shipment_id,funding_id,cost) VALUES(?,?,?)',[r.insertId,fundingId,cost]);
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
     if(b.state==='delivered'){
      const [items]=await db.execute('SELECT material_id,quantity FROM hydra_supply_materials WHERE shipment_id=? ORDER BY material_id',[r.id]);
      for(const i of items){
       await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[i.material_id]);
       const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[i.material_id]);
       const next=Number(stock.quantity)+Number(i.quantity);
       if(next>100000000){await db.rollback();return fail(409,'stock_limit')}
       await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[next,i.material_id]);
       await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,'craft_output',?,?)",[i.material_id,i.quantity,next,actor.id,'Procurement shipment #'+r.id]);
      }
     }
     await db.execute("UPDATE hydra_supply_shipments SET state=?,delivered_at=IF(?='delivered',UTC_TIMESTAMP(),delivered_at) WHERE id=?",[b.state,b.state,r.id]);
     await db.execute('INSERT INTO hydra_supply_history(shipment_id,state,note,actor_id) VALUES(?,?,?,?)',[r.id,b.state,b.note.trim(),actor.id]);result=ok({saved:true});
    }
   }
  }
  if(result.status===200)await db.commit();else await db.rollback();return result;
 }catch(e){await db.rollback();throw e}finally{db.release()}
}
