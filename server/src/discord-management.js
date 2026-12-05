import {REST,Routes,ChannelType,PermissionFlagsBits,Events} from 'discord.js';
import {resolveSession} from './auth.js';
const id=v=>typeof v==='string'&&/^\d{15,25}$/.test(v);
const guild=()=>process.env.DISCORD_GUILD_ID;
const rest=()=>new REST({version:'10'}).setToken(process.env.DISCORD_BOT_TOKEN||'');
const defaults={autoJoinRole:'',honeypotEnabled:false,honeypotChannel:'',welcomeChannel:'',leaveChannel:'',welcomeTitle:'Welcome to HYDRA',welcomeText:'Welcome, {member}, to {server}! Please review our rules and enjoy your stay.',leaveTitle:'A member has departed',leaveText:'{name} has left {server}.'};
export async function discordConfig(pool){
 const [[row]]=await pool.query('SELECT config FROM hydra_discord_settings WHERE id=1');
 return {...defaults,...(typeof row?.config==='string'?JSON.parse(row.config):row?.config||{})};
}
const result=(status,body)=>({status,body});
const parseBody=async req=>{let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>16000)throw Error('Request too large');}return JSON.parse(raw||'{}');};
const rolesFor=(member,roles)=>roles.filter(r=>r.id===guild()||member.roles.includes(r.id));
function flags(member,roles){return rolesFor(member,roles).reduce((n,r)=>n|BigInt(r.permissions),0n);}
function higher(a,b){return a.position!==b.position?a.position>b.position:BigInt(a.id)<BigInt(b.id);}
function highest(member,roles){return rolesFor(member,roles).reduce((a,b)=>!a||higher(b,a)?b:a,null);}
function canBan(target,bot,actor,roles,owner){
 if(!target||!bot||!actor||[owner,bot.user.id,actor.user.id].includes(target.user.id))return false;
 const f=flags(target,roles),bf=flags(bot,roles),af=flags(actor,roles);
 if(f&(PermissionFlagsBits.Administrator|PermissionFlagsBits.ManageGuild))return false;
 if(!(bf&(PermissionFlagsBits.Administrator|PermissionFlagsBits.BanMembers)))return false;
 if(actor.user.id!==owner&&!(af&(PermissionFlagsBits.Administrator|PermissionFlagsBits.BanMembers)))return false;
 const t=highest(target,roles),b=highest(bot,roles),a=highest(actor,roles);
 return !!(t&&b&&a&&higher(b,t)&&(actor.user.id===owner||higher(a,t)));
}
const unsafeJoinPermissions=PermissionFlagsBits.Administrator|PermissionFlagsBits.ManageGuild|PermissionFlagsBits.ManageRoles|PermissionFlagsBits.ManageChannels|PermissionFlagsBits.BanMembers|PermissionFlagsBits.KickMembers|PermissionFlagsBits.ManageWebhooks|PermissionFlagsBits.ModerateMembers|PermissionFlagsBits.ManageMessages;
function assignableJoinRole(role,bot,roles){
 const top=highest(bot,roles);
 return !!(role&&role.id!==guild()&&!role.managed&&top&&higher(top,role)&&!(BigInt(role.permissions)&unsafeJoinPermissions)&&(flags(bot,roles)&(PermissionFlagsBits.Administrator|PermissionFlagsBits.ManageRoles)));
}
async function context(r,actor){
 const [g,roles,me,staff]=await Promise.all([r.get(Routes.guild(guild())),r.get(Routes.guildRoles(guild())),r.get(Routes.user()),r.get(Routes.guildMember(guild(),actor.discord_user_id))]);
 const bot=await r.get(Routes.guildMember(guild(),me.id));
 return {g,roles,bot,staff};
}
const memberView=(m,c)=>({id:m.user.id,name:m.nick||m.user.global_name||m.user.username,username:m.user.username,bot:!!m.user.bot,joined:m.joined_at,avatar:m.user.avatar?'https://cdn.discordapp.com/avatars/'+m.user.id+'/'+m.user.avatar+'.png':null,roles:rolesFor(m,c.roles).filter(r=>r.id!==guild()).map(r=>r.name),bannable:canBan(m,c.bot,c.staff,c.roles,c.g.owner_id)});
export async function discordManagementRoute(pool,req,path){
 if(!pool)return result(503,{error:'Database unavailable'});
 const actor=await resolveSession(pool,req);
 if(actor?.account_role!=='domina'||!id(actor.discord_user_id))return result(403,{error:'Forbidden'});
 try{
 const r=rest();
 if(req.method==='GET'&&path==='/admin/discord'){
  const [config,channels,[counts],[logs]]=await Promise.all([discordConfig(pool),r.get(Routes.guildChannels(guild())),pool.query('SELECT COUNT(DISTINCT discord_id) AS n FROM hydra_discord_moderation WHERE action="honeypot"'),pool.query('SELECT action,discord_id,actor,reason,created_at FROM hydra_discord_moderation ORDER BY id DESC LIMIT 100')]);
  const c=await context(r,actor);
  const joinRoles=c.roles.filter(role=>assignableJoinRole(role,c.bot,c.roles)).sort((a,b)=>b.position-a.position).map(role=>({id:role.id,name:role.name}));
  return result(200,{config,joinRoles,count:Number(counts[0].n),logs,channels:channels.filter(c=>c.type===ChannelType.GuildText).map(c=>({id:c.id,name:'#'+c.name,category:channels.find(p=>p.id===c.parent_id)?.name||'Other'}))});
 }
 if(req.method==='GET'&&path==='/admin/discord/members'){
  const c=await context(r,actor),members=[];let after;
  for(;;){const page=await r.get(Routes.guildMembers(guild()),{query:new URLSearchParams({limit:'1000',...(after?{after}:{})})});members.push(...page.map(m=>memberView(m,c)));if(page.length<1000)break;after=page.at(-1).user.id;if(members.length>=10000)break;}
  return result(200,{members,truncated:members.length>=10000});
 }
 if(req.method!=='POST')return result(404,{error:'Not found'});
 const body=await parseBody(req);
 if(path==='/admin/discord/settings'){
  const c={...defaults};for(const k of Object.keys(c))if(Object.hasOwn(body,k))c[k]=body[k];
  if(typeof c.honeypotEnabled!=='boolean')throw Error('Invalid honeypot switch.');
  const channels=[c.honeypotChannel,c.welcomeChannel,c.leaveChannel].filter(Boolean);
  if(channels.some(x=>!id(x)))throw Error('Select valid channels.');
  if(c.honeypotEnabled&&!c.honeypotChannel)throw Error('Choose a dedicated honeypot channel.');
  if(c.honeypotChannel&&[c.welcomeChannel,c.leaveChannel,process.env.DISCORD_EVENT_ANNOUNCEMENT_CHANNEL_ID].includes(c.honeypotChannel))throw Error('Honeypot must not share an announcement channel.');
  if(c.welcomeChannel&&c.welcomeChannel===c.leaveChannel)throw Error('Choose separate welcome and departure channels.');
  for(const x of new Set(channels)){const ch=await r.get(Routes.channel(x));if(ch.guild_id!==guild()||ch.type!==ChannelType.GuildText)throw Error('Select a text channel in this server.');}
  for(const k of ['welcomeTitle','leaveTitle','welcomeText','leaveText'])if(typeof c[k]!=='string'||!c[k].trim()||c[k].length>(k.endsWith('Title')?256:3500))throw Error('Check announcement text length.');
  const previous=await discordConfig(pool);
  if(!Object.hasOwn(body,'autoJoinRole'))c.autoJoinRole=previous.autoJoinRole;
  if(typeof c.autoJoinRole!=='string'||(c.autoJoinRole&&!id(c.autoJoinRole)))throw Error('Select a valid join role.');
  if(c.autoJoinRole&&c.autoJoinRole!==previous.autoJoinRole){
   const ctx=await context(r,actor);
   const role=ctx.roles.find(x=>x.id===c.autoJoinRole);
   if(!assignableJoinRole(role,ctx.bot,ctx.roles))throw Error('Choose a non-staff role below the bot with Manage Roles enabled.');
   if(ctx.staff.user.id!==ctx.g.owner_id&&(!(flags(ctx.staff,ctx.roles)&(PermissionFlagsBits.Administrator|PermissionFlagsBits.ManageRoles))||!higher(highest(ctx.staff,ctx.roles),role)))throw Error('This role is outside your Discord role management authority.');
  }
  if(c.honeypotEnabled&&(!previous.honeypotEnabled||previous.honeypotChannel!==c.honeypotChannel)&&body.confirmHoneypot!==true)throw Error('Confirm that this dedicated channel may be cleared and posting may cause bans.');
  if(c.honeypotEnabled){const [tickets]=await pool.execute('SELECT id FROM hydra_tickets WHERE channel_id=? LIMIT 1',[c.honeypotChannel]);if(tickets.length)throw Error('A ticket channel cannot be used as a honeypot.');const [[settings]]=await pool.query('SELECT config FROM hydra_ticket_settings WHERE id=1');const tc=typeof settings?.config==='string'?JSON.parse(settings.config):settings?.config||{};if([tc.panel,tc.welcome,...(tc.panels||[]).flatMap(p=>[p.channel,p.publishedChannel])].includes(c.honeypotChannel))throw Error('A ticket panel channel cannot be used as a honeypot.');}
  await pool.execute('INSERT INTO hydra_discord_settings(id,config) VALUES(1,?) ON DUPLICATE KEY UPDATE config=VALUES(config)',[JSON.stringify(c)]);
  return result(200,{ok:true});
 }
 if(path==='/admin/discord/ban'){
  if(!id(body.id)||body.confirm!==body.id||typeof body.reason!=='string'||!body.reason.trim()||body.reason.length>400)throw Error('Select a member, enter a reason and confirm the ban.');
  const c=await context(r,actor),target=await r.get(Routes.guildMember(guild(),body.id));
  if(!canBan(target,c.bot,c.staff,c.roles,c.g.owner_id))return result(403,{error:'This member is protected or outside your moderation authority.'});
  await r.put(Routes.guildBan(guild(),body.id),{body:{delete_message_seconds:0},reason:'HYDRA dashboard: '+body.reason.trim()});
  await pool.execute('INSERT INTO hydra_discord_moderation(action,discord_id,actor,reason) VALUES(?,?,?,?)',['ban',body.id,actor.discord_user_id,body.reason.trim()]);
  return result(200,{ok:true});
 }
 return result(404,{error:'Not found'});
 }catch(e){console.error('Discord management',e.code||e.name);return result(400,{error:e.code?'Discord or database operation failed. Check permissions and configuration.':String(e.message).slice(0,250)});}
}
export function attachMemberAnnouncements(client,pool){
 const announce=async(member,kind)=>{
  if(member.guild.id!==guild()||member.user.bot)return;
  const c=await discordConfig(pool),channelId=c[kind+'Channel'];if(!id(channelId))return;
  const channel=await client.channels.fetch(channelId);
  if(channel?.guildId!==guild()||channel.type!==ChannelType.GuildText||channelId===c.honeypotChannel&&c.honeypotEnabled)return;
  const replace=s=>s.replace(/\{(member|name|server|count)\}/g,(_,k)=>({member:kind==='welcome'?'<@'+member.id+'>':member.user.username,name:member.displayName||member.user.username,server:member.guild.name,count:String(member.guild.memberCount)})[k]);
  await channel.send({embeds:[{title:replace(c[kind+'Title']).slice(0,256),description:replace(c[kind+'Text']).slice(0,4096),color:kind==='welcome'?0x792632:0x59464b,thumbnail:{url:member.user.displayAvatarURL()},timestamp:new Date().toISOString()}],allowedMentions:{parse:[]}});
 };
 const autoJoin=async member=>{
  if(member.guild.id!==guild()||member.user.bot)return;
  const {autoJoinRole}=await discordConfig(pool);if(!id(autoJoinRole))return;
  const roles=await member.guild.roles.fetch(),role=roles.get(autoJoinRole),me=await member.guild.members.fetchMe({force:true});
  if(!role||role.id===member.guild.id||role.managed||!role.editable||!me.permissions.has(PermissionFlagsBits.ManageRoles)||(role.permissions.bitfield&unsafeJoinPermissions))throw Error('Join role unavailable or unsafe');
  await member.roles.add(role,'HYDRA automatic join role');
 };
 client.on(Events.GuildMemberAdd,m=>autoJoin(m).catch(e=>console.error('Automatic join role failed',e.code||e.message)));
 client.on(Events.GuildMemberAdd,m=>announce(m,'welcome').catch(e=>console.error('Welcome announcement failed',e.code||e.name)));
 client.on(Events.GuildMemberRemove,m=>announce(m,'leave').catch(e=>console.error('Departure announcement failed',e.code||e.name)));
}
