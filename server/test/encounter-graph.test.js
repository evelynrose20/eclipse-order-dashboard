import test from 'node:test';
import assert from 'node:assert/strict';
import {graphErrors,playerScene} from '../src/encounter-graph.js';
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
