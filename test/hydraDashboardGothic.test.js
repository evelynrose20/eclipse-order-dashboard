import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const theme=read('src/hydra-dashboard-gothic.css');
const workspace=read('src/LocalWorkspace.jsx');
const login=read('src/LocalAccounts.jsx');
test('Hydra gothic design is loaded for staff and member routes without affecting public site',()=>{
 assert.match(workspace,/import '\.\/hydra-dashboard-gothic\.css'/);
 assert.match(login,/import '\.\/hydra-dashboard-gothic\.css'/);
 assert.match(theme,/\.app-shell\.eo-local/);
 assert.match(theme,/\.eo-local:not\(\.app-shell\) \.eo-auth-card/);
 assert.doesNotMatch(read('src/PublicSite.jsx'),/hydra-dashboard-gothic/);
});
test('dashboard chrome has ancestral-house typography and shared surfaces across major systems',()=>{
 for(const selector of ['.order-nav-brand','.page-intro','.dossier-hero','.wa-panel','.wa-industry','.wdi-root','.freight-root','.eo-tradeboard','.fc-workshop','.encounter-studio','.order-event-board','.gov-root','.sen-root','.eo-fronts','.eo-treasury','.eo-construction']){
  assert.ok(theme.includes(selector),selector);
 }
 for(const token of ["'Cormorant Garamond'","'Cinzel'","#c6a16a","#080808"])assert.ok(theme.includes(token),token);
});
test('gothic dashboard does not recolor terrain, faction/unit condition or world data',()=>{
 assert.match(theme,/No global overrides for terrain, units, statuses/);
 assert.doesNotMatch(theme,/\.map-token\.ally\s*\{|\.map-token\.enemy\s*\{/);
 assert.match(read('src/WorldAdministration.jsx'),/weather_mode:'garlean_seasonal'/);
 assert.match(workspace,/request\('\/admin\/accounts'\)/);
 assert.doesNotMatch(workspace,/request\('\/admin\/order-ranks'\)/);
});
test('active member entrypoints no longer advertise the old imperial organization',()=>{
 assert.match(login,/THE HOUSE OPENS ITS DOORS/);
 assert.doesNotMatch(login,/THE IMPERIUM AWAITS/);
 assert.match(read('src/WorldAdministration.jsx'),/HYDRA · HOUSEHOLD TERRITORY ARCHIVES/);
 assert.match(read('src/Treasury.jsx'),/HYDRA · HOUSEHOLD LEDGER/);
 assert.match(read('src/Fronts.jsx'),/<h2>House Enterprises<\/h2>/);
 assert.match(read('src/Workshop.jsx'),/The Household Workshop/);
 assert.match(read('src/SenateChamber.jsx'),/HYDRA · HOUSEHOLD COUNCIL REGISTRY/);
});
