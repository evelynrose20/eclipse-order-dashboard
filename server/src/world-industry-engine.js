import {runNpcCargoAutomation} from './world-npc-cargo.js';
import {weatherHazard} from './world-worker-hazards.js';
import {climateForRegions} from './world-region-climate.js';
import {settlementDemographics} from './world-demographics.js';
import {industryProductionPreview} from './world-industry-rules.js';
import {powerGrade} from './world-power.js';
import {simulationCycleKey} from './world-settlement-simulation.js';

export const industryCycleKey=(date,cadence)=>simulationCycleKey(date,cadence);
const num=x=>Number(x||0);
const round=x=>Math.round(num(x)*1000)/1000;
export async function atomicIndustry(pool,work){
 const db=await pool.getConnection();
 try{await db.beginTransaction();const result=await work(db);if(result?.status&&result.status!==200){await db.rollback();return result}await db.commit();return result}
 catch(error){await db.rollback().catch(()=>{});throw error}finally{db.release()}
}
async function stockSnapshot(db,facilityId,lock=false){
 const [rows]=await db.execute('SELECT item_id,quantity FROM world_industry_stock WHERE facility_id=? ORDER BY item_id'+(lock?' FOR UPDATE':''),[facilityId]);
 return Object.fromEntries(rows.map(x=>[x.item_id,num(x.quantity)]));
}
export async function adjustFacilityStock(db,facilityId,itemId,delta,action,referenceKey,actorId=null){
 const [[exists]]=await db.execute('SELECT id FROM world_industry_items WHERE id=?',[itemId]);
 if(!exists)throw Object.assign(new Error('unknown_industry_item'),{status:400});
 await db.execute('INSERT IGNORE INTO world_industry_stock(facility_id,item_id,quantity) VALUES(?,?,0)',[facilityId,itemId]);
 const [[row]]=await db.execute('SELECT quantity FROM world_industry_stock WHERE facility_id=? AND item_id=? FOR UPDATE',[facilityId,itemId]);
 const after=round(num(row.quantity)+delta);
 if(after<0)throw Object.assign(new Error('insufficient_facility_stock'),{status:409});
 if(after>99999999999)throw Object.assign(new Error('stock_capacity_exceeded'),{status:409});
 await db.execute('UPDATE world_industry_stock SET quantity=? WHERE facility_id=? AND item_id=?',[after,facilityId,itemId]);
 await db.execute('INSERT INTO world_industry_ledger(facility_id,item_id,delta,balance_after,action,reference_key,actor_id) VALUES(?,?,?,?,?,?,?)',[facilityId,itemId,round(delta),after,action,referenceKey,actorId]);
 return after;
}
export async function getIndustryPreview(db,id,lock=false){
 const [[facility]]=await db.execute(`SELECT f.*,COALESCE(s.population,0) AS population,
 COALESCE(s.civil_stability,70) AS stability,COALESCE(s.security_score,50) AS security,
 COALESCE(s.name,site.name) AS location_name,t.category AS industry_category,COALESCE(s.region_id,site.region_id) AS region_id,
 COALESCE(s.zone_id,site.zone_id) AS zone_id,t.access_scope AS blueprint_scope,COALESCE(home.region_id,s.region_id,site.region_id) AS labor_region_id,COALESCE(home.zone_id,s.zone_id,site.zone_id) AS labor_zone_id,s.strategic_state AS map_condition,COALESCE(s.controlling_faction_id,z.controlling_faction_id) AS controlling_faction_id
 FROM world_industry_facilities f
 JOIN world_industry_templates t ON t.id=f.template_id
 LEFT JOIN world_settlements s ON s.id=f.settlement_id
 LEFT JOIN world_industry_sites site ON site.id=f.site_id
 LEFT JOIN world_npc_cargo_routes cargo ON cargo.facility_id=f.id
 LEFT JOIN world_settlements home ON home.id=cargo.settlement_id
 LEFT JOIN world_zones z ON z.id=site.zone_id
 WHERE f.id=?`+(lock?' FOR UPDATE':''),[id]);
 if(!facility)return null;
 const [[version]]=await db.execute('SELECT configuration,rules FROM world_industry_template_versions WHERE template_id=? AND version=?',[facility.template_id,facility.template_version]);
 const config=typeof version.configuration==='string'?JSON.parse(version.configuration):version.configuration;
 const rules=typeof version.rules==='string'?JSON.parse(version.rules):version.rules;
 const stock=await stockSnapshot(db,id,lock);
 // Workers come from residents employed in this zone, not form inputs.
 // Equal allocation across all active sites prevents double-counting the same employees.
 const [labor]=await db.execute(`SELECT s.id,s.population,s.workforce,COALESCE(h.sick_workers,0) AS sick_workers,COALESCE(h.injured_workers,0) AS injured_workers
 FROM world_settlements s LEFT JOIN world_settlement_worker_health h ON h.settlement_id=s.id WHERE s.region_id=? AND s.zone_id=? AND s.controlling_faction_id <=> ?`,
 [facility.labor_region_id,facility.labor_zone_id,facility.controlling_faction_id]);
 const [[sites]]=await db.execute(`SELECT COUNT(*) AS n FROM world_industry_facilities f
 LEFT JOIN world_settlements s ON s.id=f.settlement_id
 LEFT JOIN world_industry_sites site ON site.id=f.site_id
 LEFT JOIN world_npc_cargo_routes route ON route.facility_id=f.id
 LEFT JOIN world_settlements home ON home.id=route.settlement_id
 LEFT JOIN world_zones z ON z.id=site.zone_id
 WHERE COALESCE(home.region_id,s.region_id,site.region_id)=? AND COALESCE(home.zone_id,s.zone_id,site.zone_id)=?
 AND COALESCE(s.controlling_faction_id,z.controlling_faction_id) <=> ?
 AND f.status IN ('operational','rebuilding','liberated')`,
 [facility.labor_region_id,facility.labor_zone_id,facility.controlling_faction_id]);
 const availableWorkers=Math.floor(labor.reduce((sum,settlement)=>Math.max(0,sum+Math.max(0,settlementDemographics(settlement).employed-Number(settlement.sick_workers)-Number(settlement.injured_workers))),0)/Math.max(1,Number(sites.n)));
 const staffSettlement=labor.find(x=>Number(x.id)===Number(facility.settlement_id))||labor.find(x=>settlementDemographics(x).employed>0)||null;
 // Ceruleum in the facility's own stock supplies heat and power; one unit = ten utility units.
 const utilityDemand=Number(config.heat)+Number(config.power);
 const fuel=Number(stock['ceruleum-fuel']||0);
 const recipeFuel=Number(config.inputs.find(x=>x.item_id==='ceruleum-fuel')?.qty||0);
 const climateLevel=Math.max(0,Math.min(3,Number(facility.weather_protection_level)||0));
 // Shelters are passive; insulated machinery and active climate control need fuel.
 const climateFuelRate=[0,0,.15,.5][climateLevel];
 const fuelPerOperation=utilityDemand/10+recipeFuel+climateFuelRate;
 const utilityCapacity=fuelPerOperation>0?Math.floor((fuel+1e-7)/fuelPerOperation):0;
 // Individually recruited household workers occupy separate housing vacancies and
 // are not counted in the settlement's aggregate population or labor pool.
 let assignedWorkers=0;
 if(facility.controlling_faction_id==='eclipse-order'&&facility.owner_faction_id==='eclipse-order'&&facility.settlement_id){
  const [[assigned]]=await db.execute("SELECT COUNT(*) AS n FROM hydra_resident_homes h JOIN hydra_household_residents r ON r.id=h.resident_id WHERE h.facility_id=? AND h.settlement_id=? AND h.fed_day=UTC_DATE() AND r.assignment=?",[id,facility.settlement_id,facility.industry_category==='agriculture'?'agriculture':'industry']);
  assignedWorkers=Number(assigned.n);
 }
 const workforce=Math.max(0,availableWorkers+assignedWorkers);
 const availableHeat=utilityDemand>0?utilityCapacity*Number(config.heat):0;
 const availablePower=utilityDemand>0?utilityCapacity*Number(config.power):0;
 const effective={...facility,level:Math.max(1,Number(facility.level)),capacity_pct:Math.min(100,Math.max(0,Number(facility.capacity_pct))*Math.max(0,Number(facility.equipment_condition??100))/100),workforce,heat_available:availableHeat,power_available:availablePower};
 const [[region]]=await db.execute('SELECT * FROM world_regions WHERE id=?',[facility.region_id]);
 const [climate]=region?await climateForRegions(db,[region]):[];
 const conditions=climate?.effective_weather||{};
 const preview=industryProductionPreview(effective,config,rules,stock,{population:num(facility.population),stability:num(facility.stability),security:num(facility.security),weather:conditions.weather||'clear',temperature_f:Number(conditions.temperature_f??32),industry_category:facility.industry_category,weather_protection_level:climateLevel,climate_powered:climateFuelRate===0||utilityCapacity>0,climate_fuel_per_operation:climateFuelRate,climate_fuel_capacity:utilityCapacity});
 preview.weather={condition:conditions.weather||'clear',temperature_f:Number(conditions.temperature_f??32),source:conditions.source||'unknown'};
 if(climateFuelRate>0&&utilityCapacity===0){preview.operations=0;preview.blocked.push('climate_control_needs_fuel');preview.inputs={};preview.outputs={};preview.byproducts={};}
 preview.utility_fuel_required=Math.round(preview.operations*(utilityDemand/10+climateFuelRate)*1000)/1000;
 preview.climate_fuel_per_operation=climateFuelRate;
 preview.climate_upgrade_level=climateLevel;
 preview.utility_fuel_stock=fuel;
 preview.workers_available=workforce;
 preview.household_workers=assignedWorkers;
 preview.workers_required=config.labor;
 preview.staff_settlement_id=staffSettlement?.id||null;
 preview.equipment_condition=Number(facility.equipment_condition??100);
 preview.heat_required=config.heat;
 preview.power_required=config.power;
 // Existing standalone fuel-powered sites retain their legacy behavior.
 // Connected settlement sites must also have adequate grid electricity.
 if(Number(config.power)>0&&facility.settlement_id){
  const [gridPlants]=await db.execute('SELECT rated_output,condition_pct,fuel_units,status FROM world_power_plants WHERE settlement_id=?',[facility.settlement_id]);
  if(gridPlants.length){
   const output=gridPlants.reduce((sum,p)=>sum+(Number(p.fuel_units)>0&&['operational','damaged'].includes(p.status)?Number(p.rated_output)*Number(p.condition_pct)/100:0),0);
   const condition=Math.max(...gridPlants.filter(p=>Number(p.fuel_units)>0&&['operational','damaged'].includes(p.status)).map(p=>Number(p.condition_pct)),0);
   const grade=powerGrade(output,50+Number(facility.population)/100+Number(config.power),condition);
   preview.grid_power=grade;
   if(grade==='outage'||grade==='low'){
    preview.operations=0;preview.blocked.push('settlement_grid_power_insufficient');
    preview.inputs={};preview.outputs={};preview.byproducts={};
    preview.utility_fuel_required=0;
   }
  }
 }

 if(['destroyed','abandoned'].includes(facility.map_condition))return {facility,config,rules,stock,preview:{...preview,operations:0,blocked:['mapped_location_needs_rebuilding'],inputs:{},outputs:{},byproducts:{},utility_fuel_required:0}};
 if((facility.owner_faction_id||null)!==(facility.controlling_faction_id||null))return {facility,config,rules,stock,preview:{...preview,operations:0,blocked:['facility_ownership_changed'],inputs:{},outputs:{},byproducts:{},utility_fuel_required:0}};
 // Access is checked for every dry-run and committed cycle, including grandfathered NPC factories.
 // A shared manufacturing recipe cannot disclose Order-only output merely by referring to its item id.
 const outputIds=[...new Set([...(config.outputs||[]),...(config.byproducts||[])].map(x=>x.item_id))];
 let privateOutput=false;
 if(facility.owner_faction_id!=='eclipse-order'&&outputIds.length){
  const [restricted]=await db.query("SELECT item_id FROM world_magitek_equipment_templates WHERE access_scope='order_only' AND item_id IN ("+outputIds.map(()=>'?').join(',')+") LIMIT 1",outputIds);
  privateOutput=restricted.length>0;
 }
 if(facility.owner_faction_id!=='eclipse-order'&&(facility.blueprint_scope==='order_only'||privateOutput))
  return {facility,config,rules,stock,preview:{...preview,operations:0,blocked:['order_only_blueprint'],inputs:{},outputs:{},byproducts:{},utility_fuel_required:0}};
 return {facility,config,rules,stock,preview};
}
export async function produceIndustryCycle(db,id,now=new Date(),actorId=null,dry=false){
 const data=await getIndustryPreview(db,id,!dry);
 if(!data)return {status:404,body:{error:'facility_not_found'}};
 const {facility,config,preview}=data;
 if((facility.owner_faction_id||null)!==(facility.controlling_faction_id||null))return {status:409,body:{error:'facility_ownership_changed'}};
 const key=industryCycleKey(now,facility.cycle_cadence);
 if(!dry){
  if(facility.cycle_mode==='off')return {status:409,body:{error:'production_disabled'}};
  if(facility.last_cycle_key===key)return {status:409,body:{error:'cycle_already_committed'}};
  const [[prior]]=await db.execute('SELECT cycle_key FROM world_industry_cycles WHERE facility_id=? AND cycle_key=?',[id,key]);
  if(prior)return {status:409,body:{error:'cycle_already_committed'}};
 }
 if(dry)return {status:200,body:{preview,cycle_key:key,configuration_version:facility.template_version,committed:false}};
 if(preview.operations===0)return {status:409,body:{error:preview.blocked[0]||'production_requirements_unmet',preview}};
 const change=async(entries,sign,action)=>{
  for(const [item,qty] of Object.entries(entries)){
   if(!qty)continue;
   await adjustFacilityStock(db,id,item,round(sign*qty),action,'cycle:'+key,actorId);
  }
 };
 if(preview.utility_fuel_required>0)await adjustFacilityStock(db,id,'ceruleum-fuel',-preview.utility_fuel_required,'consume','utility:'+key,actorId);
 await change(preview.inputs,-1,'consume');
 const incident=weatherHazard({weather:preview.weather.condition,temperature_f:preview.weather.temperature_f,weather_protection_level:facility.weather_protection_level,industry_category:facility.industry_category,equipment_condition:facility.equipment_condition,workforce:Math.min(preview.workers_available,preview.operations*Number(config.labor)),facility_id:id,cycle_key:key});
 const actualOutputs=Object.fromEntries(Object.entries(preview.outputs).map(([item,qty])=>[item,round(qty*(1-incident.crop_loss_pct/100))]));
 await change(actualOutputs,1,'produce');
 preview.outputs=actualOutputs;
 preview.weather_incident=incident.triggered?incident:null;
 if(incident.triggered){
  await db.execute('INSERT INTO world_industry_weather_incidents(facility_id,cycle_key,weather,temperature_f,equipment_damage,crop_loss_pct,injured_workers,note) VALUES(?,?,?,?,?,?,?,?)',[id,key,preview.weather.condition,preview.weather.temperature_f,incident.damage,incident.crop_loss_pct,incident.injured_workers,'Weather damage during industry production']);
  const changedStatus=incident.next_condition<=30?'damaged':facility.status;
  await db.execute('UPDATE world_industry_facilities SET equipment_condition=?,status=? WHERE id=?',[incident.next_condition,changedStatus,id]);
  if(preview.staff_settlement_id&&incident.injured_workers){
   await db.execute('INSERT IGNORE INTO world_settlement_worker_health(settlement_id) VALUES(?)',[preview.staff_settlement_id]);
   const [[health]]=await db.execute('SELECT sick_workers,injured_workers FROM world_settlement_worker_health WHERE settlement_id=? FOR UPDATE',[preview.staff_settlement_id]);
   const [[home]]=await db.execute('SELECT population,workforce FROM world_settlements WHERE id=?',[preview.staff_settlement_id]);
   const healthyCapacity=Math.max(0,settlementDemographics(home).employed-Number(health.sick_workers)-Number(health.injured_workers));
   const added=Math.min(healthyCapacity,incident.injured_workers);
   if(added)await db.execute('UPDATE world_settlement_worker_health SET injured_workers=injured_workers+? WHERE settlement_id=?',[added,preview.staff_settlement_id]);
   preview.weather_incident.injured_workers=added;
  }
 }

 await change(preview.byproducts,1,'byproduct');
 await db.execute('INSERT INTO world_industry_cycles(facility_id,cycle_key,cycle_date,operations,configuration_version,report) VALUES(?,?,?,?,?,?)',[id,key,new Date(now).toISOString().slice(0,10),preview.operations,facility.template_version,JSON.stringify(preview)]);
 await db.execute('UPDATE world_industry_facilities SET last_cycle_key=? WHERE id=?',[key,id]);
 return {status:200,body:{committed:true,cycle_key:key,preview}};
}
export async function advanceIndustryProject(db,id,now=new Date(),actorId=null){
 const [[project]]=await db.execute(`SELECT p.*,f.owner_faction_id,COALESCE(s.controlling_faction_id,z.controlling_faction_id) AS controlling_faction_id,
 f.status AS facility_status,f.id AS industry_id FROM world_industry_projects p
 JOIN world_industry_facilities f ON f.id=p.facility_id
 LEFT JOIN world_settlements s ON s.id=f.settlement_id
 LEFT JOIN world_industry_sites site ON site.id=f.site_id LEFT JOIN world_zones z ON z.id=site.zone_id WHERE p.id=? FOR UPDATE`,[id]);
 if(!project)return {status:404,body:{error:'project_not_found'}};
 if(project.status!=='active')return {status:409,body:{error:'project_not_active'}};
 if((project.owner_faction_id||null)!==(project.controlling_faction_id||null))return {status:409,body:{error:'facility_ownership_changed'}};
 const [needs]=await db.execute('SELECT * FROM world_industry_project_needs WHERE project_id=? ORDER BY item_id FOR UPDATE',[id]);
 if(needs.some(n=>num(n.committed_qty)<num(n.required_qty)))return {status:409,body:{error:'project_materials_missing'}};
 const key=industryCycleKey(now,'normal');
 const [[prior]]=await db.execute('SELECT cycle_key FROM world_industry_project_ticks WHERE project_id=? AND cycle_key=?',[id,key]);
 if(prior)return {status:409,body:{error:'project_already_advanced'}};
 const status=await getIndustryPreview(db,project.facility_id);
 const workforce=Math.max(0,Math.floor(num(status?.preview?.workers_available)));

 if(!workforce)return {status:409,body:{error:'project_no_workers'}};
 const labor=Math.min(Math.max(0,Number(project.labor_required)-Number(project.labor_done)),Math.min(100,Math.max(1,Math.floor(workforce*.25))));
 const updated=Math.min(Number(project.labor_required),Number(project.labor_done)+labor);
 const complete=updated===Number(project.labor_required);
 await db.execute('INSERT INTO world_industry_project_ticks(project_id,cycle_key,labor_added) VALUES(?,?,?)',[id,key,labor]);
 await db.execute('UPDATE world_industry_projects SET labor_done=?,status=?,finished_at=IF(?,UTC_TIMESTAMP(),NULL) WHERE id=?',[updated,complete?'completed':'active',complete?1:0,id]);
 if(complete){
  if(project.equipment_repair){
   await db.execute("UPDATE world_industry_facilities SET equipment_condition=100,status=IF(status='damaged','operational',status) WHERE id=?",[project.facility_id]);
  }else if(project.weather_upgrade_target){
   const [[installed]]=await db.execute('SELECT weather_protection_level FROM world_industry_facilities WHERE id=? FOR UPDATE',[project.facility_id]);
   if(Number(installed.weather_protection_level)!==Number(project.weather_upgrade_target)-1)return {status:409,body:{error:'weather_upgrade_prerequisite_changed'}};
   await db.execute('UPDATE world_industry_facilities SET weather_protection_level=? WHERE id=?',[project.weather_upgrade_target,project.facility_id]);
  }else{
  await db.execute('UPDATE world_industry_facilities SET status=? WHERE id=?',[project.result_status,project.facility_id]);
  // A completed reconstruction repairs the destroyed map location only as far as
  // Rebuilding. Territorial security/control remains in the existing map editor.
  if(project.result_status==='operational')await db.execute('UPDATE world_industry_facilities SET equipment_condition=100 WHERE id=?',[project.facility_id]);
  if(project.result_status==='operational')await db.execute("UPDATE world_settlements SET strategic_state='rebuilding' WHERE id=(SELECT settlement_id FROM world_industry_facilities WHERE id=?) AND strategic_state IN ('destroyed','abandoned')",[project.facility_id]);
  }
 }
 return {status:200,body:{project_id:id,labor_added:labor,labor_done:updated,completed:complete,result_status:complete?(project.equipment_repair?'equipment_repaired':project.weather_upgrade_target?'climate_upgrade':project.result_status):null,weather_protection_level:complete?project.weather_upgrade_target||null:null,cycle_key:key}};
}
export async function runIndustryAutomation(pool,now=new Date()){
 if(!pool)return {production:0,construction:0};
 const [facilities]=await pool.execute("SELECT f.id FROM world_industry_facilities f LEFT JOIN world_settlements s ON s.id=f.settlement_id LEFT JOIN world_industry_sites site ON site.id=f.site_id LEFT JOIN world_zones z ON z.id=site.zone_id WHERE f.cycle_mode='automatic' AND f.status='operational' AND f.owner_faction_id <=> COALESCE(s.controlling_faction_id,z.controlling_faction_id) ORDER BY f.id LIMIT 150");
 const [projects]=await pool.execute("SELECT p.id FROM world_industry_projects p JOIN world_industry_facilities f ON f.id=p.facility_id LEFT JOIN world_settlements s ON s.id=f.settlement_id LEFT JOIN world_industry_sites site ON site.id=f.site_id LEFT JOIN world_zones z ON z.id=site.zone_id WHERE p.status='active' AND f.cycle_mode='automatic' AND f.owner_faction_id <=> COALESCE(s.controlling_faction_id,z.controlling_faction_id) ORDER BY p.id LIMIT 150");
 let production=0,construction=0;
 for(const f of facilities)try{
  const res=await atomicIndustry(pool,db=>produceIndustryCycle(db,f.id,now));
  if(res.status===200)production++;
 }catch(e){console.warn('[P3 Industry] Production failed',f.id,e?.code||e?.name||'unknown')}
 for(const p of projects)try{
  const res=await atomicIndustry(pool,db=>advanceIndustryProject(db,p.id,now));
  if(res.status===200)construction++;
 }catch(e){console.warn('[P3 Industry] Construction failed',p.id,e?.code||e?.name||'unknown')}
 const cargo=await runNpcCargoAutomation(pool,now);
 return {production,construction,cargo};
}
