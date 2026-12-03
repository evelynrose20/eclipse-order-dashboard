import test from 'node:test';
import assert from 'node:assert/strict';
import {householdCanRead,householdDecisionAllowed,canAssignSovereign} from '../src/household-affairs.js';
const member={id:'member',account_role:'member'},other={id:'other',account_role:'member'},leader={id:'leader',account_role:'domina'};
const petition={kind:'petition',state:'submitted',category:'funding',author_id:'member'};
test('petitions are private to their applicant, authorized leadership and eligible court',()=>{
 assert.equal(householdCanRead(member,petition),true);
 assert.equal(householdCanRead(other,petition),false);
 assert.equal(householdCanRead(other,petition,true),true);
 assert.equal(householdCanRead(other,{...petition,category:'dispute'},true),false);
 assert.equal(householdCanRead(other,{...petition,category:'clearance'},true),false);
 assert.equal(householdCanRead(leader,petition),true);
});
test('appointments and advisory status do not grant final decision authority',()=>{
 assert.equal(householdDecisionAllowed(other,petition),false);
 assert.equal(householdDecisionAllowed(leader,petition),true);
 assert.equal(householdDecisionAllowed(leader,{...petition,author_id:'leader'}),false);
 assert.equal(householdDecisionAllowed(leader,{...petition,state:'approved'}),false);
});
test('approved household records and archived charter revisions remain readable',()=>{
 assert.equal(householdCanRead(other,{kind:'branch',state:'approved'}),true);
 assert.equal(householdCanRead(other,{kind:'charter',state:'archived'}),true);
 assert.equal(householdCanRead(other,{kind:'appointment',state:'archived'}),false);
});

test('only existing leadership may assign sovereign seats',()=>{
 assert.equal(canAssignSovereign({account_role:'domina'}),true);
 for(const role of ['member','handler','high_command'])assert.equal(canAssignSovereign({account_role:role}),false);
});
