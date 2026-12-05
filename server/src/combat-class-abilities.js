import {loadClassCatalog,schoolSlots} from './class-catalog.js';
import {abilityModifier,proficiencyForLevel} from './progression.js';
const mod=n=>(n>=0?'+':'')+n;
export function classCombatMeta(meta={},raw,catalog={}){
 let sheet;try{sheet=typeof raw==='string'?JSON.parse(raw):raw}catch{return meta}
 const job=catalog[sheet?.class_id];if(!job)return meta;
 const level=Math.max(1,Math.min(20,Number(sheet.level)||1));
 const primary=Math.max(-5,Math.min(10,abilityModifier(sheet[job.primary])||0));
 const maxMp=meta.classInitialized?meta.maxMp:Math.max(0,Number.isInteger(sheet.max_spell_points)?sheet.max_spell_points:schoolSlots(job.casting,level));
 const mp=meta.classInitialized?meta.mp:Math.min(maxMp,Number.isInteger(sheet.spell_points)?Math.max(0,sheet.spell_points):maxMp);
 const existing=meta.abilities||[],custom=existing.filter(a=>!a.classKey);
 const range=['melee','tank'].includes(job.job_role)?3:25;
 const base=[{classKey:job.id+':basic',name:'Basic attack',kind:'attack',formula:'1d20'+mod(primary+proficiencyForLevel(level)),damageFormula:'1d6'+mod(Math.max(0,primary)),range,targetMode:'target',mpCost:0}];
 for(const s of (job.spells||[]).filter(s=>s.level<=level)){
  // Catalogue descriptions are narrative only. Unclassified support spells use a GM-adjudicated check.
  const heal=/^(cure|benefic|mend|medica|vercure|diagnosis|faerie mend|group mend|lunar mend|healing verse|mending dance|soothing verse|mending prayer)$/i.test(s.name);
  const damage=/^(fire|blizzard|thunder|jolt|ruin|dosis|stellar bolt|stoneburst|arcane bolt|radiant strike|shuriken|void slash|guided bolt|veraero|verthunder)$/i.test(s.name);
  base.push({classKey:job.id+':'+s.id,name:s.name.slice(0,60),kind:heal?'healing':damage?'damage':'custom',formula:heal?'1d8'+mod(Math.max(0,primary)):damage?'1d6'+mod(Math.max(0,primary)):'1d20'+mod(primary+proficiencyForLevel(level)),targetMode:heal||damage?'target':'none',range:heal?30:damage?25:null,mpCost:s.cost,description:s.description});
 }
 const abilities=[...custom,...base.filter(a=>!custom.some(c=>c.name.toLowerCase()===a.name.toLowerCase())).map(a=>{const old=existing.find(c=>c.classKey===a.classKey);return {...a,readyRound:old?.readyRound||0,castReady:old?.castReady||0,reactionRound:old?.reactionRound||0}})].slice(0,20);
 return {...meta,portrait:meta.portrait||'',size:meta.size||1,facing:meta.facing||0,mp,maxMp,classInitialized:true,abilities};
}
export async function populateClassCombat(db,state,roster){
 if(!roster.some(c=>c.character_id))return state;
 const catalog=await loadClassCatalog(db);
 state.tokens={...state.tokens};
 for(const c of roster){if(c.character_id)state.tokens[c.id]=classCombatMeta(state.tokens[c.id],c.sheet_json,catalog)}
 return state;
}
