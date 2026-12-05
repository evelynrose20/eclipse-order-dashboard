import {randomInt} from 'node:crypto';
import {resolveSession} from './auth.js';
import {workshopCharacterAllowed} from './workshop-eligibility.js';
import {tagQuality} from './workshop-production.js';
import {vitaCertifications,vitaItemUnlocked} from './vita-catalog.js';

const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const GRADES=['normal','fine','superior','exceptional','masterwork'];
const PASS_CHANCE={normal:76,fine:85,superior:92,exceptional:97,masterwork:100};
export const vitaInspectionPass=(grade,roll)=>GRADES.includes(grade)&&Number.isInteger(roll)&&roll>=1&&roll<=100&&roll<=PASS_CHANCE[grade];
export const vitaInspectionThreshold=grade=>PASS_CHANCE[grade]||0;
const qtyValid=n=>Number.isInteger(n)&&n>=1&&n<=20;
const uuid=s=>typeof s==='string'&&/^[0-9a-f-]{36}$/i.test(s);
async function read(req){
 let data='',size=0;
 for await(const part of req){size+=part.length;if(size>3000)return null;data+=part}
 try{return JSON.parse(data)}catch{return null}
}
async function changeStock(db,material,delta,actor,character,note){
 await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[material]);
 const [[row]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[material]);
 const next=Number(row?.quantity||0)+delta;
 if(next<0||next>100000000)return false;
 await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[next,material]);
 await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,character_id,note) VALUES(?,?,?,?,?,?,?)',
  [material,delta,next,delta<0?'craft_input':'craft_output',actor,character,note]);
 return true;
}
export async function manufacturingRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const actor=await resolveSession(pool,req);
 if(!actor)return fail(401,'not_authenticated');
 const flags=await vitaCertifications(pool);
 if(!flags.applied||!flags.controlled)return fail(403,'vita_manufacturing_locked');
 if(req.method==='GET'&&path==='/vita/manufacturing'){
  const [products]=await pool.execute('SELECT code,packed_material_id,certified_material_id,assay_material_id,assay_quantity FROM hydra_vita_qc_products ORDER BY code');
  const visibleProducts=products.filter(p=>flags.special||p.code==='tonic');
  const [materials]=await pool.execute("SELECT m.id,m.name,COALESCE(s.quantity,0) AS quantity FROM fc_materials m LEFT JOIN fc_material_stock s ON s.material_id=m.id ORDER BY m.name");
  const [recipes]=await pool.execute("SELECT id,name,output_material,output_quantity,category_id FROM fc_recipes WHERE id IN (SELECT blueprint_id FROM fc_advanced_blueprints WHERE kind='recipe' AND blueprint_id IN (SELECT id FROM fc_recipes WHERE id LIKE 'vita-%')) AND (id LIKE 'vita-build-%' OR id LIKE 'vita-form-%' OR id LIKE 'vita-fill-%' OR id LIKE 'vita-pack-%' OR id='vita-reclaim-rejects') ORDER BY id");
  const [inputs]=await pool.execute("SELECT i.recipe_id,i.material_id,i.quantity FROM fc_recipe_inputs i WHERE i.recipe_id IN (SELECT id FROM fc_recipes WHERE id LIKE 'vita-build-%' OR id LIKE 'vita-form-%' OR id LIKE 'vita-fill-%' OR id LIKE 'vita-pack-%' OR id='vita-reclaim-rejects') ORDER BY i.recipe_id,i.material_id");
  const [grades]=await pool.execute("SELECT material_id,quality,quantity FROM fc_material_quality_stock WHERE quantity>0 AND material_id IN (SELECT packed_material_id FROM hydra_vita_qc_products)");
  const [history]=await pool.execute('SELECT b.id,b.product_code,b.grade,b.result,b.input_quantity,b.released_quantity,b.inspected_at,c.character_name AS inspector FROM hydra_vita_quality_batches b JOIN characters c ON c.id=b.character_id ORDER BY b.id DESC LIMIT 80');
  const [characters]=await pool.execute('SELECT id,character_name AS name FROM characters WHERE player_account_id=? ORDER BY character_name',[actor.id]);
  return ok({products:visibleProducts,materials:materials.filter(m=>vitaItemUnlocked(m.id,flags)),characters,recipes:recipes.filter(r=>vitaItemUnlocked(r.id,flags)).map(r=>({...r,inputs:inputs.filter(i=>i.recipe_id===r.id)})),grades,history:history.filter(h=>visibleProducts.some(p=>p.code===h.product_code)),thresholds:PASS_CHANCE});
 }
 if(req.method!=='POST'||path!=='/vita/manufacturing/inspect')return fail(404,'not_found');
 const body=await read(req);
 if(!body||typeof body.product_code!=='string'||!GRADES.includes(body.grade)||!qtyValid(body.quantity)||!uuid(body.character_id))return fail(400,'invalid_inspection');
 const db=await pool.getConnection();
 try{
  await db.beginTransaction();
  const finish=async result=>{if(result.status===200)await db.commit();else await db.rollback();return result};
  if(!await workshopCharacterAllowed(db,actor,body.character_id))return await finish(fail(403,'workshop_rank_required'));
  const [[p]]=await db.execute('SELECT * FROM hydra_vita_qc_products WHERE code=?',[body.product_code]);
  if(!p||p.code!=='tonic'&&!flags.special)return await finish(fail(404,'inspection_product_unknown'));
  // Recheck certification on the active connection before consuming resources.
  const certifications=await vitaCertifications(db);
  if(!certifications.applied||!certifications.controlled)return await finish(fail(403,'vita_manufacturing_locked'));
  const [q]=await db.execute('SELECT quality,quantity FROM fc_material_quality_stock WHERE material_id=? AND quantity>0 FOR UPDATE',[p.packed_material_id]);
  const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[p.packed_material_id]);
  const normal=Math.max(0,Number(stock?.quantity||0)-q.reduce((n,row)=>n+Number(row.quantity),0));
  const available=body.grade==='normal'?normal:Number(q.find(row=>row.quality===body.grade)?.quantity||0);
  if(available<body.quantity)return await finish(fail(409,'insufficient_packaged_grade'));
  const [[assay]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[p.assay_material_id]);
  const cost=body.quantity*Number(p.assay_quantity);
  if(Number(assay?.quantity||0)<cost)return await finish(fail(409,'insufficient_assay_reagent'));
  if(!await changeStock(db,p.packed_material_id,-body.quantity,actor.id,body.character_id,'VITA VII inspection input'))return await finish(fail(409,'insufficient_materials'));
  if(body.grade!=='normal')await db.execute('UPDATE fc_material_quality_stock SET quantity=quantity-? WHERE material_id=? AND quality=?',[body.quantity,p.packed_material_id,body.grade]);
  if(!await changeStock(db,p.assay_material_id,-cost,actor.id,body.character_id,'VITA VII inspection reagent'))return await finish(fail(409,'insufficient_assay_reagent'));
  const passed=vitaInspectionPass(body.grade,randomInt(1,101));
  const output=passed?p.certified_material_id:'vita-qc-rejects';
  if(!await changeStock(db,output,body.quantity,actor.id,body.character_id,'VITA VII '+(passed?'quality released':'inspection reject')))return await finish(fail(409,'stock_limit'));
  if(passed)await tagQuality(db,output,body.quantity,body.grade);
  const [saved]=await db.execute('INSERT INTO hydra_vita_quality_batches(product_code,character_id,account_id,grade,result,input_quantity,released_quantity) VALUES(?,?,?,?,?,?,?)',
   [body.product_code,body.character_id,actor.id,body.grade,passed?'approved':'rejected',body.quantity,passed?body.quantity:0]);
  return await finish(ok({batch_id:saved.insertId,result:passed?'approved':'rejected',grade:body.grade,quantity:body.quantity,output_material:output}));
 }catch(error){await db.rollback().catch(()=>{});throw error}finally{db.release()}
}
