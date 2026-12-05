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
 const master=rank?.rank_code==='master_of_chains'||a.account_role==='domina';
 if(req.method==='GET'&&path==='/rna'){
  const [projects]=await pool.execute("SELECT p.*,a.display_name AS owner_name FROM hydra_rna_projects p JOIN accounts a ON a.id=p.owner_id WHERE p.owner_id=? OR p.visibility='household' OR (p.visibility='rna' AND ?=1) OR (?=1 AND EXISTS(SELECT 1 FROM hydra_rna_team t WHERE t.project_id=p.id AND t.account_id=?)) OR (?=1 AND EXISTS(SELECT 1 FROM hydra_rna_reviews v WHERE v.project_id=p.id AND v.state='pending')) ORDER BY p.id DESC",[a.id,rna?1:0,rna?1:0,a.id,master?1:0]);
  const ids=projects.map(p=>p.id),marks=ids.map(()=>'?').join(',');
  const [notes]=await pool.execute("SELECT n.*,a.display_name AS author_name FROM hydra_rna_notes n JOIN accounts a ON a.id=n.author_id WHERE (n.project_id IS NULL AND n.author_id=?)"+(ids.length?" OR n.project_id IN ("+marks+")":"")+" ORDER BY n.id DESC",[a.id,...ids]);
  const [findings]=ids.length?await pool.execute('SELECT * FROM hydra_rna_findings WHERE project_id IN ('+marks+') ORDER BY id DESC',ids):[[]];
  const [petitions]=await pool.execute("SELECT p.*,h.title,h.detail,h.state,h.decision_note,g.amount AS granted_gil FROM hydra_rna_petitions p JOIN hydra_household_records h ON h.id=p.record_id LEFT JOIN hydra_rna_grants g ON g.record_id=p.record_id WHERE h.author_id=? ORDER BY p.record_id DESC",[a.id]);
  const [team]=ids.length?await pool.execute('SELECT t.*,a.display_name FROM hydra_rna_team t JOIN accounts a ON a.id=t.account_id WHERE project_id IN ('+marks+')',ids):[[]];
  const [reviews]=ids.length?await pool.execute('SELECT * FROM hydra_rna_reviews WHERE project_id IN ('+marks+')',ids):[[]];
  const [candidates]=rna?await pool.execute("SELECT DISTINCT a.id,a.display_name FROM accounts a JOIN account_order_ranks r ON r.account_id=a.id WHERE r.track='household' AND a.is_active=1 AND a.approval_status='approved' ORDER BY a.display_name"):[[]];
  const noteIds=notes.map(n=>n.id);
  const [revisions]=noteIds.length?await pool.execute('SELECT r.*,a.display_name AS editor_name FROM hydra_rna_note_revisions r JOIN accounts a ON a.id=r.editor_id WHERE note_id IN ('+noteIds.map(()=>'?').join(',')+') ORDER BY r.id DESC',noteIds):[[]];
  const [[refinement]]=await pool.execute("SELECT unlocked_at FROM hydra_vita_research_tracks WHERE code='fractionation'");
  return ok({refinement_unlocked:Boolean(refinement?.unlocked_at),rna,master,user_id:a.id,team,candidates,reviews,revisions,projects:projects.map(p=>({...p,plan:parse(p.plan),own:p.owner_id===a.id,collaborator:rna&&team.some(t=>String(t.project_id)===String(p.id)&&t.account_id===a.id),elapsed:elapsed(p)})),notes,findings,petitions});
 }
 if(req.method!=='POST'||path!=='/rna')return fail(404,'not_found');
 const b=await read(req);if(!b)return fail(400,'invalid_request');
 if(b.action==='create'){
  const plan=normalizePlan(b.plan);
  if(!rna)return fail(403,'research_branch_required');
  if(!valid(b.title,160)||!valid(b.description,12000)||!plan||!['private','rna','household'].includes(b.visibility))return fail(400,'invalid_project');
  const [r]=await pool.execute('INSERT INTO hydra_rna_projects(owner_id,title,description,visibility,plan,research_type) VALUES(?,?,?,?,?,?)',[a.id,b.title.trim(),b.description.trim(),b.visibility,JSON.stringify(plan),valid(b.research_type,80)?b.research_type.trim():'General']);return ok({id:r.insertId});
 }
 if(b.action==='note'&&!b.project_id){
  if(!rna)return fail(403,'research_branch_required');
  if(!valid(b.title,160)||!valid(b.detail,12000))return fail(400,'invalid_note');
  await pool.execute('INSERT INTO hydra_rna_notes(author_id,title,detail) VALUES(?,?,?)',[a.id,b.title.trim(),b.detail.trim()]);return ok({saved:true});
 }
 if(b.action==='edit_note'){
  if(!rna||!valid(b.title,160)||!valid(b.detail,12000)||!Number.isSafeInteger(Number(b.note_id)))return fail(400,'invalid_note');
  return tx(pool,async c=>{
   const [[n]]=await c.execute('SELECT * FROM hydra_rna_notes WHERE id=? FOR UPDATE',[b.note_id]);
   if(!n||n.author_id!==a.id)return fail(404,'not_found');
   await c.execute('INSERT INTO hydra_rna_note_revisions(note_id,title,detail,editor_id) VALUES(?,?,?,?)',[n.id,n.title,n.detail,a.id]);
   await c.execute('UPDATE hydra_rna_notes SET title=?,detail=? WHERE id=?',[b.title.trim(),b.detail.trim(),n.id]);return ok({saved:true});
  });
 }
 if(!Number.isSafeInteger(Number(b.project_id))||Number(b.project_id)<1)return fail(400,'invalid_project');
 return tx(pool,async c=>{
  const [[p]]=await c.execute('SELECT * FROM hydra_rna_projects WHERE id=? FOR UPDATE',[b.project_id]);
  if(!p)return fail(404,'not_found');
  const [[review]]=await c.execute('SELECT * FROM hydra_rna_reviews WHERE project_id=? FOR UPDATE',[p.id]);
  const [[member]]=await c.execute('SELECT account_id FROM hydra_rna_team WHERE project_id=? AND account_id=?',[p.id,a.id]);
  const owner=p.owner_id===a.id,collaborator=!!member&&rna;
  if(b.action==='review'){
   if(!master||owner||review?.state!=='pending'||!['approved','returned'].includes(b.decision)||!valid(b.detail,4000))return fail(403,'review_not_allowed');
   await c.execute('UPDATE hydra_rna_reviews SET state=?,reviewer_id=?,detail=?,decided_at=UTC_TIMESTAMP() WHERE project_id=?',[b.decision,a.id,b.detail.trim(),p.id]);
   if(b.decision==='approved')await c.execute("UPDATE hydra_rna_projects SET state='completed' WHERE id=?",[p.id]);
   if(b.decision==='approved')await c.execute('UPDATE hydra_vita_project SET unlocked_at=COALESCE(unlocked_at,UTC_TIMESTAMP()) WHERE rna_project_id=?',[p.id]);
   if(b.decision==='approved')await c.execute('UPDATE hydra_vita_research_tracks SET unlocked_at=COALESCE(unlocked_at,UTC_TIMESTAMP()) WHERE rna_project_id=?',[p.id]);
   return ok({saved:true});
  }
  if(!canReadProject(p,a,rna)&&!collaborator)return fail(404,'not_found');
  if(!rna||(!owner&&!(collaborator&&['note','objective'].includes(b.action))))return fail(403,'project_owner_required');
  if(b.action==='team_add'||b.action==='team_remove'){
   if(!owner||typeof b.account_id!=='string'||b.account_id===a.id)return fail(400,'invalid_team_member');
   if(b.action==='team_add'){
    const [[eligible]]=await c.execute("SELECT a.id FROM accounts a JOIN account_order_ranks r ON r.account_id=a.id WHERE a.id=? AND a.is_active=1 AND a.approval_status='approved' AND r.track='household'",[b.account_id]);
    if(!eligible)return fail(400,'invalid_team_member');
    await c.execute('INSERT IGNORE INTO hydra_rna_team(project_id,account_id) VALUES(?,?)',[p.id,b.account_id]);
   }else await c.execute('DELETE FROM hydra_rna_team WHERE project_id=? AND account_id=?',[p.id,b.account_id]);
   return ok({saved:true});
  }
  if(b.action==='submit_review'){
   if(!owner||review?.state!=='returned')return fail(409,'review_not_returned');
   await c.execute("UPDATE hydra_rna_reviews SET state='pending',reviewer_id=NULL,detail=NULL,decided_at=NULL WHERE project_id=?",[p.id]);return ok({saved:true});
  }
  if(review?.state==='pending'&&b.action!=='note')return fail(409,'awaiting_research_review');
  if(review?.state==='returned'&&b.action!=='note')return fail(409,'resubmit_research_for_review');
  const plan=parse(p.plan),phase=plan[Number(p.phase_index)],seconds=elapsed(p);
  if(b.action==='note'){
   if(!valid(b.title,160)||!valid(b.detail,12000))return fail(400,'invalid_note');
   await c.execute('INSERT INTO hydra_rna_notes(project_id,author_id,title,detail) VALUES(?,?,?,?)',[p.id,a.id,b.title.trim(),b.detail.trim()]);
  }else if(b.action==='petition'){
   if(['completed','failed','archived'].includes(p.state)||!valid(b.detail,4000)||!Number.isInteger(b.gil)||b.gil<0||b.gil>100000000)return fail(400,'invalid_petition');
   const [r]=await c.execute("INSERT INTO hydra_household_records(kind,title,detail,category,state,author_id) VALUES('petition',?,?,'research','submitted',?)",['RNA #'+p.id+' · Resource request', 'Requested gil: '+b.gil+'\n'+b.detail.trim(),a.id]);
   await c.execute('INSERT INTO hydra_rna_petitions(record_id,project_id,requested_gil) VALUES(?,?,?)',[r.insertId,p.id,b.gil]);
  }else if(b.action==='start'&&p.state==='draft'||b.action==='resume'&&p.state==='paused'){
   const [[industrial]]=await c.execute('SELECT code FROM hydra_vita_research_tracks WHERE code=? AND rna_project_id=?',['controlled-production',p.id]);
   if(industrial){const [[prerequisite]]=await c.execute('SELECT unlocked_at FROM hydra_vita_research_tracks WHERE code=?',['applied-alchemy']);if(!prerequisite?.unlocked_at)return fail(403,'vita_applied_alchemy_required')}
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
   const [[vita]]=await c.execute('SELECT rna_project_id FROM hydra_vita_project WHERE rna_project_id=?',[p.id]);
   if(vita){const [[pending]]=await c.execute('SELECT COUNT(*) AS missing FROM hydra_vita_research_inputs WHERE phase_index=? AND contributed_quantity<required_quantity',[p.phase_index]);if(Number(pending.missing))return fail(409,'vita_reagents_required');}
   const [[track]]=await c.execute('SELECT code FROM hydra_vita_research_tracks WHERE rna_project_id=?',[p.id]);
   if(track){const [[pending]]=await c.execute('SELECT COUNT(*) AS missing FROM hydra_vita_track_inputs WHERE track_code=? AND phase_index=? AND contributed_quantity<required_quantity',[track.code,p.phase_index]);if(Number(pending.missing))return fail(409,'vita_reagents_required');}

   const done=Number(p.phase_index)+1===plan.length;
   await c.execute("UPDATE hydra_rna_projects SET state=?,phase_index=?,elapsed_seconds=0,active_since="+(done?'NULL':'UTC_TIMESTAMP()')+" WHERE id=?",[done?'paused':'active',done?p.phase_index:Number(p.phase_index)+1,p.id]);
   if(done)await c.execute("INSERT INTO hydra_rna_reviews(project_id,state) VALUES(?,'pending')",[p.id]);
  }else if(b.action==='archive'&&['completed','failed','draft','paused'].includes(p.state)){
   await c.execute("UPDATE hydra_rna_projects SET state='archived',active_since=NULL WHERE id=?",[p.id]);
  }else if(b.action==='fail'&&['active','paused'].includes(p.state)){
   await c.execute("UPDATE hydra_rna_projects SET state='failed',elapsed_seconds=?,active_since=NULL WHERE id=?",[seconds,p.id]);
  }else return fail(409,'invalid_project_transition');
  return ok({saved:true});
 });
}
