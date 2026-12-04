import test from 'node:test';
import assert from 'node:assert/strict';
import {canManageSupply,supplyTransitions} from './hydra-supply.js';
test('household supply is restricted to management',()=>{assert.equal(canManageSupply({account_role:'domina'}),true);assert.equal(canManageSupply({account_role:'high_command'}),true);assert.equal(canManageSupply({account_role:'member'}),false);assert.equal(canManageSupply(null),false)});
test('shipment transitions preserve terminal records',()=>{assert.deepEqual(supplyTransitions.delivered,[]);assert.deepEqual(supplyTransitions.cancelled,[]);assert.equal(supplyTransitions.planned.includes('delivered'),false);assert.equal(supplyTransitions.in_transit.includes('delivered'),true)});
