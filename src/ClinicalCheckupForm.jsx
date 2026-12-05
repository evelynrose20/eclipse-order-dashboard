import React from 'react';
import {checkupSections,confidentialCheckupSections} from './medicalCheckup.js';
import {clinicalField,decodeClinicalChoice,encodeClinicalChoice} from './clinicalFields.js';

function ClinicalField({name,value='',onChange,disabled}){
 const f=clinicalField(name);
 if(f.kind==='choice'){
  const {choice,detail}=decodeClinicalChoice(value,f.options);
  return <div className="med-clinical-field"><label>{name}<select disabled={disabled} value={choice} onChange={e=>onChange(encodeClinicalChoice(e.target.value,detail))}><option value="">Not recorded</option>{f.options.map(o=><option key={o}>{o}</option>)}</select></label><input disabled={disabled} aria-label={name+' — details'} placeholder="Optional details" value={detail} maxLength={3800} onChange={e=>onChange(encodeClinicalChoice(choice,e.target.value))}/></div>
 }
 if(f.kind==='measurement')return <label className="med-clinical-field">{name}<div className="med-measurement"><input disabled={disabled} value={value} maxLength={120} placeholder={f.placeholder} onChange={e=>onChange(e.target.value)}/><span>{f.unit}</span></div></label>;
 if(f.kind==='short')return <label className="med-clinical-field">{name}<input disabled={disabled} value={value} maxLength={4000} placeholder="Not recorded" onChange={e=>onChange(e.target.value)}/></label>;
 return <label className="med-clinical-field med-clinical-wide">{name}<textarea disabled={disabled} rows={3} maxLength={4000} placeholder="Record agreed findings, if applicable" value={value} onChange={e=>onChange(e.target.value)}/></label>;
}
export default function ClinicalCheckupForm({draft,page,setPage,setField,busy,patientName}){
 const general=checkupSections[draft.category],sections=[...general,...confidentialCheckupSections[draft.category]];
 const [title,fields]=sections[page]||sections[0],privatePage=page>=general.length,locked=privatePage&&!draft.privateAllowed;
 const count=fields=>fields.filter(k=>draft.payload[k]?.trim()).length;
 const visibleFields=sections.filter((_,i)=>i<general.length||draft.privateAllowed).flatMap(([,fields])=>fields);
 const answered=count(visibleFields);
 return <div className="med-checkup"><div className="med-checkup-summary"><div><span className="med-kicker">PATIENT DOSSIER</span><strong>{patientName||'Patient'}</strong><small>{draft.category==='initial-checkup'?'Comprehensive initial examination':'Follow-up examination'}</small></div><div><span>{answered} / {visibleFields.length} recorded</span><progress max={visibleFields.length} value={answered}/><small>Unanswered fields remain unrecorded.</small></div></div>
 <div className="med-checkup-layout"><nav aria-label="Examination sections" className="med-checkup-nav">{sections.map(([name,keys],i)=><button type="button" key={name} disabled={busy} aria-current={page===i?'step':undefined} onClick={()=>setPage(i)}><span><i className={'fa-solid '+(i>=general.length?'fa-lock':'fa-clipboard-list')} aria-hidden="true"/> {name}</span><small>{i>=general.length&&!draft.privateAllowed?'Access required':count(keys)+' / '+keys.length}</small></button>)}</nav>
 <section className="med-checkup-fields" aria-label={title}><div className="med-title"><h3>{title}</h3><span className="med-state">{privatePage?'Confidential':'General'}</span></div>{privatePage&&<p>{locked?'The patient must grant sensitive clinical history access before these fields can be recorded.':'Optional confidential history. Saved separately from general findings.'}</p>}{!locked&&<div className="med-clinical-grid">{fields.map(name=><ClinicalField key={name} name={name} value={draft.payload[name]||''} disabled={busy} onChange={v=>setField(name,v)}/>)}</div>}<div className="med-checkup-navigation"><button type="button" disabled={busy||page===0} onClick={()=>setPage(page-1)}>Previous section</button><span>Section {page+1} of {sections.length}</span><button type="button" disabled={busy||page===sections.length-1} onClick={()=>setPage(page+1)}>Next section</button></div></section></div></div>;
}
