import test from 'node:test';
import assert from 'node:assert/strict';
import {graphErrors,playerScene,resolveChoice} from '../src/encounter-graph.js';
const n=(id,type,choices=[])=>({id,type,title:id,text:'Story',speaker:'',choices});
const graph={start:'start',nodes:[n('start','choice',[{label:'Continue',target:'end'}]),n('end','end')]};
test('published graphs require reachable endings and valid connections',()=>{
 assert.deepEqual(graphErrors(graph,{publish:true}),[]);
 assert.ok(graphErrors({...graph,nodes:[...graph.nodes,n('hidden','end')]},{publish:true}).length);
 assert.ok(graphErrors({start:'start',nodes:[n('start','choice',[{label:'Loop',target:'start'}])]},{publish:true}).length);
 assert.ok(graphErrors({start:'start',nodes:[n('start','choice',[{label:'Missing',target:'other'}])]},{publish:true}).length);
});
test('player scenes never disclose future targets or hidden nodes',()=>{
 assert.deepEqual(playerScene(graph,'start'),{title:'start',text:'Story',speaker:'',type:'choice',choices:[{index:0,label:'Continue'}]});
 assert.equal(playerScene(graph,'missing'),null);
});

test('automatic branches cannot be selected directly by the player',()=>{const choices=[{target:'yes',weight:1},{target:'no',weight:3}];assert.equal(resolveChoice({type:'roll',dc:10,choices},0,{},()=>0).choice.target,'no');assert.equal(resolveChoice({type:'roll',dc:10,choices},1),null);assert.equal(resolveChoice({type:'condition',operator:'flag',flag:'toString',choices},0,{}).choice.target,'no');assert.equal(resolveChoice({type:'random',choices},0,{},()=>.9).choice.target,'no')});

test('grouped outcome validation rejects unknown actions and decline penalties',()=>{const end=n('end','end');const start=n('start','choice',[{label:'Continue',target:'end',actions:[{type:'flag',flag:'quest_done'}]}]);assert.deepEqual(graphErrors({start:'start',nodes:[start,end]},{publish:true}),[]);start.choices[0].actions=[{type:'unknown'}];assert.ok(graphErrors({start:'start',nodes:[start,end]}).length);const consent=n('start','consent',[{label:'Accept',target:'end'},{label:'Decline',target:'end',actions:[{type:'damage',amount:5}]}]);assert.ok(graphErrors({start:'start',nodes:[consent,end]}).length)});
