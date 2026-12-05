import React from 'react';
import './order-sheets.css';
import './character-journal.css';

export const ACCOUNT_ROLES = {
  domina:{label:'Household Administrator',description:'All records, member roles and administrative assignments'},
  high_command:{label:'Staff Administrator',description:'Full roster and administrative character control'},
  handler:{label:'Master / Mistress',description:'Full access only to assigned characters'},
  member:{label:'Member',description:'Their own unbound character sheets, or collar-limited views'}
};
const ABILITIES = [
  ['str','Strength'],['dex','Dexterity'],['con','Constitution'],
  ['int','Intelligence'],['wis','Wisdom'],['cha','Charisma']
];
const SKILLS = [
  ['Acrobatics','dex'],['Animal Handling','wis'],['Arcana','int'],
  ['Athletics','str'],['Deception','cha'],['History','int'],
  ['Insight','wis'],['Intimidation','cha'],['Investigation','int'],
  ['Medicine','wis'],['Nature','int'],['Perception','wis'],
  ['Performance','cha'],['Persuasion','cha'],['Religion','int'],
  ['Sleight of Hand','dex'],['Stealth','dex'],['Survival','wis']
];
const mod = n => Math.floor((Number(n||10)-10)/2);
const signed = n => (n>=0?'+':'')+n;
export function LimitedSheet({character}){
  return <section className="panel bound-sheet">
    <div className="bound-heading"><div className="bound-emblem"><i className="fa-solid fa-link"/></div><div><div className="eyebrow">ARCANE COLLAR · BOUND RECORD</div><h2>{character.name}</h2><p>{character.rank}</p></div></div>
    <p className="bound-intro">Your character is under a magical binding. The household registry displays only the details the collar allows you to perceive. This seal affects only the character's knowledge, never the player's choices or boundaries.</p>
    <div className="limited-grid">
      <div><small>CHARACTER</small><strong>{character.name}</strong></div>
      <div><small>ROLE</small><strong>{character.specialty||'Unassigned'}</strong></div>
      <div><small>ASSIGNED HANDLER</small><strong>{character.owner||'Unassigned'}</strong></div>
      <div><small>COLLAR STATUS</small><strong>Binding active</strong></div>
      <div><small>VISIBLE CONDITION</small><strong>{character.hp ?? 'Unknown'} HP</strong></div>
    </div>
    <div className="sealed"><span className="sealed-symbol"><i className="fa-solid fa-lock"/></span><div><h3>Arcane seals are active</h3><p>Ability scores, saving throws, skills, spells, possessions, class features, and private notes are sealed from this character's view. The Imperatrix and authorized handlers may consult the complete record.</p></div></div>
  </section>;
}
function TextSection({label,value}){
  return <div className="sheet-section"><h3>{label}</h3><div className="sheet-text">{value || 'Nothing recorded yet.'}</div></div>;
}
export function FullDndSheet({character,onRoll,rolling=false}){
  const proficiency=Number(character.proficiency_bonus || Math.min(6,2+Math.floor(((Number(character.level)||1)-1)/4)));
  const skills=character.skills && typeof character.skills==='object' && !Array.isArray(character.skills) ? character.skills : {};
  const saves=character.saving_throws && typeof character.saving_throws==='object' && !Array.isArray(character.saving_throws) ? character.saving_throws : {};
  return <div className="full-dnd journal-sheet">
    <div className="journal-sheet-identity">{[['Job',character.class_name],['Level',character.level],['Species',character.species],['Alignment',character.alignment],['XP',character.experience]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value??'—'}</strong></div>)}</div>
    <div className="journal-sheet-core">
     <section className="journal-attributes" aria-label="Ability scores">{ABILITIES.map(([key,label])=><div className="journal-ability" key={key}><small>{label}</small>{onRoll?<button type="button" className="journal-roll" disabled={rolling} onClick={()=>onRoll('ability',key,label)} title={'Roll '+label}>{signed(mod(character[key]))} <i className="fa-solid fa-dice-d20"/></button>:<strong>{signed(mod(character[key]))}</strong>}<span>{character[key]??10}</span></div>)}</section>
     <section className="journal-checks"><h3>Saving throws</h3><div className="journal-proficiency">Proficiency bonus <strong>{signed(proficiency)}</strong></div>{ABILITIES.map(([key,label])=><div className="journal-check" key={key}><span className={'journal-trained '+(saves[key]?'trained':'')} aria-label={saves[key]?'Proficient':'Not proficient'}/><span>{label}</span>{onRoll?<button type="button" className="journal-roll" disabled={rolling} onClick={()=>onRoll('saving_throw',key,label+' save')}>{signed(mod(character[key])+(saves[key]?proficiency:0))} <i className="fa-solid fa-dice-d20"/></button>:<strong>{signed(mod(character[key])+(saves[key]?proficiency:0))}</strong>}</div>)}<h3>Skills</h3>{SKILLS.map(([name,key])=><div className="journal-check" key={name}><span className={'journal-trained '+(skills[name]?'trained':'')} aria-label={skills[name]?'Proficient':'Not proficient'}/><span>{name} <small>{key.toUpperCase()}</small></span>{onRoll?<button type="button" className="journal-roll" disabled={rolling} onClick={()=>onRoll('skill',name,name)}>{signed(mod(character[key])+(skills[name]?proficiency:0))} <i className="fa-solid fa-dice-d20"/></button>:<strong>{signed(mod(character[key])+(skills[name]?proficiency:0))}</strong>}</div>)}</section>
     <section className="journal-combat"><div className="journal-combat-values">{[['Armor class',character.armor_class??10],['Initiative',signed(mod(character.dex))],['Speed',(character.speed??30)+' yalms']].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
     {[[ 'HP',character.hp,character.max_hp],['MP',character.spell_points,character.max_spell_points]].map(([label,value,max])=><div className="journal-resource" key={label}><small>{label}</small><strong>{value??'—'} / {max??'—'}</strong>{Number(max)>0&&value!=null&&<div className={'journal-meter '+label.toLowerCase()}><span style={{width:Math.max(0,Math.min(100,Number(value)/Number(max)*100))+'%'}}/></div>}</div>)}
     <div className="journal-combat-values">{[['Temp HP',character.temp_hp??0],['Hit dice',character.hit_dice||'—'],['Ability points',character.ability_points??0]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
     <TextSection label="Unlocked class abilities" value={Array.isArray(character.class_features)?character.class_features.join(' · '):''}/><TextSection label="Features & traits" value={character.features}/><TextSection label="Conditions" value={character.conditions}/><TextSection label="Proficiencies & languages" value={character.proficiencies}/>
     </section>
    </div>
    <details className="journal-sheet-notes"><summary>Additional spell notes & personal effects</summary><div className="journal-note-grid"><TextSection label="Additional spell notes" value={character.spells}/><TextSection label="Personal effects (RP only)" value={character.inventory}/></div></details>
    <details className="journal-sheet-notes"><summary>Personality & character history</summary><div className="journal-note-grid"><TextSection label="Background" value={character.background}/>{[['Personality',character.personality],['Ideals',character.ideals],['Bonds',character.bonds],['Flaws',character.flaws]].map(([label,value])=><TextSection key={label} label={label} value={value}/>)}</div></details>
  </div>;
}
export function MemberDirectory({members,currentRole,onChangeRole,onChangeStanding}){
  return <section className="panel"><div className="panel-heading"><div><h2>Order membership & command hierarchy</h2><p>Roles control what each authenticated account can access.</p></div></div>
    <div className="hierarchy-grid">{Object.entries(ACCOUNT_ROLES).map(([key,item])=><div className={'hierarchy-card hierarchy-'+key} key={key}><strong>{item.label}</strong><p>{item.description}</p><span>{members.filter(m=>m.role===key).length} account(s)</span></div>)}</div>
    <div className="table-scroll"><table><thead><tr><th>MEMBER ACCOUNT</th><th>ROLE</th><th>MEMBER STANDING</th><th>CHANGE PERMISSIONS</th></tr></thead><tbody>{members.map(m=><tr key={m.user_id}><td>{m.email}</td><td>{ACCOUNT_ROLES[m.role]?.label||m.role}</td><td><select aria-label={'Member standing for '+m.email} value={m.standing||'Initiate'} disabled={!['domina','high_command'].includes(currentRole)} onChange={e=>onChangeStanding(m,e.target.value)}>{['Initiate','Associate','Established','Veteran'].map(rank=><option key={rank} value={rank}>{rank}</option>)}</select></td><td><select aria-label={'Assign role for '+m.email} value={m.role} disabled={!['domina','high_command'].includes(currentRole) || (currentRole==='high_command'&&['domina','high_command'].includes(m.role))}
      onChange={e=>onChangeRole(m,e.target.value)}>
      {Object.entries(ACCOUNT_ROLES).filter(([key])=>currentRole==='domina'||(!['domina','high_command'].includes(key))).map(([key,value])=><option value={key} key={key}>{value.label}</option>)}
      </select></td></tr>)}</tbody></table></div>
    <div className="hint-box"><strong>Membership</strong><p>Members may request entry to Hydra. The Imperatrix approves applications and assigns duties. Every member controls their own roleplay boundaries and preferences.</p></div>
  </section>;
}
