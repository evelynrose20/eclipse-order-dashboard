import React,{useMemo,useState} from 'react';
import {handbookChapters} from './hydraHandbook.js';
import './handbook.css';
export default function Handbook({staff=false,onNavigate,available=[]}){
 const [audience,setAudience]=useState('member'),[query,setQuery]=useState(''),[selected,setSelected]=useState('start');
 const chapters=useMemo(()=>handbookChapters.filter(c=>c.audience===(staff?audience:'member')&&[c.title,...c.sections.flatMap(s=>[s.heading,s.body])].join(' ').toLowerCase().includes(query.trim().toLowerCase())),[staff,audience,query]);
 const chapter=chapters.find(c=>c.id===selected)||chapters[0];
 const index=chapters.findIndex(c=>c.id===chapter?.id);
 return <section className="handbook-workspace" aria-label="Hydra Handbook">
  <div className="handbook-tools">{staff&&<nav aria-label="Guide audience" className="gg-tabs">{[['member','Player guide'],['staff','Staff guide']].map(([id,label])=><button type="button" key={id} aria-pressed={audience===id} className={audience===id?'active':''} onClick={()=>{setAudience(id);setSelected(id==='member'?'start':'gm');setQuery('')}}>{label}</button>)}</nav>}<label className="handbook-search"><i className="fa-solid fa-magnifying-glass" aria-hidden="true"/><input type="search" aria-label="Search handbook" placeholder="Search the handbook…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
  <div className="handbook-layout"><aside className="handbook-index" aria-label="Chapter contents"><h2>Contents</h2>{chapters.map((c,i)=><button type="button" key={c.id} aria-current={chapter?.id===c.id?'page':undefined} onClick={()=>setSelected(c.id)}><small>{String(i+1).padStart(2,'0')}</small>{c.title}</button>)}{!chapters.length&&<p>No matching chapters.</p>}</aside>
  <article className="handbook-chapter">{chapter?<><div className="handbook-chapter-head"><div><span>CHAPTER {String(index+1).padStart(2,'0')}</span><h2>{chapter.title}</h2></div>{available.includes(chapter.page)&&<button type="button" className="btn secondary" onClick={()=>onNavigate(chapter.page)}>Open workspace <i className="fa-solid fa-arrow-right" aria-hidden="true"/></button>}</div>{chapter.sections.map(s=><section key={s.heading}><h3>{s.heading}</h3><p>{s.body}</p></section>)}<footer><button type="button" disabled={index<=0} onClick={()=>setSelected(chapters[index-1].id)}>Previous chapter</button><button type="button" disabled={index>=chapters.length-1} onClick={()=>setSelected(chapters[index+1].id)}>Next chapter</button></footer></>:<p>Try another search term to find a guide.</p>}</article></div>
 </section>
}
