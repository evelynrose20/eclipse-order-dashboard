import {resolveSession} from './auth.js';
import {workshopCharacterAllowed} from './workshop-eligibility.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const valid=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=n;
const material=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=48;
const quantity=n=>Number.isInteger(n)&&n>0&&n<=1000000;
export function validCommission(b){return !!b&&valid(b.title,160)&&typeof b.description==='string'&&b.description.length<=2000&&Array.isArray(b.items)&&b.items.length>0&&b.items.length<=30&&b.items.every(i=>i&&material(i.material_id)&&quantity(i.quantity))&&new Set(b.items.map(i=>i.material_id)).size===b.items.length}
export function contributionAllowed(required,contributed,available,requested){return quantity(requested)&&requested<=Number(required)-Number(contributed)&&requested<=Number(available)}
async function read(req){let s='',size=0;for await(const c of req){size+=c.length;if(size>16000)return null;s+=c}try{return JSON.parse(s)}catch{return null}}
export async function workshopCommissionsRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const actor=await resolveSession(pool,req);if(!actor)return fail(401,'not_authenticated');
 const manage=['domina','high_command'].includes(actor.account_role);
 if(path==='/workshop/commissions'&&req.method==='GET'){
  const [records]=await pool.query('SELECT id,title,description,state,created_at FROM hydra_workshop_commissions ORDER BY id DESC');
  const [items]=await pool.query('SELECT i.*,m.name FROM hydra_workshop_commission_items i JOIN fc_materials m ON m.id=i.material_id ORDER BY i.material_id');
  const [history]=await pool.query('SELECT c.id,c.commission_id,c.material_id,c.quantity,c.created_at,a.display_name FROM hydra_workshop_commission_contributions c JOIN accounts a ON a.id=c.account_id ORDER BY c.id DESC LIMIT 500');
  const [funding]=await pool.execute("SELECT f.record_id,f.commission_id,f.requested_gil,f.approved_gil,h.state,z.closed_at,z.refunded_gil,COALESCE((SELECT SUM(p.cost) FROM hydra_workshop_procurement p JOIN hydra_supply_shipments s ON s.id=p.shipment_id WHERE p.funding_id=f.record_id AND s.state='delivered'),0) AS spent_gil,COALESCE((SELECT COUNT(*) FROM hydra_workshop_procurement p JOIN hydra_supply_shipments s ON s.id=p.shipment_id WHERE p.funding_id=f.record_id AND s.state IN ('planned','in_transit','held')),0) AS active_shipments FROM hydra_workshop_funding f JOIN hydra_household_records h ON h.id=f.record_id LEFT JOIN hydra_workshop_funding_closures z ON z.record_id=f.record_id WHERE h.author_id=? OR ?=1",[actor.id,manage?1:0]);
  return ok({manage,funding,records:records.map(r=>({...r,items:items.filter(i=>String(i.commission_id)===String(r.id)),history:history.filter(h=>String(h.commission_id)===String(r.id))}))});
 }
 if(req.method!=='POST')return fail(404,'not_found');
 const b=await read(req);if(!b)return fail(400,'invalid_request');
 const db=await pool.getConnection();
 try{
  await db.beginTransaction();
  const run=async()=>{
   if(path==='/workshop/commissions'){
    if(!manage)return fail(403,'command_required');
    if(!validCommission(b))return fail(400,'invalid_commission');
    const [found]=await db.execute('SELECT id FROM fc_materials WHERE id IN ('+b.items.map(()=>'?').join(',')+')',b.items.map(i=>i.material_id));
    if(found.length!==b.items.length)return fail(400,'unknown_material');
    const [r]=await db.execute('INSERT INTO hydra_workshop_commissions(title,description,created_by) VALUES(?,?,?)',[b.title.trim(),b.description.trim(),actor.id]);
    for(const i of b.items)await db.execute('INSERT INTO hydra_workshop_commission_items(commission_id,material_id,required_quantity) VALUES(?,?,?)',[r.insertId,i.material_id,i.quantity]);
    return ok({id:r.insertId});
   }
   const closeGrant=/^\/workshop\/commissions\/funding\/(\d+)\/close$/.exec(path);
   if(closeGrant){
    if(!manage)return fail(403,'command_required');
    const [[fund]]=await db.execute("SELECT f.approved_gil,h.state FROM hydra_workshop_funding f JOIN hydra_household_records h ON h.id=f.record_id WHERE f.record_id=? FOR UPDATE",[closeGrant[1]]);
    if(!fund||fund.state!=='approved')return fail(409,'funding_not_approved');
    const [[closed]]=await db.execute('SELECT record_id FROM hydra_workshop_funding_closures WHERE record_id=? FOR UPDATE',[closeGrant[1]]);
    if(closed)return fail(409,'funding_already_closed');
    const [shipments]=await db.execute('SELECT p.cost,s.state FROM hydra_workshop_procurement p JOIN hydra_supply_shipments s ON s.id=p.shipment_id WHERE p.funding_id=? FOR UPDATE',[closeGrant[1]]);
    if(shipments.some(s=>!['delivered','cancelled'].includes(s.state)))return fail(409,'funding_has_active_shipments');
    const spent=shipments.filter(s=>s.state==='delivered').reduce((sum,s)=>sum+Number(s.cost),0);
    const refund=Number(fund.approved_gil)-spent;
    if(!Number.isSafeInteger(refund)||refund<0)return fail(409,'invalid_funding_balance');
    if(refund){
     const [[cash]]=await db.execute('SELECT balance FROM order_treasury WHERE id=1 FOR UPDATE');
     const after=Number(cash?.balance)+refund;
     if(!Number.isSafeInteger(after))return fail(409,'treasury_limit');
     await db.execute('UPDATE order_treasury SET balance=? WHERE id=1',[after]);
     await db.execute("INSERT INTO order_treasury_ledger(direction,category,amount,balance_after,account_id,source_id,note) VALUES('income','research',?,?,?,?,?)",[refund,after,actor.id,'workshop-refund:'+closeGrant[1],'Unused workshop procurement grant returned']);
    }
    await db.execute('INSERT INTO hydra_workshop_funding_closures(record_id,spent_gil,refunded_gil,closed_by) VALUES(?,?,?,?)',[closeGrant[1],spent,refund,actor.id]);
    return ok({refunded_gil:refund,spent_gil:spent});
   }
   const fundMatch=/^\/workshop\/commissions\/(\d+)\/funding$/.exec(path);
   if(fundMatch){
    if(!manage)return fail(403,'command_required');
    if(!Number.isInteger(b.gil)||b.gil<1||b.gil>100000000||!valid(b.detail,4000))return fail(400,'invalid_funding');
    const [[commission]]=await db.execute('SELECT id,title,state FROM hydra_workshop_commissions WHERE id=? FOR UPDATE',[fundMatch[1]]);
    if(!commission||commission.state!=='open')return fail(409,'commission_not_open');
    const [record]=await db.execute("INSERT INTO hydra_household_records(kind,title,detail,category,state,author_id) VALUES('petition',?,?,'funding','submitted',?)",['Workshop commission #'+commission.id+' funding','Requested gil: '+b.gil+'\n'+b.detail.trim(),actor.id]);
    await db.execute('INSERT INTO hydra_workshop_funding(record_id,commission_id,requested_gil) VALUES(?,?,?)',[record.insertId,commission.id,b.gil]);return ok({id:record.insertId});
   }
   const match=/^\/workshop\/commissions\/(\d+)\/(contribute|close)$/.exec(path);
   if(!match)return fail(404,'not_found');
   const [[r]]=await db.execute('SELECT id,state FROM hydra_workshop_commissions WHERE id=? FOR UPDATE',[match[1]]);
   if(!r)return fail(404,'commission_not_found');
   if(r.state!=='open')return fail(409,'commission_not_open');
   if(match[2]==='close'){
    if(!manage)return fail(403,'command_required');
    const [[used]]=await db.execute('SELECT COUNT(*) AS n FROM hydra_workshop_commission_contributions WHERE commission_id=?',[r.id]);
    if(Number(used.n)>0)return fail(409,'commission_has_contributions');
    await db.execute("UPDATE hydra_workshop_commissions SET state='closed' WHERE id=?",[r.id]);return ok({saved:true});
   }
   if(!material(b.material_id)||!quantity(b.quantity))return fail(400,'invalid_contribution');
   if(!await workshopCharacterAllowed(db,actor,b.character_id))return fail(403,'workshop_rank_required');
   const [[i]]=await db.execute('SELECT * FROM hydra_workshop_commission_items WHERE commission_id=? AND material_id=? FOR UPDATE',[r.id,b.material_id]);
   if(!i)return fail(404,'requirement_not_found');
   const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[b.material_id]);
   if(!contributionAllowed(i.required_quantity,i.contributed_quantity,stock?.quantity||0,b.quantity))return fail(409,'insufficient_stock_or_requirement_filled');
   const balance=Number(stock.quantity)-b.quantity;
   await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[balance,b.material_id]);
   await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,character_id,note) VALUES(?,?,?,'craft_input',?,?,?)",[b.material_id,-b.quantity,balance,actor.id,b.character_id,'Household commission #'+r.id]);
   await db.execute('UPDATE hydra_workshop_commission_items SET contributed_quantity=contributed_quantity+? WHERE commission_id=? AND material_id=?',[b.quantity,r.id,b.material_id]);
   await db.execute('INSERT INTO hydra_workshop_commission_contributions(commission_id,material_id,quantity,account_id,character_id) VALUES(?,?,?,?,?)',[r.id,b.material_id,b.quantity,actor.id,b.character_id]);
   const [[remaining]]=await db.execute('SELECT COUNT(*) AS n FROM hydra_workshop_commission_items WHERE commission_id=? AND contributed_quantity<required_quantity',[r.id]);
   if(!Number(remaining.n))await db.execute("UPDATE hydra_workshop_commissions SET state='fulfilled' WHERE id=?",[r.id]);
   return ok({saved:true});
  };
  const result=await run();if(result.status===200)await db.commit();else await db.rollback();return result;
 }catch(e){await db.rollback();throw e}finally{db.release()}
}
