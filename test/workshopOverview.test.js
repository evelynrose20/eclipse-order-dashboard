import test from 'node:test';
import assert from 'node:assert/strict';
import {workshopOverview} from '../src/workshopOverview.js';
import {readFile} from 'node:fs/promises';
test('overview counts harvestable beds, available stock, and eligible recipes',()=>{
 const data={plots:[{growth:100,health:40,cared_today:true},{growth:100,health:20},{growth:50,health:100}],materials:[{id:'herb',quantity:'3'},{id:'ore',quantity:0}]};
 const recipes=[{minimum_level:2,inputs:[{material_id:'herb',quantity:3}]},{minimum_level:3,inputs:[{material_id:'herb',quantity:1}]},{inputs:[{material_id:'ore',quantity:1}]}];
 assert.deepEqual(workshopOverview({data,recipes,hasCharacter:true,characterLevel:2,zones:[{enabled:true,minimum_level:2},{enabled:false,minimum_level:1}]}),{harvestReady:1,planted:3,needsCare:2,availableZones:1,readyRecipes:1,recipeCount:3,stockedMaterials:1,totalStock:3});
});
test('overview handles loading and no active character',()=>{assert.equal(workshopOverview({data:null}).readyRecipes,0);assert.equal(workshopOverview({data:null}).harvestReady,0)});
test('workshop defaults to overview and keeps administration gated',async()=>{
 const source=await readFile(new URL('../src/Workshop.jsx',import.meta.url),'utf8');
 assert.ok(source.includes("initialTab='overview'"));
 assert.ok(source.includes("useState(initialTab)"));
 assert.ok(source.includes("tab==='admin'&&command"));
 assert.ok(source.includes("const command=canManage&&!readOnly"));
 for(const endpoint of ['/workshop/gather','/workshop/craft','/workshop/encounters','/workshop/catalog/materials'])assert.ok(source.includes(endpoint));
});
