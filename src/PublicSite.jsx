import {HYDRA_CLEARANCES as CLEARANCES} from './hydraClearances.js';
import React,{useEffect,useState} from 'react';
import './public-site.css';
import './imperial-theme.css';
import './imperial-coc.css';
import './hydra-public-home.css';
import PublicChronicles from './PublicChronicles.jsx';
import OrderEmblem from './OrderEmblem.jsx';
import {ORDER_BRANCHES} from './hydraBranches.js';

const DISCORD_INVITE='https://discord.gg/ksqTw4SHYn';
const FC_ACTIVITIES=[
 {icon:'fa-crown',title:'Household affairs',subtitle:'Every oath has a price',description:'Take part in family-led stories, hidden obligations, and choices that shape the future of the house.'},
 {icon:'fa-masks-theater',title:'Whispers & intrigue',subtitle:'Secrets are a kind of power',description:'Navigate uneasy alliances, covert dealings, hidden rivalries, and the whispers that pass through the household halls.'},
 {icon:'fa-moon',title:'Trials of the night',subtitle:'Some bonds must be earned',description:'Enter dark character-driven trials, supernatural mysteries, and confrontations where the outcome is not guaranteed.'},
 {icon:'fa-users',title:'Character gatherings',subtitle:'The stories between missions',description:'Share quieter moments, build relationships, and develop personal stories through informal member-led roleplay.'}
];
const RECRUITMENT_LABELS={open:'RECRUITMENT OPEN',limited:'LIMITED RECRUITMENT',closed:'RECRUITMENT CLOSED'};
const RECRUITMENT_API=(import.meta.env.VITE_ECLIPSE_API_URL||'').replace(/\/+$/,'');
const NAV=[
 ['about','Hydra'],
 ['history','Our History'],
 ['chronicles','Chronicles'],

 ['ranks','Hierarchy'],
 ['roleplay','Roleplay'],
 ['activities','FC Activities'],
 ['bad-end','Bad End RP'],
 ['visit','Visit Us'],
 ['membership','Membership'],
 ['questions','Questions']
];


const ESTATE=[['DATA CENTER','Dynamis'],['WORLD','Seraph'],['RESIDENTIAL DISTRICT','The Goblet'],['WARD','5'],['PLOT','41']];
const MODES=[
 {name:'Story',mark:'I',heading:'Hydra remembers.',body:'An arrangement made in one scene may change the next. Rivalries, debts, fragile trust, and personal loyalties build an ongoing shared story.'},
 {name:'Events',mark:'II',heading:'Every assignment has stakes.',body:'Posted events can carry a difficulty rating, an impact rating, and a sequence of chapters. FC MSQ marks the stories that advance the Hydra’s central narrative.'},
 {name:'Combat',mark:'III',heading:'A tabletop beneath the tale.',body:'The companion portal brings together level-based jobs, character sheets, dice checks, initiative, and tactical encounters. DMs can direct enemies and allied NPCs.'}
];
function Mark({className=''}){return <span className={'public-mark '+className} aria-hidden="true"><OrderEmblem className="public-mark-emblem"/></span>}
function SectionTag({number,children}){return <div className="public-section-tag"><span>{number}</span><i/><span>{children}</span></div>}
export default function PublicSite(){
 const [menuOpen,setMenuOpen]=useState(false);
 const [letterOpen,setLetterOpen]=useState(false);
 const [mode,setMode]=useState(0);
 const [expandedFAQ,setExpandedFAQ]=useState(null);
 const [faqEntries,setFaqEntries]=useState([]),[faqStatus,setFaqStatus]=useState('loading');
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  async function loadFaq(){
   try{
    const response=await fetch(RECRUITMENT_API+'/faq/public',{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw new Error('unavailable');
    const data=await response.json();
    if(active){setFaqEntries(data.entries||[]);setFaqStatus('ready')}
   }catch(error){if(active&&error.name!=='AbortError')setFaqStatus('unavailable')}
  }
  void loadFaq();
  const onVisible=()=>{if(document.visibilityState==='visible')void loadFaq()};
  document.addEventListener('visibilitychange',onVisible);
  return()=>{active=false;controller.abort();document.removeEventListener('visibilitychange',onVisible)};
 },[]);
 const [addressCopied,setAddressCopied]=useState(false);
 const [recruitment,setRecruitment]=useState(null);
 const [recruitmentReason,setRecruitmentReason]=useState(''),[recruitmentReopens,setRecruitmentReopens]=useState(null),[reopeningNote,setReopeningNote]=useState('');
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  const load=async()=>{
   try{
    const response=await fetch(RECRUITMENT_API+'/recruitment',{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw new Error('unavailable');
    const result=await response.json();
    if(active){setRecruitment(['open','limited','closed'].includes(result.status)?result.status:null);setRecruitmentReason(result.reason||'');setRecruitmentReopens(result.reopens_on||null);setReopeningNote(result.reopening_note||'')}
   }catch{if(active){setRecruitment(null);setRecruitmentReason('');setRecruitmentReopens(null);setReopeningNote('')}}
  };
  void load();
  const onVisible=()=>{if(document.visibilityState==='visible')void load()};
  document.addEventListener('visibilitychange',onVisible);
  return()=>{active=false;controller.abort();document.removeEventListener('visibilitychange',onVisible)};
 },[]);
 useEffect(()=>{
  document.title='Hydra | FFXIV Vampire Family Roleplay';
  const handleEscape=e=>{if(e.key==='Escape'){setLetterOpen(false);setMenuOpen(false)}};
  window.addEventListener('keydown',handleEscape);
  return()=>window.removeEventListener('keydown',handleEscape);
 },[]);
 const closeMenu=()=>setMenuOpen(false);
 const recruitmentLabel=RECRUITMENT_LABELS[recruitment]||'RECRUITMENT STATUS UNAVAILABLE';
 const applicationsAccepted=recruitment==='open'||recruitment==='limited';
 return <div className="order-public">
  <a href="#content" className="public-skip">Skip to content</a>
  <header className="public-header">
   <a href="#home" className="public-brand" aria-label="Hydra home" onClick={closeMenu}><Mark/><span><strong>HYDRA</strong><small>DOMA · THE HIDDEN MOUNTAINS</small></span></a>
   <nav aria-label="Public site" className={'public-nav '+(menuOpen?'open':'')}>{NAV.map(([id,title])=><a key={id} href={'#'+id} onClick={closeMenu}>{title}</a>)}<a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" onClick={closeMenu}>Join Discord</a><a className="public-mobile-portal" href="?portal">Member sign-in</a></nav>
   <div className="public-header-actions"><a className={'public-recruitment-link public-recruitment-'+(recruitment||'unknown')} href="#membership"><span className="public-status-dot" aria-hidden="true"/> {recruitmentLabel}</a><a className="public-header-discord" href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-discord" aria-hidden="true"/> Join Discord</a><a className="public-portal-link" href="?portal">Member sign-in</a>{applicationsAccepted&&<a className="public-top-cta" href="?portal">Request membership <span aria-hidden="true">↗</span></a>}</div>
   <button className="public-menu-toggle" type="button" onClick={()=>setMenuOpen(x=>!x)} aria-expanded={menuOpen} aria-label={menuOpen?'Close navigation':'Open navigation'}>{menuOpen?'✕':'☰'}</button>
  </header>
  <main id="content">
   <section className="public-hero" id="home">
    <div className="public-hero-geometry" aria-hidden="true">
     <div className="hydra-manor"><span className="hydra-manor-moon"/><span className="hydra-manor-wing hydra-manor-wing-left"/><span className="hydra-manor-wing hydra-manor-wing-right"/><span className="hydra-manor-hall"/><span className="hydra-manor-tower hydra-manor-tower-left"/><span className="hydra-manor-tower hydra-manor-tower-right"/><span className="hydra-manor-roof"/><span className="hydra-manor-rose"/><span className="hydra-manor-door"/><span className="hydra-manor-ground"/></div>
     <span className="imperial-vertical-copy">DOMA · THE HIDDEN HOUSE OF HYDRA</span>
    </div>
    <div className="public-hero-content">
     <span className="public-kicker"><span className="public-kicker-line"/> DOMA · THE HIDDEN MOUNTAINS <span className="imperial-kicker-number">01 / THE FAMILY</span></span>
     <h1>The House of Hydra.<br/><span className="imperial-headline-line"><em>Bound by choice.</em></span></h1>
     <p className="public-hero-subtitle">Hidden in the mountains of Doma, Hydra is a vampire house built on blood, loyalty, and secrets. You need not share its bloodline to find a place within its walls.</p>
     <div className="public-hero-cta"><a href="#about" className="public-button-primary">Discover Hydra <span aria-hidden="true">↗</span></a><a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" className="public-button-ghost"><i className="fa-brands fa-discord" aria-hidden="true"/> Join our Discord <span aria-hidden="true">↗</span></a><button type="button" className="public-button-ghost" onClick={()=>setLetterOpen(true)}>Read the invitation <span aria-hidden="true">◇</span></button></div>
     <div className="public-hero-bad-end"><span aria-hidden="true">◆</span> BAD END FC / 18+ / CONSEQUENCE-DRIVEN ROLEPLAY</div>
     <div className="public-hero-notes"><span>01 · THE HOUSEHOLD</span><span>02 · THE BLOODLINE</span><span>03 · THE MOUNTAIN ESTATE</span></div>
     <div className="public-hero-location"><span>DOMA · HOUSEHOLD SANCTUARY</span><a href="#membership" className={'public-recruitment-'+(recruitment||'unknown')}><span className="public-status-dot" aria-hidden="true"/> {recruitmentLabel}</a></div>
    </div>
    <div className="public-scroll-cue" aria-hidden="true"><span>ENTER THE HOUSE</span><i/></div>
   </section>
   <nav className="hydra-home-directory" aria-label="Explore the household">{[['about','fa-book-open','The household','Our identity and history'],['ranks','fa-crown','Standing & branches','Membership, titles and access'],['roleplay','fa-masks-theater','Life within Hydra','Stories, events and character growth'],['membership','fa-door-open','Join the house','Recruitment and your first steps']].map(([id,icon,title,description])=><a href={'#'+id} key={id}><i className={'fa-solid '+icon} aria-hidden="true"/><div><strong>{title}</strong><small>{description}</small></div><span aria-hidden="true">↗</span></a>)}</nav>
   <section className="public-section public-introduction" id="about">
    <div className="public-section-inner">
     <SectionTag number="01">HYDRA</SectionTag>
     <div className="public-intro-grid"><div><h2>BLOOD BINDS.<br/><em>LOYALTY ENDURES.</em></h2></div><div className="public-intro-copy"><p className="public-lead">Hydra is both a vampire family and a powerful organization within Final Fantasy XIV roleplay. Blood ties, chosen loyalties, and carefully guarded secrets shape the house and everyone drawn into its orbit.</p><p>Our roleplay is character-driven and continuous. Hydra is a setting for intrigue, alliances, personal conflicts, dangerous expeditions, and the small moments that make a family out of people who never expected to belong anywhere.</p><a className="public-text-link" href="#roleplay">How our stories work <span aria-hidden="true">↗</span></a></div></div>
     <div className="public-principles">
      <article><span>Ⅰ</span><h3>Consequences matter</h3><p>The decisions characters make leave an impression on the people and stories around them.</p></article>
      <article><span>Ⅱ</span><h3>Every role has weight</h3><p>Not everyone leads the household. Intelligence, diplomacy, artistry, and quiet loyalty all have their place.</p></article>
      <article><span>Ⅲ</span><h3>The story is shared</h3><p>There is no single chosen protagonist. Members help shape the world their characters inhabit.</p></article>
     </div>
    </div>
   </section>
   <section className="public-section public-history" id="history">
    <div className="public-section-inner">
     <SectionTag number="02">A HOUSE KEPT IN SHADOW</SectionTag>
     <div className="public-history-grid"><div className="public-history-art" aria-hidden="true"><div className="hydra-history-arch"><div className="hydra-history-arch-inner"><div className="hydra-history-halo"/><Mark/><span className="hydra-history-inscription">THE HOUSE OF HYDRA</span></div></div><span className="public-art-caption">BLOOD · LOYALTY · SECRECY</span></div>
      <div><h2>A family<br/><em>in the shadows.</em></h2><p className="public-lead">Hydra is held together by blood, loyalty, and the promises its members choose to keep. Behind every alliance lies an older bond, and behind every bond, a private history.</p><p>Two founding branches serve the household, while others may be proposed as the house grows. Its stories unfold through secrets, difficult loyalties, and dangerous bargains.</p><p>Not every member shares the bloodline. Some are bound by ancestry; others choose the household and discover the cost of belonging.</p><div className="public-history-quote">BLOODLINE / LOYALTY / LEGACY</div></div>
     </div>
    </div>
   </section>
   <PublicChronicles/>
   <section className="public-section public-hierarchy" id="ranks">
    <div className="public-section-inner">
     <SectionTag number="04">THE HOUSEHOLD REGISTER</SectionTag>
     <div className="public-section-heading"><div><h2>Many paths.<br/><em>One household.</em></h2></div><p>Membership, character titles, appointments and clearance are separate parts of life within Hydra. The two Princesses jointly rule the household.</p></div>
     <div className="hydra-membership-register">
      <div><span className="public-branch-kicker">MEMBERSHIP · THE HOUSEHOLD OATH</span><h3>Petitioner <em>→</em> Nightsworn</h3><p>Petitioner is the two-week trial membership rank. Nightsworn is full membership following acceptance by the household. These are Hydra’s membership ranks both in-character and out-of-character. Neither requires joining the vampire bloodline. Membership remains separate from household clearance.</p></div>
      <div><span className="public-branch-kicker">IC TITLES &amp; APPOINTMENTS</span><h3>A place of your own</h3><p>Character titles follow the household convention: given name, three-letter title, family name. Starter titles suit an appropriate character concept; Obtainable titles can be earned or requested through RP; Difficult titles require substantial IC development or trust; Reserved titles are exclusive or appointed positions. Titles do not grant Discord permissions or clearance.</p><p>Examples include household member (jin), artisan / engineer (tak), researcher / scholar (chi), and Sovereign — Princess (rei), exclusive to the two sovereigns.</p></div>
     </div>
     <details className="hydra-clearance-register"><summary>Household clearance · 001–010 <span>View access levels</span></summary><p>Clearance is an IC access system, not a membership rank or character title. It runs from 001 (lowest access) to 010, reserved for the two sovereigns.</p><div className="hydra-clearance-grid" aria-label="Hydra clearance levels">{CLEARANCES.map(([code,title,privileges])=><article className={'hydra-clearance-card'+(code==='010'?' highest':'')} key={code}><span>{code}</span><h3>{title}</h3><p>{privileges}</p></article>)}</div></details>
     <div className="hydra-founders-heading"><h3>The founding branches</h3><p>Two branches serve the house at its founding. New branches may be proposed by other players, subject to available room and household approval.</p></div>
     <div className="hydra-branches">{ORDER_BRANCHES.map(branch=><article className="hydra-branch" key={branch.name}><i className={'fa-solid '+branch.symbol} aria-hidden="true"/><span>{branch.short}</span><h3>{branch.name}</h3><p>{branch.summary}</p><strong>House steward: {branch.lead}</strong><ol>{branch.ranks.map(rank=><li key={rank}>{rank}</li>)}</ol></article>)}
      <article className="hydra-branch hydra-branch-open"><i className="fa-solid fa-feather-pointed" aria-hidden="true"/><span>PLAYER-FOUNDED</span><h3>A place for another branch</h3><p>Members may propose a new branch with its own purpose and leadership when space permits.</p></article></div>
     <div className="public-other-standing hydra-standing"><article><h3>Bloodline and household service</h3><p>Vampire kin and other forms of household service have their own IC standing. They are separate from membership and appointments. Speak with household leadership about character-specific paths and agreed roleplay boundaries.</p></article><article><span className="public-branch-kicker">HOUSEHOLD STATUS</span><h3>Vampire Thralls</h3><p>Those taken into Hydra's service as vampire thralls soon learn that the household keeps its deepest traditions behind closed doors. The most common beginning is a planned snatch RP: the household sets out to capture your character in a scene shaped around what you want to explore, with the limits and outcome agreed on beforehand. From there, what awaits your character is best discovered in-character. Ask household leadership if you would like to arrange an introduction.</p></article></div>
     <p className="public-footnote">In-character household standing and website permissions are separate. Players retain OOC choice, boundaries, and the ability to withdraw from scenes.</p>
    </div>
   </section>
   <section className="public-section public-play" id="roleplay">
    <div className="public-section-inner">
     <SectionTag number="05">HOW WE ROLEPLAY</SectionTag>
     <div className="public-section-heading"><div><h2>A world beyond<br/><em>the character sheet.</em></h2></div><p>Roleplay happens in-game. Our companion portal gives the shared story a place to keep its characters, assignments, and encounters together.</p></div>
     <div className="public-play-stage">
      <div className="public-play-tabs" role="tablist" aria-label="Roleplay experiences">{MODES.map((item,i)=><button role="tab" id={'mode-tab-'+i} aria-controls="mode-panel" aria-selected={mode===i} type="button" className={mode===i?'active':''} key={item.name} onClick={()=>setMode(i)}><span>{item.mark}</span>{item.name}</button>)}</div>
      <div className="public-play-content" role="tabpanel" id="mode-panel" aria-labelledby={'mode-tab-'+mode}><div><span className="public-play-eyebrow">{MODES[mode].mark} / THE EXPERIENCE</span><h3>{MODES[mode].heading}</h3><p>{MODES[mode].body}</p><a className="public-text-link" href="?portal">Explore the member portal <span aria-hidden="true">↗</span></a></div><div className={'public-play-symbol public-play-symbol-'+mode} aria-hidden="true"><i className={'fa-solid fa-'+(mode===0?'book-open':mode===1?'calendar-days':'dice-d20')}/></div></div>
     </div>
     <div className="public-play-details">
      <article><span>01</span><h3>Character dossiers</h3><p>Keep your character’s identity, class, abilities, and progress in one place.</p></article>
      <article><span>02</span><h3>Event chapters</h3><p>Join story events, including FC MSQ arcs that move the Hydra’s main narrative forward.</p></article>
      <article><span>03</span><h3>Dice & encounters</h3><p>Settle uncertain outcomes with custom dice rules, initiative, and a tactical battle map.</p></article>
     </div>
    </div>
   </section>
   <section className="public-section public-activities" id="activities" aria-labelledby="public-activities-heading">
    <div className="public-section-inner">
     <SectionTag number="05 / FIELD OPERATIONS">LIFE WITHIN THE HOUSE</SectionTag>
     <div className="public-section-heading"><div><h2 id="public-activities-heading">More than a title.<br/><em>A world to take part in.</em></h2></div><p>From secret councils and moonlit gatherings to dangerous trials, Hydra events give every member a way to shape our shared story.</p></div>
     <div className="public-activities-grid">{FC_ACTIVITIES.map(activity=><article className="public-activity-card" key={activity.title}><div className="public-activity-top"><span className="public-activity-symbol" aria-hidden="true"><i className={'fa-solid '+activity.icon}/></span><span className="public-activity-category">FC EVENTS</span></div><h3>{activity.title}</h3><strong>{activity.subtitle}</strong><p>{activity.description}</p></article>)}</div>
     <div className="public-activities-after"><div><h3>Your character matters beyond events.</h3><p>Character-led roleplay, expeditions, intrigue, trade, crafting, and the Hydra’s ongoing story connect what happens between major events. Not every member needs to be a fighter to have a place here.</p><small>Event dates and participation details are shared through our community channels; no fixed schedule is promised here.</small></div><a className="public-button-primary" href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-discord" aria-hidden="true"/> Join our community <span aria-hidden="true">↗</span></a></div>
    </div>
   </section>
   <section className="public-section public-bad-end" id="bad-end">
    <div className="public-section-inner">
     <SectionTag number="06">THE PRICE OF THE OATH</SectionTag>
     <div className="public-bad-end-layout">
      <div><div className="public-bad-end-label"><span aria-hidden="true">✦</span> ADULT ROLEPLAY · BAD END FC</div><h2>Not every story<br/><em>ends in freedom.</em></h2><p className="public-lead">Hydra is a Bad End-focused Free Company. This is a core part of our storytelling, not a hidden twist.</p></div>
      <div className="public-bad-end-explanation">
       <h3>What a Bad End means here</h3>
       <p>Characters can lose power, freedom, status, and even their lives. Captivity, servitude, coercion, betrayal, and permanent consequences can be part of the in-character world. Being defeated may shape a character’s future rather than return them to the way things were.</p>
       <p>Our stories take those outcomes seriously: some character arcs have no easy escape, and an in-character departure may carry severe consequences. This is a darker, high-stakes environment, not a conventional heroic adventure.</p>
       <h3>The player always has a choice</h3>
       <p>Bad ends apply to fictional characters, never the player behind them. No one is required to accept unwanted scenes, and out-of-character safety, consent, and boundaries take priority. If someone needs to step away, household leadership can discuss an appropriate story exit.</p>
       <div className="public-bad-end-highlights"><span>18+ COMMUNITY</span><span>CHARACTER CONSEQUENCES</span><span>PLAYER CONSENT</span></div>
      </div>
     </div>
    </div>
   </section>
   <section className="public-section public-conduct" id="conduct">
    <div className="public-section-inner">
     <SectionTag number="07">BEYOND THE MASK</SectionTag>
     <div className="public-conduct-grid"><div><h2>Dark stories.<br/><em>Clear boundaries.</em></h2></div><div><p className="public-lead">Hydra can be ruthless in-character. Our community should never be.</p><p>Character conflict is not player conflict. We expect members to respect consent, keep in-character and out-of-character matters separate, and collaborate before imposing lasting consequences on another person’s character.</p><p>The strongest stories are possible when everyone involved knows where their boundaries lie.</p><div className="public-conduct-principles"><span>CONSENT</span><span>RESPECT</span><span>COMMUNICATION</span></div></div></div>
    </div>
   </section>
   <section className="public-section public-visit" id="visit">
    <div className="public-section-inner">
     <SectionTag number="08">FIND HYDRA</SectionTag>
     <div className="public-visit-grid">
      <div className="public-visit-story"><h2>Deep in Doma.<br/><em>Beyond the roads.</em></h2><p className="public-lead">The last of Hydra's vampire bloodline dwell in a secluded mountain household in Doma, deliberately hidden from the surrounding world.</p><p>The mountain residence is Hydra's in-character home. The Goblet address is the Free Company's in-game meeting location, not the household's fictional Doman sanctuary.</p>
       <a href="?lore" className="public-text-link">Explore Hydra's chronicles <span aria-hidden="true">↗</span></a>
       <div className="public-visit-mountain"><span aria-hidden="true">✧</span><div><strong>DOMA · THE MOUNTAIN SANCTUARY</strong><small>HYDRA · IN-CHARACTER HOME</small></div></div></div>
      <aside className="public-estate-card" aria-label="Hydra in-game estate address">
       <span className="public-estate-corner top-left" aria-hidden="true"/><span className="public-estate-corner top-right" aria-hidden="true"/><span className="public-estate-corner bottom-left" aria-hidden="true"/><span className="public-estate-corner bottom-right" aria-hidden="true"/>
       <div className="public-estate-eyebrow">OUR IN-GAME MEETING PLACE</div>
       {ESTATE.map(([label,value])=><div className="public-estate-field" key={label}><small>{label}</small><strong>{value}</strong></div>)}
       <div className={'public-estate-note public-recruitment-'+(recruitment||'unknown')}><span className="public-status-dot" aria-hidden="true"/> {recruitmentLabel}</div>
       <button className="public-copy-address" type="button" onClick={async()=>{try{await navigator.clipboard.writeText('Dynamis · Seraph · The Goblet · Ward 5 · Plot 41');setAddressCopied(true)}catch{setAddressCopied(false)}}}>{addressCopied?'Address copied ✓':'Copy meeting address'} <span aria-hidden="true">↗</span></button>
      </aside>
     </div>
    </div>
   </section>
   <section className="public-section public-recruit-fit" id="who-fits" aria-labelledby="public-fit-heading">
    <div className="public-section-inner">
     <SectionTag number="09">AN INVITATION TO THE HOUSE</SectionTag>
     <h2 id="public-fit-heading" className="public-fit-title">The kind of company <em>we keep.</em></h2>
     <div className="public-fit-grid">
      <article className="public-fit-card public-fit-welcome">
       <h3><span className="public-fit-symbol" aria-hidden="true"><i className="fa-solid fa-check"/></span>You may belong here if…</h3>
       <ul>
        <li>You enjoy stories about vampires, retainers, outsiders, and dangerous households.</li>
        <li>Your character has ambitions, loyalties, and something to lose.</li>
        <li>You like intrigue, bargains, power struggles, and stories with consequences.</li>
        <li>You prefer character-driven roleplay over heroic power fantasy.</li>
        <li>You want to help build an ongoing household story with other people.</li>
        <li>You're open to darker themes, complicated loyalties, and slow-burn development.</li>
       </ul>
      </article>
      <article className="public-fit-card public-fit-not-for">
       <h3><span className="public-fit-symbol" aria-hidden="true"><i className="fa-solid fa-xmark"/></span>This may not be your house if…</h3>
       <ul>
        <li>You want a heroic Free Company built around saving the world.</li>
        <li>You want your character to be the center of every story.</li>
        <li>You expect clean victories and easy escapes from consequences.</li>
        <li>You want a venue-first group rather than an ongoing household narrative.</li>
        <li>You dislike darker themes, moral ambiguity, or collaborative tension.</li>
       </ul>
      </article>
     </div>
     <aside className="public-fit-lore">
      <p><strong>ON TONE.</strong> Hydra is a gothic household story built on blood, loyalty, secrecy, and consequence. Vampires, mortals, outsiders, and morally complicated characters all have a place here. Bloodline membership is optional. Bring a character with ambition, vulnerability, and room to be changed by the story.</p>
     </aside>
     <div className="public-fit-invitation"><p>Could this be your next story?</p><a href="#membership" className="public-text-link">Find your place in Hydra <span aria-hidden="true">↗</span></a></div>
    </div>
   </section>
   <section className="public-section public-membership" id="membership">
    <div className="public-section-inner">
     <SectionTag number="10">{recruitment==='closed'?'THE DOOR IS CLOSED':recruitment==='limited'?'AN INVITATION BY CONSIDERATION':recruitment==='open'?'THE DOOR IS OPEN':'ENQUIRE WITH THE HOUSE'}</SectionTag>
     <div className="public-membership-grid"><div><h2>Every oath begins<br/><em>with a choice.</em></h2><p>Whether you arrive as an ambitious operative, a quiet specialist, or someone with nowhere else left to go, the story begins when you decide to knock.</p>{applicationsAccepted?<a className="public-button-primary" href="?portal">Request membership <span aria-hidden="true">↗</span></a>:<span className="public-membership-closed">{recruitment==='closed'?'Hydra is not accepting new members at present.':'Recruitment status is temporarily unavailable.'}</span>}{recruitment==='closed'&&<div className="public-recruitment-announcement" role="status"><strong>Notice from the household</strong><p>{recruitmentReason||'Recruitment is presently closed.'}</p>{reopeningNote&&<p className="public-reopening-date">{reopeningNote}</p>}{recruitmentReopens&&<p className="public-reopening-date"><span>Anticipated reopening</span> <time dateTime={recruitmentReopens}>{new Date(recruitmentReopens+'T12:00:00').toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'})}</time></p>}</div>}<span className="public-membership-note">{recruitment==='closed'?'Existing members may continue to enter through the member portal.':recruitment==='limited'?"Hydra is considering applications selectively. Discord membership and approval by Hydra's household leadership are required.":'Discord server membership and approval by household leadership are both required before portal access is granted.'}</span></div>
      <div className="public-membership-steps"><a className="public-membership-discord" href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-discord" aria-hidden="true"/> Join the community Discord <span aria-hidden="true">↗</span></a>{[{title:'Introduce yourself',text:'Authorize Discord and, if needed, request to join the server.'},{title:'Meet the family',text:"Hydra's household leadership reviews your Discord-linked membership and the Bad End RP expectations."},{title:'Begin your story',text:'Once approved, begin your two-week trial as a Petitioner and create your character dossier. After household review, accepted members become Nightsworn, the full IC and OOC membership rank.'}].map((step,i)=><div className="public-membership-step" key={step.title}><span>0{i+1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></div>)}</div>
     </div>
    </div>
   </section>
   <section className="public-section public-faq" id="questions">
    <div className="public-section-inner">
     <SectionTag number="11">QUESTIONS BEFORE THE OATH</SectionTag>
     <div className="public-section-heading"><h2>What would you<br/><em>like to know?</em></h2><p>An invitation should come with a few answers.</p></div>
     <div className="public-faq-list">
      {faqEntries.map(entry=><div key={entry.id} className={'public-faq-item '+(expandedFAQ===entry.id?'open':'')}><button type="button" aria-expanded={expandedFAQ===entry.id} onClick={()=>setExpandedFAQ(expandedFAQ===entry.id?null:entry.id)}><span>{entry.question}</span><span aria-hidden="true">{expandedFAQ===entry.id?'−':'+'}</span></button>{expandedFAQ===entry.id&&<p>{entry.answer}</p>}</div>)}
      {faqStatus==='unavailable'&&<p className="public-faq-message">Hydra's answers are temporarily unavailable.</p>}
      {faqStatus==='loading'&&<p className="public-faq-message">Opening the Hydra's answers…</p>}
      {faqStatus==='ready'&&!faqEntries.length&&<p className="public-faq-message">No public questions have been published yet.</p>}
     </div>
    </div>
   </section>
   <footer className="public-footer"><div className="public-footer-upper"><div><Mark/><h2>Hydra</h2><p>Bound by blood. Kept in shadow.</p></div><div><span>EXPLORE</span><a href="#about">Hydra</a><a href="#history">Our History</a><a href="#ranks">Hierarchy</a><a href="#roleplay">Roleplay</a><a href="#activities">FC Activities</a><a href="#bad-end">Bad End RP</a><a href="#visit">Visit Us</a><a href="#who-fits">Who Fits In</a><a href="#chronicles">Chronicles</a></div><div><span>ENTER</span><a href="#membership">Membership</a><a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer">Join Discord</a><a href="?portal">Member sign-in</a><a href="#questions">Questions</a></div></div><div className="public-footer-lower"><span>© {new Date().getFullYear()} Hydra</span><span>A Final Fantasy XIV roleplay community. FINAL FANTASY XIV © SQUARE ENIX. Not affiliated with Square Enix.</span><a href="#home">Back to the top ↑</a></div></footer>
  </main>
  {letterOpen&&<div className="public-letter-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setLetterOpen(false)}}><div className="public-letter" role="dialog" aria-modal="true" aria-labelledby="invitation-title"><button type="button" aria-label="Close invitation" className="public-letter-close" onClick={()=>setLetterOpen(false)}>✕</button><div className="public-letter-paper"><div className="public-letter-crest" aria-hidden="true"><Mark/></div><div className="public-letter-heading"><span className="public-letter-kicker">A note delivered without a name</span><h2 id="invitation-title">To whoever this reaches,</h2></div><div className="public-letter-ink"><p>If this note has found its way into your hands, perhaps you were meant to hear of a house that keeps to the shadows.</p><p>Far from the roads of Doma, its doors open to more than those who share its blood. Some come seeking purpose. Others have only their word to offer. What matters is whether they can keep it.</p><p>There are secrets here, and loyalties that carry a price. If you still wish to know more, ask quietly for <em>Hydra</em>. Someone may answer.</p><p className="public-letter-signoff">Until then,<span>A friend of the house</span></p></div><div className="public-letter-bottom"><span className="public-letter-wax" aria-hidden="true"><Mark/></span><button type="button" className="public-letter-story" onClick={()=>{setLetterOpen(false);document.querySelector('#about')?.scrollIntoView({behavior:'smooth'})}}>Learn about the house <span aria-hidden="true">↗</span></button></div></div></div></div>}
 </div>;
}
