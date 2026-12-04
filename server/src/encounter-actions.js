import {randomUUID,randomInt} from 'node:crypto';
const parse=v=>typeof v==='string'?JSON.parse(v):v;
export const actionTypes=['combat','damage','heal','status','item_check','consume','reward','trigger','staff'];
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const key=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(v);
const flagKey=v=>key(v)&&!['last_combat','__proto__','constructor','prototype'].includes(v);
export function validAction(n){
 if(['damage','heal'].includes(n.type))return integer(n.amount,1,999999);
 if(['status','clear_status'].includes(n.type))return typeof n.condition==='string'&&n.condition.trim().length>0&&n.condition.length<=49;
 if(['item_check','consume','reward'].includes(n.type))return key(n.material_id)&&integer(n.amount,1,1000000);
 if(['combat','trigger'].includes(n.type))return /^[1-9][0-9]{0,15}$/.test(String(n.reference_id));
 return true;
}
export function boundedHp(hp,max,delta){return Math.min(max,Math.max(0,hp+delta))}
export async function executeScene(db,r,n,actor){
 const [[character]]=await db.execute('SELECT id,character_name,sheet_json,player_account_id FROM characters WHERE id=? FOR UPDATE',[r.character_id]);
 if(!character||character.player_account_id!==actor.id)return {error:'character_not_owned'};
 const flags=Object.assign(Object.create(null),parse(r.quest_flags||'{}'));
 const marker='effect:'+n.id;
 if(flags[marker])return {index:0,flags};
 if(n.type==='staff')return {error:'awaiting_staff'};
 if(n.type==='combat'){
  const [[npc]]=await db.execute('SELECT name,profile FROM hydra_studio_npcs WHERE id=?',[n.reference_id]);
  if(!npc)return {error:'npc_missing'};
  let id=flags['combat:'+n.id];
  if(!id){
   const p=parse(npc.profile),sheet=parse(character.sheet_json)||{};
   const hp=Math.min(999999,Math.max(1,Math.trunc(Number(sheet.max_hp||sheet.hp||20))||20)),ac=Math.min(99,Math.max(0,Math.trunc(Number(sheet.armor_class??10))||0));
   id=randomUUID();const owner=r.director_id;
   if(!owner)return {error:'director_required'};
   await db.execute('INSERT INTO order_encounters(id,name,notes,themes,created_by,description,published) VALUES(?,?,?,?,?,?,0)',[id,n.title.slice(0,120),'','[]',owner,n.text.slice(0,2400)]);
   await db.execute('INSERT INTO order_combatants(id,encounter_id,name,kind,character_id,initiative,hp,max_hp,ac,conditions) VALUES(?,?,?,?,?,?,?,?,?,?)',[randomUUID(),id,character.character_name,'player',character.id,randomInt(1,21),hp,hp,ac,'[]']);
   await db.execute('INSERT INTO order_combatants(id,encounter_id,name,kind,initiative,hp,max_hp,ac,conditions,actions,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?)',[randomUUID(),id,npc.name,'npc',randomInt(1,21)+Number(p.initiative||0),p.hp||10,p.hp||10,p.ac||10,'[]',JSON.stringify(p.attacks||[]).slice(0,5000),'']);
   flags['combat:'+n.id]=id;flags['loot:'+n.id]=p.loot||[];flags.last_combat=id;
   return {waiting:true,flags,combat:id};
  }
  const [[event]]=await db.execute('SELECT status FROM order_encounters WHERE id=?',[id]);
  if(event?.status!=='completed')return {waiting:true,flags,combat:id};
  const [[player]]=await db.execute('SELECT hp FROM order_combatants WHERE encounter_id=? AND character_id=?',[id,character.id]);
  const [[enemies]]=await db.execute("SELECT COUNT(*) AS n FROM order_combatants WHERE encounter_id=? AND kind='npc' AND hp>0",[id]);
  const won=!!player&&Number(player.hp)>0&&Number(enemies.n)===0;
  if(won&&!flags['loot_paid:'+n.id]){
   for(const item of flags['loot:'+n.id]||[]){
    if(randomInt(1,101)>item.chance)continue;
    const quantity=randomInt(item.min,item.max+1);
    const result=await executeScene(db,{...r,quest_flags:flags},{id:'loot-'+n.id+'-'+item.material_id,type:'reward',material_id:item.material_id,amount:quantity},actor);
    if(result.error)return result;
    Object.assign(flags,result.flags);
   }
   flags['loot_paid:'+n.id]=true;
  }
  return {index:won?0:1,flags};
 }
 if(['damage','heal','status','clear_status'].includes(n.type)){
  if(!flags.last_combat)return {error:'combat_required_for_character_effect'};
  const [[c]]=await db.execute('SELECT id,hp,max_hp,conditions FROM order_combatants WHERE encounter_id=? AND character_id=? FOR UPDATE',[flags.last_combat,character.id]);
  if(!c)return {error:'combatant_missing'};
  if(['status','clear_status'].includes(n.type)){const old=parse(c.conditions)||[];const conditions=n.type==='clear_status'?old.filter(x=>x!==n.condition):[...new Set([...old,n.condition])];if(conditions.length>30)return {error:'condition_limit'};await db.execute('UPDATE order_combatants SET conditions=? WHERE id=?',[JSON.stringify(conditions),c.id])}
  else await db.execute('UPDATE order_combatants SET hp=? WHERE id=?',[boundedHp(Number(c.hp),Number(c.max_hp),n.type==='damage'?-n.amount:n.amount),c.id]);
 }
 if(['item_check','consume','reward'].includes(n.type)){
  const [[m]]=await db.execute('SELECT id FROM fc_materials WHERE id=?',[n.material_id]);if(!m)return {error:'material_missing'};
  await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[m.id]);
  const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[m.id]);
  const available=Number(stock.quantity);
  if(n.type==='item_check')return {index:available>=n.amount?0:1,flags};
  const delta=n.type==='consume'?-n.amount:n.amount,next=available+delta;
  if(next<0||next>100000000)return {error:'stock_limit'};
  await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[next,m.id]);
  await db.execute('INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,character_id,note) VALUES(?,?,?,?,?,?,?)',[m.id,delta,next,delta<0?'craft_input':'craft_output',actor.id,character.id,'Private encounter #'+r.id]);
 }
 if(n.type==='trigger'){
  const [[e]]=await db.execute("SELECT id,title,graph FROM hydra_studio_encounters WHERE id=? AND state='published'",[n.reference_id]);
  if(!e)return {error:'published_encounter_required'};
  const graph=parse(e.graph);
  await db.execute('INSERT INTO hydra_studio_assignments(encounter_id,account_id,character_id,graph,title,node_id,director_id) VALUES(?,?,?,?,?,?,?)',[e.id,actor.id,character.id,JSON.stringify(graph),e.title,graph.start,r.director_id]);
 }
 flags[marker]=true;return {index:0,flags};
}

export const outcomeTypes=['damage','heal','status','clear_status','consume','reward','trigger','flag','clear_flag'];
export function validOutcome(a){return !!a&&outcomeTypes.includes(a.type)&&(['flag','clear_flag'].includes(a.type)?flagKey(a.flag):validAction(a))}
export async function executeOutcome(db,r,n,choiceIndex,flags,actor){
 const actions=n.choices[choiceIndex]?.actions||[];
 if(!Array.isArray(actions)||actions.length>12||!actions.every(validOutcome))return {error:'invalid_outcome'};
 for(let i=0;i<actions.length;i++){
  const a=actions[i],id='outcome-'+n.id+'-'+choiceIndex+'-'+i,marker='effect:'+id;
  if(flags[marker])continue;
  if(['flag','clear_flag'].includes(a.type)){if(a.type==='flag')flags[a.flag]=true;else delete flags[a.flag];flags[marker]=true;continue}
  const result=await executeScene(db,{...r,quest_flags:flags},{...a,id},actor);
  if(result.error||result.waiting)return {error:result.error||'outcome_unavailable'};
  flags=result.flags;
 }
 return {flags};
}
