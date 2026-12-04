const advancedRanks=new Set(['bound_serpent','eclipse_attendant','silken_thrall','violet_keeper','serpents_chosen','eclipsed_consort']);
export function workshopEligible(character){
 return !!character&&(!Number(character.collar_bound)||advancedRanks.has(character.servitude_rank));
}
export async function workshopCharacterAllowed(conn,actor,id,{care=false}={}){
 if(typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id))return false;
 const [rows]=await conn.execute("SELECT c.id,c.player_account_id,c.collar_bound,cor.rank_code AS servitude_rank FROM characters c LEFT JOIN character_order_ranks cor ON cor.character_id=c.id AND cor.rank_code IN (SELECT code FROM order_rank_catalog WHERE track='servitude') WHERE c.id=? LIMIT 1",[id]);
 return !!rows[0]&&rows[0].player_account_id===actor.id&&(care||workshopEligible(rows[0]));
}
