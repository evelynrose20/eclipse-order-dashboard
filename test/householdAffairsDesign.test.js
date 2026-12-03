import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const jsx=readFileSync(new URL('../src/HouseholdAffairs.jsx',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/household-affairs.css',import.meta.url),'utf8');
test('household court uses the shared crest and real appointment and petition records',()=>{
 assert.match(jsx,/<OrderEmblem className="ha-table-crest"/);
 assert.match(jsx,/court\.map\(r=>/);
 assert.match(jsx,/pending\.map\(r=>/);
 assert.match(jsx,/setSelected\(r\.id\)/);
 assert.match(jsx,/request\('\/household-affairs'\)/);
});
test('register includes search, status filtering, advisory ballots and native modal',()=>{
 assert.match(jsx,/aria-label="Search records"/);
 assert.match(jsx,/aria-label="Filter by state"/);
 assert.match(jsx,/record\.votes\.reduce/);
 assert.match(jsx,/\.showModal\(\)/);
 assert.match(css,/\.ha-dialog::backdrop/);
 assert.match(css,/@media\(max-width:900px\)/);
 assert.match(css,/\.ha-court-table/);
});
