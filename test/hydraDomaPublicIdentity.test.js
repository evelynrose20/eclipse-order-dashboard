import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const publicSite=read('src/PublicSite.jsx');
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

test('two founding branches and expandable household do not mutate server roles',()=>{
 const names=publicSite.match(/\{name:'(?:RNA|The Thorn)'/g)||[];
 assert.equal(names.length,2);
 assert.match(publicSite,/PLAYER-FOUNDED/);
 assert.match(publicSite,/const CLEARANCES=/);
 for(let i=1;i<=10;i++)assert.match(publicSite,new RegExp("'"+String(i).padStart(3,'0')+"'"));
 assert.match(publicSite,/internal rites, and private household traditions are not published here/);
 assert.doesNotMatch(publicSite,/The Taken|The Bound|The Attendant|The Devoted|The Aspirant|The Second Birth|THRALL_PATH/);
 assert.match(publicSite,/requires OOC agreement/);
});

test('gothic home overrides industrial feature cards and estate silhouette',()=>{
 assert.match(gothic,/\.order-public \.public-play-details article/);
 assert.match(gothic,/\.order-public \.public-estate-card/);
 assert.match(gothic,/clip-path:none/);
 assert.match(gothic,/\.hydra-clearance-grid/);
 assert.match(theme,/--imperial-heading:'Cormorant Garamond'/);
 assert.match(theme,/\.eo-local\.app-shell \.panel/);
});

test('ordinary membership publicly explains the two-week Peregrinus trial and Civis advancement',()=>{
 assert.match(publicSite,/MEMBERSHIP · TWO-WEEK TRIAL/);
 assert.match(publicSite,/Peregrinus <em>→<\/em> Civis/);
 assert.match(publicSite,/two-week trial period/);
 assert.match(publicSite,/household review/);
 assert.match(publicSite,/Membership rank is separate from the household clearance system/);
 assert.match(publicSite,/two-week Peregrinus trial/);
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
