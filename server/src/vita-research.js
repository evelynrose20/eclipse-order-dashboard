import {resolveSession} from './auth.js';
import {VITA_MATERIALS,consumeVitaLots} from './chamber-spoilage.js';

const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const PLAN=[
 {title:'I · Biological baseline',days:0,rolls:true,objectives:['Analyze fresh samples of both chamber fluids','Record the spoilage pattern in the RNA journal','Demonstrate an experimental preservation medium']},
 {title:'II · Sealed vessel prototype',days:1,rolls:true,objectives:['Design a sealed alchemical storage vessel','Document moonstone resonance and stabilizing reagents','Complete a successful prototype integrity trial']},
 {title:'III · House certification',days:1,rolls:false,objectives:['Write standard operating procedures','Complete a witnessed long-term storage trial','Submit the prototype for RNA approval']}
];
const EXPANSION_TRACKS={
 'reservoir-expansion':{
  title:'Project VITA II — Expanded Preservation',
  description:'Reinforce the sealed-vessel lattice and establish permanently preserved storage at higher capacities. Unlocks paid +25 unit expansion modules per tank.',
  plan:[
   {title:'I · Reinforcement schematics',days:0,rolls:true,objectives:['Document the standard 25-unit vessel limits','Draw reinforcement and pressure-control schematics','Verify structural materials for an expanded tank']},
   {title:'II · Alchemical capacity trial',days:1,rolls:true,objectives:['Prepare reinforced alchemical containment rings','Test enhanced moonstone resonance','Record a successful simulated capacity trial']},
   {title:'III · Certified expansion module',days:1,rolls:false,objectives:['Demonstrate a 50-unit prototype safely','Complete an independent inspection','Submit revised maintenance procedures for RNA approval']}
  ]},
 'production-research':{
  title:'Project VITA III — Chamber Optimization',
  description:'Research optional, character-consented equipment efficiency upgrades. Unlocks material-funded daily output capacity tiers for both active assembly channels; character participation remains voluntary.',
  plan:[
   {title:'I · Baseline output survey',days:0,rolls:true,objectives:['Collect voluntarily supplied baseline samples from both channels','Document ordinary daily production profiles','Identify limitations in the apparatus calibration']},
   {title:'II · Equipment calibration trial',days:1,rolls:true,objectives:['Build a noninvasive calibration prototype','Study reagent and conduit losses','Run a monitored efficiency trial with player participation']},
   {title:'III · Opt-in upgrade certification',days:1,rolls:false,objectives:['Document repeatable equipment settings','Approve safeguards and individual participation permissions','Submit validated upgrade blueprints for RNA approval']}
  ]},
 'fractionation':{
  title:'Project VITA IV — Biological Fractionation',
  description:'Develop a sealed alchemical refinement apparatus and separate upper-fluid reagents for household crafting. Laboratory controls remain hidden until formal certification.',
  plan:[
   {title:'I · Sample composition',days:0,rolls:true,objectives:['Gather voluntary fresh upper-fluid samples','Record baseline fractions and sample identity','Research biological separation constraints']},
   {title:'II · Apparatus construction',days:1,rolls:true,objectives:['Draft the separation-engine schematics','Prototype fluid routing and dry collection vessels','Validate stable collection using a fictional alchemical reagent']},
   {title:'III · RNA validation',days:1,rolls:false,objectives:['Document quality-control procedures','Demonstrate liquid and powder output separation','Submit the refinery operating protocol for review']}
  ]},
 'lower-fractionation':{
  title:'Project VITA V — Reproductive Biochemistry',
  description:'Investigate strictly classified secondary-fluid samples and certify specialized processing branches for distinct sample origins.',
  plan:[
   {title:'I · Sample classification',days:0,rolls:true,objectives:['Collect voluntarily provided, separately identified lower-fluid samples','Document classification and safe containment','Establish sample labeling and privacy standards']},
   {title:'II · Separate processing lines',days:1,rolls:true,objectives:['Test the vaginal-category fractionation branch','Test the seminal-category fractionation branch','Verify that mixed or unclassified samples cannot be processed']},
   {title:'III · Specialist validation',days:1,rolls:false,objectives:['Certify separately labeled liquid and powder outputs','Document controlled research specimen handling','Submit specialized recipe access for RNA approval']}
  ]},
 'applied-alchemy':{
  title:'Project VITA VI — Applied Alchemy',
  description:'Certify experimental medicines, specialist Garden compounds, and marketable finished formulations. Refinement remains character-consented, and trade requires real faction buyers.',
  plan:[
   {title:'I · Ingredient studies',days:0,rolls:true,objectives:['Document the stability of refined biological components','Investigate experimental restorative and botanical formulations','Identify limitations and adverse fictional reactions']},
   {title:'II · Controlled formulation trials',days:1,rolls:true,objectives:['Prepare a laboratory batch under RNA supervision','Document grades, labeling and production losses','Validate medicines and botanical media without promising guaranteed effects']},
   {title:'III · Commercial authorization',days:1,rolls:false,objectives:['Create a batch traceability and quality-control record','Approve export packaging and buyer disclosure rules','Submit medical supply and Garden distribution protocols to RNA review']}
  ]},
 'controlled-production':{
  title:'Project VITA VII — Controlled Production',
  description:'Expand Hydra into a vertically integrated alchemical manufacturer. Unlock component preparation, multistep formulas, filling, packaging, batch certification and premium consignment sales.',
  plan:[
   {title:'I · Production architecture',days:0,rolls:true,objectives:['Design separate component, formulation and filling workstations','Document batches and the need for traceable intermediate stock','Submit a production chain with character roles and material costs']},
   {title:'II · Inspection protocols',days:1,rolls:true,objectives:['Run a fictional assay comparison for different crafting grades','Establish reject handling and recycling','Prove that incomplete packages cannot enter trade']},
   {title:'III · Commercial validation',days:1,rolls:false,objectives:['Perform a witnessed trial across all manufacturing stages','Create and inspect a sealed premium batch','Approve final labeling, quality release and faction distribution']}
  ]}
};
export const VITA_TANK_UPGRADE_COST=[['iron-ingot',5],['moonstone',3],['veiled-essence',2]];
export const VITA_OUTPUT_UPGRADE_COST=[['iron-ingot',2],['moonstone',2],['veiled-essence',2]];
export const VITA_MAX_TANK_LEVEL=4;
export const vitaTankCapacityAtLevel=level=>25+25*Math.max(0,Math.min(VITA_MAX_TANK_LEVEL,Math.floor(Number(level)||0)));
async function seedVitaTracks(pool,actor){
 return tx(pool,async db=>{
  const [[owner]]=await db.execute("SELECT id FROM accounts WHERE account_role='domina' AND is_active=1 ORDER BY id LIMIT 1");
  // VITA I uses the same idempotent seeding flow as II–V.
  const [[first]]=await db.execute('SELECT rna_project_id FROM hydra_vita_project WHERE id=1 FOR UPDATE');
  if(first&&!first.rna_project_id){
   const [created]=await db.execute("INSERT INTO hydra_rna_projects(owner_id,title,description,visibility,plan,research_type) VALUES(?,?,?,'household',?,'Project VITA')",
    [owner?.id||actor.id,'Project VITA I — Eternal Preservation','RNA research into sealed alchemical tanks that preserve both chamber fluids indefinitely. Complete all three phases and obtain RNA approval to unlock 25-unit preservation vessels.',JSON.stringify(PLAN)]);
   await db.execute('UPDATE hydra_vita_project SET rna_project_id=? WHERE id=1',[created.insertId]);
  }
  for(const [code,def] of Object.entries(EXPANSION_TRACKS)){
   const [[row]]=await db.execute('SELECT code,rna_project_id FROM hydra_vita_research_tracks WHERE code=? FOR UPDATE',[code]);
   if(!row||row.rna_project_id)continue;
   const [created]=await db.execute("INSERT INTO hydra_rna_projects(owner_id,title,description,visibility,plan,research_type) VALUES(?,?,?,'household',?,'Project VITA')",
    [owner?.id||actor.id,def.title,def.description,JSON.stringify(def.plan)]);
   await db.execute('UPDATE hydra_vita_research_tracks SET rna_project_id=? WHERE code=?',[created.insertId,code]);
  }
  return ok({seeded:true});
 });
}
export const VITA_TANK_COST=[['iron-ingot',8],['moonstone',4],['veiled-essence',3]];
export const vitaAvailableSpace=(capacity,used)=>Math.max(0,Math.round((Number(capacity)-Number(used))*10)/10);
const validQty=n=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=1000&&Math.round(n*10)===n*10;
const validTankName=s=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=80;
async function body(req){let s='';for await(const part of req){s+=part;if(s.length>3000)return null}try{return JSON.parse(s)}catch{return null}}
async function tx(pool,fn){const db=await pool.getConnection();try{await db.beginTransaction();const result=await fn(db);if(result.status===200)await db.commit();else await db.rollback();return result}catch(e){await db.rollback().catch(()=>{});throw e}finally{db.release()}}
async function researchAccess(pool,actor){
 const [[r]]=await pool.execute("SELECT rank_code FROM account_order_ranks WHERE account_id=? AND track='household'",[actor.id]);
 return Boolean(r||actor.account_role==='domina');
}
async function projectRecord(db){const [[record]]=await db.execute('SELECT rna_project_id,unlocked_at FROM hydra_vita_project WHERE id=1 FOR UPDATE');return record}
async function projectFor(pool,actor){
 const [[config]]=await pool.execute('SELECT rna_project_id,unlocked_at FROM hydra_vita_project WHERE id=1');
 if(!config?.rna_project_id)return null;
 const [[p]]=await pool.execute('SELECT p.id,p.title,p.state,p.phase_index,p.plan,p.owner_id,r.state AS review_state FROM hydra_rna_projects p LEFT JOIN hydra_rna_reviews r ON r.project_id=p.id WHERE p.id=?',[config.rna_project_id]);
 return p||null;
}
export async function vitaRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const actor=await resolveSession(pool,req);if(!actor)return fail(401,'not_authenticated');
 const rna=await researchAccess(pool,actor);
 const admin=actor.account_role==='domina';
 if(!rna)return fail(403,'rna_required');
 if(req.method==='GET'&&path==='/vita'){
  await seedVitaTracks(pool,actor);
  const project=await projectFor(pool,actor);
  const [tanks]=await pool.execute('SELECT t.id,t.name,t.capacity,t.created_at,COALESCE(SUM(c.quantity),0) AS used FROM hydra_vita_tanks t LEFT JOIN hydra_vita_contents c ON c.tank_id=t.id GROUP BY t.id,t.name,t.capacity,t.created_at ORDER BY t.id');
  const [contents]=await pool.execute('SELECT c.id,c.tank_id,c.material_id,c.material_type,c.quantity,c.preserved_at,c.source_character_id,COALESCE(ch.character_name,\'Unattributed\') AS source_name FROM hydra_vita_contents c LEFT JOIN characters ch ON ch.id=c.source_character_id WHERE c.quantity>0 ORDER BY c.id');
  const [batches]=await pool.execute("SELECT id,material,material_type,source_name,quantity,DATE_FORMAT(expires_at,'%Y-%m-%dT%H:%i:%sZ') AS expiry_utc FROM order_thrall_chamber_batches WHERE quantity>0 AND expires_at>UTC_TIMESTAMP(3) ORDER BY expires_at,id");
  const [[reservoirs]]=await pool.execute("SELECT upper_volume,lower_volume,DATE_FORMAT(upper_expires_at,'%Y-%m-%dT%H:%i:%sZ') AS upper_expiry_utc,DATE_FORMAT(lower_expires_at,'%Y-%m-%dT%H:%i:%sZ') AS lower_expiry_utc FROM order_thrall_chamber WHERE id=1");
  const [stock]=await pool.execute("SELECT s.material_id,s.quantity FROM fc_material_stock s WHERE s.material_id IN ('chamber-breast-milk','chamber-secondary-fluid','iron-ingot','moonstone','veiled-essence','wild-herbs')");
  const [lots]=await pool.execute("SELECT id,material_id,material_type,quantity,DATE_FORMAT(expires_at,'%Y-%m-%dT%H:%i:%sZ') AS expiry_utc FROM order_chamber_workshop_lots WHERE quantity>0 AND expires_at>UTC_TIMESTAMP(3) ORDER BY expires_at,id");
  const [history]=await pool.execute('SELECT action,detail,created_at FROM hydra_vita_activity ORDER BY id DESC LIMIT 30');
  const [research_inputs]=await pool.execute('SELECT phase_index,material_id,required_quantity,contributed_quantity FROM hydra_vita_research_inputs ORDER BY phase_index,material_id');
  const [tracks]=await pool.execute("SELECT t.code,t.title,t.description,t.unlocked_at,p.id AS project_id,p.state,p.phase_index,p.plan,p.owner_id,r.state AS review_state FROM hydra_vita_research_tracks t LEFT JOIN hydra_rna_projects p ON p.id=t.rna_project_id LEFT JOIN hydra_rna_reviews r ON r.project_id=p.id ORDER BY t.code");
  const [track_inputs]=await pool.execute('SELECT track_code,phase_index,material_id,required_quantity,contributed_quantity FROM hydra_vita_track_inputs ORDER BY track_code,phase_index,material_id');
  const [eligible_characters]=await pool.execute("SELECT c.id,c.character_name AS name,COALESCE(p.upper_enhancement,0) AS upper_enhancement,COALESCE(p.lower_enhancement,0) AS lower_enhancement FROM characters c JOIN order_thrall_contribution_preferences p ON p.character_id=c.id WHERE p.allow_seating=1 ORDER BY c.character_name LIMIT 300");
  const [[certificate]]=await pool.execute('SELECT unlocked_at FROM hydra_vita_project WHERE id=1');
  return ok({project:project&&{...project,plan:typeof project.plan==='string'?JSON.parse(project.plan):project.plan},unlocked:Boolean(certificate?.unlocked_at),rna,admin,tanks,contents,batches,reservoirs,stock,lots,history,research_inputs,tracks:tracks.map(t=>({...t,plan:typeof t.plan==='string'?JSON.parse(t.plan):t.plan})),track_inputs,eligible_characters,tank_upgrade_cost:VITA_TANK_UPGRADE_COST,output_upgrade_cost:VITA_OUTPUT_UPGRADE_COST,max_tank_level:VITA_MAX_TANK_LEVEL,cost:VITA_TANK_COST,capacity_per_tank:25});
 }
 if(req.method!=='POST'||path!=='/vita')return fail(404,'not_found');
 const b=await body(req);
 if(!b||typeof b.action!=='string')return fail(400,'invalid_request');
 if(b.action==='initiate')return tx(pool,async db=>{
  const record=await projectRecord(db);
  if(record?.rna_project_id)return fail(409,'vita_project_already_exists');
  const [created]=await db.execute("INSERT INTO hydra_rna_projects(owner_id,title,description,visibility,plan,research_type) VALUES(?,? ,?,'household',?,'Project VITA')",
   [actor.id,'Project VITA I — Eternal Preservation','RNA research into a sealed, alchemically stabilized preservation tank. Both chamber fluids retain their original 72-hour shelf life until sealed in a certified tank. Requires three research phases and formal RNA approval. Each constructed tank protects 25 units permanently until withdrawn.',JSON.stringify(PLAN)]);
  await db.execute('UPDATE hydra_vita_project SET rna_project_id=? WHERE id=1',[created.insertId]);
  await db.execute('INSERT INTO hydra_vita_activity(actor_id,action,detail) VALUES(?,?,?)',[actor.id,'initiate','Opened Project VITA I in RNA']);
  return ok({project_id:created.insertId});
 });
 if(b.action==='contribute_track'){
  if(typeof b.track_code!=='string'||!Object.hasOwn(EXPANSION_TRACKS,b.track_code)||typeof b.material_id!=='string'||!Number.isInteger(b.quantity)||b.quantity<=0||b.quantity>100)return fail(400,'invalid_research_input');
  return tx(pool,async db=>{
   const [[track]]=await db.execute('SELECT rna_project_id FROM hydra_vita_research_tracks WHERE code=? FOR UPDATE',[b.track_code]);
   if(!track?.rna_project_id)return fail(404,'vita_track_not_found');
   const [[p]]=await db.execute('SELECT phase_index,state FROM hydra_rna_projects WHERE id=? FOR UPDATE',[track.rna_project_id]);
   if(p?.state!=='active')return fail(409,'vita_project_not_active');
   const phase=Number(p.phase_index);
   const [[input]]=await db.execute('SELECT required_quantity,contributed_quantity FROM hydra_vita_track_inputs WHERE track_code=? AND phase_index=? AND material_id=? FOR UPDATE',[b.track_code,phase,b.material_id]);
   if(!input||Number(input.contributed_quantity)+b.quantity>Number(input.required_quantity))return fail(409,'vita_reagent_limit');
   const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[b.material_id]);
   if(Number(stock?.quantity||0)<b.quantity)return fail(409,'vita_insufficient_resources');
   if(Object.values(VITA_MATERIALS).includes(b.material_id)){
    const [lots]=await db.execute('SELECT quantity FROM order_chamber_workshop_lots WHERE material_id=? AND quantity>0 AND expires_at>UTC_TIMESTAMP(3) FOR UPDATE',[b.material_id]);
    if(lots.reduce((n,l)=>n+Number(l.quantity),0)<b.quantity)return fail(409,'vita_samples_expired');
    await consumeVitaLots(db,b.material_id,b.quantity);
   }
   await db.execute('UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id=?',[b.quantity,b.material_id]);
   await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[b.material_id,-b.quantity,Number(stock.quantity)-b.quantity,'upgrade',actor.id,'VITA '+b.track_code+' phase '+(phase+1)]);
   await db.execute('UPDATE hydra_vita_track_inputs SET contributed_quantity=contributed_quantity+? WHERE track_code=? AND phase_index=? AND material_id=?',[b.quantity,b.track_code,phase,b.material_id]);
   await db.execute('INSERT INTO hydra_vita_activity(actor_id,action,detail) VALUES(?,?,?)',[actor.id,'research','Contributed '+b.quantity+' × '+b.material_id+' to '+b.track_code]);
   return ok({saved:true});
  });
 }
 if(b.action==='upgrade_tank'||b.action==='upgrade_output'){
  if(!admin)return fail(403,'admin_required');
  return tx(pool,async db=>{
   const code=b.action==='upgrade_tank'?'reservoir-expansion':'production-research';
   const [[track]]=await db.execute('SELECT unlocked_at FROM hydra_vita_research_tracks WHERE code=?',[code]);
   if(!track?.unlocked_at)return fail(403,'vita_research_locked');
   const cost=b.action==='upgrade_tank'?VITA_TANK_UPGRADE_COST:VITA_OUTPUT_UPGRADE_COST;
   if(b.action==='upgrade_tank'){
    if(!Number.isSafeInteger(b.tank_id)||b.tank_id<1)return fail(400,'invalid_tank');
    const [[tank]]=await db.execute('SELECT id,capacity,upgrade_level FROM hydra_vita_tanks WHERE id=? FOR UPDATE',[b.tank_id]);
    if(!tank)return fail(404,'tank_not_found');
    if(Number(tank.upgrade_level)>=VITA_MAX_TANK_LEVEL)return fail(409,'vita_upgrade_maxed');
   }else{
    if(!['upper','lower'].includes(b.channel)||typeof b.character_id!=='string'||!/^[0-9a-f-]{36}$/i.test(b.character_id))return fail(400,'invalid_output_upgrade');
    const [[char]]=await db.execute('SELECT p.character_id,p.allow_seating,p.upper_enhancement,p.lower_enhancement FROM order_thrall_contribution_preferences p JOIN characters c ON c.id=p.character_id WHERE p.character_id=? FOR UPDATE',[b.character_id]);
    if(!char?.allow_seating)return fail(403,'character_not_opted_in');
    if(Number(char[b.channel+'_enhancement'])>=4)return fail(409,'vita_upgrade_maxed');
   }
   for(const [material,n] of cost){
    const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[material]);
    if(Number(stock?.quantity||0)<n)return fail(409,'vita_insufficient_resources');
   }
   for(const [material,n] of cost){
    await db.execute('UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id=?',[n,material]);
    const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=?',[material]);
    await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[material,-n,stock.quantity,'upgrade',actor.id,'VITA '+code+' equipment upgrade']);
   }
   if(b.action==='upgrade_tank'){
    await db.execute('UPDATE hydra_vita_tanks SET capacity=capacity+25,upgrade_level=upgrade_level+1 WHERE id=?',[b.tank_id]);
    await db.execute('INSERT INTO hydra_vita_activity(actor_id,action,detail) VALUES(?,?,?)',[actor.id,'tank_upgrade','Expanded preservation tank #'+b.tank_id+' by 25 units']);
   }else{
    await db.execute('UPDATE order_thrall_contribution_preferences SET '+b.channel+'_enhancement='+b.channel+'_enhancement+1 WHERE character_id=?',[b.character_id]);
    await db.execute('INSERT INTO hydra_vita_activity(actor_id,action,detail) VALUES(?,?,?)',[actor.id,'output_upgrade','Improved '+b.channel+' output tier for character '+b.character_id]);
   }
   return ok({saved:true});
  });
 }
 const project=await projectFor(pool,actor);
 if(b.action==='contribute'){
  if(!project||project.state!=='active')return fail(409,'vita_project_not_active');
  const phase=Number(project.phase_index),id=b.material_id;
  if(typeof id!=='string'||!Number.isInteger(b.quantity)||b.quantity<1||b.quantity>100)return fail(400,'invalid_research_input');
  return tx(pool,async db=>{
   const [[current]]=await db.execute('SELECT state,phase_index FROM hydra_rna_projects WHERE id=? FOR UPDATE',[project.id]);
   if(!current||current.state!=='active'||Number(current.phase_index)!==phase)return fail(409,'vita_project_not_active');
   const [[contribution]]=await db.execute('SELECT required_quantity,contributed_quantity FROM hydra_vita_research_inputs WHERE phase_index=? AND material_id=? FOR UPDATE',[phase,id]);
   if(!contribution)return fail(400,'invalid_research_input');
   if(Number(contribution.contributed_quantity)+b.quantity>Number(contribution.required_quantity))return fail(409,'vita_reagent_limit');
   const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[id]);
   if(Number(stock?.quantity||0)<b.quantity)return fail(409,'vita_insufficient_resources');
   if(Object.values(VITA_MATERIALS).includes(id)){
    const [lots]=await db.execute('SELECT quantity FROM order_chamber_workshop_lots WHERE material_id=? AND quantity>0 AND expires_at>UTC_TIMESTAMP(3) FOR UPDATE',[id]);
    if(lots.reduce((n,l)=>n+Number(l.quantity),0)<b.quantity)return fail(409,'vita_samples_expired');
    await consumeVitaLots(db,id,b.quantity);
   }
   await db.execute('UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id=?',[b.quantity,id]);
   const remaining=Number(stock.quantity)-b.quantity;
   await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[id,-b.quantity,remaining,'upgrade',actor.id,'Project VITA phase '+(phase+1)+' research']);
   await db.execute('UPDATE hydra_vita_research_inputs SET contributed_quantity=contributed_quantity+? WHERE phase_index=? AND material_id=?',[b.quantity,phase,id]);
   await db.execute('INSERT INTO hydra_vita_activity(actor_id,action,detail) VALUES(?,?,?)',[actor.id,'research','Contributed '+b.quantity+' × '+id+' to phase '+(phase+1)]);
   return ok({saved:true});
  });
 }
 const [[certificate]]=await pool.execute('SELECT unlocked_at FROM hydra_vita_project WHERE id=1');
 if(!certificate?.unlocked_at)return fail(403,'vita_research_locked');
 if(b.action==='build'&&!admin)return fail(403,'admin_required');
 if(b.action==='build')return tx(pool,async db=>{
  if(!validTankName(b.name))return fail(400,'invalid_tank_name');
  for(const [id,n] of VITA_TANK_COST){
   await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[id]);
   const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[id]);
   if(Number(stock.quantity)<n)return fail(409,'vita_insufficient_resources');
  }
  for(const [id,n] of VITA_TANK_COST){
   await db.execute('UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id=?',[n,id]);
   const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=?',[id]);
   await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[id,-n,stock.quantity,'upgrade',actor.id,'VITA preservation tank']);
  }
  const [created]=await db.execute('INSERT INTO hydra_vita_tanks(name,capacity,created_by) VALUES(?,25,?)',[b.name.trim(),actor.id]);
  await db.execute('INSERT INTO hydra_vita_activity(actor_id,action,detail) VALUES(?,?,?)',[actor.id,'build','Constructed VITA preservation tank #'+created.insertId]);
  return ok({tank_id:created.insertId});
 });
 if(!Number.isSafeInteger(b.tank_id)||b.tank_id<1)return fail(400,'invalid_tank');
 if(!validQty(b.quantity))return fail(400,'invalid_quantity');
 return tx(pool,async db=>{
  const [[tank]]=await db.execute('SELECT * FROM hydra_vita_tanks WHERE id=? FOR UPDATE',[b.tank_id]);
  if(!tank)return fail(404,'tank_not_found');
  const [[used]]=await db.execute('SELECT COALESCE(SUM(quantity),0) AS total FROM hydra_vita_contents WHERE tank_id=?',[tank.id]);
  if(b.action==='preserve'){
   if(vitaAvailableSpace(tank.capacity,used.total)<b.quantity)return fail(409,'vita_tank_full');
   let material,source=null,sampleType='unclassified';
   if(b.source==='reservoir'){
    if(!['upper','lower'].includes(b.channel))return fail(400,'invalid_channel');
    const ch=b.channel;
    const [[machine]]=await db.execute('SELECT * FROM order_thrall_chamber WHERE id=1 FOR UPDATE');
    const [[fresh]]=await db.execute('SELECT '+ch+'_expires_at>UTC_TIMESTAMP(3) AS fresh FROM order_thrall_chamber WHERE id=1');
    if(!fresh?.fresh||Number(machine[ch+'_volume'])<b.quantity)return fail(409,'reservoir_expired_or_insufficient');
    material=VITA_MATERIALS[ch];source=machine[ch+'_source_character_id'];sampleType=ch==='upper'?'milk':machine.lower_material_type;
    const remain=Math.round((Number(machine[ch+'_volume'])-b.quantity)*10)/10;
    await db.execute('UPDATE order_thrall_chamber SET '+ch+'_volume='+ch+'_volume-?'+(remain===0?','+ch+'_source_character_id=NULL,'+ch+'_expires_at=NULL'+(ch==='lower'?",lower_material_type='unclassified'":''):'')+',revision=revision+1 WHERE id=1',[b.quantity]);
   }else if(b.source==='batch'){
    if(!Number.isSafeInteger(b.batch_id)||b.batch_id<1)return fail(400,'invalid_batch');
    const [[batch]]=await db.execute('SELECT * FROM order_thrall_chamber_batches WHERE id=? FOR UPDATE',[b.batch_id]);
    if(!batch)return fail(404,'batch_not_found');
    const [[fresh]]=await db.execute('SELECT expires_at>UTC_TIMESTAMP(3) AS fresh FROM order_thrall_chamber_batches WHERE id=?',[b.batch_id]);
    if(!fresh.fresh||Number(batch.quantity)<b.quantity)return fail(409,'batch_expired_or_insufficient');
    material=batch.material==='lacteal'?VITA_MATERIALS.upper:VITA_MATERIALS.lower;
    source=batch.source_character_id;sampleType=batch.material_type;
    await db.execute('UPDATE order_thrall_chamber_batches SET quantity=quantity-? WHERE id=?',[b.quantity,b.batch_id]);
   }else if(b.source==='workshop'){
    material=b.material_id;
    if(!Object.values(VITA_MATERIALS).includes(material)||!Number.isInteger(b.quantity))return fail(400,'invalid_workshop_quantity');
    const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[material]);
    if(Number(stock?.quantity||0)<b.quantity)return fail(409,'insufficient_materials');
    const [lots]=await db.execute('SELECT id,quantity FROM order_chamber_workshop_lots WHERE material_id=? AND quantity>0 AND expires_at>UTC_TIMESTAMP(3) ORDER BY expires_at,id FOR UPDATE',[material]);
    if(lots.reduce((sum,l)=>sum+Number(l.quantity),0)<b.quantity)return fail(409,'insufficient_fresh_materials');
    // Withdraw the oldest fresh Workshop lot without losing its classification.
    const [[lot]]=await db.execute('SELECT id,material_type FROM order_chamber_workshop_lots WHERE material_id=? AND quantity>=? AND expires_at>UTC_TIMESTAMP(3) ORDER BY expires_at,id LIMIT 1 FOR UPDATE',[material,b.quantity]);
    if(!lot)return fail(409,'classified_lot_required');
    sampleType=lot.material_type;
    await db.execute('UPDATE order_chamber_workshop_lots SET quantity=quantity-? WHERE id=?',[b.quantity,lot.id]);
    await db.execute('UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id=?',[b.quantity,material]);
    const [[remaining]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=?',[material]);
    await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[material,-b.quantity,remaining.quantity,'upgrade',actor.id,'Sealed in VITA preservation tank #'+tank.id]);
   }else return fail(400,'invalid_preservation_source');
   // Consolidate compatible preserved samples so fractions remain recoverable as whole workshop units.
   const [[existing]]=await db.execute('SELECT id FROM hydra_vita_contents WHERE tank_id=? AND material_id=? AND source_character_id <=> ? AND material_type=? AND quantity>0 ORDER BY id LIMIT 1 FOR UPDATE',[tank.id,material,source,sampleType]);
   if(existing)await db.execute('UPDATE hydra_vita_contents SET quantity=quantity+? WHERE id=?',[b.quantity,existing.id]);
   else await db.execute('INSERT INTO hydra_vita_contents(tank_id,material_id,source_character_id,material_type,quantity) VALUES(?,?,?,?,?)',[tank.id,material,source,sampleType,b.quantity]);
   await db.execute('INSERT INTO hydra_vita_activity(actor_id,action,detail) VALUES(?,?,?)',[actor.id,'preserve','Sealed '+b.quantity+' units of '+material+' in tank #'+tank.id]);
   return ok({saved:true});
  }
  if(b.action==='withdraw'){
   if(!Number.isSafeInteger(b.content_id)||b.content_id<1||!Number.isInteger(b.quantity))return fail(400,'invalid_withdrawal');
   const [[content]]=await db.execute('SELECT * FROM hydra_vita_contents WHERE id=? AND tank_id=? FOR UPDATE',[b.content_id,tank.id]);
   if(!content||Number(content.quantity)<b.quantity)return fail(409,'insufficient_preserved_stock');
   await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[content.material_id]);
   const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[content.material_id]);
   if(Number(stock.quantity)+b.quantity>100000000)return fail(409,'stock_limit');
   await db.execute('UPDATE hydra_vita_contents SET quantity=quantity-? WHERE id=?',[b.quantity,content.id]);
   await db.execute('UPDATE fc_material_stock SET quantity=quantity+? WHERE material_id=?',[b.quantity,content.material_id]);
   await db.execute('INSERT INTO order_chamber_workshop_lots(material_id,quantity,material_type,expires_at) VALUES(?,?,?,DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 72 HOUR))',[content.material_id,b.quantity,content.material_type]);
   await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,?,?,?)',[content.material_id,b.quantity,Number(stock.quantity)+b.quantity,'craft_output',actor.id,'Withdrawn from VITA preservation tank #'+tank.id]);
   await db.execute('INSERT INTO hydra_vita_activity(actor_id,action,detail) VALUES(?,?,?)',[actor.id,'withdraw','Released '+b.quantity+' units of '+content.material_id+' from tank #'+tank.id]);
   return ok({saved:true});
  }
  return fail(400,'invalid_action');
 });
}
