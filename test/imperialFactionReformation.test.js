import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const homepage=read('src/PublicSite.jsx');
const chronicles=read('src/PublicChronicles.jsx');
const workspace=read('src/LocalWorkspace.jsx');
const navigation=read('src/OrderNavigation.jsx');
const enterprises=read('src/Fronts.jsx');
const world=read('src/WorldAdministration.jsx');
const app=read('App.jsx');
const routes=read('scripts/generate-static-routes.mjs');

test('public identity is a vampire family and organization, not a criminal syndicate',()=>{
 assert.match(homepage,/a vampire house built on blood, loyalty, and secrets/i);
 assert.match(homepage,/<em>Bound by choice\.<\/em>/);
 assert.match(homepage,/Your character has ambitions, loyalties, and something to lose/);
 assert.doesNotMatch(homepage,/criminal syndicate|criminal enterprise|criminal families|underworld|smugglers/i);
});

test('current public chronicles retain established history sections without obsolete origins',()=>{
 assert.doesNotMatch(chronicles,/The Remaining Bloodline|The Hidden House|The Oath and Its Price/);
 assert.match(chronicles,/fetch\(API\+'\/lore\/public'/);
 assert.match(chronicles,/e\.published&&!LEGACY_PUBLIC_IDS\.has\(e\.id\)/);
 assert.match(chronicles,/The record awaits its first published chapter/);
 assert.doesNotMatch(homepage+chronicles.replaceAll('origins-thirteenth','').replaceAll('yanxia-order',''),/Elira|Thirteenth|Yanxia/i);
});

test('member portal exposes enterprises but retains existing API and record identifiers',()=>{
 assert.match(workspace,/\['fronts','House Enterprises'/);
 assert.match(navigation,/THE HYDRA FAMILY/);
 assert.match(enterprises,/<h2>House Enterprises<\/h2>/);
 assert.match(enterprises,/request\('\/fronts'/);
 assert.match(enterprises,/directory\.fronts/);
 assert.match(enterprises,/order_share_percent/);
});

test('world administration preserves distinct control and occupation and retired venue stays off routes',()=>{
 assert.match(world,/Control and occupation remain separate/);
 assert.match(app,/if\(memberRoute\)return <LocalAccounts\/>/);
 assert.doesNotMatch(app,/return <VenueSite\/>/);
 assert.doesNotMatch(routes,/route: '\/venue/);
});
