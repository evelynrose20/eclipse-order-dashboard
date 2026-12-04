import {useHouseholdConfirm} from './HouseholdConfirm.jsx';
import React,{useEffect,useState,useRef} from 'react';
import './treasury.css';

const money=n=>Number(n||0).toLocaleString()+' gil';
const categoryLabel=s=>({trade:'Trade revenue',daily_pay:'Household wages',mission:'Event rewards',research:'Research grants'}[s]||String(s||'').replaceAll('_',' '));
const noteLabel=s=>String(s||'').replace(/Order daily pay/g,'Household wages');
const cycleLabel=s=>s?new Date(String(s).slice(0,10)+'T12:00:00Z').toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'Not run yet';

export default function Treasury({request,characters=[],canManage=false,readOnly=false}){
 const [confirmAction,confirmationDialog]=useHouseholdConfirm();
 const [data,setData]=useState(null),[missions,setMissions]=useState(null);
 const [tab,setTab]=useState('overview'),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [settings,setSettings]=useState(null),[eventId,setEventId]=useState(''),[characterId,setCharacterId]=useState(''),[missionAmount,setMissionAmount]=useState(5);
 const [wallet,setWallet]=useState(null),[walletId,setWalletId]=useState('');
 const command=canManage&&!readOnly;
 const [filter,setFilter]=useState({direction:'all',search:'',from:'',to:'',page:1}),[ledger,setLedger]=useState(null),[ledgerBusy,setLedgerBusy]=useState(false),[ledgerError,setLedgerError]=useState('');
 const policyDialog=useRef(null);
 useEffect(()=>{if(tab!=='ledger'||!command)return;let live=true;setLedgerBusy(true);setLedgerError('');request('/treasury/ledger',{method:'POST',body:filter}).then(r=>{if(live)setLedger(r)}).catch(e=>{if(live)setLedgerError(e.message)}).finally(()=>{if(live)setLedgerBusy(false)});return()=>{live=false}},[tab,command,filter,data]);
 async function refresh(){
  const result=await request('/treasury');setData(result);setSettings(result.settings);
  if(command){const next=await request('/treasury/missions');setMissions(next)}
 }
 useEffect(()=>{refresh().catch(e=>setError(e.message))},[]);
 useEffect(()=>{
  if(!walletId){setWallet(null);return}
  let live=true;request('/treasury/characters/'+walletId).then(w=>{if(live)setWallet(w)}).catch(e=>{if(live)setError(e.message)});
  return()=>{live=false}
 },[walletId]);
 const own=data?.characters||[];
 const totalWallets=own.reduce((sum,c)=>sum+Number(c.wallet),0);
 async function submit(path,body,success){
  setBusy(true);setError('');setNotice('');
  try{
   await request(path,{method:'POST',body});await refresh();
   if(walletId){const w=await request('/treasury/characters/'+walletId);setWallet(w)}
   setNotice(success);
  }catch(e){setError(e.message||String(e))}
  finally{setBusy(false)}
 }
 const saveSettings=()=>submit('/treasury/settings',{member_daily:Number(settings.member_daily),bound_daily:Number(settings.bound_daily),reset_hour_utc:Number(settings.reset_hour_utc),enabled:!!settings.enabled},'Daily wage policy updated.');
 const selectedEvent=missions?.events.find(e=>e.id===eventId);
 const eligible=(missions?.characters||[]).filter(ch=>missions?.attendance?.some(a=>a.event_id===eventId&&a.character_id===ch.id));
 const totals=(data?.categories||[]).reduce((t,r)=>({...t,[r.direction]:(t[r.direction]||0)+Number(r.total)}),{income:0,expense:0});
 const members=data?.headcount?.members||0,thralls=data?.headcount?.thralls||0;
 const memberCost=data?.settings?.enabled?members*Number(data.settings.member_daily):0,thrallCost=data?.settings?.enabled?thralls*Number(data.settings.bound_daily):0,daily=memberCost+thrallCost;
 const days=Array.from({length:30},(_,i)=>{const d=new Date((data?.today||'2000-01-30')+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-29+i);const day=d.toISOString().slice(0,10),rows=(data?.activity||[]).filter(r=>String(r.day).slice(0,10)===day);return {day,income:Number(rows.find(r=>r.direction==='income')?.total||0),expense:Number(rows.find(r=>r.direction==='expense')?.total||0)}});
 const max=Math.max(1,...days.flatMap(d=>[d.income,d.expense]));
 const filterBy=(key,value)=>setFilter(f=>({...f,[key]:value,page:1}));
 const paid=missions?.paid.find(p=>p.event_id===eventId&&p.character_id===characterId);
 const award=()=>submit('/treasury/missions/'+eventId+'/pay/'+characterId,{amount:Number(missionAmount)},'Event reward credited to the character wallet.');
 return <section className="eo-treasury">
  <header className="eo-treasury-heading"><div><span className="eo-treasury-eyebrow">HYDRA · HOUSEHOLD LEDGER</span><h2>House Treasury</h2></div><button type="button" onClick={()=>refresh().catch(e=>setError(e.message))}><i className="fa-solid fa-rotate"/> Refresh</button></header>
  {error&&<p className="alert" role="alert">{error.replaceAll('_',' ')}</p>}
  {notice&&<p role="status" className="eo-treasury-notice">{notice}</p>}
  {!data?<section className="panel">Opening the treasury ledger…</section>:<>
   <div className="eo-treasury-summary"><div className="eo-treasury-reserve"><small>AVAILABLE HOUSEHOLD RESERVES</small><strong>{money(data.balance)}</strong><span>Last recorded wage reset: {cycleLabel(data.latest_run?.cycle_date)}</span></div>{command&&<div className="eo-treasury-metrics"><div><small>INCOME · 30 DAYS</small><strong className="plus">+{money(totals.income)}</strong></div><div><small>EXPENSES · 30 DAYS</small><strong className="minus">−{money(totals.expense)}</strong></div><div><small>NET REVENUE · 30 DAYS</small><strong className={totals.income>=totals.expense?'plus':'minus'}>{money(totals.income-totals.expense)}</strong></div></div>}</div>
   <nav className="eo-treasury-tabs" aria-label="Treasury sections">
    {[['overview','Overview'],...(command?[['ledger','House Ledger']]:[]),['wages','Wages'],['wallets','Character Wallets'],...(command?[['missions','Rewards']]:[])].map(([id,label])=><button type="button" key={id} className={tab===id?'current':''} onClick={()=>setTab(id)}>{label}</button>)}
   </nav>
   {tab==='overview'&&<><div className="eo-treasury-grid"><section className="eo-treasury-panel"><h3>Treasury activity</h3>{command?<><div className="eo-treasury-chart" role="img" aria-label="Daily treasury income and expenses for the last 30 days">{days.map(d=><div className="eo-treasury-bar-pair" key={d.day} title={d.day+' · Income '+money(d.income)+' · Expenses '+money(d.expense)}><span style={{height:(d.income/max*100)+'%'}}/><span style={{height:(d.expense/max*100)+'%'}}/></div>)}</div><div className="eo-treasury-chart-axis"><span>{days[0].day}</span><span>{days[29].day}</span></div><small><span className="plus">■ Income</span> · <span className="minus">■ Expenses</span> · Peak daily amount {money(max===1&&!totals.income&&!totals.expense?0:max)}</small>{!totals.income&&!totals.expense&&<p>No transactions in this period.</p>}</>:<p>Household reserves are funded by trade. Detailed financial accounts are available to household leadership.</p>}</section><section className="eo-treasury-panel"><h3>Daily obligations</h3><div className="eo-treasury-wallet-amount">{money(daily)} / day</div><div className="eo-treasury-transaction"><span>Household members · {members}</span><strong>{money(memberCost)}</strong></div><div className="eo-treasury-transaction"><span>Thralls · {thralls}</span><strong>{money(thrallCost)}</strong></div><small>Reserve coverage at current wage rates, excluding other expenses and future income</small><strong>{daily?Math.floor(data.balance/daily)+' days':'No scheduled wage expense'}</strong></section></div>
   {command&&<div className="eo-treasury-grid"><section className="eo-treasury-panel"><h3>Revenue sources · 30 days</h3>{(data.categories||[]).filter(r=>r.direction==='income').map(r=><div key={r.category}><div className="eo-treasury-transaction"><span>{categoryLabel(r.category)}</span><strong>{money(r.total)}</strong></div><div className="eo-treasury-source-track"><span style={{width:(totals.income?Number(r.total)/totals.income*100:0)+'%'}}/></div></div>)}{!totals.income&&<p>No recorded income this period.</p>}</section><section className="eo-treasury-panel"><h3>Recent transactions</h3>{data.ledger.slice(0,6).map(l=><div className="eo-treasury-transaction" key={l.id}><span>{categoryLabel(l.category)}<small>{noteLabel(l.note)}</small></span><strong className={l.direction==='income'?'plus':'minus'}>{l.direction==='income'?'+':'−'}{money(l.amount)}</strong></div>)}{!data.ledger.length&&<p>No recorded transactions.</p>}<button type="button" onClick={()=>setTab('ledger')}>Open house ledger</button></section></div>}</>}
   {tab==='wages'&&<div className="eo-treasury-grid">
    <section className="eo-treasury-panel">
     <span className="eo-treasury-eyebrow">DAILY WAGE POLICY</span><h3>Household wage policy</h3>
     <p>When the existing wage policy is enabled, eligible active characters receive a daily wage when funds are available. Thralls are paid at the lower rate. Payments are recorded directly in individual character wallets.</p>
     <div className="eo-treasury-paybands"><div><span>HOUSEHOLD MEMBER</span><strong>{money(settings?.member_daily)}</strong><small>per linked character / reset</small></div><div><span>THRALL</span><strong>{money(settings?.bound_daily)}</strong><small>per linked character / reset</small></div></div>
     <div className="eo-treasury-reset"><span>RESET HOUR</span><strong>{String(settings?.reset_hour_utc??15).padStart(2,'0')}:00 UTC</strong></div>
     {command&&<><button type="button" onClick={()=>{setSettings({...data.settings});policyDialog.current?.showModal()}}>Edit wage policy</button><dialog ref={policyDialog} className="eo-treasury-dialog"><div className="eo-treasury-policy-editor"><h4>Household wage policy</h4><div className="eo-treasury-fields"><label>Member / day<input type="number" min="0" max="10000" value={settings.member_daily} onChange={e=>setSettings({...settings,member_daily:e.target.value})}/></label><label>Thrall / day<input type="number" min="0" max="10000" value={settings.bound_daily} onChange={e=>setSettings({...settings,bound_daily:e.target.value})}/></label><label>Reset hour (UTC)<select value={settings.reset_hour_utc} onChange={e=>setSettings({...settings,reset_hour_utc:e.target.value})}>{Array.from({length:24},(_,i)=><option key={i} value={i}>{String(i).padStart(2,'0')}:00</option>)}</select></label></div><label className="eo-treasury-toggle"><input type="checkbox" checked={!!settings.enabled} onChange={e=>setSettings({...settings,enabled:e.target.checked})}/> Daily wage payouts enabled</label><button type="button" disabled={busy||Number(settings.bound_daily)>Number(settings.member_daily)} onClick={async()=>{await saveSettings()}}>Save pay policy</button><button type="button" onClick={()=>policyDialog.current?.close()}>Close</button>{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}</div></dialog></>}
    </section>
    <section className="eo-treasury-panel eo-treasury-operations"><span className="eo-treasury-eyebrow">HOUSEHOLD FINANCES</span><h3>Household revenue</h3>
     <div className="eo-treasury-flow"><div><span>01</span><strong>Deliver a trade order</strong><small>Materials leave household stores or a crafted item leaves a character's bag</small></div><div><span>02</span><strong>Buyer pays the treasury</strong><small>Contract's gil value × units successfully delivered</small></div><div><span>03</span><strong>Wages and event pay</strong><small>Withdraw from the same treasury with a permanent ledger entry</small></div></div>
     <p className="eo-treasury-caution">If money is short, daily pay is proportionally reduced. Missing wages are not created as debt or paid twice later. Mission pay requires sufficient treasury funds.</p>
     {command&&<div className="eo-treasury-run-history"><h4>Recent resets</h4>{data.runs.slice(0,8).map(run=><div key={run.cycle_date}><span>{cycleLabel(run.cycle_date)} · {run.recipients} characters</span><strong>{money(run.paid_total)} / {money(run.requested_total)}</strong></div>)}{!data.runs.length&&<p>The wage ledger will populate at the next processed reset.</p>}</div>}
    </section>
   </div>}
   {tab==='wallets'&&<div className="eo-treasury-wallet-layout"><section className="eo-treasury-wallet-list"><h3>Linked character wallets</h3><small>Total across your characters: {money(totalWallets)}</small>{own.map(c=><button type="button" className={walletId===c.id?'current':''} key={c.id} onClick={()=>setWalletId(c.id)}><div><strong>{c.character_name}</strong><small>{c.collar_bound?'Thrall':'Household member'}</small></div><span>{money(c.wallet)}</span></button>)}{!own.length&&<p>No linked character sheets yet. Daily wages require a linked character.</p>}</section><section className="eo-treasury-panel"><h3>Payment history</h3>{walletId&&wallet?<><div className="eo-treasury-wallet-amount">{money(wallet.balance)}</div>{wallet.history.map((h,i)=><div className="eo-treasury-transaction" key={i}><span>{h.kind==='daily_pay'?'Daily wages':'Completed mission'}<small>{new Date(h.created_at).toLocaleString()}</small></span><strong>+{money(h.amount)}</strong></div>)}{!wallet.history.length&&<p>No payments to this character yet.</p>}</>:<p>Select a character to see their individual payments.</p>}</section></div>}
   {tab==='missions'&&command&&<div className="eo-treasury-grid"><section className="eo-treasury-panel"><span className="eo-treasury-eyebrow">COMPLETED EVENT REWARD</span><h3>Authorize event reward</h3><p>Only completed events are eligible. The character must have participated, and the same character can receive payment only once for that event. Funds must already be in the treasury.</p>
     <div className="eo-treasury-fields stacked"><label>Completed event<select value={eventId} onChange={e=>{setEventId(e.target.value);setCharacterId('')}}><option value="">Choose event</option>{(missions?.events||[]).map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label><label>Participating character<select value={characterId} onChange={e=>setCharacterId(e.target.value)}><option value="">Choose character</option>{eligible.map(c=><option key={c.id} value={c.id}>{c.character_name}</option>)}</select></label><label>Pay (gil)<input type="number" min="1" max="10000" value={missionAmount} onChange={e=>setMissionAmount(e.target.value)}/></label></div>
     {paid&&<p className="eo-treasury-notice">This character already received {money(paid.amount)} for this event.</p>}
     <button type="button" disabled={busy||!selectedEvent||!eligible.some(c=>c.id===characterId)||!!paid||Number(missionAmount)<1||Number(missionAmount)>data.balance} onClick={async()=>{if(await confirmAction('Authorize '+money(missionAmount)+' from household reserves?'))award()}}>Pay completed event reward</button>
    </section><section className="eo-treasury-panel"><span className="eo-treasury-eyebrow">RECENT AUTHORIZED REWARDS</span><h3>Event rewards</h3>{(missions?.paid||[]).slice(0,15).map((p,i)=><div key={i} className="eo-treasury-transaction"><span>{missions?.events.find(e=>e.id===p.event_id)?.name||'Completed event'}<small>{missions?.characters.find(c=>c.id===p.character_id)?.character_name||'Character'}</small></span><strong>{money(p.amount)}</strong></div>)}{!missions?.paid?.length&&<p>No mission payments yet.</p>}</section></div>}
   {tab==='ledger'&&command&&<section className="eo-treasury-panel"><span className="eo-treasury-eyebrow">HOUSEHOLD ACCOUNTS</span><h3>House ledger</h3><div className="eo-treasury-filters"><label>Search<input value={filter.search} onChange={e=>filterBy('search',e.target.value)} placeholder="Transaction, character or note"/></label><label>Direction<select value={filter.direction} onChange={e=>filterBy('direction',e.target.value)}><option value="all">All transactions</option><option value="income">Income</option><option value="expense">Expenses</option></select></label><label>From<input type="date" value={filter.from} onChange={e=>filterBy('from',e.target.value)}/></label><label>To<input type="date" value={filter.to} onChange={e=>filterBy('to',e.target.value)}/></label></div>{ledgerError&&<p role="alert">{ledgerError}</p>}{ledgerBusy&&<small role="status">Opening ledger…</small>}<div className="eo-treasury-ledger-head"><span>TRANSACTION</span><span>CHANGE</span><span>BALANCE AFTER</span></div>{(ledger?.rows||[]).map(l=><div className="eo-treasury-ledger-row" key={l.id}><div><strong>{categoryLabel(l.category)} · {l.character_name||'Household'}</strong><small>{noteLabel(l.note)} · {new Date(l.created_at).toLocaleString()}</small></div><strong className={l.direction==='income'?'plus':'minus'}>{l.direction==='income'?'+':'−'}{money(l.amount)}</strong><span>{money(l.balance_after)}</span></div>)}{!ledgerBusy&&!ledger?.rows.length&&<p>No matching transactions.</p>}<div className="eo-treasury-pagination"><button type="button" disabled={ledgerBusy||filter.page===1} onClick={()=>setFilter(f=>({...f,page:f.page-1}))}>Previous</button><span>Page {filter.page} of {Math.max(1,Math.ceil((ledger?.total||0)/40))} · {ledger?.total||0} transactions</span><button type="button" disabled={ledgerBusy||filter.page*40>=(ledger?.total||0)} onClick={()=>setFilter(f=>({...f,page:f.page+1}))}>Next</button></div></section>}
  </>}
 {confirmationDialog}
 </section>;
}
