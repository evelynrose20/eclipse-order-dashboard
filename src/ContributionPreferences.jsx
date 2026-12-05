import React,{useEffect,useState} from 'react';
import './chamber-permissions.css';

export default function ContributionPreferences({character,request,userId,readOnly=false}){
 const [data,setData]=useState(null);
 const [draft,setDraft]=useState(null);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const url='/thralls/characters/'+character.id+'/contributions';
 useEffect(()=>{
  let active=true;
  setData(null);setDraft(null);setError('');
  request(url).then(result=>{if(active){setData(result);setDraft({...result.preferences})}}).catch(e=>{if(active)setError(e.message)});
  return()=>{active=false};
 },[character.id]);
 const editable=Boolean(data?.can_edit&&!readOnly&&character.player_user_id===userId);
 const upperTiers=[0,24,30,40,50],lowerTiers=[6,8,10,14,18];
 const upperBase=draft?.lactation_state==='established'?18:draft?.lactation_state==='variable'?8:0;
 const lowerBase=draft?.lower_anatomy&&draft.lower_anatomy!=='unspecified'?6:0;
 const upperCapacity=upperBase?(Number(draft.upper_enhancement||0)?upperTiers[Number(draft.upper_enhancement)]:upperBase):0;
 const lowerCapacity=lowerBase?(lowerTiers[Number(draft.lower_enhancement||0)]||6):0;
 const toggle=(key,value)=>setDraft(old=>({...old,[key]:value}));
 async function save(e){
  e.preventDefault();setBusy(true);setError('');setNotice('');
  try{
   const body={
    allow_seating:!!draft.allow_seating,
    gender_identity:draft.gender_identity||'unspecified',
    lower_anatomy:draft.lower_anatomy||'unspecified',
    lactation_state:draft.lactation_state||'none'
   };
   await request(url,{method:'PUT',body});
   setData(old=>({...old,preferences:body}));
   setNotice('Contribution permissions saved.');
  }catch(e){setError(e.message||'Unable to save permissions.')}
  finally{setBusy(false)}
 }
 return <section className="dossier-chapter chamber-permissions">
  <div className="dossier-chapter-head"><span>CHARACTER / CHAMBER</span><h3>Contribution permissions</h3><p>Review your participation permissions and privacy settings.</p></div>
  {error&&<p className="alert" role="alert">{error}</p>}
  {notice&&<p role="status">{notice}</p>}
  {!draft&&!error&&<p>Loading character permissions…</p>}
  {draft&&<form onSubmit={save} className="chamber-permission-form">
   <div className="panel" style={{display:'grid',gap:12}}>
    <strong>Character gender and anatomy</strong>
    <p className="muted">Gender and anatomy are configured separately.</p>
    <label style={{display:'grid',gap:6}}>Gender identity
     <select value={draft.gender_identity||'unspecified'} disabled={!editable} onChange={e=>toggle('gender_identity',e.target.value)}>
      <option value="unspecified">Not specified</option><option value="female">Female</option><option value="male">Male</option><option value="nonbinary">Nonbinary</option><option value="other">Other / fantasy</option>
     </select>
    </label>
    <label style={{display:'grid',gap:6}}>Lower anatomy
     <select value={draft.lower_anatomy||'unspecified'} disabled={!editable} onChange={e=>toggle('lower_anatomy',e.target.value)}>
      <option value="unspecified">Not specified</option><option value="vulva">Vulva / vaginal</option><option value="penis">Penis / seminal</option><option value="mixed">Both / mixed anatomy</option><option value="other">Other / fantasy anatomy</option>
     </select>
    </label>
    <p className="muted">The lower assembly uses this selection to determine its collection category.</p>
   </div>
   <label className="chamber-consent-switch"><input type="checkbox" checked={!!draft.allow_seating} disabled={!editable} onChange={e=>toggle('allow_seating',e.target.checked)}/><span><strong>Allow chamber seating</strong><small>Optional participation. You may withdraw permission at any time.</small></span></label>
   <div className="panel" style={{display:'grid',gap:10}}>
    <strong>Production profile</strong>
    <label style={{display:'grid',gap:6}}>Lactation state
     <select value={draft.lactation_state||'none'} disabled={!editable} onChange={e=>toggle('lactation_state',e.target.value)}>
      <option value="none">Not lactating</option><option value="established">Established lactation</option><option value="variable">Variable lactation</option>
     </select>
    </label>
    <div className="dossier-fields">
     <p><strong>Upper assembly:</strong> {draft.lactation_state&&draft.lactation_state!=='none'?'Physiologically available':'No lactation'}</p>
     <p><strong>Lower assembly:</strong> {draft.lower_anatomy&&draft.lower_anatomy!=='unspecified'?'Categorized from anatomy':'Anatomy not configured'}</p>
    </div>
    <small>Output is determined by timed cycles and the character's production profile. Some cycles may produce nothing.</small>
   </div>
   <div className="panel" style={{display:'grid',gap:12}}>
    <strong>Project VITA — Production optimization</strong>
    <p className="muted">Daily output upgrades are researched and purchased through RNA → Project VITA III. The old manual tier selector has been retired. Your character's participation permission remains optional and can be withdrawn at any time.</p>
    <div className="dossier-fields">
     <p><strong>Upper assembly upgrade:</strong> Tier {Number(draft.upper_enhancement||0)} / 4</p>
     <p><strong>Secondary assembly upgrade:</strong> Tier {Number(draft.lower_enhancement||0)} / 4</p>
     <p><strong>Current daily capacities:</strong> Upper {upperCapacity.toFixed(1)}, Secondary {lowerCapacity.toFixed(1)} fluid units.</p>
    </div>
    <small>Authorized administrators apply earned equipment upgrades through Project VITA, after research certification and payment of workshop materials.</small>
   </div>
   {editable?<button type="submit" className="btn primary" disabled={busy}>{busy?'Saving…':'Save permissions'}</button>:<p className="muted">Read-only. Only this character's player can change contribution permissions.</p>}
   <p className="muted chamber-privacy-note">Turning permission off releases the character and stops the apparatus.</p>
  </form>}
 </section>;
}
