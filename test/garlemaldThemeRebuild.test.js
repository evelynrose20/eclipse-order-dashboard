import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const site=get('src/PublicSite.jsx'),theme=get('src/imperial-theme.css'),gothic=get('src/hydra-public-home.css'),portal=get('src/LocalWorkspace.jsx');
test('hero presents the Hydra ancestral gothic manor instead of the old imperial citadel',()=>{
 assert.match(site,/className="hydra-manor"/);
 for(const className of ['hydra-manor-wing-left','hydra-manor-wing-right','hydra-manor-hall','hydra-manor-rose','hydra-manor-door'])assert.ok(site.includes(className),className);
 assert.doesNotMatch(site,/public-hero-ring|public-hero-disk|public-hero-stars/);
 assert.match(site,/<em>Bound by choice\.<\/em>/);
});
test('crest uses the supplied Hydra family image and the page uses gothic lettering',()=>{
 const emblem=get('src/OrderEmblem.jsx');
 assert.ok(emblem.includes('H_alternate_3.webp'));
 assert.ok(site.includes('<OrderEmblem className="public-mark-emblem"/>'));
 assert.match(theme,/Cormorant\+Garamond/);
 assert.match(theme,/IBM\+Plex\+Sans/);
 assert.match(theme,/--imperial-heading/);
 assert.match(theme,/\.order-public \.public-hero h1/);
 assert.match(gothic,/\.hydra-manor/);
 assert.match(gothic,/\.hydra-manor-rose/);
});
test('full public site and authenticated portal share the Hydra visual language',()=>{
 for(const section of ['public-introduction','public-history','imperial-chronicles','public-hierarchy','public-play','public-bad-end','public-conduct','public-visit','public-recruit-fit','public-membership','public-faq','public-footer'])assert.ok(theme.includes('public-'+section.replace(/^public-/,''))||theme.includes('.order-public .'+section),section);
 for(const element of ['.order-nav','.topbar','.page-intro h1','.panel','.eo-character','.btn.primary','.eo-auth-card','.lore-hero','.lore-editor'])assert.ok(theme.includes(element),element);
 assert.match(portal,/import '\.\/imperial-theme\.css'/);
});
test('existing navigation, recruitment workflow and public lore remain present',()=>{
 assert.match(site,/id="membership"/);
 assert.match(site,/<PublicChronicles\/>/);
 assert.match(site,/recruitmentLabel/);
 assert.match(site,/href="\?portal"/);
 assert.match(site,/\['chronicles','Chronicles'\]/);
});
