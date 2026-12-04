import test from 'node:test';
import assert from 'node:assert/strict';
import {workshopEligible,workshopCharacterAllowed} from './workshop-eligibility.js';
import {validCommission,contributionAllowed} from './workshop-commissions.js';
test('rank III unlocks workshop while lower ranks retain garden care',async()=>{
 const actor={id:'owner'},id='00000000-0000-0000-0000-000000000001';
 for(const rank of ['unmarked','marked_thrall','bound_serpent','eclipse_attendant','silken_thrall']){
  const row={player_account_id:'owner',collar_bound:1,servitude_rank:rank},db={execute:async()=>[[row]]};
  const expected=!['unmarked','marked_thrall'].includes(rank);
  assert.equal(workshopEligible(row),expected);
  assert.equal(await workshopCharacterAllowed(db,actor,id),expected);
  assert.equal(await workshopCharacterAllowed(db,actor,id,{care:true}),true);
  assert.equal(await workshopCharacterAllowed(db,{id:'other'},id,{care:true}),false);
 }
 assert.equal(workshopEligible({collar_bound:0}),true);
 assert.equal(workshopEligible({collar_bound:1}),false);
});
test('commissions validate material requirements and reject overcommitment',()=>{
 const b={title:'Supplies',description:'',items:[{material_id:'iron-ingot',quantity:10}]};
 assert.equal(validCommission(b),true);
 assert.equal(validCommission({...b,items:[...b.items,...b.items]}),false);
 assert.equal(contributionAllowed(10,5,20,5),true);
 assert.equal(contributionAllowed(10,5,20,6),false);
 assert.equal(contributionAllowed(10,0,2,3),false);
 assert.equal(contributionAllowed(10,0,20,0),false);
});
