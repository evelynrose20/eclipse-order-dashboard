import {useEffect,useRef} from 'react';
const BASE=(import.meta.env.VITE_ECLIPSE_API_URL||'').replace(/\/+$/,'');
export function useBattleLive(refresh,enabled=true){
 const latest=useRef(refresh);
 latest.current=refresh;
 useEffect(()=>{
  if(!BASE||!enabled)return;
  const controller=new AbortController();
  let retry=null,debounce=null,stopped=false,running=false,again=false;
  async function reload(){if(stopped)return;if(running){again=true;return}running=true;try{await latest.current()}catch{}finally{running=false;if(again){again=false;queue()}}}
  function queue(){if(stopped||debounce!==null)return;debounce=setTimeout(()=>{debounce=null;void reload()},100)}
  async function connect(){
   try{
    const token=sessionStorage.getItem('eclipse-order-local-session');if(!token)return;
    const response=await fetch(BASE+'/encounters/live',{headers:{Authorization:'Bearer '+token,Accept:'text/event-stream'},cache:'no-store',signal:controller.signal});
    if(response.status===401||response.status===403)return;
    if(!response.ok||!response.body||!response.headers.get('content-type')?.includes('text/event-stream'))throw Error('Stream unavailable');
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
    try{while(!stopped){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let end;while((end=buffer.indexOf('\n\n'))!==-1){const frame=buffer.slice(0,end);buffer=buffer.slice(end+2);if(frame.includes('event: refresh'))queue()}if(buffer.length>8192)throw Error('Invalid stream')}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
   }catch{}finally{if(!stopped&&!controller.signal.aborted)retry=setTimeout(connect,3000)}
  }
  void connect();
  const fallback=setInterval(queue,30000);
  return()=>{stopped=true;controller.abort();clearTimeout(retry);clearTimeout(debounce);clearInterval(fallback)};
 },[enabled]);
}
