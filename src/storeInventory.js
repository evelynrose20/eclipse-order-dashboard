const medicalEquipment=new Set(['med-exam-table','med-scale','med-clinical-scale','med-vital-kit','med-aether-scanner','med-recovery-bed','med-monitor','med-surgical-kit','med-sterilizer','med-microscope','med-blood-analyzer','med-sample-cabinet','med-reagent-station','med-medicine-cabinet','med-repro-exam-table','med-ultrasound','med-hormone-analyzer','med-fertility-lab','med-pelvic-kit','med-urogenital-scanner','med-magitek-diagnostic','med-magitek-tools']);
export function storeGroup(m,recipes=[]){
 const id=String(m.id),category=String(m.category||'other').toLowerCase();
 if(medicalEquipment.has(id))return 'Medical equipment';
 if(id.startsWith('med-'))return 'Medical supplies';
 if(id.startsWith('vita-')||id.startsWith('chamber-'))return 'VITA & biological stock';
 if(['ore','herb','botanical','refined'].includes(category))return ({ore:'Ore & minerals',herb:'Herbs',botanical:'Botanicals',refined:'Refined materials'})[category];
 const recipe=recipes.find(r=>r.output_material===id);
 if(recipe?.category_id==='medical-equipment')return 'Medical supplies';
 if(recipe?.category_id&&recipe.category_id!=='medical-equipment')return 'recipe:'+recipe.category_id;
 return category==='supply'?'General supplies':category.replace(/[_-]/g,' ').replace(/^./,c=>c.toUpperCase());
}
export function storeInventory(materials,recipes,categories,{group='all',stock='all',search='',sort='name'}={}){
 const rows=materials.map(m=>({...m,storeGroup:storeGroup(m,recipes)}));
 const names=new Map(categories.map(c=>['recipe:'+c.id,c.name]));
 const groups=[...new Set(rows.map(m=>m.storeGroup))].map(id=>({id,name:names.get(id)||id.replace(/^recipe:/,'').replaceAll('-',' '),count:rows.filter(m=>m.storeGroup===id).length})).sort((a,b)=>a.name.localeCompare(b.name));
 const q=search.trim().toLowerCase();
 const filtered=rows.filter(m=>(group==='all'||m.storeGroup===group)&&(stock==='all'||(stock==='available'?Number(m.quantity)>0:Number(m.quantity)<=0))&&(!q||[m.name,m.id,m.category,names.get(m.storeGroup)||m.storeGroup].join(' ').toLowerCase().includes(q))).sort((a,b)=>(sort==='quantity'?Number(b.quantity)-Number(a.quantity):0)||a.name.localeCompare(b.name));
 return {groups,filtered,total:rows.length,available:rows.filter(m=>Number(m.quantity)>0).length};
}
