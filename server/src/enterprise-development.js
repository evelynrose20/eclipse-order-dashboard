// Court decisions are the authority; approved projects execute exactly once.
export const capacity=level=>[0,4,8,12,18,24][Number(level)]||4;
export const workforce=level=>[0,3,6,10,16,24][Number(level)]||3;
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const valid=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=n;
const parse=v=>typeof v==='string'?JSON.parse(v):v;
export async function ensureDevelopment(db,frontId){
 await db.execute('INSERT IGNORE INTO hydra_enterprise_development(front_id) VALUES(?)',[frontId]);
 const [[row]]=await db.execute('SELECT * FROM hydra_enterprise_development WHERE front_id=? FOR UPDATE',[frontId]);return row;
}
export async function enterpriseReputation(db,frontId,source,delta){
 await ensureDevelopment(db,frontId);
 const [r]=await db.execute('INSERT IGNORE INTO hydra_enterprise_reputation(front_id,source_key,delta) VALUES(?,?,?)',[frontId,source,delta]);
 if(r.affectedRows)await db.execute('UPDATE hydra_enterprise_development SET reputation=GREATEST(0,LEAST(1000,CAST(reputation AS SIGNED)+?)) WHERE front_id=?',[delta,frontId]);
}
export async function commercialPermission(db,frontId,key,listing=false){
 const [[d]]=await db.execute('SELECT * FROM hydra_enterprise_development WHERE front_id=?',[frontId]);
 if(!d||!d.restricted_charter)return true;
 if(!d.property_id||!d.level||d.ready_at&&new Date(d.ready_at)>new Date())return false;
 const [[right]]=await db.execute('SELECT 1 AS allowed FROM hydra_enterprise_charter WHERE front_id=? AND product_key=?',[frontId,key]);if(!right)return false;
 if(listing){const [[n]]=await db.execute('SELECT COUNT(*) AS n FROM order_front_offerings WHERE front_id=? AND is_active=1 AND offer_type="goods"',[frontId]);if(Number(n.n)>=Number(d.shelves)*3)return false}
 return true;
}
export async function createEnterprisePetition(db,actor,frontId,type,target,payload,reason){
 const [r]=await db.execute("INSERT INTO hydra_household_records(kind,title,detail,category,state,author_id) VALUES('petition',?,?,'business','submitted',?)",['Enterprise #'+frontId+' · '+type+' · '+target.slice(0,100),reason,actor.id]);
 await db.execute('INSERT INTO hydra_enterprise_petitions(record_id,front_id,action_type,target,payload) VALUES(?,?,?,?,?)',[r.insertId,frontId,type,target,JSON.stringify(payload)]);
 return r.insertId;
}
// Resource adapter: all withdrawals are locked and journaled against actual stock.
export async function consumeConstruction(db,property,multiplier,actor,frontId){
 const world=Number(property.world_quantity)*multiplier,workshop=Number(property.workshop_quantity)*multiplier;
 if(world){const [[w]]=await db.execute("SELECT w.id FROM world_logistics_warehouses w JOIN world_settlements s ON s.id=w.settlement_id WHERE w.id=? AND w.state='operational' AND s.controlling_faction_id='eclipse-order' FOR UPDATE",[property.warehouse_id]);if(!w)return false;
 const [[s]]=await db.execute('SELECT quantity FROM world_logistics_warehouse_stock WHERE warehouse_id=? AND item_id=? FOR UPDATE',[w.id,property.world_item_id]);if(!s||Number(s.quantity)<world)return false;
 const after=Number(s.quantity)-world;await db.execute('UPDATE world_logistics_warehouse_stock SET quantity=? WHERE warehouse_id=? AND item_id=?',[after,w.id,property.world_item_id]);await db.execute("INSERT INTO world_logistics_warehouse_ledger(warehouse_id,item_id,delta,balance_after,action) VALUES(?,?,?,?,'withdrawal')",[w.id,property.world_item_id,-world,after]);}
 if(workshop){const [[s]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[property.workshop_item_id]);if(!s||Number(s.quantity)<workshop)return false;const after=Number(s.quantity)-workshop;await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[after,property.workshop_item_id]);await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,'upgrade',?,?)",[property.workshop_item_id,-workshop,after,actor.id,'Enterprise #'+frontId+' development']);}
 return true;
}
async function charge(db,front,amount,actor,note){
 if(Number(front.balance)<amount)return false;
 if(amount){const after=Number(front.balance)-amount;await db.execute('UPDATE order_fronts SET balance=? WHERE id=?',[after,front.id]);await db.execute("INSERT INTO order_front_ledger(front_id,kind,amount,balance_after,description,by_account) VALUES(?,'operating_expense',?,?,?,?)",[front.id,amount,after,note,actor.id]);}return true;
}
export async function enterpriseStaffCount(db,frontId){
 const [[r]]=await db.execute('SELECT (SELECT COUNT(*) FROM order_front_staff WHERE front_id=?)+(SELECT COUNT(*) FROM hydra_enterprise_workers WHERE front_id=?) AS n',[frontId,frontId]);return Number(r.n);
}
export async function developmentAction(db,actor,front,action,b,isCommand){
 const fid=front.id,d=await ensureDevelopment(db,fid);
 if(action==='npc_assign'||action==='npc_release'){
  if(!isCommand)return fail(403,'household_authority_required');
  if(typeof b?.resident_id!=='string')return fail(400,'resident_required');
  const [[r]]=await db.execute('SELECT id,assignment FROM hydra_household_residents WHERE id=? FOR UPDATE',[b.resident_id]);if(!r)return fail(404,'resident_not_found');
  if(action==='npc_release'){await db.execute('DELETE FROM hydra_enterprise_workers WHERE resident_id=? AND front_id=?',[r.id,fid]);return ok({saved:true})}
  if(front.status!=='active'||!d.property_id||d.ready_at&&new Date(d.ready_at)>new Date())return fail(409,'operational_property_required');
  if(r.assignment!=='unassigned')return fail(409,'resident_already_assigned');
  const [[home]]=await db.execute('SELECT resident_id FROM hydra_manor_residents WHERE resident_id=? AND housed=1 AND pupil=0 FOR UPDATE',[r.id]);if(!home)return fail(409,'housing_required');
  const [[existing]]=await db.execute('SELECT front_id FROM hydra_enterprise_workers WHERE resident_id=? FOR UPDATE',[r.id]);if(existing)return fail(409,'resident_already_employed');
  if(await enterpriseStaffCount(db,fid)>=workforce(d.level))return fail(409,'workforce_capacity_reached');
  await db.execute('INSERT INTO hydra_enterprise_workers(resident_id,front_id) VALUES(?,?)',[r.id,fid]);return ok({saved:true});
 }
 if(action==='request_review'){
  const [[r]]=await db.execute('SELECT * FROM hydra_enterprise_requests WHERE id=? AND front_id=? FOR UPDATE',[b?.id,fid]);
  if(!r||!((r.state==='pending'&&['accepted','declined'].includes(b.state))||(r.state==='accepted'&&b.state==='completed')))return fail(409,'invalid_request_transition');
  if(r.account_id===actor.id)return fail(403,'self_review_prohibited');
  if(front.status!=='active')return fail(409,'enterprise_not_active');
  await db.execute('UPDATE hydra_enterprise_requests SET state=? WHERE id=?',[b.state,r.id]);
  if(b.state==='completed')await enterpriseReputation(db,fid,'request:'+r.id,5);
  return ok({saved:true});
 }
 if(action==='employment_review'){
  const [[app]]=await db.execute("SELECT * FROM hydra_enterprise_employment WHERE front_id=? AND character_id=? AND state='pending' FOR UPDATE",[fid,b?.character_id]);if(!app||!['accepted','declined'].includes(b.decision))return fail(400,'invalid_employment_review');
  if(b.decision==='accepted'){if(front.status!=='active')return fail(409,'enterprise_not_active');if(await enterpriseStaffCount(db,fid)>=workforce(d.level))return fail(409,'workforce_capacity_reached');
   const [[ch]]=await db.execute('SELECT player_account_id FROM characters WHERE id=?',[app.character_id]);if(ch?.player_account_id!==app.account_id)return fail(409,'character_owner_changed');
   await db.execute("INSERT IGNORE INTO order_front_staff(front_id,character_id,staff_role,assigned_by) VALUES(?,?,'employee',?)",[fid,app.character_id,actor.id]);}
  await db.execute('UPDATE hydra_enterprise_employment SET state=? WHERE front_id=? AND character_id=?',[b.decision,fid,app.character_id]);return ok({saved:true});
 }
 if(action==='petition'){
  if(!['property','expand','shelf','goods','service','workforce','category','location'].includes(b?.type)||!valid(b.target,160)||!valid(b.reason,4000))return fail(400,'invalid_enterprise_petition');
  const type=b.type,target=b.target.trim();let payload={};
  if(type==='property'){const [[p]]=await db.execute('SELECT * FROM hydra_enterprise_properties WHERE id=? AND available=1 AND front_id IS NULL',[target]);if(!p||d.property_id)return fail(409,'property_unavailable');payload={property_id:p.id}}
  if(type==='goods'){const [[m]]=await db.execute('SELECT id FROM fc_materials WHERE id=?',[target]);if(!m)return fail(404,'material_not_found')}
  if(type==='category'&&!['tavern','apothecary','workshop','merchant','hospitality','other'].includes(target))return fail(400,'invalid_category');
  if(type==='expand'||type==='shelf'||type==='workforce'){if(!d.property_id)return fail(409,'property_required');payload={level:Number(d.level),shelves:Number(d.shelves)}}
  const rid=await createEnterprisePetition(db,actor,fid,type,target,payload,b.reason.trim());return ok({record_id:rid});
 }
 if(action==='execute'){
  if(!isCommand)return fail(403,'household_authority_required');
  const [[p]]=await db.execute("SELECT p.*,h.state FROM hydra_enterprise_petitions p JOIN hydra_household_records h ON h.id=p.record_id WHERE p.record_id=? AND p.front_id=? FOR UPDATE",[b?.record_id,fid]);
  if(!p||p.state!=='approved'||p.executed_at)return fail(409,'approved_unused_petition_required');
  const data=parse(p.payload),type=p.action_type;
  if(type==='establish'){await db.execute('UPDATE order_fronts SET ic_approved=1,status=IF(site_approved=1,"active","pending") WHERE id=?',[fid]);}
  else if(type==='property'){
   if(d.property_id)return fail(409,'property_already_assigned');
   const [[prop]]=await db.execute('SELECT * FROM hydra_enterprise_properties WHERE id=? AND available=1 AND front_id IS NULL FOR UPDATE',[data.property_id]);if(!prop)return fail(409,'property_unavailable');
   if(!await charge(db,front,Number(prop.price),actor,'Property acquisition'))return fail(409,'enterprise_funds_insufficient');
   if(prop.tenure==='build'&&!await consumeConstruction(db,prop,1,actor,fid))return fail(409,'construction_supplies_insufficient');
   await db.execute('UPDATE hydra_enterprise_properties SET front_id=?,available=0 WHERE id=?',[fid,prop.id]);
   await db.execute('UPDATE hydra_enterprise_development SET property_id=?,level=?,shelves=1,ready_at=IF(?="build",DATE_ADD(UTC_TIMESTAMP(),INTERVAL 14 DAY),NULL) WHERE front_id=?',[prop.id,prop.initial_level,prop.tenure,fid]);
   await db.execute('UPDATE order_fronts SET location=?,daily_rent=? WHERE id=?',[prop.location,prop.tenure==='rent'?prop.daily_rent:0,fid]);
  }else if(type==='expand'||type==='shelf'||type==='workforce'){
   const [[prop]]=await db.execute('SELECT * FROM hydra_enterprise_properties WHERE id=? FOR UPDATE',[d.property_id]);if(!prop||d.ready_at&&new Date(d.ready_at)>new Date())return fail(409,'property_not_ready');
   if(Number(d.level)!==data.level||Number(d.shelves)!==data.shelves)return fail(409,'development_changed_submit_new_petition');
   if(type==='workforce')return fail(409,'workforce_expands_with_property_level');
   if(type==='expand'&&Number(d.level)>=Number(prop.max_level))return fail(409,'structural_expansion_prohibited');
   if(type==='shelf'&&(!prop.furnishings_allowed||Number(d.shelves)>=capacity(d.level)))return fail(409,'facility_capacity_reached');
   if(!await consumeConstruction(db,prop,type==='expand'?Number(d.level)+1:1,actor,fid))return fail(409,'construction_supplies_insufficient');
   if(type==='expand')await db.execute('UPDATE hydra_enterprise_development SET level=level+1,ready_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL 7 DAY) WHERE front_id=?',[fid]);
   else await db.execute('UPDATE hydra_enterprise_development SET shelves=shelves+1,ready_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL 1 DAY) WHERE front_id=?',[fid]);
  }else if(type==='goods'||type==='service'){await db.execute('INSERT IGNORE INTO hydra_enterprise_charter(front_id,product_key) VALUES(?,?)',[fid,type+':'+p.target]);}
  else if(type==='category'){await db.execute('UPDATE order_fronts SET category=? WHERE id=?',[p.target,fid])}
  else if(type==='location'){return fail(409,'location_requires_property_petition')}
  await db.execute('UPDATE hydra_enterprise_petitions SET executed_at=UTC_TIMESTAMP() WHERE record_id=?',[p.record_id]);return ok({saved:true});
 }
 return fail(404,'not_found');
}
export async function propertyCreate(db,b){
 if(!valid(b?.name,120)||!valid(b.location,150)||!['rent','purchase','build'].includes(b.tenure)||!integer(b.price,0,100000000)||!integer(b.daily_rent,0,100000)||!integer(b.initial_level,1,5)||!integer(b.max_level,b.initial_level,5)||!integer(b.world_quantity,0,100000)||!integer(b.workshop_quantity,0,100000)||typeof b.furnishings_allowed!=='boolean')return fail(400,'invalid_property');
 if((b.tenure==='build'||b.max_level>b.initial_level)&&!b.world_quantity&&!b.workshop_quantity)return fail(400,'construction_material_required');
 if(b.world_quantity){const [[w]]=await db.execute('SELECT 1 AS found FROM world_logistics_warehouse_stock WHERE warehouse_id=? AND item_id=?',[b.warehouse_id,b.world_item_id]);if(!w)return fail(400,'invalid_world_supply_source')}
 if(b.workshop_quantity){const [[m]]=await db.execute('SELECT id FROM fc_materials WHERE id=?',[b.workshop_item_id]);if(!m)return fail(400,'invalid_workshop_supply')}
 const [r]=await db.execute('INSERT INTO hydra_enterprise_properties(name,location,tenure,price,daily_rent,initial_level,max_level,furnishings_allowed,warehouse_id,world_item_id,world_quantity,workshop_item_id,workshop_quantity) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',[b.name.trim(),b.location.trim(),b.tenure,b.price,b.daily_rent,b.initial_level,b.max_level,b.furnishings_allowed?1:0,b.warehouse_id||null,b.world_item_id||null,b.world_quantity,b.workshop_item_id||null,b.workshop_quantity]);return ok({id:r.insertId});
}
export async function developmentDetails(db,frontId,manage){
 const [[d]]=await db.execute('SELECT * FROM hydra_enterprise_development WHERE front_id=?',[frontId]);
 const [rights]=await db.execute('SELECT product_key FROM hydra_enterprise_charter WHERE front_id=? ORDER BY product_key',[frontId]);
 const [properties]=manage?await db.execute('SELECT * FROM hydra_enterprise_properties WHERE available=1 OR front_id=? ORDER BY location,name',[frontId]):[[]];
 const [petitions]=manage?await db.execute('SELECT p.record_id,p.action_type,p.target,p.executed_at,h.state,h.decision_note FROM hydra_enterprise_petitions p JOIN hydra_household_records h ON h.id=p.record_id WHERE p.front_id=? ORDER BY p.record_id DESC',[frontId]):[[]];
 const [history]=manage?await db.execute('SELECT source_key,delta,created_at FROM hydra_enterprise_reputation WHERE front_id=? ORDER BY created_at DESC LIMIT 50',[frontId]):[[]];
 const [workers]=manage?await db.execute('SELECT w.resident_id,r.name,r.occupation,COALESCE(h.fed_day=UTC_DATE(),0) AS fed FROM hydra_enterprise_workers w JOIN hydra_household_residents r ON r.id=w.resident_id LEFT JOIN hydra_manor_residents h ON h.resident_id=r.id WHERE w.front_id=? ORDER BY r.name',[frontId]):[[]];
 const [employment]=manage?await db.execute('SELECT e.character_id,e.state,c.character_name FROM hydra_enterprise_employment e JOIN characters c ON c.id=e.character_id WHERE e.front_id=? ORDER BY c.character_name',[frontId]):[[]];
 return {workers,employment,level:Number(d?.level||1),shelves:Number(d?.shelves||1),reputation:Number(d?.reputation||0),restricted:!!d?.restricted_charter,property_id:d?.property_id||null,ready_at:d?.ready_at||null,rights:rights.map(r=>r.product_key),properties,petitions,history};
}
