import test from 'node:test';import assert from 'node:assert/strict';import {elapsed,chapterReady} from '../src/genesis.js';import {GENESIS_CHAPTERS,genesisOutcome} from '../../src/genesisCampaign.js';
test('campaign requires 196 days and never starts in planned state',()=>{assert.equal(GENESIS_CHAPTERS.reduce((n,c)=>n+c.days,0),196);assert.equal(elapsed({state:'planned',elapsed_seconds:0,active_since:null}),0);assert.equal(elapsed({state:'paused',elapsed_seconds:123,active_since:new Date(0)},1000000),123)});
import {GENESIS_WEEKS,weeklyObjectives,weekUnlocked} from '../../src/genesisWeeks.js';
test('weekly chapters preserve IDs and unlock on active days',()=>{assert.equal(GENESIS_WEEKS.flat().length,28);assert.equal(GENESIS_WEEKS.reduce((n,_,i)=>n+weeklyObjectives(i).length,0),84);assert.equal(weekUnlocked(6,7*86400-1),false);assert.equal(weekUnlocked(6,7*86400),true)});
test('chapter requires time and each verified investigation',()=>{const f=[0,1,2,...weeklyObjectives(0).map(o=>o.id)].map(investigation=>({investigation,outcome:'progress'}));assert.equal(chapterReady(0,21*86400,f),true);assert.equal(chapterReady(0,20*86400,f),false);assert.equal(chapterReady(0,21*86400,f.slice(1)),false);assert.equal(genesisOutcome(1,'researcher'),'setback')});

import {researchRoll,observationDays} from '../src/genesis-research.js';
import {bothApproved} from '../src/second-birth.js';
test('D100 uses inclusive probability and distinct final review delay',()=>{assert.equal(researchRoll(45,45),true);assert.equal(researchRoll(46,45),false);assert.equal(researchRoll(100,100),true);assert.equal(observationDays,21)});
test('completion requires two distinct current sovereign accounts',()=>{const seats=[{character_id:'a',player_account_id:'1'},{character_id:'b',player_account_id:'2'}];assert.equal(bothApproved(seats,[{character_id:'a',account_id:'1'}]),false);assert.equal(bothApproved(seats,[{character_id:'a',account_id:'1'},{character_id:'b',account_id:'2'}]),true);assert.equal(bothApproved([seats[0],{character_id:'b',player_account_id:'1'}],[{character_id:'a',account_id:'1'},{character_id:'b',account_id:'1'}]),false)});

import {pairedSamplesReady} from '../src/genesis.js';
test('both founding samples are required',()=>{assert.equal(pairedSamplesReady([{recorded:true}]),false);assert.equal(pairedSamplesReady([{recorded:true},{recorded:false}]),false);assert.equal(pairedSamplesReady([{recorded:true},{recorded:true}]),true)});
