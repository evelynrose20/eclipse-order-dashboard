import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('commission requirements reuse the shared material picker',async()=>{
 const source=await readFile(new URL('../src/WorkshopCommissions.jsx',import.meta.url),'utf8');
 assert.match(source,/import MaterialPicker from '\.\/MaterialPicker\.jsx'/);
 assert.match(source,/<MaterialPicker value=\{i\.material_id\}/);
 assert.doesNotMatch(source,/<select\b[^>]*aria-label="Required material"/);
 assert.match(source,/disabled:draft\.items\.some/);
 assert.match(source,/draft\.items\.some\(i=>!i\.material_id\)/);
});
