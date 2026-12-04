export function workshopOverview({data,recipes=[],characterLevel=1,hasCharacter=false,zones=[]}){
 const plots=data?.plots||[],materials=data?.materials||[];
 const stock=new Map(materials.map(m=>[m.id,Number(m.quantity)||0]));
 return {
  harvestReady:plots.filter(p=>Number(p.growth)>=100&&Number(p.health)>=40).length,
  planted:plots.length,
  needsCare:plots.filter(p=>!p.cared_today).length,
  availableZones:hasCharacter?zones.filter(z=>z.enabled&&Number(z.minimum_level)<=characterLevel).length:0,
  readyRecipes:hasCharacter?recipes.filter(r=>Number(r.minimum_level||1)<=characterLevel&&Array.isArray(r.inputs)&&r.inputs.every(i=>(stock.get(i.material_id)||0)>=Number(i.quantity))).length:0,
  recipeCount:recipes.length,
  stockedMaterials:materials.filter(m=>Number(m.quantity)>0).length,
  totalStock:materials.reduce((n,m)=>n+(Number(m.quantity)||0),0)
 };
}
