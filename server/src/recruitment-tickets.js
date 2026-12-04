import {REST,Routes,ChannelType,PermissionFlagsBits,ActionRowBuilder,ButtonBuilder,ButtonStyle,ModalBuilder,TextInputBuilder,TextInputStyle} from 'discord.js';
import {resolveSession} from './auth.js';
const DAY=86400000;
const questions={
 thrall:['Why would you like to join HYDRA?','Why are you interested in thrall RP?','Tell us about your character.','What are you looking for from thrall RP?','Have you read the thrall hierarchy?','How would you like to be introduced into HYDRA?'],
 member:['Why would you like to join HYDRA?','Why would you be a good fit?','Tell us about your character.','What would you like to contribute?','What RP are you looking for?','How would you like to be introduced into HYDRA?']
};
const welcomeTemplates={"thrall":"# Welcome to HYDRA!\n\nGlad to have you joining us, {member}! Before we get your introduction and binding RP started, there's a little setup to take care of.\n\nHead over to https://rosefires.com/?portal= and create an account. Leadership will approve it once it's submitted.\n\nPlease create a character sheet. **It doesn't need to be filled out completely yet. Don't submit it until you're ready, as submitting locks it in.**\n\nYou'll also need to submit a **Binding Request** and fill out your **Kink Sheet & Preferences** on the dashboard. Your OOC boundaries remain yours to set.\n\n**Your trial period:** {days} days\n**Trial starts:** {start}\n**Trial ends:** {end}\n\nOnce that's taken care of, we can arrange your introduction and binding RP.\n\n**Welcome to the household!**","member":"# Welcome to HYDRA!\n\nGlad to have you joining us, {member}! Before we arrange your introduction to the household, there's a little setup to take care of.\n\nHead over to https://rosefires.com/?portal= and create an account. Leadership will approve it once it's submitted.\n\nPlease create a character sheet. **It doesn't need to be filled out completely yet. Don't submit it until you're ready, as submitting locks it in.**\n\nPlease review our household rules and fill out your **Kink Sheet & Preferences** on the dashboard according to your own OOC boundaries.\n\n**Your trial period:** {days} days\n**Trial starts:** {start}\n**Trial ends:** {end}\n\nOnce that's taken care of, we can arrange your introduction into HYDRA. If you have any questions, just ask here in your ticket.\n\n**Welcome to the household!**"};
export function renderWelcome(c,t,start,end){
 const template=c.welcomeTemplates?.[t.kind]||welcomeTemplates[t.kind]||welcomeTemplates.member;
 const values={member:'<@'+t.applicant+'>',start:timestamp(start),end:timestamp(end),days:String(Math.ceil((Number(end)-Number(start))/DAY))};
 return template.replace(/\{(member|start|end|days)\}/g,(_,key)=>values[key]);
}
const defaults={questions,welcomeTemplates,days:14,tickets:'',trial:'',welcome:'',staff:'',trialRole:'',memberRole:'',panel:'',panelMessage:'',welcomeText:'Welcome to HYDRA, {member}! Your trial ends {end}.'};
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const joiningPanel={id:'joining',title:'✦ JOINING HYDRA',description:"Looking to become part of HYDRA? Whether you wish to serve the household as a thrall or join our ranks as a member, select the appropriate ticket below to begin your journey.\n\n**⛓️ New Thrall**\nFor those wishing to become bound to the household, serve its bloodline, and progress through the five thrall ranks under the authority of the sovereigns.\n\n**🩸 New Member**\nFor those wishing to become a member of HYDRA, contribute to the household, further its ambitions, and help expand its power and influence.\n\nOnce your ticket has been opened, a member of our leadership will assist you with the recruitment process and discuss your introduction to HYDRA.\n\n*Every journey into the household begins with a choice.*",color:'#792632',buttons:[{kind:'thrall',label:'New Thrall',emoji:'⛓️',style:1},{kind:'member',label:'New Member',emoji:'🩸',style:1}]};
const config=async db=>{
 const c={...defaults,...parse((await db.query('SELECT config FROM hydra_ticket_settings WHERE id=1'))[0][0]?.config||{})};
 if(!Array.isArray(c.panels))c.panels=[{...joiningPanel,channel:c.panel,message:c.panelMessage,publishedChannel:c.panelMessage?c.panel:''}];
 return c;
};
function validatePanel(p){
 if(!p||!/^[-a-z0-9]{1,48}$/.test(p.id)||typeof p.title!=='string'||!p.title.trim()||p.title.length>256||typeof p.description!=='string'||p.description.length>4000||!/^#[0-9a-f]{6}$/i.test(p.color)||!Array.isArray(p.buttons)||p.buttons.length<1||p.buttons.length>5)throw Error('Invalid panel: check title, description, colour and buttons.');
 if(p.channel&&!id(p.channel))throw Error('Invalid panel channel.');
 if(new Set(p.buttons.map(b=>b.kind)).size!==p.buttons.length)throw Error('Use each application type only once per panel.');
 for(const b of p.buttons)if(!['thrall','member'].includes(b.kind)||typeof b.label!=='string'||!b.label.trim()||b.label.length>80||![1,2,3,4].includes(Number(b.style))||typeof b.emoji!=='string'||b.emoji.length>32)throw Error('Invalid panel button.');
}
function panelPayload(p){
 validatePanel(p);
 return {content:'',embeds:[{title:p.title,description:p.description||undefined,color:parseInt(p.color.slice(1),16),footer:{text:'Application answers and ticket conversations may be logged.'}}],components:[new ActionRowBuilder().addComponents(...p.buttons.map(b=>{const control=button('apply:'+b.kind,b.label,Number(b.style));if(b.emoji.trim())control.setEmoji(b.emoji.trim());return control;})).toJSON()],allowed_mentions:noMentions};
}
const rest=()=>new REST({version:'10'}).setToken(process.env.DISCORD_BOT_TOKEN||'');
const guild=()=>process.env.DISCORD_GUILD_ID;
const id=v=>/^\d{15,25}$/.test(String(v||''));
const timestamp=n=>'<t:'+Math.floor(Number(n)/1000)+':F>';
const noMentions={parse:[]};
const button=(name,label,style=ButtonStyle.Secondary)=>new ButtonBuilder().setCustomId('hydrat:'+name).setLabel(label).setStyle(style);
const controls=t=>[new ActionRowBuilder().addComponents(button(t.id+':start','Start Trial',ButtonStyle.Success),button(t.id+':extend','Extend Trial'),button(t.id+':accept','Accept'),button(t.id+':close','Close')),new ActionRowBuilder().addComponents(button(t.id+':move','Move Ticket'))].map(x=>x.toJSON());
const log=(db,t,a,action,detail='')=>db.execute('INSERT INTO hydra_ticket_log(ticket_id,actor,action,detail) VALUES(?,?,?,?)',[t,a,action,detail]);
const get=async(db,n)=>(await db.execute('SELECT * FROM hydra_tickets WHERE id=?',[n]))[0][0];
const msg=(r,ch,body)=>r.post(Routes.channelMessages(ch),{body:{allowed_mentions:noMentions,...body}});
async function refresh(r,t){
 if(!t.control_id)return;
 await r.patch(Routes.channelMessage(t.channel_id,t.control_id),{body:{embeds:[{title:'Recruitment #'+t.id,description:'Applicant: <@'+t.applicant+'>\nStatus: '+t.status+(t.trial_end?'\nTrial ends: '+timestamp(t.trial_end):'')}],components:t.status==='closed'?[]:controls(t),allowed_mentions:noMentions}});
}
async function locked(pool,key,fn){
 const db=await pool.getConnection();let acquired=false;
 try{const [[row]]=await db.query('SELECT GET_LOCK(?, 5) AS acquired',['hydra-ticket:'+key]);acquired=Number(row.acquired)===1;if(!acquired)throw Error('Ticket busy; retry.');return await fn(db);}
 finally{try{if(acquired)await db.query('SELECT RELEASE_LOCK(?)',['hydra-ticket:'+key]);}finally{db.release();}}
}
async function move(r,ch,parent){
 if(!id(parent))throw Error('Configure the destination category first.');
 const category=await r.get(Routes.channel(parent));
 if(category.guild_id!==guild()||category.type!==ChannelType.GuildCategory)throw Error('Invalid category.');
 await r.patch(Routes.channel(ch),{body:{parent_id:parent,lock_permissions:false}});
}
async function transcript(r,ch){
 let out=[],before;
 for(;;){const query=new URLSearchParams({limit:'100'});if(before)query.set('before',before);const page=await r.get(Routes.channelMessages(ch),{query});out.push(...page.map(m=>({id:m.id,author:m.author?.username,author_id:m.author?.id,time:m.timestamp,content:m.content,attachments:m.attachments?.map(a=>({name:a.filename,url:a.url})),embeds:m.embeds})));if(page.length<100)break;before=page.at(-1).id;}
 return JSON.stringify(out.reverse());
}
export async function ticketAction(pool,n,actor,action,body={}){
 return locked(pool,n,async db=>{
 const t=await get(db,n),c=await config(db),r=rest();
 if(!t||!t.channel_id||['closed','creating','creation_failed'].includes(t.status))throw Error('Ticket unavailable.');
 const now=Date.now(),days=Number(body.days??c.days);
 if(['start','extend'].includes(action)&&(!Number.isInteger(days)||days<1||days>365))throw Error('Choose 1–365 days.');
 if(action==='start'){
 if(t.status!=='review')throw Error('Trial already started.');
 await move(r,t.channel_id,c.trial);
 if(id(c.trialRole))await r.put(Routes.guildMemberRole(guild(),t.applicant,c.trialRole));
 const end=now+days*DAY;
 await db.execute("UPDATE hydra_tickets SET status='trial',trial_start=?,trial_end=?,notified=0 WHERE id=?",[now,end,n]);
 const m=await msg(r,t.channel_id,{content:renderWelcome(c,t,now,end),nonce:'welcome-'+n,enforce_nonce:true,allowed_mentions:{parse:[],users:[t.applicant]}});await db.execute('UPDATE hydra_tickets SET welcome_id=? WHERE id=?',[m.id,n]);
 }else if(action==='extend'){
 if(!['trial','final_review'].includes(t.status))throw Error('No active trial.');
 const end=Math.max(now,Number(t.trial_end))+days*DAY;
 await db.execute("UPDATE hydra_tickets SET status='trial',trial_end=?,notified=0 WHERE id=?",[end,n]);
 if(t.welcome_id){try{await r.patch(Routes.channelMessage(t.channel_id,t.welcome_id),{body:{content:renderWelcome(c,t,t.trial_start,end),allowed_mentions:noMentions}})}catch(e){if(Number(e.code)!==10008)console.warn('Welcome update unavailable',n,e.code||e.name);}}
 await msg(r,t.channel_id,{content:'Your trial has been extended. New trial end: '+timestamp(end)});
 }else if(action==='move'){await move(r,t.channel_id,body.destination==='trial'?c.trial:c.tickets);}
 else if(action==='accept'){
 if(t.status!=='final_review')throw Error('Complete the trial first.');
 if(id(c.memberRole))await r.put(Routes.guildMemberRole(guild(),t.applicant,c.memberRole));
 if(id(c.trialRole)&&c.trialRole!==c.memberRole)await r.delete(Routes.guildMemberRole(guild(),t.applicant,c.trialRole));
 await db.execute("UPDATE hydra_tickets SET status='accepted' WHERE id=?",[n]);
 }else if(action==='close'){
 const data=await transcript(r,t.channel_id);
 await db.execute("UPDATE hydra_tickets SET transcript=?,status='closed',active_key=NULL WHERE id=?",[data,n]);
 await log(db,n,actor,action,String(body.reason||''));
 await r.delete(Routes.channel(t.channel_id));return;
 }else throw Error('Unknown action.');
 await log(db,n,actor,action,JSON.stringify(body));await refresh(r,await get(db,n));
 });
}
export async function ticketTick(pool){
 const [rows]=await pool.execute("SELECT id FROM hydra_tickets WHERE status='trial' AND trial_end<=? AND notified=0",[Date.now()]);
 for(const {id:n} of rows)try{await locked(pool,n,async db=>{
 const t=await get(db,n);if(t.status!=='trial'||t.notified||Number(t.trial_end)>Date.now())return;
 const c=await config(db),r=rest();
 await msg(r,t.channel_id,{content:'<@'+t.applicant+'> '+(id(c.staff)?'<@&'+c.staff+'> ':'')+'Your trial has concluded. Do you have any questions or concerns before staff finalize your membership and close this ticket?',nonce:'due-'+n+'-'+Math.floor(Number(t.trial_end)/1000),enforce_nonce:true,allowed_mentions:{parse:[],users:[t.applicant],roles:id(c.staff)?[c.staff]:[]}});
 await db.execute("UPDATE hydra_tickets SET status='final_review',notified=1 WHERE id=?",[n]);await log(db,n,'system','trial_completed');await refresh(r,await get(db,n));
 });}catch(e){console.error('Ticket reminder failed',n,e.code||e.name);}
}
const drafts=new Map();
function form(kind,qs,offset){
 const modal=new ModalBuilder().setCustomId('hydrat:form:'+kind+':'+offset).setTitle(kind==='thrall'?'New Thrall':'New Member');
 for(let i=offset;i<Math.min(offset+5,qs.length);i++)modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('q'+i).setLabel(qs[i].slice(0,45)).setPlaceholder(qs[i].slice(0,100)).setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(1000)));
 return modal;
}
export function attachTickets(client,pool){
 client.on('interactionCreate',async i=>{
 if(!i.customId?.startsWith('hydrat:')||i.guildId!==guild())return;
 try{
 const [,action,kind,offset]=i.customId.split(':');const c=await config(pool);
 if(action==='apply'||action==='continue'){
 const key=i.user.id+':'+kind;const d=action==='apply'?{qs:c.questions[kind],answers:[],at:Date.now()}:drafts.get(key);
 if(!d||!Array.isArray(d.qs)||Date.now()-d.at>DAY)throw Error('Application expired. Start again.');
 drafts.set(key,d);await i.showModal(form(kind,d.qs,d.answers.length));return;
 }
 if(action==='form'&&i.isModalSubmit()){
 const key=i.user.id+':'+kind,d=drafts.get(key);if(!d||Number(offset)!==d.answers.length)throw Error('Application expired.');
 for(let j=Number(offset);j<Math.min(Number(offset)+5,d.qs.length);j++)d.answers.push(i.fields.getTextInputValue('q'+j));
 if(d.answers.length<d.qs.length){await i.reply({ephemeral:true,content:'Continue your application.',components:[new ActionRowBuilder().addComponents(button('continue:'+kind,'Continue Application',ButtonStyle.Primary))]});return;}
 await i.deferReply({ephemeral:true});
 await locked(pool,key,async db=>{
 if(!id(c.tickets)||!id(c.staff))throw Error('Recruitment is not configured.');
 const r=rest(),category=await r.get(Routes.channel(c.tickets));if(category.guild_id!==guild()||category.type!==ChannelType.GuildCategory)throw Error('Invalid ticket category.');
 const [existing]=await db.execute('SELECT id,channel_id FROM hydra_tickets WHERE active_key=?',[key]);if(existing.length)throw Error('You already have an open application.');
 const answers=d.qs.map((q,j)=>({question:q,answer:d.answers[j]}));
 const [result]=await db.execute('INSERT INTO hydra_tickets(applicant,kind,answers,active_key) VALUES(?,?,?,?)',[i.user.id,kind,JSON.stringify(answers),key]);
 const n=result.insertId;
 const allow=String(PermissionFlagsBits.ViewChannel|PermissionFlagsBits.SendMessages|PermissionFlagsBits.ReadMessageHistory);
 let ch;try{ch=await r.post(Routes.guildChannels(guild()),{body:{name:'application-'+n,type:ChannelType.GuildText,parent_id:c.tickets,permission_overwrites:[{id:guild(),type:0,deny:String(PermissionFlagsBits.ViewChannel)},{id:c.staff,type:0,allow},{id:i.user.id,type:1,allow},{id:client.user.id,type:1,allow}]}});}catch(e){await db.execute("UPDATE hydra_tickets SET status='creation_failed',active_key=NULL WHERE id=?",[n]);throw e;}
 await db.execute("UPDATE hydra_tickets SET channel_id=?,status='review' WHERE id=?",[ch.id,n]);
 for(const a of answers)await msg(r,ch.id,{content:'**'+a.question+'**\n'+a.answer});
 const control=await msg(r,ch.id,{content:'Application submitted. This conversation may be logged.',components:controls({id:n})});
 await db.execute('UPDATE hydra_tickets SET control_id=? WHERE id=?',[control.id,n]);await refresh(r,await get(db,n));await log(db,n,i.user.id,'submitted');
 await i.editReply('Application created: <#'+ch.id+'>');drafts.delete(key);
 });return;
 }
 if(!/^\d+$/.test(action)||!i.isButton())return;
 const t=await get(pool,action);
 if(!t||t.channel_id!==i.channelId||!id(c.staff)||!i.member.roles.cache.has(c.staff))throw Error('Not authorized.');
 await i.deferReply({ephemeral:true});const channel=kind==='move'?await rest().get(Routes.channel(t.channel_id)):null;await ticketAction(pool,action,i.user.id,kind,{destination:channel?.parent_id===c.trial?'tickets':'trial',...(kind==='extend'?{days:7}:{})});await i.editReply('Ticket updated.');
 }catch(e){const content='Unable to complete this action: '+(e.code?'Check bot permissions and configuration.':String(e.message).slice(0,200));if(i.deferred||i.replied)await i.editReply(content).catch(()=>{});else await i.reply({content,ephemeral:true}).catch(()=>{});}
 });
}
export async function ticketRoute(pool,req,path){
 const fail=(status,error)=>({status,body:{error}});
 if(!pool)return fail(503,'Database unavailable');
 const actor=await resolveSession(pool,req);if(actor?.account_role!=='domina')return fail(403,'Forbidden');
 try{
 if(req.method==='GET'&&path==='/admin/tickets/discord-options'){
  const r=rest();const [channels,roles]=await Promise.all([r.get(Routes.guildChannels(guild())),r.get(Routes.guildRoles(guild()))]);
  return {status:200,body:{guildId:guild(),categories:channels.filter(c=>c.type===ChannelType.GuildCategory).map(c=>({id:c.id,name:c.name})),channels:channels.filter(c=>[ChannelType.GuildText,ChannelType.GuildAnnouncement].includes(c.type)).map(c=>({id:c.id,name:'#'+c.name,category:channels.find(p=>p.id===c.parent_id)?.name||'Other'})),roles:roles.filter(x=>x.id!==guild()&&!x.managed).map(x=>({id:x.id,name:x.name}))}};
 }
 if(req.method==='GET'&&path==='/admin/tickets'){const [tickets]=await pool.query('SELECT id,applicant,kind,channel_id,status,answers,trial_start,trial_end,created_at FROM hydra_tickets ORDER BY id DESC LIMIT 500');return {status:200,body:{tickets,config:await config(pool)}};}
 const match=/^\/admin\/tickets\/(\d+)$/.exec(path);
 if(req.method==='GET'&&match){const t=await get(pool,match[1]);if(!t)return fail(404,'Ticket not found');const [logs]=await pool.execute('SELECT * FROM hydra_ticket_log WHERE ticket_id=? ORDER BY id',[match[1]]);return {status:200,body:{ticket:t,logs}};}
 if(req.method!=='POST')return fail(404,'Not found');
 let raw='';for await(const part of req){raw+=part;if(raw.length>64000)return fail(413,'Request too large');}const body=JSON.parse(raw||'{}');
 if(path==='/admin/tickets/settings'){
 await locked(pool,'panel',async db=>{
 const old=await config(db);const c={...old};for(const k of Object.keys(defaults))if(!['panel','panelMessage'].includes(k)&&Object.hasOwn(body,k))c[k]=body[k];if(c.panel!==old.panel)c.panelMessage='';for(const k of ['tickets','trial','welcome','staff','trialRole','memberRole','panel'])if(c[k]&&!id(c[k]))throw Error('Invalid Discord ID: '+k);
 for(const k of ['thrall','member'])if(typeof c.welcomeTemplates?.[k]!=='string'||!c.welcomeTemplates[k].trim()||c.welcomeTemplates[k].length>1800)throw Error('Welcome templates must contain 1–1800 characters.');
 if(!Number.isInteger(Number(c.days))||c.days<1||c.days>365)throw Error('Invalid trial duration');
 for(const k of ['thrall','member'])if(!Array.isArray(c.questions[k])||c.questions[k].length<1||c.questions[k].length>25||c.questions[k].some(q=>typeof q!=='string'||!q.trim()||q.length>100))throw Error('Invalid questions');
 await db.execute('INSERT INTO hydra_ticket_settings(id,config) VALUES(1,?) ON DUPLICATE KEY UPDATE config=VALUES(config)',[JSON.stringify(c)]);
 });
 }else if(path==='/admin/tickets/panels/save'){
 await locked(pool,'panel',async db=>{
  const c=await config(db),p=body.panel;validatePanel(p);
  const old=c.panels.find(x=>x.id===p.id);
  if(!old&&c.panels.length>=30)throw Error('Maximum 30 panels.');
  const saved={id:p.id,title:p.title,description:p.description,color:p.color,channel:p.channel||'',buttons:p.buttons.map(b=>({kind:b.kind,label:b.label,emoji:b.emoji,style:Number(b.style)})),message:old?.message||'',publishedChannel:old?.publishedChannel||''};
  c.panels=old?c.panels.map(x=>x.id===p.id?saved:x):[...c.panels,saved];
  await db.execute('INSERT INTO hydra_ticket_settings(id,config) VALUES(1,?) ON DUPLICATE KEY UPDATE config=VALUES(config)',[JSON.stringify(c)]);
 });
 }else if(path==='/admin/tickets/publish'){
 await locked(pool,'panel',async db=>{
  const c=await config(db),r=rest(),p=c.panels.find(x=>x.id===(body.panelId||'joining'));
  if(!p)throw Error('Save the panel first.');
  const missing=[['staff','recruitment staff role'],['tickets','Tickets category'],['trial','Trial category']].filter(([key])=>!id(c[key])).map(([,label])=>label);
  if(!id(p.channel))missing.unshift('application panel channel');
  if(missing.length)throw Error('Configure: '+missing.join(', '));
  const ch=await r.get(Routes.channel(p.channel));if(ch.guild_id!==guild()||![ChannelType.GuildText,ChannelType.GuildAnnouncement].includes(ch.type))throw Error('Choose a text channel in the configured Discord server.');
  const payload=panelPayload(p);
  let published=false;
  if(p.message&&p.publishedChannel===p.channel){try{await r.patch(Routes.channelMessage(p.channel,p.message),{body:payload});published=true;}catch(e){if(Number(e.code)!==10008)throw e;}}
  if(!published){
   if(p.message&&p.publishedChannel&&p.publishedChannel!==p.channel){try{await r.patch(Routes.channelMessage(p.publishedChannel,p.message),{body:{components:[],allowed_mentions:noMentions}});}catch(e){if(![10003,10008].includes(Number(e.code)))throw e;}}
   const m=await msg(r,p.channel,payload);p.message=m.id;p.publishedChannel=p.channel;
  }
  if(p.id==='joining'){c.panel=p.channel;c.panelMessage=p.message;}
  await db.execute('INSERT INTO hydra_ticket_settings(id,config) VALUES(1,?) ON DUPLICATE KEY UPDATE config=VALUES(config)',[JSON.stringify(c)]);
 });
 }else if(match)await ticketAction(pool,match[1],actor.id,body.action,body);
 else return fail(404,'Not found');
 return {status:200,body:{ok:true}};
 }catch(e){const hints={50001:'Discord bot cannot access the selected channel.',50013:'Discord bot lacks permission to view or send messages in the selected channel.',10003:'The selected Discord channel no longer exists.',50035:'Discord rejected the message or channel configuration.'};return fail(400,hints[e.code]||(e.code?'Ticket operation failed. Check bot permissions and configuration.':String(e.message).slice(0,200)));}
}
