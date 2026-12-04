import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('family and construction are reachable from the household navigation',()=>{
 const nav=read('src/OrderNavigation.jsx'),workspace=read('src/LocalWorkspace.jsx');
 assert.match(nav,/family:'characters'/);
 assert.match(nav,/construction:'activities'/);
 assert.match(workspace,/\['construction','Construction & Restoration'/);
 assert.match(workspace,/\['family','Family & Care'/);
});
test('household confirmation uses a native dialog instead of browser prompts',()=>{
 assert.match(read('src/HouseholdConfirm.jsx'),/showModal\(\)/);
 for(const name of ['ConstructionProjects','HouseholdSupply','WorkshopCommissions','BloodProduction','Workshop','LocalWorkspace','Treasury']){
  const s=read('src/'+name+'.jsx');
  assert.doesNotMatch(s,/window\.confirm\(/);
  assert.match(s,/\{confirmationDialog\}/);
 }
});
test('property creation no longer loads retired depot sources',()=>{
 const ui=read('src/EnterpriseMarket.jsx');
 assert.doesNotMatch(ui,/request\('\/fronts\/property-sources'\)/);
 assert.match(ui,/Use household materials only/);
});
test('food, population and donor registers share estate navigation and workforce',()=>{
 assert.match(read('src/LocalWorkspace.jsx'),/setWorkshopStart\('provisions'\)/);
 assert.match(read('src/ManorProvisions.jsx'),/harvest_quantity/);
 const server=read('server/src/manor.js');
 assert.match(server,/r.assignment='agriculture'/);
 assert.match(server,/h.fed_day=UTC_DATE\(\)/);
});
