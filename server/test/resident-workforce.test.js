import test from 'node:test';
import assert from 'node:assert/strict';
import {availableHomes,facilityMatches} from '../src/residents.js';
test('household residents occupy vacancies beyond existing aggregate population',()=>{assert.equal(availableHomes(100,90,5),5);assert.equal(availableHomes(100,100,1),0);assert.equal(availableHomes(20,25,0),0)});
test('industrial and agricultural assignments match facility categories',()=>{assert.equal(facilityMatches('agriculture','agriculture'),true);assert.equal(facilityMatches('industry','manufacturing'),true);assert.equal(facilityMatches('industry','agriculture'),false);assert.equal(facilityMatches('blood','agriculture'),false)});
