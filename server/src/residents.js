import {resolveSession} from './auth.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
export const assignments=['unassigned','blood','industry','agriculture'];
export async function residentsRoute(pool,req){
 if(!pool)return fail(503,'database_unavailable');const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');
 const manage=['domina','high_command'].includes(a.account_role);
 if(req.method==='GET'){
  const [residents]=await pool.execute('SELECT r.id,r.name,r.occupation,r.assignment,z.name AS origin FROM hydra_household_residents r LEFT JOIN fc_expedition_zones z ON z.id=r.origin_zone ORDER BY r.name');
  const [[run]]=await pool.execute('SELECT id FROM hydra_recruitment_runs WHERE account_id=? AND expedition_day=UTC_DATE()',[a.id]);
  return ok({manage,residents,recruitment_available:!run});
 }
 if(req.method!=='POST'||!manage)return fail(403,'command_required');
 let raw='',size=0;for await(const p of req){size+=p.length;if(size>12000)return fail(413,'request_too_large');raw+=p}
 let b;try{b=JSON.parse(raw)}catch{return fail(400,'invalid_request')}
 if(!b||typeof b.id!=='string'||!/^[a-f0-9-]{36}$/i.test(b.id)||!assignments.includes(b.assignment))return fail(400,'invalid_assignment');
 const c=await pool.getConnection();try{await c.beginTransaction();
 const [[r]]=await c.execute('SELECT * FROM hydra_household_residents WHERE id=? FOR UPDATE',[b.id]);if(!r){await c.rollback();return fail(404,'resident_not_found')}
 if(b.assignment==='blood')await c.execute('INSERT INTO hydra_blood_npc_donors(id,name,updated_at,created_by) VALUES(?,?,UTC_TIMESTAMP(3),?) ON DUPLICATE KEY UPDATE active=1',[r.id,r.name,a.id]);
 else await c.execute('UPDATE hydra_blood_npc_donors SET active=0 WHERE id=?',[r.id]);
 await c.execute('UPDATE hydra_household_residents SET assignment=? WHERE id=?',[b.assignment,r.id]);
 await c.commit();return ok({saved:true});
 }catch(e){await c.rollback();throw e}finally{c.release()}
}
