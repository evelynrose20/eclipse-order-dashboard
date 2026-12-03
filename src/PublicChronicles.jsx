import React,{useEffect,useState} from 'react';
import {ERAS} from './LoreArchive.jsx';
import './public-chronicles.css';

const API=(import.meta.env.VITE_ECLIPSE_API_URL||'').replace(/\/+$/,'');
const eraName=era=>ERAS.find(([id])=>id===era)?.[1]||era;
const CHAPTERS=['garlemald','arr','heavensward','stormblood','shadowbringers','endwalker','dawntrail','present'];
// Published founding summaries remain readable while the archive loads.
const FOUNDING_RECORDS=[
 {id:'hydra-bloodline',title:'The Remaining Bloodline',era:'present',kind:'history',published:true,summary:'Two surviving vampires guard the last of their line.',body:'The old bloodline lives on through two soon-to-be-wed vampires. Their household is bound by loyalty, secrecy, and the difficult obligations of belonging.'},
 {id:'hydra-house',title:'The Hidden House',era:'present',kind:'history',published:true,summary:'Hydra makes its home deep in the mountains of Doma.',body:'Far from the roads and settlements, the family lives in a secluded Doman mountain residence. Those who join its household need not be vampires or members of the bloodline.'},
 {id:'hydra-oath',title:'The Oath and Its Price',era:'present',kind:'history',published:true,summary:'Service, clearance, and bloodline induction are different paths.',body:'The house is served by two founding branches, with room for others to form. Some swear ordinary loyalty. Others voluntarily take the arduous path of a thrall in hope of one day earning a place in the bloodline.'}
];
const LEGACY_PUBLIC_IDS=new Set(['origins-thirteenth','carteneau-crossing','yanxia-order','final-days-fall','dawntrail-return','new-cassia']);
const excerpts=body=>String(body||'').split(/\n\s*\n/).filter(Boolean);
export default function PublicChronicles(){
 const [entries,setEntries]=useState(FOUNDING_RECORDS),[state,setState]=useState('loading'),[selected,setSelected]=useState(null);
 useEffect(()=>{
  let active=true;const controller=new AbortController();
  async function load(){
   try{
    const response=await fetch(API+'/lore/public',{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw new Error('unavailable');
    const result=await response.json();
    if(!active)return;
    const rows=(result.entries||[]).filter(e=>e.published&&!LEGACY_PUBLIC_IDS.has(e.id));
    const visible=rows.length?rows:FOUNDING_RECORDS;
    setEntries(visible);setSelected(old=>old&&visible.some(e=>e.id===old)?old:visible.find(e=>e.kind==='history')?.id||null);setState('ready');
   }catch(e){if(active&&e.name!=='AbortError')setState('unavailable')}
  }
  void load();
  const refresh=()=>{if(document.visibilityState==='visible')void load()};
  document.addEventListener('visibilitychange',refresh);
  return()=>{active=false;controller.abort();document.removeEventListener('visibilitychange',refresh)};
 },[]);
 const records=entries.filter(e=>e.kind==='history');
 const current=entries.find(e=>e.id===selected)||records[0]||entries[0];

 return <section className="public-section imperial-chronicles" id="chronicles" aria-labelledby="chronicles-heading">
  <div className="public-section-inner">
   <div className="imperial-chronicles-head">
    <div><div className="public-section-tag"><span>03</span><i/><span>THE WRITTEN RECORD</span></div><h2 id="chronicles-heading">Bloodline and Oath.<br/><em>The House Endures.</em></h2></div>
    <p>The surviving bloodline, its mountain sanctuary in Doma, and the stories of those who choose to belong.</p>
   </div>
   <div className="imperial-chronicles-frame">
    <div className="imperial-chronicles-timeline" aria-label="History of Hydra">
     <div className="imperial-timeline-title">THE HOUSE CHRONICLE</div>
     {CHAPTERS.map((era,i)=>{
      const chapters=records.filter(e=>e.era===era);
      return <div className="imperial-era" key={era}>
       <span className="imperial-era-index">{String(i+1).padStart(2,'0')}</span>
       <div><strong>{eraName(era)}</strong>
        {chapters.length?chapters.map(ch=><button type="button" key={ch.id} className={'imperial-chapter '+(current?.id===ch.id?'active':'')} aria-pressed={current?.id===ch.id} onClick={()=>setSelected(ch.id)}>{ch.title}</button>):<small>Chronicle yet to be published</small>}
       </div>
      </div>;
     })}
    </div>
    <div className="imperial-chronicles-reading" aria-live="polite">
     {state==='loading'?<article><span className="imperial-record-kicker">THE FOUNDING RECORD</span><h3>{current?.title||'Hydra remembers.'}</h3>{current?.summary&&<p className="imperial-record-lead">{current.summary}</p>}<div className="imperial-record-text">{excerpts(current?.body).map((p,i)=><p key={i}>{p}</p>)}</div></article>:
      state==='unavailable'?<article><span className="imperial-record-kicker">THE FOUNDING RECORD</span><h3>{current?.title||'Hydra remembers.'}</h3>{current?.summary&&<p className="imperial-record-lead">{current.summary}</p>}<div className="imperial-record-text">{excerpts(current?.body).map((p,i)=><p key={i}>{p}</p>)}</div><small className="imperial-chronicles-stale">The complete chronicle is available when the household archives reopen.</small></article>:
      current?<article key={current.id}><span className="imperial-record-kicker">{eraName(current.era)} · HOUSE CHRONICLE</span><h3>{current.title}</h3>{current.summary&&<p className="imperial-record-lead">{current.summary}</p>}<div className="imperial-record-text">{excerpts(current.body).map((p,i)=><p key={i}>{p}</p>)}</div></article>:
      <p className="imperial-chronicles-message">The record awaits its first published chapter.</p>}
    </div>
   </div>
   <div className="imperial-chronicles-footer"><span>THE RECORD BELONGS TO THE HOUSE.</span><a href="?lore">Explore the full archives <span aria-hidden="true">↗</span></a></div>
  </div>
 </section>;
}
