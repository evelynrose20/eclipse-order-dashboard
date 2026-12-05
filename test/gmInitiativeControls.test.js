import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('individual initiative is GM-only and updates actual combatant order',()=>{
 const route=read('server/src/encounters.js');
 const block=route.slice(route.indexOf("if(action==='initiative-roll'"),route.indexOf("if(!director&&!(action==='turn'"));
 assert.match(block,/if\(!director\)return err\(403,'director_required'\)/);
 assert.match(block,/event.status!=='draft'/);
 assert.match(block,/randomInt\(1,21\)/);
 assert.match(block,/UPDATE order_combatants SET initiative=/);
});
test('initiative sidebar exposes roll all and individual rolls only in preparation for GM',()=>{
 const ui=read('src/PlayerBattleView.jsx');
 assert.match(ui,/canDirect&&!readOnly&&encounter.status==='draft'&&<button/);
 assert.match(ui,/Roll all initiative/);
 assert.match(ui,/rollInitiative\(c\)/);
 assert.match(read('src/localApi.js'),/initiative-roll/);
});
