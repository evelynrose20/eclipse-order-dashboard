import React,{useEffect,useMemo,useRef,useState} from 'react';
import {HYDRA_CLEARANCES} from './hydraClearances.js';
import {ACCOUNT_ROLES} from './OrderSheets.jsx';
import './household-account-registry.css';

const ROLES=['member','handler','high_command','domina'];
const identity=member=>{
 const name=String(member?.discord_username||member?.display_name||'').trim();
 return name&&!/^discord-\d+@members\.eclipse\.invalid$/i.test(name)?name:'Family member';
};
const clearance=member=>{
 const n=Number(member.hydra_standing?.clearance||1);
 return String(n).padStart(3,'0')+' · '+(HYDRA_CLEARANCES[n-1]?.[1]||'Guest');
};
const membership=member=>member.order_ranks?.membership==='voidscales'?'Nightsworn':'Petitioner';
const PAGE_SIZE=10;

export default function HouseholdAccountRegistry({members,profile,busy,act,confirmAction,characters=[],servitudeRanks=[],request,onRefresh}){
 const [query,setQuery]=useState('');
 const [filter,setFilter]=useState('all');
 const [page,setPage]=useState(1);
 const [selectedId,setSelectedId]=useState(null);
 const [rankBusy,setRankBusy]=useState(false);
 const [rankError,setRankError]=useState('');
 const thrallsFor=member=>characters.filter(c=>c.player_user_id===member.user_id&&c.collar_bound&&!c.archived&&c.view_mode==='full');
 async function changeThrallRank(character,rank){
  if(rankBusy||busy||!selected||!thrallsFor(selected).some(c=>c.id===character.id)||!servitudeRanks.some(r=>r.code===rank))return;
  setRankBusy(true);setRankError('');
  try{await request('/characters/'+character.id+'/rank',{method:'POST',body:{rank}});await onRefresh();}
  catch(error){setRankError(error.message||'Unable to update Thrall rank.');}
  finally{setRankBusy(false);}
 }
 const closeRef=useRef(null);
 const openButtonRef=useRef(null);
 const selected=members.find(m=>m.user_id===selectedId);
 const matches=useMemo(()=>{
  const q=query.trim().toLocaleLowerCase();
  return members.filter(m=>{
   if(filter==='leadership'&&!['domina','high_command'].includes(m.role))return false;
   if(filter==='nightsworn'&&membership(m)!=='Nightsworn')return false;
   if(filter==='petitioner'&&membership(m)!=='Petitioner')return false;
   return !q||[identity(m),m.display_name,m.role,ACCOUNT_ROLES[m.role]?.label,clearance(m),membership(m)].some(v=>String(v||'').toLocaleLowerCase().includes(q));
  }).sort((a,b)=>identity(a).localeCompare(identity(b)));
 },[members,query,filter]);
 const pages=Math.max(1,Math.ceil(matches.length/PAGE_SIZE));
 const safePage=Math.min(page,pages);
 const visible=matches.slice((safePage-1)*PAGE_SIZE,safePage*PAGE_SIZE);
 useEffect(()=>setPage(1),[query,filter]);
 useEffect(()=>{if(selectedId&&!selected)setSelectedId(null)},[selectedId,selected]);
 useEffect(()=>{
  if(!selected)return;
  closeRef.current?.focus();
  function onKey(event){if(event.key==='Escape')setSelectedId(null);}
  document.addEventListener('keydown',onKey);
  return()=>{document.removeEventListener('keydown',onKey);openButtonRef.current?.focus()};
 },[selectedId,Boolean(selected)]);
 const protectedAccount=m=>busy||m.user_id===profile.id;
 async function remove(m){
  if(!await confirmAction('Remove '+identity(m)+' from Approved Accounts and revoke all active sessions? Their character records will be preserved.'))return;
  await act(m.user_id,'remove-access');
  setSelectedId(null);
 }
 return <section className="hydra-account-registry" aria-label="Approved accounts">
  <div className="hydra-account-registry__heading">
   <div><h2>Approved accounts <span className="hydra-account-count">{members.length}</span></h2><p className="muted">Manage website access and household standing.</p></div>
  </div>
  <div className="hydra-account-registry__toolbar">
   <label className="hydra-account-registry__search"><span className="sr-only">Search approved accounts</span><i className="fa-solid fa-magnifying-glass" aria-hidden="true"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search members or clearances…"/></label>
   <label className="hydra-account-registry__filter"><span className="sr-only">Filter members</span><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All accounts</option><option value="leadership">Leadership</option><option value="nightsworn">Nightsworn</option><option value="petitioner">Petitioners</option></select></label>
   <span className="hydra-account-registry__shown">{matches.length} {matches.length===1?'account':'accounts'}</span>
  </div>
  <div className="hydra-account-registry__table-wrap">
   <table className="hydra-account-registry__table">
    <thead><tr><th scope="col">Member</th><th scope="col">Website access</th><th scope="col">Household clearance</th><th scope="col">Membership</th><th scope="col">Thrall ranks</th><th scope="col"><span className="sr-only">Manage</span></th></tr></thead>
    <tbody>{visible.map(m=><tr key={m.user_id}>
      <td data-label="Member"><strong>{identity(m)}</strong>{m.role==='domina'&&<small>Household leadership</small>}</td>
      <td data-label="Website access">{ACCOUNT_ROLES[m.role]?.label||m.role}</td>
      <td data-label="Household clearance">{clearance(m)}</td>
      <td data-label="Membership">{membership(m)}</td>
      <td data-label="Thrall ranks">{thrallsFor(m).length?thrallsFor(m).map(c=><small key={c.id}>{c.name}: {c.rank||'Unranked'}</small>):'—'}</td>
      <td className="hydra-account-registry__action"><button type="button" className="btn secondary" onClick={e=>{openButtonRef.current=e.currentTarget;setRankError('');setSelectedId(m.user_id)}} aria-label={'Manage '+identity(m)}><i className="fa-solid fa-gear" aria-hidden="true"/> Manage</button></td>
     </tr>)}</tbody>
   </table>
   {!visible.length&&<div className="hydra-account-registry__empty">{members.length?'No members match this search.':'No approved accounts yet.'}</div>}
  </div>
  {pages>1&&<nav className="hydra-account-registry__pagination" aria-label="Account pages"><button type="button" disabled={safePage===1} onClick={()=>setPage(p=>Math.max(1,p-1))}>Previous</button><span>Page {safePage} of {pages}</span><button type="button" disabled={safePage===pages} onClick={()=>setPage(p=>Math.min(pages,p+1))}>Next</button></nav>}
  {selected&&<div className="hydra-account-registry__overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedId(null)}}>
   <section className="hydra-account-registry__dialog" role="dialog" aria-modal="true" aria-labelledby="hydra-account-editor-title">
    <header><div><small>Household registry</small><h3 id="hydra-account-editor-title">{identity(selected)}</h3></div><button type="button" className="hydra-account-registry__close" ref={closeRef} onClick={()=>setSelectedId(null)} aria-label="Close account management"><i className="fa-solid fa-xmark" aria-hidden="true"/></button></header>
    <p className="muted">Website permissions and in-character household standing are managed separately.</p>
    <div className="hydra-account-registry__fields">
     <label>Website access<select value={selected.role} disabled={protectedAccount(selected)} onChange={e=>act(selected.user_id,'role',{role:e.target.value})}>{ROLES.map(role=><option value={role} key={role}>{ACCOUNT_ROLES[role]?.label||role}</option>)}</select></label>
     <label>Household clearance<select value={selected.hydra_standing?.clearance||1} disabled={protectedAccount(selected)||Number(selected.hydra_standing?.clearance)===10} onChange={e=>act(selected.user_id,'hydra-standing',{field:'clearance',value:Number(e.target.value)})}>{Number(selected.hydra_standing?.clearance)===10&&<option value={10}>010 · Sovereign</option>}{HYDRA_CLEARANCES.slice(0,9).map(([code,title])=><option key={code} value={Number(code)}>{code} · {title}</option>)}</select></label>
     <label>Household membership<select value={selected.order_ranks?.membership||'freshscales'} disabled={protectedAccount(selected)} onChange={e=>act(selected.user_id,'order-rank',{track:'membership',code:e.target.value})}><option value="freshscales">Petitioner</option><option value="voidscales">Nightsworn</option></select></label>
    </div>
    <section className="hydra-account-registry__fields" aria-label="Thrall ranks">
     <h4>Thrall ranks</h4>
     {thrallsFor(selected).length?thrallsFor(selected).map(c=><label key={c.id}>{c.name}<select aria-label={'Thrall rank for '+c.name} value={c.servitude_rank||''} disabled={rankBusy||busy||!servitudeRanks.length} onChange={e=>changeThrallRank(c,e.target.value)}><option value="" disabled>Select rank</option>{c.servitude_rank&&!servitudeRanks.some(r=>r.code===c.servitude_rank)&&<option value={c.servitude_rank} disabled>{c.rank||'Legacy rank'}</option>}{servitudeRanks.map(r=><option key={r.code} value={r.code}>{r.title}</option>)}</select></label>):<p className="muted">No active bound characters linked to this account.</p>}
     {rankError&&<p role="alert">{rankError}</p>}
    </section>
    <footer><button type="button" className="btn secondary" onClick={()=>setSelectedId(null)}>Close</button><button type="button" className="eo-revoke-access" disabled={protectedAccount(selected)} onClick={()=>remove(selected)}><i className="fa-solid fa-user-slash" aria-hidden="true"/> Remove access</button></footer>
   </section>
  </div>}
 </section>;
}
