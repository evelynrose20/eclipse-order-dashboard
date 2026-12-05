import test from 'node:test';
import assert from 'node:assert/strict';
import {vitaItemUnlocked,vitaSellable,isVitaTradeMaterial,VITA_FINISHED_GOODS} from '../src/vita-catalog.js';
import {refinementQuality} from '../src/vita-refinement.js';

const locked={basic:false,special:false,applied:false};
const basic={basic:true,special:false,applied:false};
const expanded={basic:true,special:true,applied:false};
const certified={basic:true,special:true,applied:true};

test('VITA medicines and sale contracts remain locked before Applied Alchemy',()=>{
 assert.equal(vitaItemUnlocked('vita-craft-tonic',locked),false);
 assert.equal(vitaItemUnlocked('vita-craft-tonic',basic),false);
 assert.equal(vitaItemUnlocked('vita-therapeutic-tonic',basic),false);
 assert.equal(vitaItemUnlocked('vita-craft-tonic',certified),true);
 assert.equal(vitaSellable('vita-therapeutic-tonic',expanded),false);
 assert.equal(vitaSellable('vita-therapeutic-tonic',certified),true);
 assert.equal(vitaSellable('vita-genetic-sample',certified),false);
 assert.equal(vitaSellable('chamber-breast-milk',certified),false);
 assert.equal(isVitaTradeMaterial('chamber-breast-milk'),true);
 assert.equal(isVitaTradeMaterial('chamber-secondary-fluid'),true);
 assert.equal(isVitaTradeMaterial('iron-ingot'),false);
 assert.equal(vitaSellable('vita-inert-residue',certified),false);
 assert.equal(vitaSellable('vita-garden-culture',certified),true);
});
test('secondary-fluid-derived formulae require VITA V plus VI',()=>{
 assert.equal(vitaItemUnlocked('vita-craft-dressing',{basic:true,special:false,applied:true}),false);
 assert.equal(vitaItemUnlocked('vita-craft-dressing',expanded),false);
 assert.equal(vitaItemUnlocked('vita-craft-dressing',certified),true);
 assert.equal(vitaItemUnlocked('vita-inert-residue',basic),true);
 assert.equal(vitaItemUnlocked('vita-reclaim-medium',basic),true);
 assert.equal(vitaItemUnlocked('vita-reclaimed-medium',basic),true);
 assert.equal(vitaItemUnlocked('wild-herbs',locked),true);
});
test('only explicitly approved finished VITA goods may be sold',()=>{
 for(const id of VITA_FINISHED_GOODS)assert.ok(id.startsWith('vita-'));
 assert.ok(VITA_FINISHED_GOODS.size>=12);
});
test('refinery levels improve chances of high quality, preserving normal tier',()=>{
 assert.equal(refinementQuality(0,1),'normal');
 assert.equal(refinementQuality(0,70),'fine');
 assert.equal(refinementQuality(1,78),'superior');
 assert.equal(refinementQuality(2,97),'exceptional');
 assert.equal(refinementQuality(3,97),'exceptional');
 assert.equal(refinementQuality(99,97),'exceptional');
});
