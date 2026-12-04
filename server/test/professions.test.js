import test from 'node:test';
import assert from 'node:assert/strict';
import {professionProgress,MAX_PROFESSION_XP,craftProfession,awardProfession} from '../src/professions.js';
test('profession XP thresholds and cap',()=>{
 assert.deepEqual(professionProgress(0),{level:1,xp:0,next_xp:50});
 assert.deepEqual(professionProgress(50),{level:2,xp:0,next_xp:100});
 assert.equal(professionProgress(149).level,2);
 assert.equal(professionProgress(150).level,3);
 assert.equal(professionProgress(MAX_PROFESSION_XP).level,20);
 assert.equal(professionProgress(99999).level,20);
});
test('configured craft uses profession level instead of adventure level',async()=>{
 const rule={profession_id:'alchemist',required_level:2,xp_reward:10};
 const mock=xp=>({execute:async(sql)=>[[...(sql.includes('fc_profession_blueprints')?[rule]:xp===null?[]:[{xp}])]]});
 assert.equal((await craftProfession(mock(null),'recipe','tonic','character',20,1)).allowed,false);
 assert.equal((await craftProfession(mock(0),'recipe','tonic','character',20,1)).allowed,false);
 assert.equal((await craftProfession(mock(50),'recipe','tonic','character',1,20)).allowed,true);
});
test('XP award uses server-configured reward and cap',async()=>{
 const calls=[];const conn={execute:async(sql,args)=>{calls.push(args);return [[{xp:50}]]}};
 const result=await awardProfession(conn,'character',{profession_id:'alchemist',xp_reward:10},5);
 assert.deepEqual(calls[0],[MAX_PROFESSION_XP,50,'character','alchemist']);
 assert.equal(result.level,2);
});
