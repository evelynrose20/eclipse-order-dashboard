import test from 'node:test';
import assert from 'node:assert/strict';
import {validCombatPortrait,applyCharacterPortrait} from '../src/combat-token-portrait.js';
test('portrait accepts only empty or safe HTTPS URLs',()=>{
 for(const value of ['', 'https://example.com/token.png'])assert.equal(validCombatPortrait(value),true);
 for(const value of [null,'javascript:alert(1)','http://example.com/token.png','https://user:pass@example.com/p.png','https://example.com/a b.png'])assert.equal(validCombatPortrait(value),false);
});
test('sheet portrait overrides only visual metadata',()=>{
 const meta={portrait:'https://example.com/old.png',mp:2,hidden:true,size:1.5};
 assert.deepEqual(applyCharacterPortrait(meta,{combat_token_portrait:''}),{...meta,portrait:''});
 assert.deepEqual(applyCharacterPortrait(meta,{}),meta);
 assert.deepEqual(applyCharacterPortrait(meta,{combat_token_portrait:'https://example.com/new.png'}),{...meta,portrait:'https://example.com/new.png'});
});
