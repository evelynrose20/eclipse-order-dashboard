import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const publicSite=read('src/PublicSite.jsx');
const clearances=read('src/hydraClearances.js');
const chronicles=read('src/PublicChronicles.jsx');
const gothic=read('src/hydra-public-home.css');
const theme=read('src/imperial-theme.css');

test('public identity is the secluded Doman household, never New Cassia or the Imperium',()=>{
 assert.match(publicSite,/DOMA · THE MOUNTAIN SANCTUARY/);
 assert.match(publicSite,/You need not share its bloodline/);
 assert.doesNotMatch(publicSite,/New Cassia|Imperium Noctis|THE NATURE OF THE IMPERIUM/i);
 assert.doesNotMatch(chronicles,/New Cassia|From Imperial Legacy|THE IMPERIUM'S CHRONICLE/i);
 assert.match(chronicles,/LEGACY_PUBLIC_IDS/);
});

test('two founding branches and expandable household do not mutate server roles',async()=>{
 const {ORDER_BRANCHES}=await import('../src/hydraBranches.js');
 assert.deepEqual(ORDER_BRANCHES.map(b=>b.name),['RNA','The Thorn']);
 assert.match(publicSite,/import \{ORDER_BRANCHES\} from '\.\/hydraBranches\.js'/);
 const household=read('src/HouseholdAffairs.jsx');
 assert.match(household,/import \{ORDER_BRANCHES\} from '\.\/hydraBranches\.js'/);
 assert.match(household,/ORDER_BRANCHES\.map/);
 assert.doesNotMatch(household,/The Veil/);
 assert.match(publicSite,/PLAYER-FOUNDED/);
 assert.match(publicSite,/HYDRA_CLEARANCES as CLEARANCES/);
 for(let i=1;i<=10;i++)assert.match(clearances,new RegExp("'"+String(i).padStart(3,'0')+"'"));
 assert.match(publicSite,/best discovered in-character/);
 assert.doesNotMatch(publicSite,/The Taken|The Bound|The Attendant|The Devoted|The Aspirant|The Second Birth|THRALL_PATH/);
 assert.match(publicSite,/limits and outcome agreed on beforehand/);
});

test('gothic home overrides industrial feature cards and estate silhouette',()=>{
 assert.match(gothic,/\.order-public \.public-play-details article/);
 assert.match(gothic,/\.order-public \.public-estate-card/);
 assert.match(gothic,/clip-path:none/);
 assert.match(gothic,/\.hydra-clearance-grid/);
 assert.match(theme,/--imperial-heading:'Cormorant Garamond'/);
 assert.match(theme,/\.eo-local\.app-shell \.panel/);
});

test('ordinary membership shows gothic Petitioner and Nightsworn titles with a two-week trial',()=>{
 assert.match(publicSite,/MEMBERSHIP · THE HOUSEHOLD OATH/);
 assert.match(publicSite,/Petitioner <em>→<\/em> Nightsworn/);
 assert.match(publicSite,/two-week trial/);
 assert.match(publicSite,/household review/);
 assert.match(publicSite,/Membership remains separate from household clearance/);
 assert.match(publicSite,/two-week trial as a Petitioner/);
});

test('thrall invitation describes player-directed snatch RP without publishing secret rites',()=>{
 assert.match(publicSite,/planned snatch RP/);
 assert.match(publicSite,/limits and outcome agreed on beforehand/);
 assert.match(publicSite,/best discovered in-character/);
 assert.doesNotMatch(publicSite,/No additional branch exists yet/);
 assert.doesNotMatch(publicSite,/The Second Birth|The Taken|The Bound|The Attendant|The Devoted|The Aspirant/);
});

test('home uses gothic household history and invitation rather than the imperial Eclipse poster',()=>{
 assert.match(publicSite,/A HOUSE KEPT IN SHADOW/);
 assert.match(publicSite,/hydra-history-arch/);
 assert.match(publicSite,/THE HOUSE OF HYDRA/);
 assert.match(publicSite,/Bound by blood\. Kept in shadow\./);
 assert.match(publicSite,/AN INVITATION TO THE HOUSE/);
 assert.match(publicSite,/ON TONE\./);
 assert.doesNotMatch(publicSite,/THE ECLIPSE<br\/>ENDURES|THE SERPENT · THE ECLIPSE|Under the eclipse/);
 assert.match(gothic,/\.hydra-history-arch/);
 assert.match(gothic,/\.order-public \.public-fit-card/);
 assert.match(gothic,/\.order-public \.public-footer p/);
 const baseTheme=read('src/imperial-theme.css');
 assert.doesNotMatch(baseTheme,/content:'XIII'/);
 assert.doesNotMatch(baseTheme,/\.order-public \.public-fit-card\{[^}]*clip-path:polygon/);
});

test('legacy rank IDs remain stable while member pages use gothic titles',async()=>{
 const {displayHydraRank}=await import('../src/hydraMembershipTitles.js');
 assert.equal(displayHydraRank('Peregrinus','freshscales','membership'),'Petitioner');
 assert.equal(displayHydraRank('Civis','voidscales','membership'),'Nightsworn');
 assert.equal(displayHydraRank('Tiro','freshscales','membership'),'Petitioner');
 assert.equal(displayHydraRank('Centurio','viper','fangs'),'Centurio');
 const workspace=read('src/LocalWorkspace.jsx');
 const registry=read('src/HouseholdAccountRegistry.jsx');
 assert.match(workspace,/<HouseholdAccountRegistry\s+members=\{active\}/);
 assert.match(registry,/<label>Household membership<select/);
 assert.match(registry,/HYDRA_CLEARANCES\.slice\(0,9\)/);
 assert.match(registry,/value="freshscales">Petitioner/);
 assert.match(registry,/value="voidscales">Nightsworn/);
 assert.match(registry,/Number\(selected\.hydra_standing\?\.clearance\)===10/);
 assert.match(registry,/m\.user_id===profile\.id/);
 assert.doesNotMatch(publicSite,/Peregrinus|Civis/);
});

test('all ten household clearances describe meaningful privileges without claiming website authorization',()=>{
 const rows=clearances.match(/^ \['0\d\d','[^']+','[^']+'\][,]?$/gm)||[];
 assert.equal(rows.length,10);
 assert.match(clearances,/May visit approved common rooms/);
 assert.match(clearances,/May attend introductions/);
 assert.match(clearances,/May attend household gatherings/);
 assert.match(clearances,/May move through shared household areas/);
 assert.match(clearances,/May oversee assigned rooms/);
 assert.match(clearances,/May guard the estate/);
 assert.match(clearances,/May supervise estate operations/);
 assert.match(clearances,/May coordinate branches/);
 assert.match(clearances,/authority is expressly delegated/);
 assert.match(clearances,/Hold final authority over the house/);
 assert.match(publicSite,/CLEARANCES\.map\(\(\[code,title,privileges\]\)/);
 assert.doesNotMatch(publicSite,/not their website permissions/);
 assert.match(gothic,/\.hydra-clearance-card p/);
});

test('account registry retains character-specific Thrall ranks without restoring branch selectors',()=>{
 const workspace=read('src/LocalWorkspace.jsx');
 const registry=read('src/HouseholdAccountRegistry.jsx');
 const server=read('server/src/characters.js');
 assert.match(workspace,/<HouseholdAccountRegistry[^\n]+characters=\{characters\} servitudeRanks=\{servitudeRanks\}/);
 assert.match(registry,/c\.player_user_id===member\.user_id&&c\.collar_bound&&!c\.archived&&c\.view_mode==='full'/);
 assert.match(registry,/data-label="Thrall ranks"/);
 assert.match(registry,/servitudeRanks\.map\(r=>/);
 assert.match(registry,/changeThrallRank\(c,e\.target\.value\)/);
 assert.ok(registry.includes("request('/characters/'+character.id+'/rank',{method:'POST',body:{rank}})"));
 assert.match(registry,/await onRefresh\(\)/);
 assert.match(server,/rank_requires_bound_character/);
 assert.match(server,/SPECIMEN_CODES\.includes\(rankId\)/);
 assert.doesNotMatch(registry,/rna_rank|thorn_rank|ORDER_BRANCHES/);
});
