import React,{useEffect,useState,useRef} from 'react';
import './treasury.css';

const money=n=>Number(n||0).toLocaleString()+' gil';
const categoryLabel=s=>({trade:'Trade revenue',daily_pay:'Household wages',mission:'Event rewards',research:'Research grants'}[s]||String(s||'').replaceAll('_',' '));
const noteLabel=s=>String(s||'').replace(/Order daily pay/g,'Household wages');
const cycleLabel=s=>s?new Date(String(s).slice(0,10)+'T12:00:00Z').toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'Not run yet';

export default function Treasury({request,canManage=false,readOnly=false}){
 const [data,setData]=useState(null);
 const [tab,setTab]=useState('overview'),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [settings,setSettings]=useState(null);
 const command=canManage&&!readOnly;
 const [filter,setFilter]=useState({direction:'all',search:'',from:'',to:'',page:1}),[ledger,setLedger]=useState(null),[ledgerBusy,setLedgerBusy]=useState(false),[ledgerError,setLedgerError]=useState('');
 const policyDialog=useRef(null);
 useEffect(()=>{if(tab!=='ledger'||!command)return;let live=true;setLedgerBusy(true);setLedgerError('');request('/treasury/ledger',{method:'POST',body:filter}).then(r=>{if(live)setLedger(r)}).catch(e=>{if(live)setLedgerError(e.message)}).finally(()=>{if(live)setLedgerBusy(false)});return()=>{live=false}},[tab,command,filter,data]);
 async function refresh(){
  const result=await request('/treasury');setData(result);setSettings(result.settings);
 }
 useEffect(()=>{refresh().catch(e=>setError(e.message))},[]);
 async function submit(path,body,success){
  setBusy(true);setError('');setNotice('');
  try{
   await request(path,{method:'POST',body});await refresh();
   setNotice(success);
  }catch(e){setError(e.message||String(e))}
  finally{setBusy(false)}
 }
 const saveSettings=()=>submit('/treasury/settings',{daily_wage:Number(settings.daily_wage),reset_hour_utc:Number(settings.reset_hour_utc),enabled:!!settings.enabled},'Daily wage policy updated.');
 const totals=(data?.categories||[]).reduce((t,r)=>({...t,[r.direction]:(t[r.direction]||0)+Number(r.total)}),{income:0,expense:0});
 const members=data?.headcount?.workers||0,thralls=data?.headcount?.thralls||0;
 const memberCost=data?.settings?.enabled?Number(data.headcount.daily_cost):0,thrallCost=0,daily=memberCost;
 const days=Array.from({length:30},(_,i)=>{const d=new Date((data?.today||'2000-01-30')+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-29+i);const day=d.toISOString().slice(0,10),rows=(data?.activity||[]).filter(r=>String(r.day).slice(0,10)===day);return {day,income:Number(rows.find(r=>r.direction==='income')?.total||0),expense:Number(rows.find(r=>r.direction==='expense')?.total||0)}});
 const max=Math.max(1,...days.flatMap(d=>[d.income,d.expense]));
 const filterBy=(key,value)=>setFilter(f=>({...f,[key]:value,page:1}));
 return <section className="eo-treasury">
  <header className="eo-treasury-heading"><div><span className="eo-treasury-eyebrow">HYDRA · HOUSEHOLD LEDGER</span><h2>House Treasury</h2></div><button type="button" onClick={()=>refresh().catch(e=>setError(e.message))}><i className="fa-solid fa-rotate"/> Refresh</button></header>
  {error&&<p className="alert" role="alert">{error.replaceAll('_',' ')}</p>}
  {notice&&<p role="status" className="eo-treasury-notice">{notice}</p>}
  {!data?<section className="panel">Opening the treasury ledger…</section>:<>
   <div className="eo-treasury-summary"><div className="eo-treasury-reserve"><small>AVAILABLE HOUSEHOLD RESERVES</small><strong>{money(data.balance)}</strong><span>Last recorded wage reset: {cycleLabel(data.latest_run?.cycle_date)}</span></div>{command&&<div className="eo-treasury-metrics"><div><small>INCOME · 30 DAYS</small><strong className="plus">+{money(totals.income)}</strong></div><div><small>EXPENSES · 30 DAYS</small><strong className="minus">−{money(totals.expense)}</strong></div><div><small>NET REVENUE · 30 DAYS</small><strong className={totals.income>=totals.expense?'plus':'minus'}>{money(totals.income-totals.expense)}</strong></div></div>}</div>
   <nav className="eo-treasury-tabs" aria-label="Treasury sections">
    {[['overview','Overview'],...(command?[['ledger','House Ledger']]:[]),['wages','NPC Wages']].map(([id,label])=><button type="button" key={id} className={tab===id?'current':''} onClick={()=>setTab(id)}>{label}</button>)}
   </nav>
   {tab==='overview'&&<><div className="eo-treasury-grid"><section className="eo-treasury-panel"><h3>Treasury activity</h3>{command?<><div className="eo-treasury-chart" role="img" aria-label="Daily treasury income and expenses for the last 30 days">{days.map(d=><div className="eo-treasury-bar-pair" key={d.day} title={d.day+' · Income '+money(d.income)+' · Expenses '+money(d.expense)}><span style={{height:(d.income/max*100)+'%'}}/><span style={{height:(d.expense/max*100)+'%'}}/></div>)}</div><div className="eo-treasury-chart-axis"><span>{days[0].day}</span><span>{days[29].day}</span></div><small><span className="plus">■ Income</span> · <span className="minus">■ Expenses</span> · Peak daily amount {money(max===1&&!totals.income&&!totals.expense?0:max)}</small>{!totals.income&&!totals.expense&&<p>No transactions in this period.</p>}</>:<p>Household reserves are funded by trade. Detailed financial accounts are available to household leadership.</p>}</section><section className="eo-treasury-panel"><h3>Daily obligations</h3><div className="eo-treasury-wallet-amount">{money(daily)} / day</div><div className="eo-treasury-transaction"><span>Paid NPCs · {members}</span><strong>{money(memberCost)}</strong></div><div className="eo-treasury-transaction"><span>Thrall NPCs · {thralls}</span><strong>{money(thrallCost)}</strong></div><small>Reserve coverage at current wage rates, excluding other expenses and future income</small><strong>{daily?Math.floor(data.balance/daily)+' days':'No scheduled wage expense'}</strong></section></div>
   {command&&<div className="eo-treasury-grid"><section className="eo-treasury-panel"><h3>Revenue sources · 30 days</h3>{(data.categories||[]).filter(r=>r.direction==='income').map(r=><div key={r.category}><div className="eo-treasury-transaction"><span>{categoryLabel(r.category)}</span><strong>{money(r.total)}</strong></div><div className="eo-treasury-source-track"><span style={{width:(totals.income?Number(r.total)/totals.income*100:0)+'%'}}/></div></div>)}{!totals.income&&<p>No recorded income this period.</p>}</section><section className="eo-treasury-panel"><h3>Recent transactions</h3>{data.ledger.slice(0,6).map(l=><div className="eo-treasury-transaction" key={l.id}><span>{categoryLabel(l.category)}<small>{noteLabel(l.note)}</small></span><strong className={l.direction==='income'?'plus':'minus'}>{l.direction==='income'?'+':'−'}{money(l.amount)}</strong></div>)}{!data.ledger.length&&<p>No recorded transactions.</p>}<button type="button" onClick={()=>setTab('ledger')}>Open house ledger</button></section></div>}</>}
   {tab==='wages'&&<div className="eo-treasury-grid">
    <section className="eo-treasury-panel">
     <span className="eo-treasury-eyebrow">DAILY WAGE POLICY</span><h3>Household wage policy</h3>
     <p>Residents receive wages from the house treasury. Thrall NPCs and school pupils are exempt. Individual rates can be set in the resident register.</p>
     <div className="eo-treasury-paybands"><div><span>REGULAR NPC</span><strong>{money(settings?.daily_wage)}</strong><small>per NPC / reset</small></div><div><span>THRALL</span><strong>{money(0)}</strong><small>per NPC / reset</small></div></div>
     <div className="eo-treasury-reset"><span>RESET HOUR</span><strong>{String(settings?.reset_hour_utc??15).padStart(2,'0')}:00 UTC</strong></div>
     {command&&<><button type="button" onClick={()=>{setSettings({...data.settings});policyDialog.current?.showModal()}}>Edit wage policy</button><dialog ref={policyDialog} className="eo-treasury-dialog"><div className="eo-treasury-policy-editor"><h4>Household wage policy</h4><div className="eo-treasury-fields"><label>Default NPC wage / day<input type="number" min="0" max="10000" value={settings.daily_wage} onChange={e=>setSettings({...settings,daily_wage:e.target.value})}/></label><label>Reset hour (UTC)<select value={settings.reset_hour_utc} onChange={e=>setSettings({...settings,reset_hour_utc:e.target.value})}>{Array.from({length:24},(_,i)=><option key={i} value={i}>{String(i).padStart(2,'0')}:00</option>)}</select></label></div><label className="eo-treasury-toggle"><input type="checkbox" checked={!!settings.enabled} onChange={e=>setSettings({...settings,enabled:e.target.checked})}/> Daily wage payouts enabled</label><button type="button" disabled={busy} onClick={async()=>{await saveSettings()}}>Save pay policy</button><button type="button" onClick={()=>policyDialog.current?.close()}>Close</button>{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}</div></dialog></>}
    </section>
    <section className="eo-treasury-panel eo-treasury-operations"><span className="eo-treasury-eyebrow">HOUSEHOLD FINANCES</span><h3>Household revenue</h3>
     <div className="eo-treasury-flow"><div><span>01</span><strong>Deliver a trade order</strong><small>Materials leave household stores or a crafted item leaves a character's bag</small></div><div><span>02</span><strong>Buyer pays the treasury</strong><small>Contract's gil value × units successfully delivered</small></div><div><span>03</span><strong>NPC wages</strong><small>Withdraw from the same treasury with a permanent ledger entry</small></div></div>
     <p className="eo-treasury-caution">If money is short, daily pay is proportionally reduced. Shortfalls are recorded in the wage history.</p>
     {command&&<div className="eo-treasury-run-history"><h4>Recent resets</h4>{data.runs.slice(0,8).map(run=><div key={run.cycle_date}><span>{cycleLabel(run.cycle_date)} · {run.recipients} NPCs</span><strong>{money(run.paid_total)} / {money(run.requested_total)}</strong></div>)}{!data.runs.length&&<p>The wage ledger will populate at the next processed reset.</p>}</div>}
    </section>
   </div>}
   {tab==='ledger'&&command&&<section className="eo-treasury-panel"><span className="eo-treasury-eyebrow">HOUSEHOLD ACCOUNTS</span><h3>House ledger</h3><div className="eo-treasury-filters"><label>Search<input value={filter.search} onChange={e=>filterBy('search',e.target.value)} placeholder="Transaction, character or note"/></label><label>Direction<select value={filter.direction} onChange={e=>filterBy('direction',e.target.value)}><option value="all">All transactions</option><option value="income">Income</option><option value="expense">Expenses</option></select></label><label>From<input type="date" value={filter.from} onChange={e=>filterBy('from',e.target.value)}/></label><label>To<input type="date" value={filter.to} onChange={e=>filterBy('to',e.target.value)}/></label></div>{ledgerError&&<p role="alert">{ledgerError}</p>}{ledgerBusy&&<small role="status">Opening ledger…</small>}<div className="eo-treasury-ledger-head"><span>TRANSACTION</span><span>CHANGE</span><span>BALANCE AFTER</span></div>{(ledger?.rows||[]).map(l=><div className="eo-treasury-ledger-row" key={l.id}><div><strong>{categoryLabel(l.category)} · {l.character_name||'Household'}</strong><small>{noteLabel(l.note)} · {new Date(l.created_at).toLocaleString()}</small></div><strong className={l.direction==='income'?'plus':'minus'}>{l.direction==='income'?'+':'−'}{money(l.amount)}</strong><span>{money(l.balance_after)}</span></div>)}{!ledgerBusy&&!ledger?.rows.length&&<p>No matching transactions.</p>}<div className="eo-treasury-pagination"><button type="button" disabled={ledgerBusy||filter.page===1} onClick={()=>setFilter(f=>({...f,page:f.page-1}))}>Previous</button><span>Page {filter.page} of {Math.max(1,Math.ceil((ledger?.total||0)/40))} · {ledger?.total||0} transactions</span><button type="button" disabled={ledgerBusy||filter.page*40>=(ledger?.total||0)} onClick={()=>setFilter(f=>({...f,page:f.page+1}))}>Next</button></div></section>}
  </>}
 </section>;
}
