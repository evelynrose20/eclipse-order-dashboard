export const MAX_PROFESSION_XP=9500;
export function professionProgress(total=0){
 let xp=Math.max(0,Math.min(MAX_PROFESSION_XP,Number(total)||0)),level=1;
 while(level<20&&xp>=level*50){xp-=level*50;level++}
 return {level,xp:level===20?0:xp,next_xp:level===20?0:level*50};
}
export async function professionState(pool,accountId){
 const [[catalog],[progress],[requirements]]=await Promise.all([
  pool.query('SELECT id,name,description FROM fc_professions ORDER BY name'),
  pool.execute('SELECT p.character_id,p.profession_id,p.xp AS total_xp FROM character_professions p JOIN characters c ON c.id=p.character_id WHERE c.player_account_id=?',[accountId]),
  pool.query('SELECT kind,blueprint_id,profession_id,required_level,xp_reward FROM fc_profession_blueprints')
 ]);
 return {catalog,progress:progress.map(p=>({...p,...professionProgress(p.total_xp)})),requirements};
}
// A configured profession requirement replaces the old adventuring-level crafting gate.
// Unconfigured blueprints retain their previous gate until staff assigns a profession.
export async function craftProfession(conn,kind,id,characterId,characterLevel,legacyLevel){
 const [[rule]]=await conn.execute('SELECT profession_id,required_level,xp_reward FROM fc_profession_blueprints WHERE kind=? AND blueprint_id=? FOR UPDATE',[kind,id]);
 if(!rule)return {allowed:characterLevel>=Number(legacyLevel),rule:null};
 const [[record]]=await conn.execute('SELECT xp FROM character_professions WHERE character_id=? AND profession_id=? FOR UPDATE',[characterId,rule.profession_id]);
 return {allowed:!!record&&professionProgress(record.xp).level>=Number(rule.required_level),rule};
}
export async function awardProfession(conn,characterId,rule,quantity){
 if(!rule)return null;
 const earned=Number(rule.xp_reward)*quantity;
 await conn.execute('UPDATE character_professions SET xp=LEAST(?,xp+?) WHERE character_id=? AND profession_id=?',[MAX_PROFESSION_XP,earned,characterId,rule.profession_id]);
 const [[record]]=await conn.execute('SELECT xp FROM character_professions WHERE character_id=? AND profession_id=?',[characterId,rule.profession_id]);
 return {profession_id:rule.profession_id,...professionProgress(record.xp)};
}
