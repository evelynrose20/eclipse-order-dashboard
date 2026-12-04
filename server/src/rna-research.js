import {resolveSession} from './auth.js';
import {randomInt} from 'node:crypto';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const valid=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=n;
const parse=v=>typeof v==='string'?JSON.parse(v):v;
export function normalizePlan(p){
 if(!Array.isArray(p)||p.length<1||p.length>30)return null;
 if(p.some(x=>!x||!valid(x.title,160)||!Number.isInteger(x.days)||x.days<0||x.days>365||!Array.isArray(x.objectives)||x.objectives.length>40||x.objectives.some(o=>!valid(o,250))))return null;
 return p.map(x=>({title:x.title.trim(),days:x.days,objectives:x.objectives.map(o=>o.trim()),rolls:x.rolls===true}));
}
export function canReadProject(p,a,rna){return p.owner_id===a.id||p.visibility==='household'||(p.visibility==='rna'&&rna)}
export function elapsed(p,now=Date.now()){return Number(p.elapsed_seconds)+(p.state==='active'&&p.active_since?Math.max(0,Math.floor((now-new Date(p.active_since).getTime())/1000)):0)}
export function phaseReady(phase,seconds,findings){return seconds>=phase.days*86400&&phase.objectives.every((_,i)=>findings.some(f=>Number(f.objective_index)===i&&Number(f.success)===1))}
async function read(req){let s='';for await(const x of req){s+=x;if(s.length>100000)return null}try{return JSON.parse(s)}catch{return null}}
async function tx(pool,fn){const c=await pool.getConnection();try{await c.beginTransaction();const r=await fn(c);if(r.status===200)await c.commit();else await c.rollback();return r}catch(e){await c.rollback();throw e}finally{c.release()}}
export async function rnaRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');
 const [[rank]]=await pool.execute("SELECT rank_code FROM account_order_ranks WHERE account_id=? AND track='household'",[a.id]);
 const rna=!!rank||a.account_role==='domina';
 if(req.method==='GET'&&path==='/rna'){
  const [projects]=await pool.execute("SELECT p.*,a.display_name AS owner_name FROM hydra_rna_projects p JOIN accounts a ON a.id=p.owner_id WHERE p.owner_id=? OR p.visibility='household' OR (p.visibility='rna' AND ?=1) ORDER BY p.id DESC",[a.id,rna?1:0]);
  const ids=projects.map(p=>p.id),marks=ids.map(()=>'?').join(',');
  const [notes]=await pool.execute("SELECT n.*,a.display_name AS author_name FROM hydra_rna_notes n JOIN accounts a ON a.id=n.author_id WHERE (n.project_id IS NULL AND n.author_id=?)"+(ids.length?" OR n.project_id IN ("+marks+")":"")+" ORDER BY n.id DESC",[a.id,...ids]);
  const [findings]=ids.length?await pool.execute('SELECT * FROM hydra_rna_findings WHERE project_id IN ('+marks+') ORDER BY id DESC',ids):[[]];
  const [petitions]=await pool.execute("SELECT p.*,h.title,h.detail,h.state,h.decision_note FROM hydra_rna_petitions p JOIN hydra_household_records h ON h.id=p.record_id WHERE h.author_id=? ORDER BY p.record_id DESC",[a.id]);
  return ok({rna,projects:projects.map(p=>({...p,plan:parse(p.plan),own:p.owner_id===a.id,elapsed:elapsed(p)})),notes,findings,petitions});
 }
 if(req.method!=='POST'||path!=='/rna')return fail(404,'not_found');
 const b=await read(req);if(!b)return fail(400,'invalid_request');
 if(b.action==='create'){
  const plan=normalizePlan(b.plan);
  if(!rna)return fail(403,'research_branch_required');
  if(!valid(b.title,160)||!valid(b.description,12000)||!plan||!['private','rna','household'].includes(b.visibility))return fail(400,'invalid_project');
  const [r]=await pool.execute('INSERT INTO hydra_rna_projects(owner_id,title,description,visibility,plan) VALUES(?,?,?,?,?)',[a.id,b.title.trim(),b.description.trim(),b.visibility,JSON.stringify(plan)]);return ok({id:r.insertId});
 }
 if(b.action==='note'&&!b.project_id){
  if(!rna)return fail(403,'research_branch_required');
  if(!valid(b.title,160)||!valid(b.detail,12000))return fail(400,'invalid_note');
  await pool.execute('INSERT INTO hydra_rna_notes(author_id,title,detail) VALUES(?,?,?)',[a.id,b.title.trim(),b.detail.trim()]);return ok({saved:true});
 }
 if(!Number.isSafeInteger(Number(b.project_id))||Number(b.project_id)<1)return fail(400,'invalid_project');
 return tx(pool,async c=>{
  const [[p]]=await c.execute('SELECT * FROM hydra_rna_projects WHERE id=? FOR UPDATE',[b.project_id]);
  if(!p||!canReadProject(p,a,rna))return fail(404,'not_found');
  if(p.owner_id!==a.id||!rna)return fail(403,'project_owner_required');
  const plan=parse(p.plan),phase=plan[Number(p.phase_index)],seconds=elapsed(p);
  if(b.action==='note'){
   if(!valid(b.title,160)||!valid(b.detail,12000))return fail(400,'invalid_note');
   await c.execute('INSERT INTO hydra_rna_notes(project_id,author_id,title,detail) VALUES(?,?,?,?)',[p.id,a.id,b.title.trim(),b.detail.trim()]);
  }else if(b.action==='petition'){
   if(['completed','failed','archived'].includes(p.state)||!valid(b.detail,4000)||!Number.isInteger(b.gil)||b.gil<0||b.gil>100000000)return fail(400,'invalid_petition');
   const [r]=await c.execute("INSERT INTO hydra_household_records(kind,title,detail,category,state,author_id) VALUES('petition',?,?,'research','submitted',?)",['RNA #'+p.id+' · Resource request', 'Requested gil: '+b.gil+'\n'+b.detail.trim(),a.id]);
   await c.execute('INSERT INTO hydra_rna_petitions(record_id,project_id,requested_gil) VALUES(?,?,?)',[r.insertId,p.id,b.gil]);
  }else if(b.action==='start'&&p.state==='draft'||b.action==='resume'&&p.state==='paused'){
   await c.execute("UPDATE hydra_rna_projects SET state='active',active_since=UTC_TIMESTAMP() WHERE id=?",[p.id]);
  }else if(b.action==='pause'&&p.state==='active'){
   await c.execute("UPDATE hydra_rna_projects SET state='paused',elapsed_seconds=?,active_since=NULL WHERE id=?",[seconds,p.id]);
  }else if(b.action==='objective'&&p.state==='active'){
   const i=b.index;if(!Number.isInteger(i)||i<0||i>=phase.objectives.length)return fail(400,'invalid_objective');
   const [prior]=await c.execute('SELECT success,created_at FROM hydra_rna_findings WHERE project_id=? AND phase_index=? AND objective_index=? ORDER BY id DESC LIMIT 1',[p.id,p.phase_index,i]);
   if(prior[0]?.success)return fail(409,'objective_already_complete');
   if(prior.length&&Date.now()-new Date(prior[0].created_at).getTime()<86400000)return fail(409,'retry_available_tomorrow');
   const roll=phase.rolls?randomInt(1,21):null,success=roll===null||roll>=8;
   await c.execute('INSERT INTO hydra_rna_findings(project_id,phase_index,objective_index,actor_id,roll,success) VALUES(?,?,?,?,?,?)',[p.id,p.phase_index,i,a.id,roll,success?1:0]);return ok({roll,success});
  }else if(b.action==='advance'&&p.state==='active'){
   const [f]=await c.execute('SELECT objective_index,success FROM hydra_rna_findings WHERE project_id=? AND phase_index=?',[p.id,p.phase_index]);
   if(!phaseReady(phase,seconds,f))return fail(409,'phase_requirements_incomplete');
   const done=Number(p.phase_index)+1===plan.length;
   await c.execute("UPDATE hydra_rna_projects SET state=?,phase_index=?,elapsed_seconds=0,active_since="+(done?'NULL':'UTC_TIMESTAMP()')+" WHERE id=?",[done?'completed':'active',done?p.phase_index:Number(p.phase_index)+1,p.id]);
  }else if(b.action==='archive'&&['completed','failed','draft','paused'].includes(p.state)){
   await c.execute("UPDATE hydra_rna_projects SET state='archived',active_since=NULL WHERE id=?",[p.id]);
  }else if(b.action==='fail'&&['active','paused'].includes(p.state)){
   await c.execute("UPDATE hydra_rna_projects SET state='failed',elapsed_seconds=?,active_since=NULL WHERE id=?",[seconds,p.id]);
  }else return fail(409,'invalid_project_transition');
  return ok({saved:true});
 });
}
