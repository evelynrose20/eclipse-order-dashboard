import {SKILL_ABILITIES,skillBonus,formatSigned} from '../../src/characterFieldRules.js';
export function sheetCheck(sheet,kind,key){
 if(!sheet||!['ability','saving_throw','skill'].includes(kind))return null;
 const ability=kind==='skill'?Object.hasOwn(SKILL_ABILITIES,key)&&SKILL_ABILITIES[key]:key;
 if(!['str','dex','con','int','wis','cha'].includes(ability))return null;
 const score=Number(sheet[ability]);if(!Number.isFinite(score))return null;
 const proficiency=Number(sheet.proficiency_bonus??Math.min(6,2+Math.floor(((Number(sheet.level)||1)-1)/4)));
 const bonus=kind==='skill'?skillBonus(sheet,key):Math.floor((score-10)/2)+(kind==='saving_throw'&&sheet.saving_throws?.[key]?proficiency:0);
 return Number.isFinite(bonus)?{formula:'1d20'+formatSigned(bonus),kind}:null;
}
