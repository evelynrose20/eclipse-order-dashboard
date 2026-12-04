import test from 'node:test';
import assert from 'node:assert/strict';
import {craftQuality,advancedGate,recordCraftQuality} from '../src/advanced-crafting.js';
test('quality responds to mastery and station level',()=>{
 assert.equal(craftQuality(1,1,1),'normal');
 assert.equal(craftQuality(1,1,55),'fine');
 assert.equal(craftQuality(1,1,80),'superior');
 assert.equal(craftQuality(1,1,100),'exceptional');
 assert.equal(craftQuality(20,5,100),'masterwork');
});
test('unconfigured recipes stay available',async()=>{
 assert.equal((await advancedGate({execute:async()=>[[]]},'recipe','iron','character')).allowed,true);
});
test('knowledge and operational station are enforced',async()=>{
 const rule={discovery:'study',station_id:'forge',station_level:2,quality_enabled:1};
 const conn=(known,station)=>({execute:async sql=>[sql.includes('fc_research_blueprints')?[]:sql.includes('fc_advanced_blueprints')?[rule]:sql.includes('character_blueprint_knowledge')?known?[{character_id:'character'}]:[]:[station]]});
 assert.equal((await advancedGate(conn(false,{level:2,enabled:1}),'recipe','iron','character')).error,'blueprint_not_learned');
 assert.equal((await advancedGate(conn(true,{level:1,enabled:1}),'recipe','iron','character')).error,'crafting_station_required');
 assert.equal((await advancedGate(conn(true,{level:2,enabled:0}),'recipe','iron','character')).error,'crafting_station_required');
 assert.equal((await advancedGate(conn(true,{level:2,enabled:1}),'recipe','iron','character')).allowed,true);
});
test('quality log is optional and records the actual output quantity',async()=>{
 const calls=[];const conn={execute:async(sql,args)=>{calls.push(args);return [[]]}};
 assert.equal(await recordCraftQuality(conn,{rule:null},'recipe','iron','character',5),null);
 assert.equal(calls.length,0);
 const quality=await recordCraftQuality(conn,{rule:{quality_enabled:1},stationLevel:3},'recipe','iron','character',5,10);
 assert.deepEqual(calls[0],['character','recipe','iron',5,quality,null]);
});

test('RNA review approval is required before crafting',async()=>{const conn={execute:async()=>[[{state:'pending'}]]};assert.equal((await advancedGate(conn,'recipe','iron','character')).error,'research_not_approved')});
