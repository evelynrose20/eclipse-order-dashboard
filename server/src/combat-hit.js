export function attackOutcome(roll,ac){
 const d20=roll.groups?.filter(g=>g.sides===20)||[];
 if(d20.length===1&&d20[0].kept.length===1&&d20[0].kept[0]===1)return 'failure';
 return roll.total>=ac?'success':'failure';
}
