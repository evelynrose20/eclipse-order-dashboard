import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ORDER_BRANCHES} from '../src/hydraBranches.js';

const get=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const app=get('App.jsx'),site=get('src/PublicSite.jsx'),style=get('src/public-site.css');
const clearances=get('src/hydraClearances.js');

test('public homepage is the default and existing member portal remains separate',()=>{
 assert.match(app,/return <PublicSite\/>/);
 assert.match(app,/new URLSearchParams\(window\.location\.search\)\.has\('portal'\)/);
 assert.match(app,/if\(memberRoute\)return <LocalAccounts\/>/);
 assert.doesNotMatch(app,/<Dashboard\/>/);
 assert.match(site,/href="\?portal"/);
 assert.doesNotMatch(site,/href="\/portal"/);
});
test('public website includes Doman household identity, sections, and accessible interactions',()=>{
 for(const section of ['about','history','ranks','roleplay','conduct','visit','membership','questions']){
  assert.match(site,new RegExp('id="'+section+'"'));
 }
 assert.deepEqual(ORDER_BRANCHES.map(b=>[b.name,b.lead]),[['RNA','Master Researcher'],['The Thorn','Thornkeeper']]);
 assert.match(site,/ORDER_BRANCHES\.map/);
 for(const rank of ['The Two Sovereigns','Vampire Thralls']){
  assert.ok((site+clearances).includes(rank),rank);
 }
 assert.match(site,/Vampire Thralls/);
 assert.match(site,/CLEARANCES/);
 assert.match(site,/from 001 \(lowest access\) to 010/);
 assert.match(site,/aria-modal="true"/);
 assert.match(site,/aria-expanded=\{expandedFAQ===entry.id\}/);
 assert.match(site,/fetch\(RECRUITMENT_API\+'\/faq\/public'/);
 assert.doesNotMatch(site,/const FAQ=\[/);
 assert.match(site,/role="tablist"/);
 assert.match(site,/onClick=\{closeMenu\}/);
 assert.match(site,/A Final Fantasy XIV roleplay community/);
});
test('homepage reads only public recruitment state without private accounts or fake external links',()=>{
 assert.match(site,/fetch\(RECRUITMENT_API\+'\/recruitment'/);
 assert.doesNotMatch(site,/useLocal|localApi|sessionStorage|access_token|password/i);
 assert.match(site,/discord\.gg\/ksqTw4SHYn/);
 assert.doesNotMatch(site,/Shirogane Ward|Plot 7|www\.rkcmateus\.com/);
 assert.doesNotMatch(site,/href="#"/);
 assert.match(style,/@media\(max-width:760px\)/);
 assert.match(style,/@media\(prefers-reduced-motion:reduce\)/);
});

test('estate card clearly distinguishes the in-game meeting place from the hidden Doman home',()=>{
 for(const label of ["['WORLD','Seraph']","['DATA CENTER','Dynamis']","['RESIDENTIAL DISTRICT','The Goblet']","['WARD','5']","['PLOT','41']"])
  assert.ok(site.includes(label),label);
 assert.match(site,/id="visit"/);
 assert.match(site,/DOMA · THE MOUNTAIN SANCTUARY/);
 assert.match(site,/IN-CHARACTER HOME/);
 assert.match(site,/href="#chronicles"/);
 assert.match(site,/Copy meeting address/);
 assert.match(site,/navigator\.clipboard\.writeText/);
 assert.match(style,/\.public-estate-corner\.top-left/);
 assert.match(style,/\.public-visit-grid/);
});
test('recruitment is noticeable both in site header and hero while navigation remains responsive',()=>{
 assert.match(site,/public-recruitment-link/);
 assert.match(site,/public-hero-location/);
 assert.match(site,/PublicChronicles/);
 assert.match(site,/RECRUITMENT OPEN/);
 assert.match(site,/href="#membership"/);
 assert.match(style,/@media\(max-width:525px\)/);
});
test('public site exposes two founding branches and ten clearances without displaying legacy imperial command',()=>{
 assert.match(site,/ORDER_BRANCHES/);
 assert.deepEqual(ORDER_BRANCHES.map(b=>b.name),['RNA','The Thorn']);
 assert.match(site,/ORDER_BRANCHES\.map/);
 for(const name of ['The Two Sovereigns','Vampire Thralls'])assert.ok((site+clearances).includes(name),name);
 assert.match(site,/hydra-clearance-grid/);
 assert.match(site,/hydra-branches/);
 assert.match(site,/Vampire Thralls/);
 assert.doesNotMatch(site,/NEW CASSIA|THE NATURE OF THE IMPERIUM|A[a]n · Specimen Registry/);
});

test('public membership, IC titles and clearance remain distinct',()=>{
 assert.match(site,/Petitioner <em>→<\/em> Nightsworn/);
 assert.match(site,/membership ranks both in-character and out-of-character/);
 assert.match(site,/Titles do not grant Discord permissions or clearance/);
 assert.match(site,/Clearance is an IC access system, not a membership rank or character title/);
 assert.match(site,/<details className="hydra-clearance-register">/);
});
