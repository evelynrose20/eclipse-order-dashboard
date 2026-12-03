import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const publicSite=read('src/PublicSite.jsx');
const chapters=read('src/PublicChronicles.jsx');
const archive=read('src/LoreArchive.jsx');
const sql=read('server/sql/039_garlean_history_revision.sql');
test('public history retains its established identity without obsolete origins',()=>{
 assert.match(publicSite,/A HOUSE OF SHADOWS/);
 assert.match(publicSite,/BOUND <em>BY BLOOD/);
 assert.match(publicSite,/DOMA · THE MOUNTAIN SANCTUARY/);
 assert.doesNotMatch(publicSite,/Elira|Thirteenth|Yanxia/i);
});
test('public chronicle retires obsolete founding claims and keeps stable era keys',()=>{
 assert.match(chapters,/The Remaining Bloodline/);
 assert.match(chapters,/The Hidden House/);
 assert.match(chapters,/Two surviving vampires/);
 assert.doesNotMatch(chapters.replaceAll('origins-thirteenth','').replaceAll('yanxia-order',''),/Elira|Thirteenth|Yanxia/i);
 assert.match(chapters,/const CHAPTERS=\['present'\]/);
 assert.match(archive,/\['garlemald','Origins & Garlean Ties'\]/);
});
test('migration corrects only original seed titles and preserves edited history',()=>{
 assert.match(sql,/id='origins-thirteenth' AND updated_by IS NULL/);
 assert.match(sql,/id='carteneau-crossing' AND updated_by IS NULL/);
 assert.match(sql,/born in Garlemald/i);
 assert.match(sql,/Dalamud/);
 assert.match(sql,/Vy’lana/);
 assert.doesNotMatch(sql,/DROP TABLE|DELETE FROM order_lore_entries/i);
});
