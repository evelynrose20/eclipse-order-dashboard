import test from 'node:test';import assert from 'node:assert/strict';import {vampireStatus,vampireAction} from '../src/vampire.js';
const now=Date.parse('2026-12-03T12:00:00Z');
const sheet={subclass_id:'vampire',blood_thirst:20,blood_thirst_at:new Date(now-10*3600000).toISOString(),hp:10,max_hp:20,class_id:'paladin'};
test('thirst increases with elapsed time and caps at 100',()=>{assert.equal(vampireStatus(sheet,now).thirst,30);assert.equal(vampireStatus(sheet,now+100*3600000).thirst,100);assert.equal(vampireStatus({},now),null)});
test('feeding reduces thirst without changing the primary job',()=>{const result=vampireAction(sheet,'feed',now).sheet;assert.equal(result.blood_thirst,5);assert.equal(result.class_id,'paladin');assert.equal(vampireAction(result,'feed',now).error,'blood_thirst_too_low')});
test('blood recovery heals limited HP and consumes thirst capacity',()=>{const result=vampireAction(sheet,'recover',now).sheet;assert.equal(result.hp,13);assert.equal(result.blood_thirst,50);assert.equal(vampireAction(result,'recover',now).error,'too_thirsty_to_recover')});
