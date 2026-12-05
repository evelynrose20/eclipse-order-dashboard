import test from 'node:test';
import assert from 'node:assert/strict';
import {vitaInspectionPass,vitaInspectionThreshold} from '../src/vita-manufacturing.js';
import {vitaItemUnlocked,vitaSellable,VITA_CONTROLLED_ITEMS,VITA_CONTROLLED_SPECIAL} from '../src/vita-catalog.js';

const all={basic:true,special:true,applied:true,controlled:true};
const withoutVII={...all,controlled:false};
const withoutV={...all,special:false};

test('premium VITA crafting stays hidden until Controlled Production is approved',()=>{
 for(const id of ['vita-build-serum-base','vita-form-tonic','vita-fill-tonic','vita-pack-tonic','vita-certified-tonic'])
  assert.equal(vitaItemUnlocked(id,withoutVII),false,id);
 for(const id of ['vita-build-serum-base','vita-form-tonic','vita-fill-tonic','vita-pack-tonic','vita-certified-tonic'])
  assert.equal(vitaItemUnlocked(id,all),true,id);
 assert.ok(VITA_CONTROLLED_ITEMS.size>30);
});
test('specialist production cannot bypass VITA V classification research',()=>{
 for(const id of ['vita-build-barrier','vita-form-dressing','vita-packed-serum','vita-certified-garden']){
  assert.ok(VITA_CONTROLLED_SPECIAL.has(id),id);
  assert.equal(vitaItemUnlocked(id,withoutV),false,id);
  assert.equal(vitaItemUnlocked(id,all),true,id);
 }
 assert.equal(vitaItemUnlocked('vita-form-tonic',withoutV),true);
});
test('only quality-released final consignments can be sold',()=>{
 for(const id of ['vita-packed-tonic','vita-tonic-blend','vita-assay-reagent','vita-qc-rejects'])
  assert.equal(vitaSellable(id,all),false,id);
 for(const id of ['vita-certified-tonic','vita-certified-dressing','vita-certified-garden','vita-certified-serum'])
  assert.equal(vitaSellable(id,all),true,id);
 assert.equal(vitaSellable('vita-certified-serum',withoutV),false);
 assert.equal(vitaSellable('vita-certified-tonic',withoutVII),false);
});
test('higher crafting grades improve fictional QC chance without guaranteed normal approval',()=>{
 assert.equal(vitaInspectionThreshold('normal'),76);
 assert.equal(vitaInspectionThreshold('fine'),85);
 assert.equal(vitaInspectionThreshold('superior'),92);
 assert.equal(vitaInspectionThreshold('exceptional'),97);
 assert.equal(vitaInspectionThreshold('masterwork'),100);
 assert.equal(vitaInspectionPass('normal',77),false);
 assert.equal(vitaInspectionPass('normal',76),true);
 assert.equal(vitaInspectionPass('masterwork',100),true);
 assert.equal(vitaInspectionPass('fake',1),false);
 assert.equal(vitaInspectionPass('fine',101),false);
});
