// Project VITA's existing RNA certification controls both Workshop and commerce.
// Raw samples and intermediate fractions cannot be sold as finished medicines.
export const VITA_FINISHED_GOODS=new Set([
 'vita-culture-medium','vita-preservation-gel','vita-infirmary-serum','vita-botanical-stimulant','vita-research-vial','vita-compatibility-kit',
 'vita-reclaimed-medium','vita-therapeutic-tonic','vita-nutrient-draught','vita-dermal-gel','vita-immune-serum',
 'vita-regeneration-balm','vita-quarantine-vials','vita-garden-culture','vita-root-treatment','vita-bio-catalyst',
 'vita-certified-tonic','vita-certified-dressing','vita-certified-garden','vita-certified-serum'
]);
export const VITA_SPECIAL_ITEMS=new Set([
 'vita-mucin-concentrate','vita-organic-acid','vita-cellular-sample','vita-protective-protein',
 'vita-saccharide','vita-enzyme','vita-mineral-powder','vita-genetic-sample',
 'vita-preservation-gel','vita-infirmary-serum','vita-botanical-stimulant','vita-research-vial','vita-compatibility-kit',
 'vita-dermal-gel','vita-immune-serum','vita-regeneration-balm','vita-root-treatment','vita-bio-catalyst'
]);
export const VITA_APPLIED_ITEMS=new Set([
 'vita-therapeutic-tonic','vita-nutrient-draught','vita-dermal-gel','vita-immune-serum',
 'vita-regeneration-balm','vita-quarantine-vials','vita-garden-culture','vita-root-treatment','vita-bio-catalyst',
 'vita-craft-tonic','vita-craft-nutrient','vita-craft-dressing','vita-craft-immune',
 'vita-craft-balm','vita-craft-quarantine','vita-craft-garden','vita-craft-roots','vita-craft-catalyst'
]);
export const VITA_APPLIED_CRAFT_REQUIRES_SPECIAL=new Set([
 'vita-craft-dressing','vita-craft-immune','vita-craft-balm','vita-craft-roots','vita-craft-catalyst'
]);
export const VITA_CONTROLLED_ITEMS=new Set([
 'vita-serum-base','vita-nutrient-matrix','vita-barrier-substrate','vita-root-matrix','vita-assay-reagent',
 'vita-vial-shell','vita-dressing-wrap','vita-cultivation-canister',
 'vita-tonic-blend','vita-dermal-blend','vita-garden-blend','vita-serum-blend',
 'vita-filled-tonic','vita-filled-dressing','vita-filled-garden','vita-filled-serum',
 'vita-packed-tonic','vita-packed-dressing','vita-packed-garden','vita-packed-serum',
 'vita-certified-tonic','vita-certified-dressing','vita-certified-garden','vita-certified-serum',
 'vita-qc-rejects',
 'vita-build-serum-base','vita-build-nutrient-matrix','vita-build-barrier','vita-build-root',
 'vita-build-assay','vita-build-vials','vita-build-wrap','vita-build-canister',
 'vita-form-tonic','vita-form-dressing','vita-form-garden','vita-form-serum',
 'vita-fill-tonic','vita-fill-dressing','vita-fill-garden','vita-fill-serum',
 'vita-pack-tonic','vita-pack-dressing','vita-pack-garden','vita-pack-serum',
 'vita-reclaim-rejects'
]);
export const VITA_CONTROLLED_SPECIAL=new Set([
 'vita-barrier-substrate','vita-root-matrix',
 'vita-dermal-blend','vita-garden-blend','vita-serum-blend',
 'vita-filled-dressing','vita-filled-garden','vita-filled-serum',
 'vita-packed-dressing','vita-packed-garden','vita-packed-serum',
 'vita-certified-dressing','vita-certified-garden','vita-certified-serum',
 'vita-build-barrier','vita-build-root',
 'vita-form-dressing','vita-form-garden','vita-form-serum',
 'vita-fill-dressing','vita-fill-garden','vita-fill-serum',
 'vita-pack-dressing','vita-pack-garden','vita-pack-serum'
]);
export const vitaItemUnlocked=(id,flags)=>{
 if(!String(id||'').startsWith('vita-'))return true;
 if(!flags?.basic)return false;
 if(VITA_CONTROLLED_ITEMS.has(id)&&!flags.controlled)return false;
 if(VITA_CONTROLLED_SPECIAL.has(id)&&!flags.special)return false;
 if(VITA_APPLIED_ITEMS.has(id)&&!flags.applied)return false;
 if(VITA_SPECIAL_ITEMS.has(id)&&!flags.special)return false;
 if(VITA_APPLIED_CRAFT_REQUIRES_SPECIAL.has(id)&&!flags.special)return false;
 return true;
};
export const isVitaTradeMaterial=id=>String(id||'').startsWith('vita-')||id==='chamber-breast-milk'||id==='chamber-secondary-fluid';
export const vitaSellable=(id,flags)=>VITA_FINISHED_GOODS.has(id)&&!!flags?.applied&&vitaItemUnlocked(id,flags);
export async function vitaCertifications(db){
 const [rows]=await db.execute("SELECT code,unlocked_at FROM hydra_vita_research_tracks WHERE code IN ('fractionation','lower-fractionation','applied-alchemy','controlled-production')");
 const certified=code=>rows.some(r=>r.code===code&&Boolean(r.unlocked_at));
 return {basic:certified('fractionation'),special:certified('lower-fractionation'),applied:certified('applied-alchemy'),controlled:certified('controlled-production')};
}
