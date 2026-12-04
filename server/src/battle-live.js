// Invalidation only: no private encounter IDs, token positions or records travel in this stream.
export function createBattleLive({authorize,heartbeatMs=15000,maxClients=100}){
 const clients=new Set();
 const write=(client,frame)=>{if(client.res.destroyed||client.res.writableEnded)return false;return client.res.write(frame)};
 function remove(client){clients.delete(client);clearInterval(client.timer);if(!client.res.writableEnded)client.res.end()}
 async function connect(pool,req,res,cors){
  if(!pool)return {status:503,body:{error:'database_unavailable'}};
  const actor=await authorize(pool,req);
  if(!actor)return {status:401,body:{error:'not_authenticated'}};
  if(clients.size>=maxClients||[...clients].filter(c=>c.actor===actor.id).length>=4)return {status:429,body:{error:'too_many_connections'}};
  res.writeHead(200,{...cors,'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no','X-Content-Type-Options':'nosniff'});
  res.flushHeaders?.();
  const client={actor:actor.id,res,checking:false,timer:null};
  clients.add(client);
  res.once('close',()=>remove(client));
  if(!write(client,'event: refresh\ndata: 1\n\n')){remove(client);return null}
  client.timer=setInterval(async()=>{
   if(client.checking)return;
   client.checking=true;
   try{if(!await authorize(pool,req)||!write(client,': heartbeat\n\n'))remove(client)}catch{remove(client)}finally{client.checking=false}
  },heartbeatMs);
  client.timer.unref?.();
  return null;
 }
 function publish(){for(const client of clients){try{if(!write(client,'event: refresh\ndata: 1\n\n'))remove(client)}catch{remove(client)}}}
 function close(){for(const client of clients)remove(client)}
 return {connect,publish,close};
}
export const isBattleMutation=(method,path,status)=>method!=='GET'&&method!=='OPTIONS'&&status>=200&&status<300&&/^\/(encounters|combatants|rolls|roll-requests)(\/|$)/.test(path);
