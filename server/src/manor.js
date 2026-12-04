import {resolveSession} from './auth.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const whole=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export const farmYield=(level,workers)=>10*Number(level)+2*Math.min(Number(level),Math.max(0,Number(workers)||0));
export const manorExpansionCost=(capacity)=>Math.max(5,Math.ceil(Number(capacity)/10)*5);
async function stock(db,id,delta,actor,note){
 await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[id]);
 const [[r]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[id]);
 const after=Number(r.quantity)+delta;if(after<0||after>100000000)return false;
 await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[after,id]);
 await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[id,delta,after,delta>0?'harvest':'project',actor,note]);return true;
}
export async function manorRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');
 const manage=['domina','high_command'].includes(a.account_role);
 if(req.method==='GET'&&path==='/manor'){
  const [[manor]]=await pool.query('SELECT * FROM hydra_manor WHERE id=1');
  const [food]=await pool.query('SELECT f.*,m.name,m.category,COALESCE(s.quantity,0) AS quantity FROM hydra_manor_food f JOIN fc_materials m ON m.id=f.material_id LEFT JOIN fc_material_stock s ON s.material_id=f.material_id ORDER BY f.kind,m.name');
  const [[workers]]=await pool.query("SELECT COUNT(*) AS n FROM hydra_manor_residents h JOIN hydra_household_residents r ON r.id=h.resident_id WHERE h.housed=1 AND h.pupil=0 AND h.fed_day=UTC_DATE() AND r.assignment='agriculture'");
  const [farms]=await pool.query('SELECT f.*,m.name AS crop_name, f.ready_at<=UTC_TIMESTAMP() AS ready FROM hydra_manor_farms f JOIN fc_materials m ON m.id=f.crop_id ORDER BY f.id');
  const [menu]=await pool.query('SELECT p.*,m.name AS meal_name FROM hydra_manor_menu p JOIN fc_materials m ON m.id=p.material_id ORDER BY p.meal_day DESC,p.id DESC LIMIT 90');
  const [[population]]=await pool.query('SELECT COUNT(*) AS housed,COALESCE(SUM(fed_day=UTC_DATE()),0) AS fed,COALESCE(SUM(pupil),0) AS pupils FROM hydra_manor_residents WHERE housed=1');
  return ok({manage,manor,population,food,farms:farms.map(f=>({...f,harvest_quantity:farmYield(f.level,workers.n)})),menu,expansion_cost:manorExpansionCost(manor.housing_capacity)});
 }
 if(req.method!=='POST'||!manage)return fail(403,'command_required');
 let raw='';for await(const c of req){raw+=c;if(raw.length>12000)return fail(413,'request_too_large')}let b;try{b=JSON.parse(raw)}catch{return fail(400,'invalid_request')}if(!b)return fail(400,'invalid_request');
 const action=path.split('/').pop(),db=await pool.getConnection();
 try{await db.beginTransaction();const run=async()=>{
  const [[m]]=await db.query('SELECT * FROM hydra_manor WHERE id=1 FOR UPDATE');
  if(action==='expand'||action==='school'){
   if(action==='expand'&&Number(m.housing_capacity)>=1000||action==='school'&&Number(m.school_level)>=5)return fail(409,'expansion_limit');
   const cost=action==='expand'?manorExpansionCost(m.housing_capacity):10*(Number(m.school_level)+1);
   if(!await stock(db,'iron-ingot',-cost,a.id,'Manor '+action))return fail(409,'insufficient_materials');
   await db.query(action==='expand'?'UPDATE hydra_manor SET housing_capacity=housing_capacity+10 WHERE id=1':'UPDATE hydra_manor SET school_level=school_level+1 WHERE id=1');return ok({saved:true});
  }
  if(action==='create_food'){
   if(typeof b.name!=='string'||!b.name.trim()||b.name.trim().length>100||typeof b.description!=='string'||b.description.length>500||!['ingredient','meal'].includes(b.kind)||typeof b.growable!=='boolean'||(b.kind==='meal'&&b.growable))return fail(400,'invalid_food');
   const suffix=b.name.trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,42).replace(/-+$/,'');
   if(!suffix)return fail(400,'invalid_food_name');
   const id='manor-'+suffix;
   const [[existing]]=await db.execute('SELECT id FROM fc_materials WHERE id=? OR name=? LIMIT 1',[id,b.name.trim()]);
   if(existing)return fail(409,'food_material_exists_register_existing');
   try{await db.execute('INSERT INTO fc_materials(id,name,category,description) VALUES(?,?,?,?)',[id,b.name.trim(),b.growable?'botanical':'supply',b.description.trim()])}catch(e){if(e.code==='ER_DUP_ENTRY')return fail(409,'food_material_exists_register_existing');throw e}
   await db.execute('INSERT INTO hydra_manor_food(material_id,kind) VALUES(?,?)',[id,b.kind]);return ok({id,saved:true});
  }
  if(action==='food'){
   if(typeof b.material_id!=='string'||!['ingredient','meal'].includes(b.kind))return fail(400,'invalid_food');
   const [[item]]=await db.execute('SELECT id FROM fc_materials WHERE id=?',[b.material_id]);if(!item||item.id==='blood-bag')return fail(400,'invalid_food');
   await db.execute('INSERT INTO hydra_manor_food(material_id,kind) VALUES(?,?) ON DUPLICATE KEY UPDATE kind=VALUES(kind)',[b.material_id,b.kind]);return ok({saved:true});
  }
  if(action==='farm'){
   if(typeof b.name!=='string'||!b.name.trim()||b.name.length>120||typeof b.crop_id!=='string')return fail(400,'invalid_farm');
   const [[crop]]=await db.execute("SELECT f.material_id FROM hydra_manor_food f JOIN fc_materials m ON m.id=f.material_id WHERE f.material_id=? AND f.kind='ingredient' AND m.category='botanical'",[b.crop_id]);if(!crop)return fail(400,'invalid_crop');
   if(!await stock(db,'iron-ingot',-10,a.id,'Establish manor farm'))return fail(409,'insufficient_materials');
   await db.execute('INSERT INTO hydra_manor_farms(name,crop_id,ready_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 1 DAY))',[b.name.trim(),b.crop_id]);return ok({saved:true});
  }
  if(action==='harvest'||action==='farm_upgrade'){
   if(!whole(b.id,1,Number.MAX_SAFE_INTEGER))return fail(400,'invalid_farm');
   const [[farm]]=await db.execute('SELECT *,ready_at<=UTC_TIMESTAMP() AS ready FROM hydra_manor_farms WHERE id=? FOR UPDATE',[b.id]);if(!farm)return fail(404,'farm_not_found');
   if(action==='farm_upgrade'){if(Number(farm.level)>=5)return fail(409,'expansion_limit');if(!await stock(db,'iron-ingot',-10*Number(farm.level),a.id,'Manor farm upgrade'))return fail(409,'insufficient_materials');await db.execute('UPDATE hydra_manor_farms SET level=level+1 WHERE id=?',[farm.id]);return ok({saved:true})}
   if(!farm.ready)return fail(409,'harvest_not_ready');
   const [[workers]]=await db.query("SELECT COUNT(*) AS n FROM hydra_manor_residents h JOIN hydra_household_residents r ON r.id=h.resident_id WHERE h.housed=1 AND h.pupil=0 AND h.fed_day=UTC_DATE() AND r.assignment='agriculture'");
   const quantity=farmYield(farm.level,workers.n);
   if(!await stock(db,farm.crop_id,quantity,a.id,'Manor farm harvest'))return fail(409,'stock_limit');
   await db.execute('UPDATE hydra_manor_farms SET ready_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL 1 DAY) WHERE id=?',[farm.id]);return ok({quantity});
  }
  if(action==='plan'){
   if(typeof b.title!=='string'||!b.title.trim()||b.title.length>120||typeof b.material_id!=='string'||!whole(b.servings,1,10000)||typeof b.meal_day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(b.meal_day)||!Number.isFinite(Date.parse(b.meal_day))||new Date(b.meal_day).toISOString().slice(0,10)!==b.meal_day)return fail(400,'invalid_menu');
   const [[food]]=await db.execute("SELECT material_id FROM hydra_manor_food WHERE material_id=? AND kind='meal'",[b.material_id]);if(!food)return fail(400,'prepared_meal_required');
   await db.execute('INSERT INTO hydra_manor_menu(meal_day,title,material_id,servings) VALUES(?,?,?,?)',[b.meal_day,b.title.trim(),b.material_id,b.servings]);return ok({saved:true});
  }
  if(action==='serve'||action==='cancel'){
   if(!whole(b.id,1,Number.MAX_SAFE_INTEGER))return fail(400,'invalid_menu');
   const [[meal]]=await db.execute("SELECT *,meal_day<=UTC_DATE() AS due FROM hydra_manor_menu WHERE id=? AND state='planned' FOR UPDATE",[b.id]);if(!meal)return fail(409,'menu_not_planned');
   if(action==='cancel'){await db.execute("UPDATE hydra_manor_menu SET state='cancelled' WHERE id=?",[meal.id]);return ok({saved:true})}
   if(!meal.due)return fail(409,'meal_not_due');
   if(!await stock(db,meal.material_id,-Number(meal.servings),a.id,'Manor meal service #'+meal.id))return fail(409,'insufficient_meals');
   const [residents]=await db.query('SELECT resident_id FROM hydra_manor_residents WHERE housed=1 AND (fed_day IS NULL OR fed_day<>UTC_DATE()) ORDER BY resident_id FOR UPDATE');
   for(const r of residents.slice(0,Number(meal.servings)))await db.execute('UPDATE hydra_manor_residents SET fed_day=UTC_DATE() WHERE resident_id=?',[r.resident_id]);
   await db.execute("UPDATE hydra_manor_menu SET state='served' WHERE id=?",[meal.id]);return ok({fed:Math.min(residents.length,Number(meal.servings))});
  }
  return fail(404,'not_found');
 };const result=await run();if(result.status===200)await db.commit();else await db.rollback();return result}catch(e){await db.rollback();throw e}finally{db.release()}
}
