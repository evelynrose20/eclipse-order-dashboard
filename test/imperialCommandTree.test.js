import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ORDER_BRANCHES} from '../src/hydraBranches.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const site=read('src/PublicSite.jsx');
const css=read('src/imperial-coc.css');
const ranks=read('server/sql/136_garlean_ranks_and_senate_name.sql');
const setup=read('server/src/setup-local.js');
const admin=read('src/LocalWorkspace.jsx');
const servitude=read('src/servitudeRanks.js');

test('public command presentation uses two founding branches and clearance tiers',()=>{
 assert.deepEqual(ORDER_BRANCHES.map(b=>[b.name,b.lead]),[['RNA','Master Researcher'],['The Thorn','Thornkeeper']]);
 assert.match(site,/ORDER_BRANCHES\.map/);
 assert.ok(read('src/hydraClearances.js').includes('The Two Sovereigns'));
 for(const cls of ['hydra-clearance-grid','hydra-branches','hydra-clearance-card'])assert.ok(site.includes(cls),cls);
 assert.match(site,/PLAYER-FOUNDED/);
 assert.match(site,/Vampire Thralls/);
 assert.match(admin,/ORDER_BRANCHES\.map/);
 assert.match(admin,/rna_rank/);
 assert.match(admin,/thorn_rank/);
 assert.doesNotMatch(admin,/golden_claws:'House Enterprises'/);
});
test('imperial ranks preserve stable IDs and five specimen grades are a separate classification',()=>{
 for(const code of ['grand_viper','inner_council','hatchling','high_serpent','high_fang','goldkeeper','high_claw','keepers_apprentice','high_steward','freshscales','voidscales'])
  assert.match(ranks,new RegExp("WHEN '"+code+"' THEN"));
 assert.match(ranks,/WHERE track IN \('leadership','snakes','fangs','golden_claws','household','membership'\)/);
 assert.doesNotMatch(ranks,/UPDATE account_order_ranks|UPDATE character_order_ranks|WHERE track='servitude'/);
 assert.match(setup,/136_garlean_ranks_and_senate_name\.sql/);
 assert.match(site,/Vampire Thralls/);
 assert.match(read('server/sql/134_imperial_command_hierarchy.sql'),/WHEN 'domina' THEN 'Imperatrix'/);
 assert.match(ranks,/Primus Frumentarius/);
 assert.match(ranks,/Legatus Legionis/);
 assert.match(ranks,/Primus Architectus Magiteci/);
 assert.match(servitude,/Specimen Grade V/);
 assert.match(setup,/137_specimen_classification\.sql/);
});
