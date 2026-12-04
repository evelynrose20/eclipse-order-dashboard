import {discordConfig} from './discord-management.js';
import {ChannelType,Events,PermissionFlagsBits} from 'discord.js';

const validId=value=>typeof value==='string'&&/^\d{15,25}$/.test(value);
export function trapDecision(message,channelId,selfId,enabledAt){
 if(message.channelId!==channelId||message.author?.id===selfId)return 'ignore';
 if(message.webhookId||message.system||message.createdTimestamp<enabledAt)return 'delete';
 return 'ban';
}
export function honeypotPayload(count){
 return {embeds:[{title:'⚠ HYDRA — BOT HONEYPOT',color:0x792632,description:'This channel is a security trap, not a conversation channel. **Do not post here.** Posting here can trigger an immediate automatic server ban, including for human accounts. This channel is not for testing or conversation.',fields:[{name:'Accounts trapped',value:String(count),inline:true}],footer:{text:'HYDRA Security • Unique accounts automatically banned • not verified bot identities'}}],allowedMentions:{parse:[]}};
}
export function attachHoneypot(client,{guildId,pool,excludedChannelId}){
 let active=null,queue=Promise.resolve();
 const serialize=fn=>{queue=queue.catch(()=>{}).then(fn);queue.catch(e=>console.error('Honeypot:',e.code||e.message));return queue;};
 const remove=async m=>{try{await m.delete()}catch(e){if(e.code!==10008)throw e;}};
 const desired=async()=>{const c=await discordConfig(pool);return c.honeypotEnabled?c.honeypotChannel:'';};
 async function notice(a){
  const [[row]]=await pool.query('SELECT COUNT(DISTINCT discord_id) AS n FROM hydra_discord_moderation WHERE action="honeypot"');
  const body=honeypotPayload(Number(row.n));
  if(a.noticeId){try{const m=await a.channel.messages.fetch(a.noticeId);if(m.author.id===client.user.id){await m.edit(body);return;}}catch(e){if(e.code!==10008)throw e;}}
  // Reuse the warning after a restart rather than accumulating embeds.
  const recent=await a.channel.messages.fetch({limit:100});
  const old=recent.find(m=>m.author.id===client.user.id&&m.embeds[0]?.title==='⚠ HYDRA — BOT HONEYPOT');
  const m=old?await old.edit(body):await a.channel.send(body);a.noticeId=m.id;
 }
 async function sweep(a){
  let before;
  for(;;){
   if(await desired()!==a.channel.id)return;
   const page=await a.channel.messages.fetch({limit:100,...(before?{before}:{})});
   if(!page.size)break;before=page.last().id;
   for(const m of page.values())if(m.id!==a.noticeId&&m.createdTimestamp<Date.now()-60000)await remove(m).catch(e=>console.error('Honeypot cleanup failed',e.code||e.name));
   if(page.size<100)break;
  }
  await notice(a);
 }
 async function reconcile(){
  const channelId=await desired();
  if(active?.channel.id===channelId){if(Date.now()-active.lastSweep>=300000){await sweep(active);active.lastSweep=Date.now();}return;}
  const previous=active;active=null;
  if(previous?.noticeId){try{const m=await previous.channel.messages.fetch(previous.noticeId);if(m.author.id===client.user.id)await m.delete();}catch(e){if(e.code!==10008)console.warn('Old honeypot notice could not be removed',e.code||e.name);}}
  if(!validId(channelId)||channelId===excludedChannelId)return;
  const channel=await client.channels.fetch(channelId);
  if(channel?.guildId!==guildId||channel.type!==ChannelType.GuildText)throw Error('Choose a dedicated guild text channel.');
  const me=channel.guild.members.me||await channel.guild.members.fetchMe();
  if(!channel.permissionsFor(me)?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageMessages,PermissionFlagsBits.EmbedLinks])||!me.permissions.has(PermissionFlagsBits.BanMembers))throw Error('Missing honeypot permissions.');
  const a={channel,noticeId:null,enabledAt:Date.now(),lastSweep:Date.now()};await notice(a);active=a;await sweep(a);
 }
 client.once(Events.ClientReady,()=>{void serialize(reconcile);setInterval(()=>serialize(reconcile),30000).unref();});
 client.on(Events.MessageCreate,m=>{
  if(!active||m.guildId!==guildId||m.channelId!==active.channel.id||m.author?.id===client.user.id)return;
  const a=active;
  void serialize(async()=>{
   if(active!==a||await desired()!==m.channelId)return;
   try{
    if(trapDecision(m,a.channel.id,client.user.id,a.enabledAt)==='ban'){
     const member=await a.channel.guild.members.fetch({user:m.author.id,force:true}).catch(e=>{if(e.code===10007)return null;throw e;});
     if(member&&!member.permissions.has(PermissionFlagsBits.Administrator)&&!member.permissions.has(PermissionFlagsBits.ManageGuild)&&member.bannable){
      await member.ban({reason:'Posted in designated HYDRA honeypot',deleteMessageSeconds:0});
      await pool.execute('INSERT INTO hydra_discord_moderation(action,discord_id,actor,reason) VALUES(?,?,?,?)',['honeypot',m.author.id,'system','Posted in designated honeypot']);
     }
    }
   }finally{await remove(m).catch(e=>console.error('Honeypot deletion failed',e.code||e.name));await notice(a);}
  });
 });
 client.on(Events.MessageDelete,m=>{if(active&&m.channelId===active.channel.id&&m.id===active.noticeId){const a=active;void serialize(async()=>{if(active===a&&await desired()===a.channel.id)await notice(a);});}});
}
