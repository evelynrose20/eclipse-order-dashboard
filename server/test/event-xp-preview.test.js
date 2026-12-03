import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('staff preview is routed and requires the same event eligibility checks as awards',()=>{
 const router=source('src/server.js'),xp=source('src/event-xp.js');
 assert.match(router,/xp\(\?:-preview\)\?/);
 assert.match(xp,/action==='xp-preview'/);
 assert.match(xp,/if\(!gm\(actor,event\)\)/);
 assert.match(xp,/event\.status!=='completed'/);
 assert.match(xp,/character_not_in_event/);
 assert.match(xp,/event_xp_already_awarded/);
});
test('preview returns before and after without writing a character or reward',()=>{
 const xp=source('src/event-xp.js');
 const preview=xp.split("if(action==='xp-preview'){")[1].split(' const connection=await pool.getConnection();')[0];
 assert.match(preview,/applyExperience\(old,amount/);
 assert.match(preview,/return ok\(\{amount,before:/);
 assert.doesNotMatch(preview,/INSERT INTO|UPDATE characters|commit\(/);
});
