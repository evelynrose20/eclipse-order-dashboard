import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('map object palette is non-modal and independent of board layout',()=>{
 const map=read('BattleMap.jsx'),css=read('battlemap.css');
 assert.match(map,/aria-modal="false"/);
 assert.match(map,/onPointerDown=\{beginWindowDrag\}/);
 assert.match(map,/onPointerMove=\{moveWindow\}/);
 assert.match(map,/setPointerCapture\(e.pointerId\)/);
 assert.match(map,/overlays:tactical.overlays.filter\(\(_,j\)=>j!==i\)/);
 assert.doesNotMatch(map,/overlayDialog.current.*showModal/);
 assert.match(css,/\.tabletop-floating-tools\{position:fixed/);
});
