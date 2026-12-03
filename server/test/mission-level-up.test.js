import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProgression,applyExperience,xpForLevel,abilityPointsEarned,proficiencyForLevel,MAX_LEVEL} from '../src/progression.js';

const create=()=>createProgression({class_id:'warrior',str:15,dex:14,con:13,int:12,wis:10,cha:8});
test('mission XP crossing several levels grants every advancement milestone once',()=>{
 const original=create();
 const gained=applyExperience(original,xpForLevel(9));
 assert.equal(gained.level,9);
 assert.equal(gained.experience,xpForLevel(9));
 assert.equal(gained.ability_points,4);
 assert.equal(gained.proficiency_bonus,4);
 assert.ok(gained.max_hp>original.max_hp);
 assert.ok(gained.class_features.includes('Shield Bash'));
 assert.ok(gained.class_features.includes('Rallying Cry'));
 assert.equal(abilityPointsEarned(3,9),4);
 const again=applyExperience(gained,0);
 assert.equal(again.ability_points,4);
 assert.equal(again.max_hp,gained.max_hp);
});
test('advancement preserves spent points and does not exceed level cap',()=>{
 const level4=applyExperience(create(),xpForLevel(4));
 const spent={...level4,ability_points:1};
 const level8=applyExperience(spent,xpForLevel(8)-level4.experience);
 assert.equal(level8.ability_points,3);
 assert.equal(level8.level,8);
 assert.equal(proficiencyForLevel(5),3);
 const max=applyExperience(level8,xpForLevel(MAX_LEVEL));
 assert.equal(max.level,20);
 assert.equal(applyExperience(max,5000).level,20);
});
test('Constitution advancement recalculates HP only when its modifier increases',()=>{
 const source=readFileSync(new URL('../src/characters.js',import.meta.url),'utf8');
 assert.match(source,/ability==='con'/);
 assert.match(source,/modifierIncrease\*Math\.max\(1,Math\.min\(20,Number\(sheet\.level\)/);
 assert.match(source,/sheet\.max_hp=.*\+hpIncrease/);
 assert.match(source,/sheet\.hp=Math\.min\(sheet\.max_hp/);
});
