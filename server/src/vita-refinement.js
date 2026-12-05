import {resolveSession} from './auth.js';
import {randomInt} from 'node:crypto';
import {tagQuality} from './workshop-production.js';
import {VITA_MATERIALS} from './chamber-spoilage.js';

// Abstract fantasy crafting ratios; these do not model laboratory extraction protocols.
export const VITA_REFINERY_COST=[['iron-ingot',10],['moonstone',6],['veiled-essence',5]];
export const VITA_REFINERY_UPGRADE_COST=[['iron-ingot',5],['moonstone',3],['veiled-essence',3]];
export const VITA_REFINE_MAX_LEVEL=3;
export const refineDuration=(base,level)=>Math.max(30,Math.ceil(Number(base)*(1-0.15*Math.min(VITA_REFINE_MAX_LEVEL,Math.max(0,Number(level)||0)))));
export const refinementQuality=(level,roll)=>{
 const lv=Math.max(0,Math.min(3,Math.floor(Number(level)||0)));
 if(lv>=2&&roll>=104-lv*6)return 'exceptional';
 if(lv>=1&&roll>=85-lv*11)return 'superior';
 if(roll>=64-lv*12)return 'fine';
 return 'normal';
};
export const refinementBranchAllowed=(recipeBranch,material,kind)=>material===(recipeBranch==='upper'?VITA_MATERIALS.upper:VITA_MATERIALS.lower)&&(recipeBranch==='upper'||kind===recipeBranch);
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
async function input(req){let s='';for await(const chunk of req){s+=chunk;if(s.length>3000)return null}try{return JSON.parse(s)}catch{return null}}
async function tx(pool,fn){const db=await pool.getConnection();try{await db.beginTransaction();const out=await fn(db);if(out.status===200)await db.commit();else await db.rollback();return out}catch(e){await db.rollback().catch(()=>{});throw e}finally{db.release()}}
async function debit(db,material,count,actor,reason){
 await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[material]);
 const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[material]);
 if(Number(stock?.quantity||0)<count)return false;
 await db.execute('UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id=?',[count,material]);
 await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[material,-count,Number(stock.quantity)-count,'upgrade',actor,reason]);
 return true;
}
async function pay(db,cost,actor,reason){
 for(const [m,n] of cost){const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[m]);if(Number(stock?.quantity||0)<n)return false}
 for(const [m,n] of cost)if(!await debit(db,m,n,actor,reason))return false;
 return true;
}
async function permissions(pool,req){
 const actor=await resolveSession(pool,req);if(!actor)return {error:fail(401,'not_authenticated')};
 const [[rank]]=await pool.execute("SELECT rank_code FROM account_order_ranks WHERE account_id=? AND track='household'",[actor.id]);
 if(!rank&&actor.account_role!=='domina')return {error:fail(403,'rna_required')};
 const [[iv]]=await pool.execute("SELECT unlocked_at FROM hydra_vita_research_tracks WHERE code='fractionation'");
 if(!iv?.unlocked_at)return {error:fail(403,'vita_refinery_locked')};
 const [[v]]=await pool.execute("SELECT unlocked_at FROM hydra_vita_research_tracks WHERE code='lower-fractionation'");
 return {actor,admin:actor.account_role==='domina',lowerUnlocked:!!v?.unlocked_at};
}
export async function settleRefinement(db){
 const [jobs]=await db.execute("SELECT id,recipe_code,quality FROM hydra_vita_refine_jobs WHERE state='running' AND ends_at<=UTC_TIMESTAMP(3) ORDER BY id FOR UPDATE");
 for(const job of jobs){
  const [outputs]=await db.execute('SELECT material_id,amount FROM hydra_vita_refine_outputs WHERE recipe_code=?',[job.recipe_code]);
  for(const o of outputs){
   await db.execute('INSERT INTO hydra_vita_refine_stock(material_id,quantity) VALUES(?,?) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)',[o.material_id,o.amount]);
   const grade=o.material_id==='vita-inert-residue'?'normal':job.quality;
   await db.execute('INSERT INTO hydra_vita_refine_quality_stock(material_id,quality,quantity) VALUES(?,?,?) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)',[o.material_id,grade,o.amount]);
  }
  await db.execute("UPDATE hydra_vita_refine_jobs SET state='completed',completed_at=UTC_TIMESTAMP(3) WHERE id=?",[job.id]);
 }
}
export async function refinementRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const access=await permissions(pool,req);if(access.error)return access.error;
 const {actor,admin,lowerUnlocked}=access;
 if(req.method==='GET'&&path==='/vita/refinement'){
  await tx(pool,async db=>{await settleRefinement(db);return ok({settled:true})});
  const [[station]]=await pool.execute('SELECT built_at,level FROM hydra_vita_refinery WHERE id=1');
  const [recipes]=await pool.execute("SELECT r.code,r.name,r.branch,r.input_quantity,r.reagent_material_id,r.reagent_quantity,r.duration_seconds FROM hydra_vita_refine_recipes r WHERE r.branch='upper' OR ?=1 ORDER BY FIELD(r.branch,'upper','vaginal','seminal'),r.name",[lowerUnlocked?1:0]);
  const [outputs]=await pool.execute('SELECT o.recipe_code,o.material_id,m.name,m.category,o.amount FROM hydra_vita_refine_outputs o JOIN fc_materials m ON m.id=o.material_id WHERE o.recipe_code IN (SELECT code FROM hydra_vita_refine_recipes WHERE branch=\'upper\' OR ?=1)',[lowerUnlocked?1:0]);
  const [stock]=await pool.execute("SELECT s.material_id,s.quantity,m.name FROM hydra_vita_refine_stock s JOIN fc_materials m ON m.id=s.material_id WHERE s.quantity>0 ORDER BY m.name");
  const [quality_stock]=await pool.execute('SELECT material_id,quality,quantity FROM hydra_vita_refine_quality_stock WHERE quantity>0 ORDER BY material_id,FIELD(quality,\'exceptional\',\'superior\',\'fine\',\'normal\')');
  const [jobs]=await pool.execute("SELECT j.id,j.recipe_code,j.source_kind,j.source_material_type,j.state,j.quality,DATE_FORMAT(j.started_at,'%Y-%m-%dT%H:%i:%sZ') AS started_utc,DATE_FORMAT(j.ends_at,'%Y-%m-%dT%H:%i:%sZ') AS ends_utc FROM hydra_vita_refine_jobs j ORDER BY j.id DESC LIMIT 12");
  const [batches]=await pool.execute("SELECT id,material,material_type,quantity,DATE_FORMAT(expires_at,'%Y-%m-%dT%H:%i:%sZ') AS expiry_utc FROM order_thrall_chamber_batches WHERE quantity>0 AND expires_at>UTC_TIMESTAMP(3) ORDER BY expires_at");
  const [preserved]=await pool.execute('SELECT id,tank_id,material_id,material_type,quantity FROM hydra_vita_contents WHERE quantity>0 ORDER BY id');
  const [lots]=await pool.execute("SELECT id,material_id,material_type,quantity,DATE_FORMAT(expires_at,'%Y-%m-%dT%H:%i:%sZ') AS expiry_utc FROM order_chamber_workshop_lots WHERE quantity>0 AND expires_at>UTC_TIMESTAMP(3) ORDER BY expires_at");
  const [[reservoirs]]=await pool.execute("SELECT upper_volume,lower_volume,lower_material_type,DATE_FORMAT(upper_expires_at,'%Y-%m-%dT%H:%i:%sZ') AS upper_expiry_utc,DATE_FORMAT(lower_expires_at,'%Y-%m-%dT%H:%i:%sZ') AS lower_expiry_utc FROM order_thrall_chamber WHERE id=1");
  const [materials]=await pool.execute("SELECT material_id,quantity FROM fc_material_stock WHERE material_id IN ('iron-ingot','moonstone','veiled-essence','wild-herbs')");
  return ok({station,admin,lower_unlocked:lowerUnlocked,recipes,outputs,stock,quality_stock,jobs,batches,preserved,lots,reservoirs,materials,build_cost:VITA_REFINERY_COST,upgrade_cost:VITA_REFINERY_UPGRADE_COST,max_level:VITA_REFINE_MAX_LEVEL});
 }
 if(req.method!=='POST'||path!=='/vita/refinement')return fail(404,'not_found');
 const b=await input(req);if(!b||typeof b.action!=='string')return fail(400,'invalid_request');
 if(['build','upgrade'].includes(b.action)){
  if(!admin)return fail(403,'admin_required');
  return tx(pool,async db=>{
   const [[station]]=await db.execute('SELECT * FROM hydra_vita_refinery WHERE id=1 FOR UPDATE');
   if(b.action==='build'&&station.built_at||b.action==='upgrade'&&!station.built_at)return fail(409,'invalid_station_state');
   if(b.action==='upgrade'&&Number(station.level)>=VITA_REFINE_MAX_LEVEL)return fail(409,'vita_upgrade_maxed');
   if(!await pay(db,b.action==='build'?VITA_REFINERY_COST:VITA_REFINERY_UPGRADE_COST,actor.id,'VITA refinement station '+b.action))return fail(409,'vita_insufficient_resources');
   if(b.action==='build')await db.execute('UPDATE hydra_vita_refinery SET built_at=UTC_TIMESTAMP(3),level=0 WHERE id=1');
   else await db.execute('UPDATE hydra_vita_refinery SET level=level+1 WHERE id=1');
   return ok({saved:true});
  });
 }
 if(b.action==='start'){
  if(typeof b.recipe_code!=='string'||!['reservoir','batch','preserved','workshop'].includes(b.source_kind))return fail(400,'invalid_refinement_request');
  return tx(pool,async db=>{
   await settleRefinement(db);
   const [[station]]=await db.execute('SELECT built_at,level FROM hydra_vita_refinery WHERE id=1 FOR UPDATE');
   if(!station?.built_at)return fail(409,'refinery_not_built');
   const [[running]]=await db.execute("SELECT id FROM hydra_vita_refine_jobs WHERE state='running' LIMIT 1 FOR UPDATE");
   if(running)return fail(409,'refinery_busy');
   const [[recipe]]=await db.execute('SELECT * FROM hydra_vita_refine_recipes WHERE code=?',[b.recipe_code]);
   if(!recipe||recipe.branch!=='upper'&&!lowerUnlocked)return fail(404,'refinement_recipe_locked');
   const material=recipe.branch==='upper'?VITA_MATERIALS.upper:VITA_MATERIALS.lower;
   let kind='unclassified';
   if(b.source_kind==='reservoir'){
    const ch=recipe.branch==='upper'?'upper':'lower';
    const [[vessel]]=await db.execute('SELECT * FROM order_thrall_chamber WHERE id=1 FOR UPDATE');
    const [[fresh]]=await db.execute('SELECT '+ch+'_expires_at>UTC_TIMESTAMP(3) AS fresh FROM order_thrall_chamber WHERE id=1');
    kind=ch==='upper'?'milk':vessel.lower_material_type;
    if(!fresh?.fresh||Number(vessel[ch+'_volume'])<recipe.input_quantity||!refinementBranchAllowed(recipe.branch,material,kind))return fail(409,'incompatible_or_expired_source');
    const remaining=Math.round((Number(vessel[ch+'_volume'])-recipe.input_quantity)*10)/10;
    await db.execute('UPDATE order_thrall_chamber SET '+ch+'_volume='+ch+'_volume-?'+(remaining===0?','+ch+'_expires_at=NULL,'+ch+'_source_character_id=NULL'+(ch==='lower'?",lower_material_type='unclassified'":''):'')+',revision=revision+1 WHERE id=1',[recipe.input_quantity]);
   }else if(b.source_kind==='batch'){
    if(!Number.isSafeInteger(b.source_id)||b.source_id<=0)return fail(400,'invalid_source');
    const [[batch]]=await db.execute('SELECT * FROM order_thrall_chamber_batches WHERE id=? FOR UPDATE',[b.source_id]);
    const [[fresh]]=await db.execute('SELECT expires_at>UTC_TIMESTAMP(3) AS fresh FROM order_thrall_chamber_batches WHERE id=?',[b.source_id]);
    const batchMaterial=batch?.material==='lacteal'?VITA_MATERIALS.upper:VITA_MATERIALS.lower;
    kind=batch?.material_type;
    if(!batch||!fresh?.fresh||Number(batch.quantity)<recipe.input_quantity||!refinementBranchAllowed(recipe.branch,batchMaterial,kind))return fail(409,'incompatible_or_expired_source');
    await db.execute('UPDATE order_thrall_chamber_batches SET quantity=quantity-? WHERE id=?',[recipe.input_quantity,b.source_id]);
   }else if(b.source_kind==='preserved'){
    if(!Number.isSafeInteger(b.source_id)||b.source_id<=0)return fail(400,'invalid_source');
    const [[sample]]=await db.execute('SELECT * FROM hydra_vita_contents WHERE id=? FOR UPDATE',[b.source_id]);
    kind=sample?.material_type;
    if(!sample||Number(sample.quantity)<recipe.input_quantity||!refinementBranchAllowed(recipe.branch,sample.material_id,kind))return fail(409,'incompatible_or_insufficient_source');
    await db.execute('UPDATE hydra_vita_contents SET quantity=quantity-? WHERE id=?',[recipe.input_quantity,b.source_id]);
   }else{
    if(!Number.isSafeInteger(b.source_id)||b.source_id<=0)return fail(400,'invalid_source');
    await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[material]);
    const [[total]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[material]);
    const [[lot]]=await db.execute('SELECT * FROM order_chamber_workshop_lots WHERE id=? FOR UPDATE',[b.source_id]);
    const [[fresh]]=await db.execute('SELECT expires_at>UTC_TIMESTAMP(3) AS fresh FROM order_chamber_workshop_lots WHERE id=?',[b.source_id]);
    kind=lot?.material_type;
    if(!lot||!fresh?.fresh||Number(lot.quantity)<recipe.input_quantity||Number(total.quantity)<recipe.input_quantity||!refinementBranchAllowed(recipe.branch,lot.material_id,kind))return fail(409,'incompatible_or_expired_source');
    await db.execute('UPDATE order_chamber_workshop_lots SET quantity=quantity-? WHERE id=?',[recipe.input_quantity,b.source_id]);
    await db.execute('UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id=?',[recipe.input_quantity,material]);
    await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[material,-recipe.input_quantity,Number(total.quantity)-recipe.input_quantity,'upgrade',actor.id,'VITA refinery input '+recipe.code]);
   }
   if(!await debit(db,recipe.reagent_material_id,recipe.reagent_quantity,actor.id,'VITA refining reagent '+recipe.code))return fail(409,'vita_insufficient_resources');
   const seconds=refineDuration(recipe.duration_seconds,station.level);
   const quality=refinementQuality(station.level,randomInt(1,101));
   const [created]=await db.execute("INSERT INTO hydra_vita_refine_jobs(recipe_code,source_kind,source_material_type,started_by,quality,started_at,ends_at) VALUES(?,?,?,?,?,UTC_TIMESTAMP(3),DATE_ADD(UTC_TIMESTAMP(3),INTERVAL ? SECOND))",[recipe.code,b.source_kind,kind,actor.id,quality,seconds]);
   return ok({job_id:created.insertId,seconds});
  });
 }
 if(b.action==='transfer'){
  if(typeof b.material_id!=='string'||!/^vita-[a-z0-9-]+$/.test(b.material_id)||!['normal','fine','superior','exceptional'].includes(b.quality)||!Number.isInteger(b.quantity)||b.quantity<1||b.quantity>10000)return fail(400,'invalid_transfer');
  return tx(pool,async db=>{
   await settleRefinement(db);
   const [[output]]=await db.execute('SELECT quantity FROM hydra_vita_refine_stock WHERE material_id=? FOR UPDATE',[b.material_id]);
   if(!output||Number(output.quantity)<b.quantity)return fail(409,'insufficient_refined_stock');
   const [[grade]]=await db.execute('SELECT quantity FROM hydra_vita_refine_quality_stock WHERE material_id=? AND quality=? FOR UPDATE',[b.material_id,b.quality]);
   if(!grade||Number(grade.quantity)<b.quantity)return fail(409,'insufficient_refined_grade');
   await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[b.material_id]);
   const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[b.material_id]);
   if(Number(stock.quantity)+b.quantity>100000000)return fail(409,'stock_limit');
   await db.execute('UPDATE hydra_vita_refine_stock SET quantity=quantity-? WHERE material_id=?',[b.quantity,b.material_id]);
   await db.execute('UPDATE hydra_vita_refine_quality_stock SET quantity=quantity-? WHERE material_id=? AND quality=?',[b.quantity,b.material_id,b.quality]);
   await db.execute('UPDATE fc_material_stock SET quantity=quantity+? WHERE material_id=?',[b.quantity,b.material_id]);
   await tagQuality(db,b.material_id,b.quantity,b.quality);
   await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[b.material_id,b.quantity,Number(stock.quantity)+b.quantity,'craft_output',actor.id,'VITA refinement transfer · '+b.quality]);
   return ok({saved:true});
  });
 }
 return fail(400,'invalid_action');
}
