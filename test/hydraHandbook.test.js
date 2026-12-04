import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handbookChapters} from '../src/hydraHandbook.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('handbook chapters have unique identities and valid workspace destinations',()=>{
 const workspace=read('src/LocalWorkspace.jsx'),nav=read('src/OrderNavigation.jsx');
 assert.equal(new Set(handbookChapters.map(c=>c.id)).size,handbookChapters.length);
 for(const c of handbookChapters){assert.ok(workspace.includes("['"+c.page+"'"),c.page);assert.ok(c.sections.length);for(const s of c.sections)assert.ok(s.heading&&s.body)}
 assert.match(workspace,/\['handbook','Hydra Handbook'/);assert.match(nav,/handbook:'home'/);assert.match(workspace,/staff=\{staff&&!playerPreview\}/);
 assert.ok(handbookChapters.some(c=>c.id==='gmmap'&&c.audience==='staff'));
});
test('repository handbook and dashboard content remain in sync',()=>{
 const md=read('docs/HYDRA-HANDBOOK.md');
 for(const c of handbookChapters)for(const s of c.sections)assert.ok(md.includes(s.body),c.id+' '+s.heading);
 assert.match(read('src/Handbook.jsx'),/available.includes\(chapter.page\)/);
});
