import test from 'node:test';
import assert from 'node:assert/strict';
import {VITA_MATERIALS,VITA_SHELF_LIFE_HOURS,isVitaMaterial,vitaExpiryDate} from '../src/chamber-spoilage.js';

test('both fluid materials use the same 72 hour expiry rule',()=>{
 assert.equal(VITA_SHELF_LIFE_HOURS,72);
 assert.equal(isVitaMaterial(VITA_MATERIALS.upper),true);
 assert.equal(isVitaMaterial(VITA_MATERIALS.lower),true);
 assert.equal(isVitaMaterial('iron-ore'),false);
});
test('sample expiry is fixed at collection time and remains UTC',()=>{
 const started='2026-12-05T10:00:00.000Z';
 const expiry=vitaExpiryDate(started);
 assert.equal(expiry,'2026-12-08T10:00:00.000Z');
 assert.equal(vitaExpiryDate(started),expiry);
 assert.equal(vitaExpiryDate(null),null);
});
