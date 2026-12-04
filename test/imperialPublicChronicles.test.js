import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const homepage=read('src/PublicSite.jsx'),chronicles=read('src/PublicChronicles.jsx');
const publicCss=read('src/imperial-theme.css'),timelineCss=read('src/public-chronicles.css');
const portal=read('src/LocalWorkspace.jsx'),archive=read('src/LoreArchive.jsx');
test('complete published timeline is embedded in the homepage, not linked away as a prerequisite',()=>{
 assert.match(homepage,/<PublicChronicles\/>/);
 assert.match(homepage,/\['chronicles','Chronicles'\]/);
 assert.match(chronicles,/id="chronicles"/);
 assert.match(chronicles,/fetch\(API\+'\/lore\/public'/);
 assert.match(chronicles,/entries\.filter\(e=>e\.kind==='history'\)/);
 assert.doesNotMatch(chronicles,/FOUNDING_RECORDS|id:'hydra-house'/);
 assert.match(chronicles,/useState\(\[\]\)/);
 assert.match(chronicles,/const visible=rows;/);
 assert.match(chronicles,/e\.published&&!LEGACY_PUBLIC_IDS\.has\(e\.id\)/);
 assert.match(chronicles,/new Set\(records\.map\(e=>e\.era\)\)/);
 assert.match(chronicles,/setEntries\(\[\]\);setSelected\(null\);setState\('unavailable'\)/);
 assert.match(chronicles,/The record awaits its first published chapter/);
});
test('homepage keeps chronological section numbering around the inserted lore section',()=>{
 for(const [number,label] of [['01','HYDRA'],['02','A HOUSE KEPT IN SHADOW'],['04','THE HOUSE BRANCHES'],['05','HOW WE ROLEPLAY'],['06','THE PRICE OF THE OATH'],['07','BEYOND THE MASK'],['08','FIND HYDRA'],['09',"AN INVITATION TO THE HOUSE"],['11','QUESTIONS BEFORE THE OATH']])
  assert.ok(homepage.includes('<SectionTag number="'+number+'">'+label+'</SectionTag>'),label);
 assert.match(chronicles,/public-section-tag"><span>03<\/span>/);
 assert.match(homepage,/<SectionTag number="10">\{recruitment/);
});
test('imperial identity spans public website, member portal and standalone archive',()=>{
 assert.match(homepage,/import '\.\/imperial-theme\.css'/);
 assert.match(portal,/import '\.\/imperial-theme\.css'/);
 assert.match(archive,/import '\.\/imperial-theme\.css'/);
 for(const token of ['--imperial-iron','--imperial-crimson','--imperial-silver'])assert.ok(publicCss.includes(token),token);
 for(const selector of ['.order-public .public-header','.order-public .public-hero','.eo-local.app-shell .order-nav','.eo-local.app-shell .panel','.lore-root .lore-hero'])assert.ok(publicCss.includes(selector),selector);
 assert.match(timelineCss,/@media\(max-width:900px\)/);
 assert.match(timelineCss,/\.imperial-chronicles-reading/);
});
test('New Cassia remains the RP home and the existing estate stays a distinct visit address',()=>{
 assert.match(homepage,/DOMA · THE MOUNTAIN SANCTUARY/);
 assert.match(homepage,/\['WORLD','Dynamis'\]/);
 assert.match(homepage,/\['DATA CENTER','Seraph'\]/);
 assert.match(homepage,/\['PLOT','41'\]/);
});

test('archive content comes from published records and embedded member navigation is independent of edit access',()=>{
 assert.doesNotMatch(archive,/publicHouseRecords|id:'hydra-house'/);
 assert.match(archive,/entry\.published&&!retiredPublicIds\.has\(entry\.id\)/);
 assert.match(portal,/<LoreArchive request=\{request\} admin=\{admin\} embedded\/>/);
 assert.match(archive,/embedded\?'lore-internal':'lore-public'/);
 assert.match(archive,/\{!embedded&&<nav className="lore-exit"/);
 assert.match(archive,/\{!embedded&&<footer/);
 assert.match(archive,/const editing=admin&&data\?\.can_edit/);
 assert.match(archive,/The archives are awaiting their first record/);
 assert.match(archive,/The archives could not be opened/);
});
