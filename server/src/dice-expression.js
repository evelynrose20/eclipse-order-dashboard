// Bounded expression evaluator shared by the browser and Windows API.
// No eval, arbitrary identifiers, or unbounded dice recursion.
export function parseExpression(input){
 const normalized=String(input??'').toLowerCase().replace(/\s+/g,'');
 if(!normalized||normalized.length>120)throw Error('Enter a dice formula up to 120 characters.');
 let i=0,nodes=0,dice=0;
 const take=re=>{const m=re.exec(normalized.slice(i));if(m)i+=m[0].length;return m};
 const node=x=>{if(++nodes>64)throw Error('Formula is too complex.');return x};
 function atom(depth){
  if(depth>12)throw Error('Too many nested expressions.');
  if(take(/^\(/)){const x=expr(depth+1);if(!take(/^\)/))throw Error('Missing closing parenthesis.');return x}
  const d=take(/^(\d*)d(\d+)/);
  if(d){
   const count=Number(d[1]||1),sides=Number(d[2]);
   if(count<1||count>20||sides<2||sides>100|| (dice+=count)>40)throw Error('Use 1–20 dice per group, up to 40 dice, with 2–100 sides.');
   const modifiers=[];
   const keep=take(/^(kh|kl|dh|dl)(\d+)/);
   if(keep){const n=Number(keep[2]);if(n<1||n>count||(/^d/.test(keep[1])&&n===count))throw Error('Invalid keep/drop count.');modifiers.push({kind:keep[1],n})}
   const reroll=take(/^r([<>]=?|=)?(\d+)/);
   if(reroll){const n=Number(reroll[2]);if(n<1||n>sides)throw Error('Invalid reroll threshold.');modifiers.push({kind:'reroll',op:reroll[1]||'=',n})}
   if(take(/^!/))modifiers.push({kind:'explode'});
   const success=take(/^([<>]=?|=)(\d+)/);
   if(success){const n=Number(success[2]);if(n<1||n>sides)throw Error('Invalid success threshold.');modifiers.push({kind:'success',op:success[1],n})}
   return node({kind:'dice',count,sides,modifiers});
  }
  const number=take(/^\d+/);if(!number||Number(number[0])>99)throw Error('Use dice or integer constants from 0 to 99.');
  return node({kind:'number',value:Number(number[0])});
 }
 function product(depth){let x=atom(depth);while(take(/^\*/))x=node({kind:'binary',op:'*',left:x,right:atom(depth)});return x}
 function expr(depth){let x=product(depth),op;while((op=take(/^[+-]/)))x=node({kind:'binary',op:op[0],left:x,right:product(depth)});return x}
 const ast=expr(0);if(i!==normalized.length||!dice)throw Error('Invalid dice expression.');
 return {normalized,ast};
}
const compare=(v,op,n)=>op==='>'?v>=n:op==='<'?v<=n:op==='>='?v>=n:op==='<='?v<=n:v===n;
export function evaluateExpression(input,random){
 const {normalized,ast}=parseExpression(input);let generated=0;const rolls=[],groups=[];
 const draw=sides=>{if(++generated>200)throw Error('Roll limit reached.');const v=random(sides);if(!Number.isInteger(v)||v<1||v>sides)throw Error('Invalid die result.');rolls.push(v);return v};
 function evaluate(n){
  if(n.kind==='number')return n.value;
  if(n.kind==='binary'){const a=evaluate(n.left),b=evaluate(n.right);return n.op==='+'?a+b:n.op==='-'?a-b:a*b}
  const values=Array.from({length:n.count},()=>draw(n.sides));
  const reroll=n.modifiers.find(m=>m.kind==='reroll'),explode=n.modifiers.some(m=>m.kind==='explode');
  if(reroll)for(let i=0;i<values.length;i++)if(compare(values[i],reroll.op,reroll.n))values[i]=draw(n.sides);
  if(explode){for(let i=0;i<values.length;i++)if(values[i]===n.sides)values.push(draw(n.sides))}
  const keep=n.modifiers.find(m=>['kh','kl','dh','dl'].includes(m.kind));let kept=values.slice();
  if(keep){kept.sort((a,b)=>keep.kind.endsWith('h')?b-a:a-b);kept=keep.kind.startsWith('k')?kept.slice(0,keep.n):kept.slice(keep.n)}
  const success=n.modifiers.find(m=>m.kind==='success');
  const total=success?kept.filter(v=>compare(v,success.op,success.n)).length:kept.reduce((a,b)=>a+b,0);
  groups.push({sides:n.sides,values,kept,total});return total;
 }
 const total=evaluate(ast);if(!Number.isSafeInteger(total)||Math.abs(total)>999999)throw Error('Roll total exceeds the allowed range.');
 return {formula:normalized,rolls,total,groups};
}
