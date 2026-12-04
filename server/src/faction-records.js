// Additional faction dossiers. All writes require command permission.
const ok=(body,status=200)=>({status,body});
const fail=(status,error)=>ok({error},status);
const types={agreement:['trade','non-aggression','mutual-assistance','intelligence-sharing','alliance','embargo','ceasefire'],representative:['leader','envoy','merchant','contact','other'],intelligence:['observation','secret','risk','other'],development:['supplies','agreement','dispute','leadership','other'],profile:['location','heraldry']};
const date=v=>v==null||v===''||typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function willingness(score){return score<=-75?'Open opposition':score<=-40?'Likely refusal':score<=-10?'Difficult negotiations':score<10?'Ordinary negotiations':score<40?'Open to negotiation':score<75?'Preferential terms':'Exceptional cooperation'}
export function validateFactionRecord(b){return !!b&&Object.hasOwn(types,b.kind)&&types[b.kind].includes(b.category)&&typeof b.title==='string'&&b.title.trim().length>0&&b.title.length<=140&&typeof b.details==='string'&&b.details.trim().length>0&&b.details.length<=5000&&date(b.starts_on)&&date(b.ends_on)&&(!b.starts_on||!b.ends_on||b.starts_on<=b.ends_on)&&(b.kind!=='profile'||b.category!=='heraldry'||/^https:\/\/[^\s]+$/i.test(b.details))}
export async function factionRecordsRoute(pool,req,path,user,command,read){
 const m=/^\/factions\/([a-z0-9-]{1,45})\/(records|restore|generate)(?:\/(\d+))?$/.exec(path);
 if(!m)return null;
 const [,id,action,recordId]=m;
 if(id==='eclipse-order')return fail(403,'order_faction_protected');
 if(req.method!=='GET'&&!command||action!=='records'&&!command)return fail(403,'forbidden');
 const [rows]=await pool.execute('SELECT id,name,leader,relationship,public_visible,archived_at,trade_enabled,control_type FROM order_factions WHERE id=?',[id]);
 const faction=rows[0];
 if(!faction||faction.control_type==='household'||(!command&&(!faction.public_visible||faction.archived_at)))return fail(404,'faction_not_found');
 if(action==='restore'&&req.method==='POST'&&!recordId){
  const [updated]=await pool.execute('UPDATE order_factions SET archived_at=NULL,public_visible=0,trade_enabled=0 WHERE id=? AND archived_at IS NOT NULL',[id]);
  return updated.affectedRows?ok({status:'restored'}):fail(409,'faction_not_archived');
 }
 if(action==='records'&&req.method==='GET'&&!recordId){
  const [records]=await pool.execute("SELECT *,CASE WHEN status='active' AND ends_on<UTC_DATE() THEN 'expired' WHEN status='active' AND starts_on>UTC_DATE() THEN 'scheduled' ELSE status END AS effective_status FROM hydra_faction_records WHERE faction_id=? "+(command?'':"AND kind<>'intelligence' AND (kind<>'development' OR status='approved') AND status<>'archived' ")+'ORDER BY updated_at DESC,id DESC',[id]);
  return ok({records});
 }
 if(faction.archived_at)return fail(409,'faction_archived');
 if(action==='generate'&&req.method==='POST'&&!recordId){
  if(faction.control_type!=='npc')return fail(403,'npc_control_required');
  const [pending]=await pool.execute("SELECT id FROM hydra_faction_records WHERE faction_id=? AND kind='development' AND status='pending' LIMIT 1",[id]);
  if(pending.length)return fail(409,'review_pending_development');
  const [[rep]]=await pool.execute('SELECT faction_view FROM order_faction_reputation WHERE faction_id=?',[id]);
  const score=Number(rep?.faction_view||0);
  const category=score<=-40?'dispute':score>=40?'agreement':Math.random()<.25?'leadership':'supplies';
  const title=category==='dispute'?'Diplomatic grievance':category==='agreement'?'Proposal for closer cooperation':category==='leadership'?'Leadership transition':'Request for supplies';
  const details=faction.name+' may '+(category==='dispute'?'raise a grievance with Hydra.':category==='agreement'?'seek a new diplomatic agreement.':category==='leadership'?'announce a change in leadership.':'request a supply negotiation.');
  const [created]=await pool.execute("INSERT INTO hydra_faction_records(faction_id,kind,title,details,category,status) VALUES(?,'development',?,?,?,'pending')",[id,title,details,category]);
  return ok({id:created.insertId},201);
 }
 if(action!=='records')return fail(404,'not_found');
 if(req.method==='POST'&&!recordId){
  const b=await read(req);if(!validateFactionRecord(b))return fail(400,'invalid_faction_record');
  const [created]=await pool.execute('INSERT INTO hydra_faction_records(faction_id,kind,title,details,category,status,starts_on,ends_on) VALUES(?,?,?,?,?,?,?,?)',[id,b.kind,b.title.trim(),b.details.trim(),b.category,b.kind==='development'?'pending':'active',b.starts_on||null,b.ends_on||null]);
  return ok({id:created.insertId},201);
 }
 if(req.method==='PUT'&&recordId){
  const b=await read(req);
  const conn=await pool.getConnection();
  try{
   await conn.beginTransaction();
   const [locked]=await conn.execute('SELECT * FROM hydra_faction_records WHERE faction_id=? AND id=? FOR UPDATE',[id,recordId]);
   const r=locked[0];if(!r){await conn.rollback();return fail(404,'record_not_found')}
   if(b?.status){
    const allowed=r.kind==='development'?r.status==='pending'&&['approved','rejected'].includes(b.status):['active','archived'].includes(b.status);
    if(!allowed){await conn.rollback();return fail(409,'invalid_record_transition')}
    await conn.execute('UPDATE hydra_faction_records SET status=? WHERE id=?',[b.status,recordId]);
    if(r.kind==='development'&&b.status==='approved')await conn.execute('INSERT INTO order_faction_events(faction_id,title,details,occurred_on,created_by) VALUES(?,?,?,UTC_DATE(),?)',[id,r.title,r.details,user.id]);
   }else{
    if(!validateFactionRecord(b)||b.kind!==r.kind||r.kind==='development'&&r.status!=='pending'){await conn.rollback();return fail(400,'invalid_faction_record')}
    await conn.execute('UPDATE hydra_faction_records SET title=?,details=?,category=?,starts_on=?,ends_on=? WHERE id=?',[b.title.trim(),b.details.trim(),b.category,b.starts_on||null,b.ends_on||null,recordId]);
   }
   await conn.commit();return ok({status:'saved'});
  }catch(e){await conn.rollback();throw e}finally{conn.release()}
 }
 return fail(404,'not_found');
}
