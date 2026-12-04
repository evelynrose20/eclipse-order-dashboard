const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const kinds=['vineyard','mine','inn','lumber_mill','farm','outpost','other'];
const whole=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const valid=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const command=a=>['domina','high_command'].includes(a.account_role);
export function propertyYield(b){return Math.floor(Number(b.output_quantity)*Number(b.level)*Number(b.condition_pct)/100)}
export function propertyIncome(b){return Math.floor(Number(b.income)*Number(b.level)*Number(b.condition_pct)/100)}
async function stock(db,id,delta,actor,note){
 await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[id]);
 const [[row]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[id]);
 const after=Number(row.quantity)+delta;if(after<0||after>100000000)return false;
 if(delta){await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[after,id]);await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)",[id,delta,after,delta<0?'upgrade':'craft_output',actor,note])}return true;
}
export async function regionalRoute(pool,req,path,actor){
 if(req.method==='GET'&&path==='/world-admin/regional'){
  const [conditions]=await pool.query('SELECT c.* FROM hydra_location_conditions c JOIN world_settlements s ON s.id=c.settlement_id '+(command(actor)?'':'WHERE s.directory_faction_id IS NULL OR EXISTS(SELECT 1 FROM order_factions f WHERE f.id=s.directory_faction_id AND f.public_visible=1)'));
  const [businesses]=await pool.query("SELECT b.*,s.name AS location_name,s.strategic_state FROM hydra_regional_businesses b JOIN world_settlements s ON s.id=b.settlement_id WHERE s.controlling_faction_id='eclipse-order' ORDER BY b.name");
  const [relations]=await pool.query('SELECT r.* FROM hydra_regional_relations r JOIN order_factions f ON f.id=r.faction_id '+(command(actor)?'':'WHERE f.public_visible=1'));
  const [materials]=command(actor)?await pool.query('SELECT m.id,m.name,m.category,COALESCE(s.quantity,0) AS quantity FROM fc_materials m LEFT JOIN fc_material_stock s ON s.material_id=m.id ORDER BY m.name'):[[]];
  const [history]=command(actor)?await pool.query('SELECT * FROM hydra_regional_business_history ORDER BY id DESC LIMIT 100'):[[]];
  return ok({conditions,businesses,relations,materials,history});
 }
 if(!command(actor))return fail(403,'command_required');
 if(req.method!=='POST')return fail(404,'not_found');
 let raw='';for await(const c of req){raw+=c;if(raw.length>16000)return fail(400,'invalid_request')}
 let b;try{b=JSON.parse(raw)}catch{return fail(400,'invalid_request')}if(!b)return fail(400,'invalid_request');
 const action=path.split('/').pop(),db=await pool.getConnection();
 try{await db.beginTransaction();const run=async()=>{
  if(action==='conditions'){
   if(!whole(b.settlement_id,1,Number.MAX_SAFE_INTEGER)||!['structural_condition','security','prosperity','supplies','stability'].every(k=>whole(b[k],0,100)))return fail(400,'invalid_conditions');
   const [[s]]=await db.execute('SELECT id FROM world_settlements WHERE id=? FOR UPDATE',[b.settlement_id]);if(!s)return fail(404,'location_not_found');
   await db.execute('INSERT INTO hydra_location_conditions(settlement_id,structural_condition,security,prosperity,supplies,stability) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE structural_condition=VALUES(structural_condition),security=VALUES(security),prosperity=VALUES(prosperity),supplies=VALUES(supplies),stability=VALUES(stability)',[b.settlement_id,b.structural_condition,b.security,b.prosperity,b.supplies,b.stability]);return ok({saved:true});
  }
  if(action==='relation'){
   if(!valid(b.faction_id,45)||!['allied','friendly','neutral','strained','hostile'].includes(b.stance)||!['low','moderate','high'].includes(b.threat)||typeof b.notes!=='string'||b.notes.length>2000)return fail(400,'invalid_relation');
   const [[f]]=await db.execute('SELECT id FROM order_factions WHERE id=?',[b.faction_id]);if(!f)return fail(404,'faction_not_found');
   await db.execute('INSERT INTO hydra_regional_relations(faction_id,stance,threat,notes) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE stance=VALUES(stance),threat=VALUES(threat),notes=VALUES(notes)',[b.faction_id,b.stance,b.threat,b.notes]);return ok({saved:true});
  }
  if(action==='business'){
   if(!whole(b.settlement_id,1,Number.MAX_SAFE_INTEGER)||!valid(b.name,120)||!kinds.includes(b.kind)||!['income','operating_cost','output_quantity','upgrade_quantity'].every(k=>whole(b[k],k==='upgrade_quantity'?1:0,1000000))||typeof b.enabled!=='boolean'||!valid(b.upgrade_material_id,48)||(b.output_quantity>0&&!valid(b.material_id,48))||(!b.output_quantity&&b.material_id))return fail(400,'invalid_property');
   const [[s]]=await db.execute("SELECT id FROM world_settlements WHERE id=? AND controlling_faction_id='eclipse-order' FOR UPDATE",[b.settlement_id]);if(!s)return fail(403,'household_holding_required');
   for(const id of [b.material_id,b.upgrade_material_id].filter(Boolean)){const [[m]]=await db.execute('SELECT id FROM fc_materials WHERE id=?',[id]);if(!m)return fail(400,'unknown_material')}
   const args=[b.name.trim(),b.kind,b.material_id||null,b.output_quantity,b.income,b.operating_cost,b.upgrade_material_id,b.upgrade_quantity,b.enabled?1:0];
   if(b.id){const [u]=await db.execute('UPDATE hydra_regional_businesses SET name=?,kind=?,material_id=?,output_quantity=?,income=?,operating_cost=?,upgrade_material_id=?,upgrade_quantity=?,enabled=? WHERE id=? AND settlement_id=?',[...args,b.id,b.settlement_id]);return u.affectedRows?ok({saved:true}):fail(404,'property_not_found')}
   const [row]=await db.execute('INSERT INTO hydra_regional_businesses(name,kind,material_id,output_quantity,income,operating_cost,upgrade_material_id,upgrade_quantity,enabled,settlement_id) VALUES(?,?,?,?,?,?,?,?,?,?)',[...args,b.settlement_id]);return ok({id:row.insertId});
  }
  if(!['production','upgrade','repair'].includes(action)||!whole(b.id,1,Number.MAX_SAFE_INTEGER))return fail(400,'invalid_property_action');
  const [[p]]=await db.execute("SELECT b.*,s.strategic_state FROM hydra_regional_businesses b JOIN world_settlements s ON s.id=b.settlement_id WHERE b.id=? AND s.controlling_faction_id='eclipse-order' FOR UPDATE",[b.id]);if(!p)return fail(404,'property_not_found');
  if(action==='upgrade'||action==='repair'){
   if(action==='upgrade'&&Number(p.level)>=5||action==='repair'&&Number(p.condition_pct)>=100)return fail(409,'property_already_improved');
   const cost=Number(p.upgrade_quantity)*(action==='upgrade'?Number(p.level):1);
   if(!await stock(db,p.upgrade_material_id,-cost,actor.id,'Property '+action+' #'+p.id))return fail(409,'insufficient_materials');
   await db.execute(action==='upgrade'?'UPDATE hydra_regional_businesses SET level=level+1 WHERE id=?':'UPDATE hydra_regional_businesses SET condition_pct=LEAST(100,condition_pct+25) WHERE id=?',[p.id]);
   await db.execute('INSERT INTO hydra_regional_business_history(business_id,action,actor_id) VALUES(?,?,?)',[p.id,action,actor.id]);return ok({saved:true});
  }
  if(!p.enabled||!Number(p.condition_pct)||['destroyed','abandoned','contested','occupied','rebuilding'].includes(p.strategic_state))return fail(409,'property_not_operational');
  const [[clock]]=await db.query("SELECT DATE_FORMAT(UTC_DATE(),'%Y-%m-%d') AS today");
  if(p.last_cycle_date&&String(p.last_cycle_date instanceof Date?p.last_cycle_date.toISOString():p.last_cycle_date).slice(0,10)===clock.today)return fail(409,'property_cycle_already_run');
  const income=propertyIncome(p),expense=Number(p.operating_cost)*Number(p.level),quantity=propertyYield(p);
  const [[cash]]=await db.query('SELECT balance FROM order_treasury WHERE id=1 FOR UPDATE');
  const balance=Number(cash.balance);if(balance<expense||!Number.isSafeInteger(balance-expense+income))return fail(409,'insufficient_household_funds');
  if(quantity&&!await stock(db,p.material_id,quantity,actor.id,'Property production #'+p.id))return fail(409,'stock_limit');
  for(const [direction,value,after] of [['expense',expense,balance-expense],['income',income,balance-expense+income]])if(value)await db.execute("INSERT INTO order_treasury_ledger(direction,category,amount,balance_after,account_id,source_id,note) VALUES(?,'trade',?,?,?,?,?)",[direction,value,after,actor.id,'property:'+p.id+':'+clock.today+':'+direction,'Property '+direction+' · '+p.name]);
  await db.execute('UPDATE order_treasury SET balance=? WHERE id=1',[balance-expense+income]);
  await db.execute('UPDATE hydra_regional_businesses SET last_cycle_date=UTC_DATE(),condition_pct=GREATEST(0,condition_pct-1) WHERE id=?',[p.id]);
  await db.execute("INSERT INTO hydra_regional_business_history(business_id,action,quantity,income,expense,actor_id) VALUES(?,'production',?,?,?,?)",[p.id,quantity,income,expense,actor.id]);return ok({quantity,income,expense});
 };const out=await run();if(out.status===200)await db.commit();else await db.rollback();return out}catch(e){await db.rollback();throw e}finally{db.release()}
}
