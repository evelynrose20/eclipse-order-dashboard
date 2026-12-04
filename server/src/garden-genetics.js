import {randomInt} from 'node:crypto';
import {workshopCharacterAllowed} from './workshop-eligibility.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const command=u=>['domina','high_command'].includes(u.account_role);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const envs=['temperate','cool','warm'];
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const id=v=>Number.isSafeInteger(Number(v))&&Number(v)>0;
const material=v=>typeof v==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)&&v.length<=48;
export function inheritCultivar(a,b,roll=(min,max)=>randomInt(min,max+1)){
 const avg=(k,lo,hi)=>clamp(Math.round((Number(a[k])+Number(b[k]))/2)+roll(-3,3),lo,hi);
 const out={material_id:roll(0,1)?a.material_id:b.material_id,generation:Math.max(Number(a.generation),Number(b.generation))+1,
  vigor:avg('vigor',0,100),hardiness:avg('hardiness',0,100),fertility:avg('fertility',0,100),environment:roll(0,1)?a.environment:b.environment,
  growth_rate:avg('growth_rate',1,20),base_yield:avg('base_yield',1,30),mutation:''};
 if(roll(1,100)<=5){
  const trait=['vigor','hardiness','fertility'][roll(0,2)];out[trait]=clamp(out[trait]+15,0,100);out.mutation=trait;
 }
 return out;
}
export function gardenStage(growth){return growth>=100?'mature':growth>=75?'flowering':growth>=40?'vegetative':growth>=15?'sprout':'seedling'}
export function harvestYield(level,health,cultivar){
 if(!cultivar)return 2+level+Math.floor(health/30);
 const matched=cultivar.environment===cultivar.bed_environment;
 return Math.max(1,Math.floor((Number(cultivar.base_yield)+level+Math.floor(health/30))*(.75+Number(cultivar.vigor)/200)*(matched?1:.75)));
}
export async function getGardenGenetics(db){
 const [cultivars]=await db.query('SELECT c.*,COALESCE(s.quantity,0) AS quantity FROM fc_garden_cultivars c LEFT JOIN fc_garden_seed_bank s ON s.cultivar_id=c.id ORDER BY c.generation,c.name');
 const [beds]=await db.query('SELECT b.*,c.material_id,c.name,c.generation,c.vigor,c.hardiness,c.fertility,c.environment AS preferred_environment,c.growth_rate,c.base_yield,c.mutation FROM fc_garden_bed_genetics b JOIN fc_garden_cultivars c ON c.id=b.cultivar_id ORDER BY b.plot_id');
 const [crosses]=await db.query('SELECT x.id,x.plot_a,x.plot_b,x.parent_a,x.parent_b,x.offspring,x.created_at FROM fc_garden_crosses x ORDER BY x.id DESC LIMIT 50');
 return {cultivars,beds,crosses};
}
export async function geneticsAction(db,user,path,b,{stockChange,advanceGardenGrowth}){
 if(!b||typeof b!=='object')return fail(400,'invalid_request');
 if(path==='/workshop/garden/genetics/cultivar'){
  if(!command(user))return fail(403,'command_required');
  if(!material(b.material_id)||typeof b.name!=='string'||!b.name.trim()||b.name.length>100||!envs.includes(b.environment)||!int(b.growth_rate,1,20)||!int(b.base_yield,1,30)||!['vigor','hardiness','fertility'].every(k=>int(b[k],0,100)))return fail(400,'invalid_cultivar');
  const [[m]]=await db.execute("SELECT id FROM fc_materials WHERE id=? AND category IN ('herb','botanical')",[b.material_id]);if(!m)return fail(400,'invalid_crop');
  const [r]=await db.execute('INSERT INTO fc_garden_cultivars(material_id,name,vigor,hardiness,fertility,environment,growth_rate,base_yield) VALUES(?,?,?,?,?,?,?,?)',[m.id,b.name.trim(),b.vigor,b.hardiness,b.fertility,b.environment,b.growth_rate,b.base_yield]);
  return ok({id:r.insertId});
 }
 if(path==='/workshop/garden/genetics/seeds'){
  if(!command(user))return fail(403,'command_required');
  if(!id(b.cultivar_id)||!int(b.quantity,1,100))return fail(400,'invalid_seed_order');
  const [[c]]=await db.execute('SELECT id,material_id,generation FROM fc_garden_cultivars WHERE id=? FOR UPDATE',[b.cultivar_id]);
  if(!c||Number(c.generation)!==0)return fail(400,'foundation_cultivar_required');
  if(!await stockChange(db,c.material_id,-b.quantity,'craft_input',user.id,null,'Foundation seeds'))return fail(409,'insufficient_materials');
  await db.execute('INSERT INTO fc_garden_seed_bank(cultivar_id,quantity) VALUES(?,?) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)',[c.id,b.quantity]);
  return ok({quantity:b.quantity});
 }
 if(path==='/workshop/garden/genetics/plant'){
  if(!command(user))return fail(403,'command_required');
  if(!id(b.cultivar_id)||!int(b.plot_id,1,255)||!envs.includes(b.environment)||typeof b.discard_growth!=='boolean')return fail(400,'invalid_planting');
  const [[plot]]=await db.execute('SELECT id,growth FROM fc_garden_plots WHERE id=? FOR UPDATE',[b.plot_id]);
  if(!plot)return fail(404,'plot_not_found');
  if(Number(plot.growth)>0&&!b.discard_growth)return fail(409,'crop_still_growing');
  const [[c]]=await db.execute('SELECT c.id,c.material_id,s.quantity FROM fc_garden_cultivars c JOIN fc_garden_seed_bank s ON s.cultivar_id=c.id WHERE c.id=? FOR UPDATE',[b.cultivar_id]);
  if(!c||Number(c.quantity)<1)return fail(409,'seed_unavailable');
  await db.execute('UPDATE fc_garden_seed_bank SET quantity=quantity-1 WHERE cultivar_id=?',[c.id]);
  await db.execute('UPDATE fc_garden_plots SET crop_material=?,growth=0,health=80,last_growth_at=UTC_TIMESTAMP() WHERE id=?',[c.material_id,plot.id]);
  await db.execute('INSERT INTO fc_garden_bed_genetics(plot_id,cultivar_id,environment) VALUES(?,?,?) ON DUPLICATE KEY UPDATE cultivar_id=VALUES(cultivar_id),environment=VALUES(environment)',[plot.id,c.id,b.environment]);
  return ok({status:'planted'});
 }
 if(path==='/workshop/garden/genetics/environment'){
  if(!command(user))return fail(403,'command_required');
  if(!int(b.plot_id,1,255)||!envs.includes(b.environment))return fail(400,'invalid_environment');
  if(!await advanceGardenGrowth(db,b.plot_id))return fail(503,'garden_genetics_unavailable');
  const [res]=await db.execute('UPDATE fc_garden_bed_genetics SET environment=? WHERE plot_id=?',[b.environment,b.plot_id]);
  return res.affectedRows?ok({status:'saved'}):fail(404,'cultivated_bed_required');
 }
 if(path==='/workshop/garden/genetics/cross'){
  if(!int(b.plot_a,1,255)||!int(b.plot_b,1,255)||b.plot_a===b.plot_b)return fail(400,'choose_two_distinct_beds');
  if(!await workshopCharacterAllowed(db,user,b.character_id))return fail(403,'workshop_rank_required');
  const ids=[b.plot_a,b.plot_b].sort((a,b)=>a-b);
  for(const p of ids)if(!await advanceGardenGrowth(db,p))return fail(503,'garden_genetics_unavailable');
  const [parents]=await db.execute('SELECT p.id AS plot_id,p.growth,p.health,c.* FROM fc_garden_plots p JOIN fc_garden_bed_genetics g ON g.plot_id=p.id JOIN fc_garden_cultivars c ON c.id=g.cultivar_id WHERE p.id IN (?,?) ORDER BY p.id FOR UPDATE',ids);
  if(parents.length!==2||parents.some(p=>Number(p.growth)<100||Number(p.health)<60))return fail(409,'two_healthy_mature_cultivars_required');
  const [a,z]=parents,child=inheritCultivar(a,z),seedCount=1+Math.floor(child.fertility/40);
  const name=(a.name.slice(0,35)+' × '+z.name.slice(0,35)+' G'+child.generation).slice(0,100);
  const [insert]=await db.execute('INSERT INTO fc_garden_cultivars(material_id,name,generation,parent_a,parent_b,vigor,hardiness,fertility,environment,growth_rate,base_yield,mutation) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',[child.material_id,name,child.generation,a.id,z.id,child.vigor,child.hardiness,child.fertility,child.environment,child.growth_rate,child.base_yield,child.mutation]);
  await db.execute('INSERT INTO fc_garden_seed_bank(cultivar_id,quantity) VALUES(?,?)',[insert.insertId,seedCount]);
  await db.execute('UPDATE fc_garden_plots SET growth=0,health=GREATEST(40,health-20),last_growth_at=UTC_TIMESTAMP() WHERE id IN (?,?)',ids);
  await db.execute('INSERT INTO fc_garden_crosses(plot_a,plot_b,parent_a,parent_b,offspring,account_id,character_id) VALUES(?,?,?,?,?,?,?)',[a.plot_id,z.plot_id,a.id,z.id,insert.insertId,user.id,b.character_id]);
  return ok({id:insert.insertId,name,quantity:seedCount,mutation:child.mutation});
 }
 return fail(404,'not_found');
}
