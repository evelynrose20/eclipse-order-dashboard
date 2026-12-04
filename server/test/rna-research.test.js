import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePlan,canReadProject,elapsed,phaseReady} from '../src/rna-research.js';
test('custom phases allow optional time and dice but reject invalid limits',()=>{
 assert.deepEqual(normalizePlan([{title:' Survey ',days:0,objectives:[' Find relic '],rolls:false}]),[{title:'Survey',days:0,objectives:['Find relic'],rolls:false}]);
 assert.equal(normalizePlan([{title:'Test',days:-1,objectives:[]}]),null);
 assert.equal(normalizePlan([]),null);
});
test('private records remain private even for other RNA members',()=>{
 const p={owner_id:'a',visibility:'private'};
 assert.equal(canReadProject(p,{id:'a'},false),true);
 assert.equal(canReadProject(p,{id:'b'},true),false);
 assert.equal(canReadProject({...p,visibility:'rna'},{id:'b'},false),false);
 assert.equal(canReadProject({...p,visibility:'rna'},{id:'b'},true),true);
});
test('research phases require both elapsed time and successful objectives',()=>{
 const phase={days:1,objectives:['Survey']};
 assert.equal(phaseReady(phase,86400,[{objective_index:0,success:0}]),false);
 assert.equal(phaseReady(phase,86399,[{objective_index:0,success:1}]),false);
 assert.equal(phaseReady(phase,86400,[{objective_index:0,success:1}]),true);
 assert.equal(phaseReady({days:0,objectives:[]},0,[]),true);
 assert.equal(elapsed({state:'paused',elapsed_seconds:10,active_since:new Date(0)},100000),10);
});
