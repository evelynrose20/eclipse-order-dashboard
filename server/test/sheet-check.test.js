import test from 'node:test';
import assert from 'node:assert/strict';
import {sheetCheck} from '../src/sheet-check.js';
const sheet={str:8,dex:14,int:16,level:5,proficiency_bonus:3,skills:{Arcana:true},saving_throws:{int:true}};
test('sheet checks distinguish attributes, trained saves and skills',()=>{
 assert.equal(sheetCheck(sheet,'ability','str').formula,'1d20-1');
 assert.equal(sheetCheck(sheet,'saving_throw','int').formula,'1d20+6');
 assert.equal(sheetCheck(sheet,'saving_throw','dex').formula,'1d20+2');
 assert.equal(sheetCheck(sheet,'skill','Arcana').formula,'1d20+6');
 assert.equal(sheetCheck(sheet,'skill','Stealth').formula,'1d20+2');
});
test('unknown checks and attack requests are refused',()=>{
 assert.equal(sheetCheck(sheet,'skill','constructor'),null);
 assert.equal(sheetCheck(sheet,'attack','str'),null);
});
