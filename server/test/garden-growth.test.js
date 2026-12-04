import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {advanceGardenGrowth} from '../src/crafting.js';
test('garden growth is a single durable atomic update with six-hour intervals',async()=>{
 const statements=[];
 await advanceGardenGrowth({execute:async(sql,args)=>{statements.push([sql,args]);return [[]]}},2);
 assert.equal(statements.length,1);
 assert.match(statements[0][0],/UPDATE fc_garden_plots p LEFT JOIN fc_garden_bed_genetics b ON b.plot_id=p.id LEFT JOIN fc_garden_cultivars c ON c.id=b.cultivar_id SET p.growth=LEAST\(100/);
 assert.match(statements[0][0],/TIMESTAMPDIFF\(MINUTE,p\.last_growth_at,UTC_TIMESTAMP\(\)\) DIV 360/);
 assert.match(statements[0][0],/CASE WHEN c.id IS NULL THEN 5 WHEN c.environment=b.environment THEN c.growth_rate ELSE GREATEST/);
 assert.match(statements[0][0],/p\.last_growth_at=DATE_ADD/);
 assert.match(statements[0][0],/WHERE p\.id=\?$/);
 assert.deepEqual(statements[0][1],[2]);
});
test('garden growth migration keeps existing crop state and runs again safely',async()=>{
 const sql=await readFile(new URL('../sql/035_garden_growth_clock.sql',import.meta.url),'utf8');
 assert.match(sql,/information_schema.COLUMNS/);
 assert.match(sql,/UPDATE fc_garden_plots SET last_growth_at=UTC_TIMESTAMP\(\) WHERE last_growth_at IS NULL/);
 assert.doesNotMatch(sql,/TRUNCATE|DROP TABLE|DELETE FROM fc_garden_plots/i);
});

test('optional genetics schema failure leaves growth untouched and does not crash Workshop',async()=>{
 const calls=[];
 const result=await advanceGardenGrowth({execute:async(sql,args)=>{calls.push([sql,args]);throw Object.assign(new Error("Table 'eclipse_order.fc_garden_bed_genetics' doesn't exist"),{code:'ER_NO_SUCH_TABLE'})}});
 assert.equal(result,false);
 assert.equal(calls.length,1);
});
test('unrelated database failures are not hidden by garden schema isolation',async()=>{
 await assert.rejects(advanceGardenGrowth({execute:async()=>{throw Object.assign(new Error('connection lost'),{code:'PROTOCOL_CONNECTION_LOST'})}}),/connection lost/);
});
