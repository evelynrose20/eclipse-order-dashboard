import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('World Administration is retired while factions and household supply remain reachable',async()=>{
 const workspace=await read('src/LocalWorkspace.jsx'),nav=await read('src/OrderNavigation.jsx'),server=await read('server/src/server.js');
 assert.doesNotMatch(workspace,/WorldAdministration|\['world','World Administration'/);
 assert.match(workspace,/\['factions','Factions of the realm'/);
 assert.match(workspace,/\['freight','Supply & Procurement'/);
 assert.match(nav,/COMMERCE & SUPPLIES/);
 assert.match(nav,/factions:'economy'/);
 assert.doesNotMatch(nav,/WORLD & TERRITORY/);
 assert.doesNotMatch(server,/settlementTick|runSettlementSimulation|runIndustryAutomation/);
 assert.match(server,/world_administration_retired/);
 assert.match(server,/await manorRoute/);
});
test('event-linked construction and manor provisioning remain accessible',async()=>{
 const workspace=await read('src/LocalWorkspace.jsx'),workshop=await read('src/Workshop.jsx'),residents=await read('src/HouseholdResidents.jsx');
 assert.match(workspace,/tab==='construction'&&<ConstructionProjects/);
 assert.match(workspace,/onOpenConstruction=\{id=>\{setConstructionEventId\(id\);setTab\('construction'\)/);
 assert.match(workshop,/tab==='provisions'&&<ManorProvisions/);
 assert.match(residents,/<ManorProvisions/);
});
