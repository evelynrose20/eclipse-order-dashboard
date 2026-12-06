import {resolveSession} from './auth.js';
export const availableHomes=(capacity,population,assigned)=>Math.max(0,Math.floor(capacity)-Number(population)-Number(assigned));
export const facilityMatches=(duty,category)=>duty==='agriculture'?category==='agriculture':duty==='industry'&&['mine','extraction','refinery','manufacturing','utilities','other'].includes(category);
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
export const assignments=['unassigned','blood','industry','agriculture'];
export async function residentsRoute(pool,req){
 if(!pool)return fail(503,'database_unavailable');const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');
 const manage=['domina','high_command'].includes(a.account_role);
 if(req.method==='GET'){
  const [residents]=await pool.execute('SELECT r.id,r.name,r.occupation,r.assignment,r.is_thrall,r.daily_wage,z.name AS origin,COALESCE(h.housed,0) AS housed,COALESCE(h.fed_day=UTC_DATE(),0) AS fed,COALESCE(h.pupil,0) AS pupil FROM hydra_household_residents r LEFT JOIN fc_expedition_zones z ON z.id=r.origin_zone LEFT JOIN hydra_manor_residents h ON h.resident_id=r.id ORDER BY r.name');
  const [[manor]]=await pool.query('SELECT * FROM hydra_manor WHERE id=1');
  return ok({manage,residents,manor});
 }
 if(req.method!=='POST'||!manage)return fail(403,'command_required');
 let raw='';for await(const p of req){raw+=p;if(raw.length>12000)return fail(413,'request_too_large')}
 let b;try{b=JSON.parse(raw)}catch{return fail(400,'invalid_request')}
 if(!b||typeof b.id!=='string'||!/^[a-f0-9-]{36}$/i.test(b.id)||!['unassigned','blood','agriculture'].includes(b.assignment)||typeof b.housed!=='boolean'||typeof b.pupil!=='boolean'||(!b.housed&&(b.assignment!=='unassigned'||b.pupil))||(b.pupil&&b.assignment!=='unassigned'))return fail(400,'invalid_assignment');
 if(b.is_thrall!==undefined&&(typeof b.is_thrall!=='boolean'||!(b.daily_wage===null||Number.isSafeInteger(b.daily_wage)&&b.daily_wage>=0&&b.daily_wage<=10000)))return fail(400,'invalid_npc_wage');
 const c=await pool.getConnection();try{await c.beginTransaction();const run=async()=>{
 const [[manor]]=await c.query('SELECT * FROM hydra_manor WHERE id=1 FOR UPDATE');
 const [[r]]=await c.execute('SELECT * FROM hydra_household_residents WHERE id=? FOR UPDATE',[b.id]);if(!r)return fail(404,'resident_not_found');
 const [[employment]]=await c.execute('SELECT front_id FROM hydra_enterprise_workers WHERE resident_id=? FOR UPDATE',[r.id]);if(employment)return fail(409,'release_enterprise_employment_first');
 const [[count]]=await c.execute('SELECT COUNT(*) AS n FROM hydra_manor_residents WHERE housed=1 AND resident_id<>?',[r.id]);
 if(b.housed&&Number(count.n)>=Number(manor.housing_capacity))return fail(409,'housing_full');
 const [[pupils]]=await c.execute('SELECT COUNT(*) AS n FROM hydra_manor_residents WHERE pupil=1 AND resident_id<>?',[r.id]);
 if(b.pupil&&Number(pupils.n)>=Number(manor.school_level)*10)return fail(409,'school_full');
 await c.execute('INSERT INTO hydra_manor_residents(resident_id,housed,pupil) VALUES(?,?,?) ON DUPLICATE KEY UPDATE fed_day=IF(housed=VALUES(housed),fed_day,NULL),housed=VALUES(housed),pupil=VALUES(pupil)',[r.id,b.housed?1:0,b.pupil?1:0]);
 if(b.assignment==='blood')await c.execute('INSERT INTO hydra_blood_npc_donors(id,name,updated_at,created_by) VALUES(?,?,UTC_TIMESTAMP(3),?) ON DUPLICATE KEY UPDATE active=1',[r.id,r.name,a.id]);
 else await c.execute('UPDATE hydra_blood_npc_donors SET active=0 WHERE id=?',[r.id]);
 await c.execute('UPDATE hydra_household_residents SET assignment=? WHERE id=?',[b.assignment,r.id]);if(b.is_thrall!==undefined)await c.execute('UPDATE hydra_household_residents SET is_thrall=?,daily_wage=? WHERE id=?',[b.is_thrall?1:0,b.daily_wage,r.id]);return ok({saved:true});
 };const out=await run();if(out.status===200)await c.commit();else await c.rollback();return out;
 }catch(e){await c.rollback();throw e}finally{c.release()}
}
