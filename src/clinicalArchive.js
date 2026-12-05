import {checkupSections,confidentialCheckupSections} from './medicalCheckup.js';
export function groupClinicalFields(entry){
 const remaining=new Map(Object.entries(entry.payload||{}).filter(([k])=>k!=='Combat condition ID'));
 const templates=entry.category==='confidential-checkup'?[...confidentialCheckupSections['initial-checkup'],...confidentialCheckupSections['follow-up-checkup']]:(checkupSections[entry.category]||[]);
 const groups=[];
 for(const [title,keys] of templates){const fields=[];for(const key of keys)if(remaining.has(key)){fields.push([key,remaining.get(key)]);remaining.delete(key)}if(fields.length)groups.push({title,fields})}
 if(remaining.size)groups.push({title:groups.length?'Additional findings':'Recorded findings',fields:[...remaining]});
 return groups;
}
export function archiveEntries(entries,{category='all',status='all',search=''}={}){
 const q=search.trim().toLowerCase();
 return entries.filter(e=>(category==='all'||e.category===category)&&(status==='all'||e.state===status)&&(!q||[e.category.replaceAll('-',' '),e.author_name,e.state,e.scope].join(' ').toLowerCase().includes(q)));
}
