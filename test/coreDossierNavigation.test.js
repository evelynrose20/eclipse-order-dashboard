import test from 'node:test';
import assert from 'node:assert/strict';
import {dossierTabs,defaultDossierTab} from '../src/characterDossierRules.js';
test('full dossier has five core journal tabs',()=>{
 const c={view_mode:'full'};
 assert.deepEqual(dossierTabs(c).map(t=>t.label),['Character sheet','Biography','Spellbook','Inventory','Advancement']);
 assert.equal(defaultDossierTab(c),'legacy');
});
test('restricted dossier retains identity and roleplay access',()=>{
 const c={collar_bound:true,view_mode:'bound'};
 assert.deepEqual(dossierTabs(c).map(t=>t.label),['Identity','Roleplay']);
 assert.equal(defaultDossierTab(c),'identity');
});
