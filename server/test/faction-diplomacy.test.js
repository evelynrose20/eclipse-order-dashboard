import test from 'node:test';
import assert from 'node:assert/strict';
import {validateFactionRecord,willingness,factionRecordsRoute} from '../src/faction-records.js';
import {readFileSync} from 'node:fs';
const sample={kind:'agreement',category:'alliance',title:'Mutual accord',details:'Terms agreed',starts_on:'2026-12-01',ends_on:'2027-01-01'};
const user={id:'11111111-1111-4111-8111-111111111111'};
test('agreement categories and dates validate without changing reputation',()=>{
 assert.equal(validateFactionRecord(sample),true);
 assert.equal(validateFactionRecord({...sample,ends_on:'2026-11-01'}),false);
 assert.equal(validateFactionRecord({...sample,starts_on:'2026-02-30'}),false);
 assert.equal(validateFactionRecord({...sample,category:'unknown'}),false);
 assert.equal(willingness(-75),'Open opposition');
 assert.equal(willingness(75),'Exceptional cooperation');
});
test('member writes and archive restoration denied before database access',async()=>{
 const pool={execute:async()=>{throw Error('Unexpected database access')}};
 for(const [path,method] of [['records','POST'],['records/1','PUT'],['restore','POST'],['generate','POST']])
 assert.equal((await factionRecordsRoute(pool,{method},'/factions/example/'+path,user,false,async()=>sample)).status,403);
});
test('member records exclude intelligence and unapproved proposals at query level',async()=>{
 let query='';
 const pool={execute:async(sql)=>{if(sql.startsWith('SELECT id,name'))return [[{public_visible:1,archived_at:null}]];query=sql;return [[]]}};
 const result=await factionRecordsRoute(pool,{method:'GET'},'/factions/example/records',user,false,async()=>null);
 assert.equal(result.status,200);assert.match(query,/kind<>'intelligence'/);assert.match(query,/status='approved'/);
});
test('migration is additive and registered; UI exposes tabs and review actions',()=>{
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
 assert.match(read('../sql/173_hydra_faction_diplomacy.sql'),/CREATE TABLE IF NOT EXISTS hydra_faction_records/);
 assert.match(read('../src/setup-local.js'),/173_hydra_faction_diplomacy.sql/);
 const ui=read('../../src/Factions.jsx'),records=read('../../src/FactionRecords.jsx');
 for(const label of ['Overview','Diplomacy','Trade','Members','History','Intelligence','Activity'])assert.ok(ui.includes(label));
 assert.match(records,/showModal\(\)/);
 assert.match(records,/status:'approved'/);assert.match(records,/status:'rejected'/);
});

test('Hydra cannot be targeted by diplomacy records or generated proposals',async()=>{
 const pool={execute:async()=>{throw Error('Unexpected database access')}};
 for(const path of ['records','generate','restore'])
 assert.equal((await factionRecordsRoute(pool,{method:'POST'},'/factions/eclipse-order/'+path,user,true,async()=>sample)).status,403);
});
test('player factions cannot generate NPC developments',async()=>{
 const pool={execute:async(sql)=>{assert.match(sql,/SELECT id,name/);return [[{id:'example',control_type:'player',public_visible:1,archived_at:null}]]}};
 assert.equal((await factionRecordsRoute(pool,{method:'POST'},'/factions/example/generate',user,true,async()=>null)).status,403);
});
test('NPC proposals persist without pending review instructions in their content',async()=>{
 let inserted;
 const pool={execute:async(sql,args)=>{
 if(sql.startsWith('SELECT id,name'))return [[{name:'Example faction',control_type:'npc',public_visible:1,archived_at:null}]];
 if(sql.startsWith('SELECT id FROM hydra_faction_records'))return [[]];
 if(sql.startsWith('SELECT faction_view'))return [[{faction_view:50}]];
 if(sql.startsWith('INSERT INTO hydra_faction_records')){inserted=args;return [{insertId:1}]}
 throw Error('Unexpected SQL '+sql);
 }};
 assert.equal((await factionRecordsRoute(pool,{method:'POST'},'/factions/example/generate',user,true,async()=>null)).status,201);
 assert.doesNotMatch(inserted[2],/Staff review/);
});
test('identity correction preserves keys and archives invalid self-proposals',()=>{
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
 const sql=read('../sql/174_hydra_faction_control.sql');
 assert.match(sql,/name='Hydra',leader='The Sovereigns',control_type='household'/);
 assert.match(sql,/status='archived' WHERE faction_id='eclipse-order'/);
 assert.doesNotMatch(sql,/DELETE FROM|DROP TABLE/i);
 assert.match(read('../src/setup-local.js'),/174_hydra_faction_control.sql/);
 const ui=read('../../src/Factions.jsx');
 assert.match(ui,/faction-header-actions/);assert.match(ui,/Watchful rivals/);assert.match(ui,/Faction control/);
 assert.match(read('../../src/FactionRecords.jsx'),/faction.control_type==='npc'/);
});

test('faction workspace owns one shared page heading without losing staff actions',()=>{
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
 const workspace=read('../../src/LocalWorkspace.jsx'),ui=read('../../src/Factions.jsx');
 assert.match(workspace,/tab!=='encounters'&&tab!=='factions'&&<div className="page-intro"/);
 assert.match(ui,/<div className="page-intro faction-page-intro">/);
 assert.equal((ui.match(/<h1>Factions of the realm<\/h1>/g)||[]).length,1);
 assert.doesNotMatch(ui,/<h2>Factions of the realm<\/h2>/);
 assert.match(ui,/editable&&<div className="faction-header-actions">/);
 assert.match(ui,/onClick=\{\(\)=>setArchiveView\(v=>!v\)\}/);
 assert.match(ui,/setNewFaction\(true\);setEditing\(\{\.\.\.empty\}\)/);
});
