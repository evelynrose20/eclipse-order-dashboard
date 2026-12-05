import {parseExpression} from '../server/src/dice-expression.js';
// Fast client-side feedback only. SQL RPCs remain authoritative.
export function parseDiceFormula(input){
 try{
  const {normalized}=parseExpression(input);
  const m=/^(\d*)d(\d+)(kh\d+|kl\d+|dh\d+|dl\d+)?([+-]\d{1,2})?$/.exec(normalized);
  return m?{ok:true,count:Number(m[1]||1),sides:Number(m[2]),mode:m[3]||'normal',modifier:Number(m[4]||0),normalized}:{ok:true,normalized};
 }catch(e){return {ok:false,error:e.message}}
}
export function statusLabel(bound){return bound?'Bound':'Free'}
export function canRequestTransition(character,userId,role){
 if(!character?.player_user_id)return false;
 return character.player_user_id===userId||
 ['domina','high_command'].includes(role)||
 (role==='handler'&&character.handler_user_id===userId);
}

export const DND_SKILL_ABILITIES={
 'Acrobatics':'dex','Animal Handling':'wis','Arcana':'int','Athletics':'str','Deception':'cha',
 'History':'int','Insight':'wis','Intimidation':'cha','Investigation':'int','Medicine':'wis',
 'Nature':'int','Perception':'wis','Performance':'cha','Persuasion':'cha','Religion':'int',
 'Sleight of Hand':'dex','Stealth':'dex','Survival':'wis'
};
export function sheetCheckFormula(character,kind,selection){
 if(!character)return '1d20+0';
 const ability=kind==='skill'?DND_SKILL_ABILITIES[selection]:selection;
 if(!['str','dex','con','int','wis','cha'].includes(ability))return '1d20+0';
 const score=Number(character[ability]??10);
 const base=Math.floor((Number.isFinite(score)?score:10)-10)/2;
 const baseMod=Math.floor(base);
 const level=Math.max(1,Number(character.level)||1);
 const prof=Number.isFinite(Number(character.proficiency_bonus))?Number(character.proficiency_bonus):Math.min(6,2+Math.floor((level-1)/4));
 const proficiency=kind==='skill'?Boolean(character.skills?.[selection]):kind==='saving_throw'?Boolean(character.saving_throws?.[ability]):false;
 const modifier=baseMod+(proficiency?prof:0);
 const normalized=Math.max(-99,Math.min(99,Math.trunc(modifier)));
 return '1d20'+(normalized>=0?'+':'')+normalized;
}
