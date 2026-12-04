import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createBattleLive,isBattleMutation} from '../src/battle-live.js';
class Response extends EventEmitter{
 frames=[];writableEnded=false;destroyed=false;
 writeHead(status,headers){this.status=status;this.headers=headers}
 write(frame){this.frames.push(frame);return true}
 end(){this.writableEnded=true}
}
test('live stream denies anonymous sessions and broadcasts invalidation only',async()=>{
 const live=createBattleLive({authorize:async(_,req)=>req.actor||null});
 const denied=new Response();assert.equal((await live.connect({}, {},denied,{})).status,401);
 const a=new Response(),b=new Response();
 await live.connect({}, {actor:{id:'a'}},a,{});await live.connect({}, {actor:{id:'b'}},b,{});
 assert.equal(a.headers['Content-Type'],'text/event-stream; charset=utf-8');
 live.publish();assert.deepEqual(a.frames,['event: refresh\ndata: 1\n\n','event: refresh\ndata: 1\n\n']);assert.deepEqual(a.frames,b.frames);
 a.emit('close');live.publish();assert.equal(a.frames.length,2);assert.equal(b.frames.length,3);live.close();assert.equal(b.writableEnded,true);
});
test('only successful encounter mutations trigger refresh',()=>{
 assert.equal(isBattleMutation('POST','/combatants/a/move',200),true);
 assert.equal(isBattleMutation('POST','/encounters/a/maps',200),true);
 assert.equal(isBattleMutation('POST','/encounters/a/maps',403),false);
 assert.equal(isBattleMutation('GET','/encounters',200),false);
 assert.equal(isBattleMutation('POST','/factions',200),false);
});
