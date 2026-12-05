import {randomUUID} from 'node:crypto';
import {findingCategories,measurementUnits} from '../../src/clinicalCatalogue.js';
const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
const text=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
export function validCatalogueFinding(b){return text(b.name,120)&&text(b.description,500)&&findingCategories.includes(b.category)&&['clinical','ffxiv-inspired','hydra','custom'].includes(b.origin)&&['general','private'].includes(b.scope)&&typeof b.enabled==='boolean'&&(b.category!=='reproductive'||b.scope==='private')}
export async function catalogueView(db,manage){
 const [findings]=await db.query('SELECT * FROM hydra_medical_findings_catalogue '+(manage?'':'WHERE enabled=1 ')+'ORDER BY category,name');
 const [ranges]=await db.query('SELECT * FROM hydra_medical_reference_ranges ORDER BY measurement,species');return {findings,ranges};
}
export async function catalogueAction(db,b,manage){
 if(!manage)return fail(403,'command_required');
 if(b.action==='finding'){
  if(!validCatalogueFinding(b))return fail(400,'invalid_finding');
  const id=b.id||randomUUID();if(!text(id,64))return fail(400,'invalid_finding_id');
  if(b.id){const [[r]]=await db.execute('SELECT id FROM hydra_medical_findings_catalogue WHERE id=? FOR UPDATE',[id]);if(!r)return fail(404,'finding_not_found')}
  await db.execute('INSERT INTO hydra_medical_findings_catalogue(id,name,category,origin,description,scope,enabled) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),category=VALUES(category),origin=VALUES(origin),description=VALUES(description),scope=VALUES(scope),enabled=VALUES(enabled)',[id,b.name.trim(),b.category,b.origin,b.description.trim(),b.scope,b.enabled?1:0]);return ok({saved:true});
 }
 if(b.action==='range'){
  if(!Object.hasOwn(measurementUnits,b.measurement)||!text(b.species,120)||typeof b.low!=='number'||typeof b.high!=='number'||!Number.isFinite(b.low)||!Number.isFinite(b.high)||b.low>b.high||Math.abs(b.low)>1e10||Math.abs(b.high)>1e10)return fail(400,'invalid_reference_range');
  await db.execute('INSERT INTO hydra_medical_reference_ranges(id,measurement,species,low_value,high_value) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE low_value=VALUES(low_value),high_value=VALUES(high_value)',[randomUUID(),b.measurement,b.species.trim(),b.low,b.high]);return ok({saved:true});
 }
 if(b.action==='remove-range'){await db.execute('DELETE FROM hydra_medical_reference_ranges WHERE id=?',[String(b.id||'')]);return ok({saved:true})}
 return fail(400,'invalid_catalogue_action');
}
