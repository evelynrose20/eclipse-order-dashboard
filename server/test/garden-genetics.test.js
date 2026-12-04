import test from 'node:test';
import assert from 'node:assert/strict';
import {inheritCultivar,gardenStage,harvestYield} from '../src/garden-genetics.js';
const a={material_id:'duskbloom',generation:2,vigor:50,hardiness:60,fertility:70,environment:'cool',growth_rate:5,base_yield:4};
const b={...a,material_id:'silverleaf',generation:1,vigor:80,environment:'warm',growth_rate:9,base_yield:8};
test('offspring inherits bounded average traits and generation',()=>{const c=inheritCultivar(a,b,(min,max)=>min===1?100:0);assert.equal(c.generation,3);assert.equal(c.vigor,65);assert.equal(c.growth_rate,7);assert.equal(c.base_yield,6);assert.equal(c.mutation,'');assert.equal(c.material_id,b.material_id)});
test('rare mutation is capped',()=>{const c=inheritCultivar({...a,vigor:99},{...b,vigor:99},(min,max)=>min===1?1:min===-3?3:0);assert.equal(c.vigor,100);assert.equal(c.mutation,'vigor')});
test('legacy yield and environment penalty',()=>{assert.equal(harvestYield(2,90,null),7);assert.ok(harvestYield(2,90,{...a,bed_environment:'cool'})>harvestYield(2,90,{...a,bed_environment:'warm'}))});
test('stage thresholds',()=>{assert.deepEqual([0,15,40,75,100].map(gardenStage),['seedling','sprout','vegetative','flowering','mature'])});
