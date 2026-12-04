import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('infirmary is reachable in member and staff navigation and uses shared item picker',()=>{
 const workspace=read('src/LocalWorkspace.jsx'),nav=read('src/OrderNavigation.jsx'),ui=read('src/Infirmary.jsx');
 assert.match(workspace,/\['infirmary','The Infirmary'/);assert.match(nav,/infirmary:'characters'/);assert.match(ui,/<MaterialPicker/);assert.match(ui,/readOnly/);assert.match(ui,/Approve findings/);assert.match(ui,/Revoke/);
});