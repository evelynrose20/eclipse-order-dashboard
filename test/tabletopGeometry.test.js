import test from 'node:test';
import assert from 'node:assert/strict';
import {containsOverlay,visiblePosition,validateTacticalState} from '../server/src/tactical-state.js';
const shape=(kind,x,y,ex,ey)=>({kind,x,y,ex,ey,hidden:false});
test('circle, donut and cone use scaled grid geometry',()=>{
 assert.equal(containsOverlay(shape('circle',.5,.5,.7,.5),{x:.5,y:.6},20,10),true);
 assert.equal(containsOverlay(shape('donut',.5,.5,.7,.5),{x:.5,y:.5},20,10),false);
 assert.equal(containsOverlay(shape('cone',.5,.5,.7,.5),{x:.4,y:.5},20,10),false);
});
test('walls and fog block visibility',()=>{
 const observer={x:.2,y:.5,vision:20},p={x:.8,y:.5};
 assert.equal(visiblePosition(p,[observer],{lighting:true,overlays:[]},10,10),true);
 assert.equal(visiblePosition(p,[observer],{lighting:true,overlays:[shape('wall',.5,.1,.5,.9)]},10,10),false);
 assert.equal(visiblePosition(p,[observer],{lighting:false,overlays:[shape('fog',.7,.4,.9,.6)]},10,10),false);
});
test('advanced token metadata is bounded and invalid formulas rejected',()=>{
 const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',meta={portrait:'',size:1,facing:0,mp:5,maxMp:10,initiativeBonus:3,vision:8,effects:[{name:'Burning',until:3}],abilities:[{name:'Strike',kind:'attack',formula:'1d20+4'}]};
 const value={snap:false,unit:'yalms',scale:1,overlays:[],tokens:{[id]:meta}};
 assert.equal(validateTacticalState(value).tokens[id].initiativeBonus,3);
 assert.equal(validateTacticalState({...value,tokens:{[id]:{...meta,mp:11}}}),null);
 assert.equal(validateTacticalState({...value,tokens:{[id]:{...meta,abilities:[{name:'Invalid',kind:'attack',formula:'1000d20'}]}}}),null);
});
