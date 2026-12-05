import {resolveSession} from './auth.js';

const ok=body=>({status:200,body});
const fail=(status,error)=>({status,body:{error}});
const command=actor=>['domina','high_command'].includes(actor.account_role);
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const whole=(value,max)=>Number.isSafeInteger(value)&&value>=0&&value<=max;
async function read(req){
 const chunks=[];let bytes=0;
 for await(const c of req){bytes+=c.length;if(bytes>8000)throw Object.assign(new Error('request_too_large'),{status:413});chunks.push(c)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return null}
}
async function atomic(pool,callback){
 const conn=await pool.getConnection();
 try{await conn.beginTransaction();const result=await callback(conn);if(result.status===200)await conn.commit();else await conn.rollback();return result}
 catch(e){await conn.rollback().catch(()=>{});throw e}finally{conn.release()}
}
async function treasuryBalance(conn){
 const [[row]]=await conn.execute('SELECT balance FROM order_treasury WHERE id=1 FOR UPDATE');
 return Number(row.balance);
}
async function debitTreasury(conn,amount,category,source,actor,character,note){
 const balance=await treasuryBalance(conn);
 if(balance<amount)return false;
 const after=balance-amount;
 await conn.execute('UPDATE order_treasury SET balance=? WHERE id=1',[after]);
 await conn.execute('INSERT INTO order_treasury_ledger(direction,category,amount,balance_after,account_id,character_id,source_id,note) VALUES("expense",?,?,?,?,?,?,?)',
  [category,amount,after,actor,character,source,note.slice(0,250)]);
 return true;
}
export async function creditTradeRevenue(conn,{deliveryId,contractId,saleValuePerUnit,quantity,accountId,characterId}){
 const revenue=Number(saleValuePerUnit)*Number(quantity);
 if(!Number.isSafeInteger(revenue)||revenue<0||revenue>100000000)return fail(400,'invalid_sale_value');
 if(!revenue)return ok({income:0});
 const balance=await treasuryBalance(conn),after=balance+revenue;
 if(!Number.isSafeInteger(after))return fail(409,'treasury_limit');
 await conn.execute('UPDATE order_treasury SET balance=? WHERE id=1',[after]);
 await conn.execute('INSERT INTO order_treasury_ledger(direction,category,amount,balance_after,account_id,character_id,source_id,note) VALUES("income","trade",?,?,?,?,?,?)',
  [revenue,after,accountId,characterId,String(deliveryId),'Contract #'+contractId+' trade proceeds']);
 return ok({income:revenue,treasury:after});
}
export function cycleDate(now,resetHour){
 const stamp=now instanceof Date?now.getTime():new Date(now).getTime();
 return new Date(stamp-resetHour*3600000).toISOString().slice(0,10);
}
export function distributePayroll(people,funds){
 const total=people.reduce((n,p)=>n+p.scheduled,0);
 const budget=Math.min(funds,total);
 if(!total||!budget)return people.map(p=>({...p,paid:0}));
 const allocations=people.map(p=>{const numerator=p.scheduled*budget;return {...p,paid:Math.floor(numerator/total),fraction:numerator%total}});
 let left=budget-allocations.reduce((n,p)=>n+p.paid,0);
 const order=allocations.map((_,index)=>index).sort((a,b)=>allocations[b].fraction-allocations[a].fraction||String(allocations[a].id).localeCompare(String(allocations[b].id)));
 for(let i=0;i<left;i++)allocations[order[i]].paid++;
 return allocations.map(({fraction,...rest})=>rest);
}
export async function runDailyPayroll(pool,now=new Date()){
 if(!pool)return null;
 return atomic(pool,async conn=>{
  const [[settings]]=await conn.execute('SELECT daily_wage,reset_hour_utc,enabled FROM hydra_npc_wage_settings WHERE id=1 FOR UPDATE');
  if(!settings.enabled)return ok({status:'disabled'});
  const cycle=cycleDate(now,Number(settings.reset_hour_utc));
  const [runs]=await conn.execute('SELECT cycle_date FROM hydra_npc_wage_runs WHERE cycle_date=? FOR UPDATE',[cycle]);
  if(runs.length)return ok({status:'already_paid',cycle});
  const before=await treasuryBalance(conn);
  const [residents]=await conn.query('SELECT r.id,r.name,COALESCE(r.daily_wage,s.daily_wage) AS scheduled FROM hydra_household_residents r CROSS JOIN hydra_npc_wage_settings s LEFT JOIN hydra_manor_residents h ON h.resident_id=r.id WHERE s.id=1 AND r.is_thrall=0 AND COALESCE(h.pupil,0)=0 ORDER BY r.id FOR UPDATE');
  const requested=residents.map(r=>({...r,scheduled:Number(r.scheduled)}));
  const allocations=distributePayroll(requested,before);
  const requestedTotal=requested.reduce((n,p)=>n+p.scheduled,0),paidTotal=allocations.reduce((n,p)=>n+p.paid,0);
  await conn.execute('INSERT INTO hydra_npc_wage_runs(cycle_date,available_before,requested_total,paid_total,recipients) VALUES(?,?,?,?,?)',[cycle,before,requestedTotal,paidTotal,allocations.length]);
  for(const p of allocations){
   await conn.execute('INSERT INTO hydra_npc_wage_records(cycle_date,resident_id,scheduled_amount,paid_amount) VALUES(?,?,?,?)',[cycle,p.id,p.scheduled,p.paid]);
   if(p.paid&&!await debitTreasury(conn,p.paid,'daily_pay','npc:'+cycle+':'+p.id,null,null,'NPC wages · '+p.name+' · '+cycle))return fail(409,'treasury_changed');
  }
  return ok({status:'paid',cycle,available_before:before,requested_total:requestedTotal,paid_total:paidTotal,recipients:allocations.length});
 });
}

export async function treasuryRoute(pool,req,path){
 if(!pool)return fail(503,'database_unavailable');
 const actor=await resolveSession(pool,req);
 if(!actor)return fail(401,'not_authenticated');
 const manage=command(actor);
 if(path==='/treasury'&&req.method==='GET'){
  const [[cash],[settings],[runs],[ledger]]=await Promise.all([
   pool.query('SELECT balance,updated_at FROM order_treasury WHERE id=1'),
   pool.query('SELECT daily_wage,reset_hour_utc,enabled FROM hydra_npc_wage_settings WHERE id=1'),
   pool.query('SELECT cycle_date,available_before,requested_total,paid_total,recipients FROM hydra_npc_wage_runs ORDER BY cycle_date DESC LIMIT 15'),
   manage?pool.query('SELECT l.id,l.direction,l.category,l.amount,l.balance_after,l.note,l.created_at,c.character_name FROM order_treasury_ledger l LEFT JOIN characters c ON c.id=l.character_id ORDER BY l.id DESC LIMIT 70'):Promise.resolve([[]])
  ]);
  const [[headcount]]=await pool.query('SELECT SUM(r.is_thrall=0 AND COALESCE(h.pupil,0)=0) AS workers,SUM(r.is_thrall=1) AS thralls,SUM(CASE WHEN r.is_thrall=0 AND COALESCE(h.pupil,0)=0 THEN COALESCE(r.daily_wage,s.daily_wage) ELSE 0 END) AS daily_cost FROM hydra_household_residents r CROSS JOIN hydra_npc_wage_settings s LEFT JOIN hydra_manor_residents h ON h.resident_id=r.id WHERE s.id=1');
  const [activity]=manage?await pool.query("SELECT DATE(created_at) AS day,direction,SUM(amount) AS total FROM order_treasury_ledger WHERE created_at>=UTC_DATE()-INTERVAL 29 DAY GROUP BY DATE(created_at),direction ORDER BY day"):[[]];
  const [categories]=manage?await pool.query("SELECT category,direction,SUM(amount) AS total FROM order_treasury_ledger WHERE created_at>=UTC_DATE()-INTERVAL 29 DAY GROUP BY category,direction"):[[]];
  const [[clock]]=await pool.query("SELECT DATE_FORMAT(UTC_DATE(),'%Y-%m-%d') AS today");
  return ok({balance:Number(cash[0].balance),settings:settings[0],runs:manage?runs:[],ledger,latest_run:runs[0]||null,manage,activity,categories,today:clock.today,headcount:{workers:Number(headcount.workers||0),thralls:Number(headcount.thralls||0),daily_cost:Number(headcount.daily_cost||0)}});
 }
 if(path==='/treasury/ledger'&&req.method==='POST'){
  if(!manage)return fail(403,'command_required');
  const b=await read(req);if(!b||!['all','income','expense'].includes(b.direction)||!Number.isSafeInteger(b.page)||b.page<1||b.page>100000)return fail(400,'invalid_ledger_filter');
  const filters=[],args=[];
  if(b.direction!=='all'){filters.push('l.direction=?');args.push(b.direction)}
  const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  if(b.from){if(!validDate(b.from))return fail(400,'invalid_date');filters.push('l.created_at>=?');args.push(b.from)}
  if(b.to){if(!validDate(b.to)||b.from&&b.from>b.to)return fail(400,'invalid_date_range');filters.push('l.created_at<DATE_ADD(?,INTERVAL 1 DAY)');args.push(b.to)}
  if(typeof b.search==='string'&&b.search.trim()){const term='%'+b.search.trim().slice(0,120)+'%';filters.push('(l.note LIKE ? OR l.category LIKE ? OR c.character_name LIKE ?)');args.push(term,term,term)}
  const where=filters.length?' WHERE '+filters.join(' AND '):'',join=' FROM order_treasury_ledger l LEFT JOIN characters c ON c.id=l.character_id';
  const [[count]]=await pool.execute('SELECT COUNT(*) AS n'+join+where,args);
  const [rows]=await pool.execute('SELECT l.id,l.direction,l.category,l.amount,l.balance_after,l.note,l.created_at,c.character_name'+join+where+' ORDER BY l.id DESC LIMIT 40 OFFSET ?', [...args,(b.page-1)*40]);
  return ok({rows,total:Number(count.n),page:b.page,pageSize:40});
 }
 if(path==='/treasury/settings'&&req.method==='POST'){
  if(!manage)return fail(403,'command_required');
  const b=await read(req);
  if(!whole(b?.daily_wage,10000)||!whole(b.reset_hour_utc,23)||typeof b.enabled!=='boolean')return fail(400,'invalid_payroll_settings');
  await pool.execute('UPDATE hydra_npc_wage_settings SET daily_wage=?,reset_hour_utc=?,enabled=? WHERE id=1',[b.daily_wage,b.reset_hour_utc,b.enabled?1:0]);
  return ok({status:'saved'});
 }
 if(path.startsWith('/treasury/characters/')||path.startsWith('/treasury/missions'))return fail(410,'player_payroll_retired');
 return fail(404,'not_found');
}
