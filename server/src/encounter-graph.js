import {actionTypes,validAction,validOutcome} from './encounter-actions.js';
export const types=['narrative','dialogue','choice','roll','random','condition','consent','family_planning','end',...actionTypes];
const text=(v,n)=>typeof v==='string'&&v.length<=n;
const key=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(v);
export function graphErrors(graph,{publish=false}={}){
 if(!graph||!Array.isArray(graph.nodes)||graph.nodes.length<1||graph.nodes.length>100)return ['Use 1–100 story nodes.'];
 const nodes=graph.nodes,ids=new Set(nodes.map(n=>n?.id));
 if(ids.size!==nodes.length||!nodes.every(n=>n&&key(n.id)&&types.includes(n.type)&&text(n.title,120)&&text(n.text,6000)&&text(n.speaker||'',120)&&Array.isArray(n.choices)&&n.choices.length<=12&&n.choices.every(c=>c&&text(c.label,200)&&key(c.target))))return ['Invalid node or choice.'];
 if(!ids.has(graph.start))return ['Select a starting node.'];
 if(nodes.some(n=>n.type==='roll'&&(!Number.isInteger(n.dc)||n.dc<1||n.dc>20)||n.type==='condition'&&(!['flag','not_flag'].includes(n.operator)||!key(n.flag))||n.type==='random'&&n.choices.some(c=>!Number.isInteger(c.weight)||c.weight<1||c.weight>1000)))return ['Invalid scene settings.'];
 if(nodes.some(n=>!validAction(n)||n.position&&(!Number.isFinite(n.position.x)||!Number.isFinite(n.position.y)||n.position.x<0||n.position.y<0||n.position.x>30000||n.position.y>30000)))return ['Invalid action settings.'];
 if(nodes.some(n=>n.choices.some(c=>c.actions!==undefined&&(!Array.isArray(c.actions)||c.actions.length>12||!c.actions.every(validOutcome)))))return ['Invalid outcome actions.'];
 if(nodes.some(n=>n.type==='consent'&&n.choices[1]?.actions?.length))return ['Declining a consent checkpoint cannot apply outcome actions.'];
 if(nodes.some(n=>n.type==='family_planning'&&n.choices.some(c=>c.actions?.length)))return ['Family planning decisions cannot carry additional outcome actions.'];
 if(!publish)return [];
 const errors=[];
 for(const n of nodes){
  if(!n.title.trim()||!n.text.trim())errors.push('Complete the title and text of '+n.id);
  if(['roll','condition','consent','combat','item_check'].includes(n.type)&&n.choices.length!==2)errors.push('Two branches are required for '+n.title);
  if(actionTypes.includes(n.type)&&!['combat','item_check'].includes(n.type)&&n.choices.length!==1)errors.push('One continuation required for '+n.title);
  if(n.type==='family_planning'&&n.choices.length!==3)errors.push('Connect successful, unsuccessful and declined outcomes for '+n.title);
  if(n.type==='family_planning'&&n.choices[2]&&nodes.find(x=>x.id===n.choices[2].target)?.type!=='end')errors.push('Declining family planning must lead directly to an ending.');
  if(n.type==='end'&&n.choices.length)errors.push('Ending nodes cannot have outgoing choices.');
  if(n.type!=='end'&&!n.choices.length)errors.push('Connect '+n.title+' to a next scene.');
  if(n.choices.some(c=>!c.label.trim()||!ids.has(c.target)))errors.push('Repair a choice in '+n.title);
 }
 const visited=new Set(),walk=id=>{if(visited.has(id)||!ids.has(id))return;visited.add(id);nodes.find(n=>n.id===id).choices.forEach(c=>walk(c.target))};walk(graph.start);
 if(visited.size!==nodes.length)errors.push('Some nodes cannot be reached from the start.');
 const exits=new Set(nodes.filter(n=>n.type==='end').map(n=>n.id));
 for(let i=0;i<nodes.length;i++)for(const n of nodes)if(n.choices.some(c=>exits.has(c.target)))exits.add(n.id);
 if(nodes.some(n=>!exits.has(n.id)))errors.push('Every scene must have a path to an ending.');
 return errors;
}
export function playerScene(graph,id){
 const n=graph.nodes.find(n=>n.id===id);if(!n)return null;
 return {title:n.title,text:n.text,speaker:n.speaker||'',type:n.type,choices:n.type==='family_planning'?[{index:0,label:'Approve optional family planning roll'},{index:1,label:'Decline and finish'}]:['roll','random','condition',...actionTypes].includes(n.type)?[{index:0,label:n.type==='roll'?'Roll D20':n.type==='combat'?'Open / check combat':n.type==='staff'?'Await staff':'Continue'}]:n.choices.map((c,index)=>({index,label:n.type==='consent'?(index===0?'Accept':'Decline'):c.label}))};
}

export function resolveChoice(n,index,flags={},random=Math.random){
 if(!Number.isInteger(index)||n.type==='family_planning')return null;
 if(['roll','random','condition'].includes(n.type)&&index!==0)return null;
 if(n.type==='roll'){const roll=1+Math.floor(random()*20);return {choice:n.choices[roll>=n.dc?0:1],roll}}
 if(n.type==='condition'){const yes=(Object.hasOwn(flags,n.flag)&&flags[n.flag]===true)===(n.operator==='flag');return {choice:n.choices[yes?0:1]}}
 if(n.type==='random'){let v=random()*n.choices.reduce((a,c)=>a+c.weight,0);return {choice:n.choices.find(c=>(v-=c.weight)<0)||n.choices.at(-1)}}
 return {choice:n.choices[index]};
}
