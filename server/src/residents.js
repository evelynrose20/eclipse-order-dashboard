import {resolveSession} from './auth.js';
import {housingCapacity,getSettlementUpgradeRecords} from './world-settlement-upgrades.js';
export const availableHomes=(capacity,population,assigned)=>Math.max(0,Math.floor(capacity)-Number(population)-Number(assigned));
export const facilityMatches=(duty,category)=>duty==='agriculture'?category==='agriculture':duty==='industry'&&['mine','extraction','refinery','manufacturing','utilities','other'].includes(category);
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
export const assignments=['unassigned','blood','industry','agriculture'];
export async function residentsRoute(pool,req){
 if(!pool)return fail(503,'database_unavailable');const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');
 const manage=['domina','high_command'].includes(a.account_role);
 if(req.method==='GET'){
  const [residents]=await pool.execute('SELECT r.id,r.name,r.occupation,r.assignment,z.name AS origin,h.settlement_id,h.facility_id,COALESCE(h.fed_day=UTC_DATE(),0) AS fed FROM hydra_household_residents r LEFT JOIN fc_expedition_zones z ON z.id=r.origin_zone LEFT JOIN hydra_resident_homes h ON h.resident_id=r.id ORDER BY r.name');
  const [[run]]=await pool.execute('SELECT id FROM hydra_recruitment_runs WHERE account_id=? AND expedition_day=UTC_DATE()',[a.id]);
  const [sites]=await pool.execute("SELECT * FROM world_settlements WHERE controlling_faction_id='eclipse-order' AND strategic_state NOT IN ('destroyed','abandoned') ORDER BY name");
  const settlements=[];for(const s of sites){const capacity=housingCapacity(s,await getSettlementUpgradeRecords(pool,s.id));const assigned=residents.filter(r=>Number(r.settlement_id)===Number(s.id)).length;const [[food]]=await pool.execute("SELECT COALESCE(SUM(quantity),0) AS quantity FROM world_civic_stock WHERE settlement_id=? AND resource_kind='food'",[s.id]);settlements.push({id:s.id,name:s.name,capacity,population:Number(s.population),assigned,vacancies:availableHomes(capacity,s.population,assigned),food:Number(food.quantity)})}
  const [facilities]=await pool.execute("SELECT f.id,f.name,f.settlement_id,t.category FROM world_industry_facilities f JOIN world_industry_templates t ON t.id=f.template_id JOIN world_settlements s ON s.id=f.settlement_id WHERE f.owner_faction_id='eclipse-order' AND s.controlling_faction_id='eclipse-order' AND f.status='operational' ORDER BY f.name");
  return ok({manage,residents,settlements,facilities,recruitment_available:!run});
 }
 if(req.method!=='POST'||!manage)return fail(403,'command_required');
 let raw='',size=0;for await(const p of req){size+=p.length;if(size>12000)return fail(413,'request_too_large');raw+=p}
 let b;try{b=JSON.parse(raw)}catch{return fail(400,'invalid_request')}
 if(b?.action==='feed'){
 const id=Number(b.settlement_id);if(!Number.isSafeInteger(id)||id<1)return fail(400,'invalid_settlement');
 const c=await pool.getConnection();try{await c.beginTransaction();
 const [[site]]=await c.execute("SELECT * FROM world_settlements WHERE id=? AND controlling_faction_id='eclipse-order' AND strategic_state NOT IN ('destroyed','abandoned') FOR UPDATE",[id]);if(!site){await c.rollback();return fail(409,'settlement_unavailable')}
 const [homes]=await c.execute("SELECT resident_id FROM hydra_resident_homes WHERE settlement_id=? AND (fed_day IS NULL OR fed_day<>UTC_DATE()) ORDER BY resident_id FOR UPDATE",[id]);
 const [stock]=await c.execute("SELECT item_code,food_group,quantity FROM world_civic_stock WHERE settlement_id=? AND resource_kind='food' AND quantity>0 ORDER BY item_code FOR UPDATE",[id]);
 const [[profile]]=await c.execute('SELECT food_daily_per_resident FROM world_civic_profiles WHERE settlement_id=?',[id]);const daily=Number(profile?.food_daily_per_resident||1);
 const capacity=availableHomes(housingCapacity(site,await getSettlementUpgradeRecords(c,id,true)),site.population,0);
 const [[already]]=await c.execute("SELECT COUNT(*) AS n FROM hydra_resident_homes WHERE settlement_id=? AND fed_day=UTC_DATE()",[id]);
 const count=Math.min(homes.length,Math.max(0,capacity-Number(already.n)),Math.floor((stock.reduce((n,s)=>n+Number(s.quantity),0)+1e-8)/daily));
 let need=count*daily;for(const s of stock){const used=Math.min(need,Number(s.quantity));if(used<=0)continue;await c.execute("UPDATE world_civic_stock SET quantity=quantity-? WHERE settlement_id=? AND item_code=?",[used,id,s.item_code]);await c.execute("INSERT INTO world_civic_movements(settlement_id,item_code,resource_kind,food_group,quantity_delta,reason,actor_id) VALUES(?,?,'food',?,?,?,?)",[id,s.item_code,s.food_group,-used,'Household resident upkeep',a.id]);need-=used}
 for(const h of homes.slice(0,count))await c.execute('UPDATE hydra_resident_homes SET fed_day=UTC_DATE() WHERE resident_id=?',[h.resident_id]);
 await c.commit();return ok({fed:count});
 }catch(e){await c.rollback();throw e}finally{c.release()}
 }
 if(!b||typeof b.id!=='string'||!/^[a-f0-9-]{36}$/i.test(b.id)||!assignments.includes(b.assignment))return fail(400,'invalid_assignment');
 const c=await pool.getConnection();try{await c.beginTransaction();
 const [[r]]=await c.execute('SELECT * FROM hydra_household_residents WHERE id=? FOR UPDATE',[b.id]);if(!r){await c.rollback();return fail(404,'resident_not_found')}
 const [[employment]]=await c.execute('SELECT front_id FROM hydra_enterprise_workers WHERE resident_id=? FOR UPDATE',[r.id]);if(employment){await c.rollback();return fail(409,'release_enterprise_employment_first')}
 const [[old]]=await c.execute('SELECT * FROM hydra_resident_homes WHERE resident_id=? FOR UPDATE',[r.id]);
 const home=b.settlement_id==null?null:Number(b.settlement_id),facility=b.facility_id==null?null:Number(b.facility_id);
 if(home!==null){
 const [[s]]=await c.execute("SELECT * FROM world_settlements WHERE id=? AND controlling_faction_id='eclipse-order' AND strategic_state NOT IN ('destroyed','abandoned') FOR UPDATE",[home]);
 if(!s){await c.rollback();return fail(409,'settlement_unavailable')}
 const [[count]]=await c.execute('SELECT COUNT(*) AS n FROM hydra_resident_homes WHERE settlement_id=? AND resident_id<>?',[home,r.id]);
 if(availableHomes(housingCapacity(s,await getSettlementUpgradeRecords(c,home,true)),s.population,count.n)<1){await c.rollback();return fail(409,'housing_full')}
 if(['industry','agriculture'].includes(b.assignment)){
 const [[f]]=await c.execute("SELECT f.id,t.category FROM world_industry_facilities f JOIN world_industry_templates t ON t.id=f.template_id WHERE f.id=? AND f.settlement_id=? AND f.owner_faction_id='eclipse-order' AND f.status='operational'",[facility,home]);
 if(!f||!facilityMatches(b.assignment,f.category)){await c.rollback();return fail(409,'workplace_unavailable')}
 }
 await c.execute('INSERT INTO hydra_resident_homes(resident_id,settlement_id,facility_id,fed_day) VALUES(?,?,?,NULL) ON DUPLICATE KEY UPDATE fed_day=IF(settlement_id=VALUES(settlement_id),fed_day,NULL),settlement_id=VALUES(settlement_id),facility_id=VALUES(facility_id)',[r.id,home,['industry','agriculture'].includes(b.assignment)?facility:null]);
 }else{if(b.assignment!=='unassigned'){await c.rollback();return fail(409,'housing_required')}await c.execute('DELETE FROM hydra_resident_homes WHERE resident_id=?',[r.id])}
 if(b.assignment==='blood')await c.execute('INSERT INTO hydra_blood_npc_donors(id,name,updated_at,created_by) VALUES(?,?,UTC_TIMESTAMP(3),?) ON DUPLICATE KEY UPDATE active=1',[r.id,r.name,a.id]);
 else await c.execute('UPDATE hydra_blood_npc_donors SET active=0 WHERE id=?',[r.id]);
 await c.execute('UPDATE hydra_household_residents SET assignment=? WHERE id=?',[b.assignment,r.id]);
 await c.commit();return ok({saved:true});
 }catch(e){await c.rollback();throw e}finally{c.release()}
}
