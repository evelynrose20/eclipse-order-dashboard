import test from 'node:test';
import assert from 'node:assert/strict';
import {frontsRoute} from '../src/fronts.js';
const actor='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const req=body=>({method:'POST',headers:{authorization:'Bearer '+'x'.repeat(48)},[Symbol.asyncIterator]:async function*(){yield Buffer.from(JSON.stringify(body))}});
function fixture(front,role='domina',counts={}){
 const writes=[];const conn={beginTransaction:async()=>{},commit:async()=>{},rollback:async()=>{},release:()=>{},execute:async(sql,args)=>{
 if(sql.startsWith('SELECT ic_approved')||sql.startsWith('SELECT * FROM order_fronts'))return [[front]];
 if(sql.includes('COUNT(*)'))return [[{n:sql.includes('order_front_stock')?counts.stock||0:sql.includes('order_front_ledger')?counts.ledger||0:counts.deliveries||0}]];
 writes.push({sql,args});return [{affectedRows:1}];}};
 return {writes,pool:{execute:async sql=>sql.startsWith('SELECT a.id,a.email')?[[{id:actor,account_role:role,auth_method:'discord',discord_user_id:'123456789012345678'}]]:[[]],getConnection:async()=>conn}};
}
test('closed enterprise can reopen when both approvals remain valid',async()=>{const {pool,writes}=fixture({status:'closed',ic_approved:1,site_approved:1});const r=await frontsRoute(pool,req({status:'active'}),'/fronts/1/status');assert.equal(r.status,200);assert.equal(writes[0].args[0],'active')});
test('reopening does not bypass approvals',async()=>{const {pool,writes}=fixture({status:'closed',ic_approved:0,site_approved:1});assert.equal((await frontsRoute(pool,req({status:'active'}),'/fronts/1/status')).status,409);assert.equal(writes.length,0)});
test('permanent removal requires closed status, exact name and no financial assets/history',async()=>{for(const [front,counts] of [[{status:'active',name:'Shop',balance:0},{}],[{status:'closed',name:'Shop',balance:1},{}],[{status:'closed',name:'Shop',balance:0},{stock:1}],[{status:'closed',name:'Shop',balance:0},{ledger:1}]]){const {pool,writes}=fixture(front,'domina',counts);assert.equal((await frontsRoute(pool,req({confirm:true,name:'Shop'}),'/fronts/1/remove')).status,409);assert.equal(writes.length,0)}});
test('empty closed enterprise is deleted only by command with explicit confirmation',async()=>{const front={status:'closed',name:'Shop',balance:0};const {pool,writes}=fixture(front);assert.equal((await frontsRoute(pool,req({confirm:true,name:'Shop'}),'/fronts/1/remove')).status,200);assert.match(writes.at(-1).sql,/DELETE FROM order_fronts WHERE id/);assert.equal((await frontsRoute(fixture(front,'member').pool,req({confirm:true,name:'Shop'}),'/fronts/1/remove')).status,403)});
