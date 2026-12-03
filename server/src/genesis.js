import {randomInt,randomUUID} from 'node:crypto';
import {resolveSession} from './auth.js';
import {GENESIS_CHAPTERS,GENESIS_ROLES,genesisOutcome} from '../../src/genesisCampaign.js';
import {weeklyObjectives,weekUnlocked,GENESIS_MILESTONES,milestoneCount} from '../../src/genesisWeeks.js';
import {researchDetails,researchAction,consumeResearch,caseCounts,finalVote} from './genesis-research.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const json=v=>typeof v==='string'?JSON.parse(v):v;
const uuid=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/i.test(v);
export const elapsed=(r,now=Date.now())=>Number(r.elapsed_seconds)+ (r.state==='active'&&r.active_since?Math.max(0,Math.floor((now-new Date(r.active_since).getTime())/1000)):0);
export function chapterReady(index,seconds,findings,descendants=0){return seconds>=GENESIS_CHAPTERS[index].days*86400&&[...GENESIS_CHAPTERS[index].tests.map((_,i)=>i),...weeklyObjectives(index).map(o=>o.id)].every(i=>findings.some(f=>Number(f.investigation)===i&&f.outcome!=='setback'))&&milestoneCount(index,findings,descendants)>=GENESIS_MILESTONES[index].count}
async function read(req){let s='';for await(const p of req){s+=p;if(s.length>12000)return null}try{return JSON.parse(s)}catch{return null}}
async function sovereign(db,id){const [[r]]=await db.execute("SELECT s.character_id FROM hydra_sovereign_seats s JOIN characters c ON c.id=s.character_id WHERE c.player_account_id=? AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.archived')),'false') NOT IN ('true','1') LIMIT 1",[id]);return !!r}
async function participants(db,ids,lock=false){const [r]=await db.execute("SELECT c.id,c.character_name AS name,c.player_account_id,c.sheet_json FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE c.id IN ("+ids.map(()=>'?').join(',')+") AND a.is_active=1 AND a.approval_status='approved' ORDER BY c.id"+(lock?' FOR UPDATE':''),ids);return r.filter(c=>!json(c.sheet_json).archived)}
export async function genesisRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');const a=await resolveSession(pool,req);if(!a)return fail(401,'not_authenticated');const command=await sovereign(pool,a.id),staff=command||['domina','high_command'].includes(a.account_role);
 if(req.method==='GET'&&path==='/genesis'){
 const [[r]]=await pool.execute('SELECT * FROM hydra_genesis_campaign WHERE id=1');
 const [findings]=await pool.execute('SELECT chapter,investigation,role,roll,outcome,recorded_at FROM hydra_genesis_findings ORDER BY id DESC');
 const [own]=await pool.execute("SELECT id,character_name AS name FROM characters WHERE player_account_id=? AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(sheet_json,'$.archived')),'false') NOT IN ('true','1')",[a.id]);
 const [choices]=await pool.execute("SELECT c.id,c.character_name AS name FROM characters c JOIN accounts a ON a.id=c.player_account_id WHERE a.is_active=1 AND a.approval_status='approved' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.sheet_json,'$.archived')),'false') NOT IN ('true','1') ORDER BY c.character_name");
 const [dependents]=await pool.execute('SELECT id,name,birth_date FROM order_dependents WHERE guardian_account_id=? ORDER BY name',[a.id]);
 const [rows]=await pool.execute('SELECT f.*,d.name AS child_name,d.birth_date,pa.character_name AS parent_a_name,pb.character_name AS parent_b_name,pc.character_name AS carrier_name,pa.player_account_id AS account_a,pb.player_account_id AS account_b,pc.player_account_id AS account_c FROM hydra_genesis_family f JOIN order_dependents d ON d.id=f.dependent_id JOIN characters pa ON pa.id=f.parent_a JOIN characters pb ON pb.id=f.parent_b JOIN characters pc ON pc.id=f.carrier WHERE f.owner_id=? OR pa.player_account_id=? OR pb.player_account_id=? OR pc.player_account_id=? ORDER BY f.created_at',[a.id,a.id,a.id,a.id]);
 const [[descendantCount]]=await pool.execute("SELECT COUNT(*) AS n FROM hydra_genesis_family f JOIN order_dependents d ON d.id=f.dependent_id WHERE f.state='confirmed' AND d.birth_date IS NOT NULL");
 const family=rows.map(r=>{const ids=[...new Set([r.account_a,r.account_b,r.account_c,r.owner_id])];return {id:r.id,dependent_id:r.dependent_id,child_name:r.child_name,birth_date:r.birth_date,parent_a:r.parent_a,parent_b:r.parent_b,carrier:r.carrier,parent_a_name:r.parent_a_name,parent_b_name:r.parent_b_name,carrier_name:r.carrier_name,state:r.state,approved:ids.filter(id=>json(r.approvals).includes(id)).length,required:ids.length,myApproval:json(r.approvals).includes(a.id)}});
 return ok({campaign:{state:r.state,chapter:Number(r.chapter),elapsed:elapsed(r),started_at:r.started_at,completed_at:r.completed_at},command,staff,findings,own,choices,dependents,family,descendantCount:Number(descendantCount.n),research:await researchDetails(pool,a,staff)});
 }
 if(req.method!=='POST'||path!=='/genesis')return fail(404,'not_found');const b=await read(req);if(!b||b.confirm!==true)return fail(400,'confirmation_required');
 const c=await pool.getConnection();try{await c.beginTransaction();const result=await (async()=>{
 const [[r]]=await c.execute('SELECT * FROM hydra_genesis_campaign WHERE id=1 FOR UPDATE');
 if(b.action==='family_request'){
 if(![b.parent_a,b.parent_b,b.carrier].every(uuid)||b.parent_a===b.parent_b||!Number.isSafeInteger(Number(b.dependent_id))||Number(b.dependent_id)<1)return fail(400,'invalid_family');
 const ids=[...new Set([b.parent_a,b.parent_b,b.carrier])],people=await participants(c,ids,true);
 if(people.length!==ids.length||!people.some(p=>p.player_account_id===a.id)||!people.some(p=>[b.parent_a,b.parent_b].includes(p.id)&&json(p.sheet_json).subclass_id==='vampire'))return fail(403,'eligible_family_required');
 const [[child]]=await c.execute('SELECT id FROM order_dependents WHERE id=? AND guardian_account_id=? FOR UPDATE',[b.dependent_id,a.id]);if(!child)return fail(403,'guardian_required');
 const [[prior]]=await c.execute('SELECT id,state FROM hydra_genesis_family WHERE dependent_id=? FOR UPDATE',[child.id]);if(prior&&prior.state!=='withdrawn')return fail(409,'family_record_exists');
 if(prior)await c.execute("UPDATE hydra_genesis_family SET parent_a=?,parent_b=?,carrier=?,owner_id=?,approvals='[]',state='pending' WHERE id=?",[b.parent_a,b.parent_b,b.carrier,a.id,prior.id]);
 else await c.execute("INSERT INTO hydra_genesis_family(id,dependent_id,parent_a,parent_b,carrier,owner_id,approvals) VALUES(?,?,?,?,?,?,'[]')",[randomUUID(),child.id,b.parent_a,b.parent_b,b.carrier,a.id]);return ok({saved:true});
 }
 if(['family_approve','family_withdraw'].includes(b.action)){
 if(!uuid(b.id))return fail(400,'invalid_family');
 const [[f]]=await c.execute('SELECT * FROM hydra_genesis_family WHERE id=? FOR UPDATE',[b.id]);if(!f)return fail(404,'not_found');
 const ids=[...new Set([f.parent_a,f.parent_b,f.carrier])],people=await participants(c,ids,true);const owners=[...new Set([...people.map(p=>p.player_account_id),f.owner_id])];
 if(!owners.includes(a.id))return fail(403,'participant_required');
 if(b.action==='family_withdraw'){await c.execute("UPDATE hydra_genesis_family SET state='withdrawn',approvals='[]' WHERE id=?",[f.id]);return ok({saved:true})}
 if(f.state!=='pending'||people.length!==ids.length)return fail(409,'family_unavailable');
 const votes=[...new Set([...json(f.approvals).filter(id=>owners.includes(id)),a.id])];await c.execute('UPDATE hydra_genesis_family SET approvals=?,state=? WHERE id=?',[JSON.stringify(votes),owners.every(id=>votes.includes(id))?'confirmed':'pending',f.id]);return ok({saved:true});
 }
 const seat=await sovereign(c,a.id);
 if(b.action?.startsWith('trial_')||b.action?.startsWith('assignment_'))return researchAction(c,a,r,b,seat||['domina','high_command'].includes(a.account_role),elapsed(r));
 if(b.action==='start'&&seat&&r.state==='planned'){await c.execute("UPDATE hydra_genesis_campaign SET state='active',active_since=UTC_TIMESTAMP(),started_at=UTC_TIMESTAMP() WHERE id=1");return ok({saved:true})}
 if(b.action==='pause'&&seat&&r.state==='active'){await c.execute("UPDATE hydra_genesis_campaign SET state='paused',elapsed_seconds=?,active_since=NULL WHERE id=1",[elapsed(r)]);return ok({saved:true})}
 if(b.action==='resume'&&seat&&r.state==='paused'){await c.execute("UPDATE hydra_genesis_campaign SET state='active',active_since=UTC_TIMESTAMP() WHERE id=1");return ok({saved:true})}
 if(r.state!=='active')return fail(409,'campaign_not_active');
 const index=Number(r.chapter),chapter=GENESIS_CHAPTERS[index];
 if(b.action==='investigate'&&(seat||['domina','high_command'].includes(a.account_role))){
 if(!Number.isInteger(b.investigation)||!(chapter.tests[b.investigation]||weeklyObjectives(index).some(o=>o.id===b.investigation))||!GENESIS_ROLES.includes(b.role))return fail(400,'invalid_investigation');
 if(!weekUnlocked(b.investigation,elapsed(r)))return fail(409,'weekly_objective_locked');
 const [[prior]]=await c.execute('SELECT outcome, TIMESTAMPDIFF(HOUR,recorded_at,UTC_TIMESTAMP()) AS hours FROM hydra_genesis_findings WHERE chapter=? AND investigation=? ORDER BY id DESC LIMIT 1',[index,b.investigation]);
 if(prior&&prior.outcome!=='setback')return fail(409,'investigation_complete');
 if(prior&&Number(prior.hours)<168)return fail(409,'investigation_retry_in_seven_days');
 if(index===2&&!await consumeResearch(c,a,'Genesis investigation '+b.investigation))return fail(409,'duskbloom_required');
 const roll=randomInt(1,21),outcome=genesisOutcome(roll,b.role);await c.execute('INSERT INTO hydra_genesis_findings(chapter,investigation,role,roll,outcome,actor_id) VALUES(?,?,?,?,?,?)',[index,b.investigation,b.role,roll,outcome,a.id]);return ok({roll,outcome});
 }
 if(b.action==='advance'&&seat){
 const [findings]=await c.execute('SELECT investigation,outcome FROM hydra_genesis_findings WHERE chapter=?',[index]);const [[descendants]]=await c.execute("SELECT COUNT(*) AS n FROM hydra_genesis_family f JOIN order_dependents d ON d.id=f.dependent_id WHERE f.state='confirmed' AND d.birth_date IS NOT NULL");if(!chapterReady(index,elapsed(r),findings,Number(descendants.n)))return fail(409,'chapter_requirements_unmet');
 const counts=await caseCounts(c);if((index===4&&counts.trials<3)||(index===5&&counts.outcomes<3))return fail(409,'research_case_requirements_unmet');
 if(index===GENESIS_CHAPTERS.length-1&&!await finalVote(c,a))return ok({saved:true,awaiting_second_sovereign:true});
 if(index===GENESIS_CHAPTERS.length-1)await c.execute("UPDATE hydra_genesis_campaign SET state='completed',elapsed_seconds=?,active_since=NULL,completed_at=UTC_TIMESTAMP() WHERE id=1",[elapsed(r)]);
 else await c.execute('UPDATE hydra_genesis_campaign SET chapter=chapter+1,elapsed_seconds=0,active_since=UTC_TIMESTAMP() WHERE id=1');return ok({saved:true});
 }
 return fail(403,'action_not_allowed');
 })();if(result.status===200)await c.commit();else await c.rollback();return result}catch(e){await c.rollback();throw e}finally{c.release()}
}
