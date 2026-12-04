import fs from 'node:fs';
import path from 'node:path';
import {ChannelType,Events,PermissionFlagsBits} from 'discord.js';

const validId=value=>typeof value==='string'&&/^\d{15,25}$/.test(value);
export function trapDecision(message,channelId,selfId,enabledAt){
 if(message.channelId!==channelId||message.author?.id===selfId)return 'ignore';
 if(message.webhookId||message.system||message.createdTimestamp<enabledAt)return 'delete';
 return 'ban';
}
export function honeypotPayload(count){
 return {embeds:[{title:'⚠ HYDRA — BOT HONEYPOT',color:0x792632,description:'This channel is a security trap, not a conversation channel. **Do not post here.** Any account posting here will be automatically banned, including human accounts. If you are a real member, please leave this channel untouched.',fields:[{name:'Accounts trapped',value:String(count),inline:true}],footer:{text:'HYDRA Security • Confirmed automatic bans, not verified bot identities'}}],allowedMentions:{parse:[]}};
}
export function attachHoneypot(client,{guildId,channelId,directory,excludedChannelId}){
 if(!channelId)return;
 if(!validId(channelId)||channelId===excludedChannelId){console.error('Honeypot disabled: choose a dedicated channel different from announcements.');return;}
 const file=path.join(directory,'honeypot.json');
 let state={guildId,channelId,enabledAt:Date.now(),noticeId:null,banned:{}};
 try{
  const old=JSON.parse(fs.readFileSync(file,'utf8'));
  if(old.guildId!==guildId||old.channelId!==channelId)throw Error('Honeypot channel changed. Archive honeypot.json before switching channels.');
  if(!Number.isFinite(old.enabledAt)||!old.banned||typeof old.banned!=='object')throw Error('Invalid honeypot state');
  state=old;
 }catch(e){if(e.code!=='ENOENT'){console.error('Honeypot disabled:',e.message);return;}}
 const save=()=>{const temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify(state,null,2),'utf8');fs.renameSync(temp,file);};
 try{save()}catch(e){console.error('Honeypot disabled: cannot persist state',e.message);return;}
 let channel,armed=false,queue=Promise.resolve();
 const serialize=fn=>{queue=queue.catch(()=>{}).then(fn);queue.catch(e=>console.error('Honeypot:',e.code||e.message));return queue;};
 const remove=async m=>{try{await m.delete()}catch(e){if(e.code!==10008)throw e;}};
 async function notice(){
  const body=honeypotPayload(Object.keys(state.banned).length);
  if(state.noticeId){try{const m=await channel.messages.fetch(state.noticeId);if(m.author.id===client.user.id){await m.edit(body);return;}}catch(e){if(e.code!==10008)throw e;}}
  const m=await channel.send(body);state.noticeId=m.id;save();
 }
 async function processMessage(m,live){
  if(m.id===state.noticeId)return;
  const decision=trapDecision(m,channelId,client.user.id,state.enabledAt);
  // Old history and bot-owned obsolete notices are removed, never used to retroactively ban.
  if(!live||decision==='delete'||decision==='ignore'){await remove(m);return;}
  const member=await channel.guild.members.fetch(m.author.id).catch(e=>{if(e.code===10007)return null;throw e;});
  // Avoid irreversible mistakes against server owners, moderation staff and the bot itself.
  if(member&&!member.permissions.has(PermissionFlagsBits.Administrator)&&!member.permissions.has(PermissionFlagsBits.ManageGuild)&&member.bannable){
   if(!Object.hasOwn(state.banned,m.author.id)){
    await channel.guild.members.ban(m.author.id,{reason:'Posted in explicitly designated HYDRA honeypot channel',deleteMessageSeconds:0});
    state.banned[m.author.id]=Date.now();save();
   }
  }else console.warn('Honeypot removed message but could not ban account',m.author.id);
  await remove(m);
  await notice();
 }
 async function sweep(){
  let before;
  for(;;){
   const page=await channel.messages.fetch({limit:100,...(before?{before}:{})});
   if(!page.size)break;
   before=page.last().id;
   for(const m of page.values())if(m.id!==state.noticeId){try{await processMessage(m,false)}catch(e){console.error('Honeypot cleanup failed',m.id,e.code||e.message);}}
   if(page.size<100)break;
  }
  await notice();
 }
 client.once(Events.ClientReady,()=>serialize(async()=>{
  channel=await client.channels.fetch(channelId);
  if(channel?.guildId!==guildId||channel.type!==ChannelType.GuildText)throw Error('Choose a dedicated guild text channel.');
  const me=channel.guild.members.me||await channel.guild.members.fetchMe();
  const needed=[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageMessages,PermissionFlagsBits.EmbedLinks];
  if(!channel.permissionsFor(me)?.has(needed)||!me.permissions.has(PermissionFlagsBits.BanMembers))throw Error('Missing honeypot permissions; enforcement disabled.');
  await notice();
  // Reset the live boundary on startup; offline messages are deleted, not used for bans.
  state.enabledAt=Date.now();save();armed=true;
  await sweep();
  console.log('HYDRA honeypot active',channelId);
  setInterval(()=>serialize(sweep),300000).unref();
 }));
 client.on(Events.MessageCreate,m=>{
  if(!armed||m.guildId!==guildId||m.channelId!==channelId||m.author?.id===client.user.id)return;
  void serialize(async()=>{try{await processMessage(m,true)}catch(e){console.error('Honeypot enforcement failed',e.code||e.message);await remove(m).catch(()=>{});}});
 });
 client.on(Events.MessageDelete,m=>{if(armed&&m.channelId===channelId&&m.id===state.noticeId)void serialize(notice);});
}
