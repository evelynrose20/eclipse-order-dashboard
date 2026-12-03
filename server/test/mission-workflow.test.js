import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encounterRoute} from '../src/encounters.js';

const actorId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sceneId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const request=body=>({method:'POST',headers:{authorization:'Bearer '+'T'.repeat(48)},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify(body))}});
function fixture(status){
 const event={id:sceneId,created_by:actorId,status,archived_at:null,themes:'[]'};
 const updates=[];
 return {event,updates,pool:{async execute(sql,args){
  if(sql.startsWith('SELECT a.id'))return [[{id:actorId,account_role:'domina'}]];
  if(sql.startsWith('SELECT * FROM order_encounters WHERE'))return [[event]];
  if(sql.startsWith('UPDATE order_encounters SET status=')){updates.push(sql);return [{affectedRows:1}]}
  throw new Error('Unexpected SQL: '+sql);
 }}};
}
test('mission cannot finish while still in draft',async()=>{
 const {pool,updates}=fixture('draft');
 const response=await encounterRoute(pool,request({action:'finish'}),'/encounters/'+sceneId+'/turn');
 assert.equal(response.status,409);assert.equal(response.body.error,'start_event_before_finishing');
 assert.equal(updates.length,0);
});
test('mission can finish once and cannot be reopened to grant repeat XP',async()=>{
 const {pool,event,updates}=fixture('active');
 const finished=await encounterRoute(pool,request({action:'finish'}),'/encounters/'+sceneId+'/turn');
 assert.equal(finished.status,200);assert.equal(updates.length,1);
 event.status='completed';
 const reopening=await encounterRoute(pool,request({state:'active'}),'/encounters/'+sceneId+'/state');
 assert.equal(reopening.status,409);assert.equal(updates.length,1);
 const again=await encounterRoute(pool,request({action:'finish'}),'/encounters/'+sceneId+'/turn');
 assert.equal(again.status,409);assert.equal(updates.length,1);
});
test('mission debrief previews stat changes before committing XP',()=>{
 const ui=readFileSync(new URL('../../src/EventXPRewards.jsx',import.meta.url),'utf8');
 const board=readFileSync(new URL('../../src/EventBoard.jsx',import.meta.url),'utf8');
 assert.match(ui,/previewEventXp\(event\.id,chosen,Number\(amount\)\)/);
 assert.match(ui,/Confirm XP award/);
 assert.match(ui,/preview\.after\.class_features/);
 assert.match(ui,/listEventXpAwards/);
 assert.match(board,/event\.status==='completed'/);
 assert.doesNotMatch(board,/event\.status==='finished'/);
});
