// Local Windows/MySQL equivalents of the legacy Supabase RPC adapter.
import {contextualApiError} from './apiErrors.js';
// Authenticated requests use only the current browser session; no service credentials.
const BASE=(import.meta.env.VITE_ECLIPSE_API_URL||'').replace(/\/+$/,'');
export async function localRequest(path,{method='GET',body}={}){
 const token=sessionStorage.getItem('eclipse-order-local-session');
 if(!token)throw new Error('Sign in to your Imperium Noctis account.');
 let response;
 try{response=await fetch(BASE+path,{
  method,headers:{Authorization:'Bearer '+token,...(body!==undefined?{'Content-Type':'application/json'}:{})},
  ...(body!==undefined?{body:JSON.stringify(body)}:{}),cache:'no-store'
 });}catch{const error=contextualApiError('database_unavailable',{path,method,status:0});error.message+=' Failed action: '+method+' '+path+'. Check the deployed Windows API version, service status and browser Network tab.';throw error}
 const data=response.status===204?{}:await response.json().catch(()=>null);
 if(!response.ok)throw contextualApiError(data?.error||'request_failed',{status:response.status,path,method});
 return data;
}
const get=p=>localRequest(p);
const post=(p,b={})=>localRequest(p,{method:'POST',body:b});
const put=(p,b)=>localRequest(p,{method:'PUT',body:b});
const del=p=>localRequest(p,{method:'DELETE'});
export const listStatusRequests=()=>get('/transitions');
export const requestCharacterStatus=(characterId,bound)=>post('/transitions',{character_id:characterId,bound});
export const decideCharacterStatus=(id,approve)=>post('/transitions/'+id+'/decide',{approve});
export const cancelCharacterStatus=id=>post('/transitions/'+id+'/cancel');
export const applyCharacterStatus=id=>post('/transitions/'+id+'/apply');
export const getMyPreferences=()=>get('/profile/preferences');
export const saveMyPreferences=(adult,preferences)=>put('/profile/preferences',{adult_declaration:Boolean(adult),content_preferences:preferences});
export const getMyKinkProfile=()=>get('/profile/rp');
export const saveMyKinkProfile=(displayName,shareContent,shareKinks,entries)=>put('/profile/rp',{
 display_name:displayName,share_content:shareContent,share_kinks:shareKinks,kink_entries:entries
});
export const listSharedRPProfiles=()=>get('/profile/directory');
export const readFCSettings=()=>get('/settings');
export const writeFCSetting=(key,content)=>put('/settings',{key,content});
export const listEncounters=(preview=false)=>get('/encounters'+(preview?'?preview=member':''));
export const createEncounter=(name,notes,themes)=>post('/encounters',{name,notes,themes});
export const editPlannedEvent=(id,b)=>post('/encounters/'+id+'/plan',b);
export const addCombatant=(id,name,kind,characterId,initiative,hp,ac)=>post('/combatants',{
 encounter_id:id,name,kind,character_id:characterId,initiative,hp,ac
});
export const editCombatant=(id,hp,initiative,ac,conditions)=>post('/combatants/'+id,{hp,initiative,ac,conditions});
export const deleteCombatant=id=>del('/combatants/'+id);
export const encounterTurn=(id,action,expected={})=>post('/encounters/'+id+'/turn',{action,...expected});
export const archiveEncounter=id=>post('/encounters/'+id+'/archive');
export const restoreEncounter=id=>post('/encounters/'+id+'/restore');
export const deleteEncounter=id=>del('/encounters/'+id);
export const encounterCheck=id=>get('/encounters/'+id+'/check');
export const pauseEncounter=(id,paused)=>post('/encounters/'+id+'/pause',{paused});
export const encounterRoll=(id,formula,visibility)=>post('/encounters/'+id+'/rolls',{formula,visibility});
export const encounterRolls=id=>get('/encounters/'+id+'/rolls');
export const listMonsterTemplates=()=>get('/monsters');
export const createMonsterTemplate=monster=>post('/monsters',monster);
export const updateMonsterTemplate=(id,monster)=>put('/monsters/'+id,monster);
export const deleteMonsterTemplate=id=>del('/monsters/'+id);
export const addMonsterToEncounter=(id,monsterId,kind='npc')=>post('/encounters/'+id+'/monsters/'+monsterId,{kind});
export const rollAllInitiative=id=>post('/encounters/'+id+'/initiative');
export const setEncounterMap=(id,columns,rows,style)=>post('/encounters/'+id+'/map',{columns,rows,style});
export const moveEncounterToken=(id,x,y)=>post('/combatants/'+id+'/move',{x,y});
export const saveEncounterWaymarks=(id,waymarks)=>post('/encounters/'+id+'/waymarks',{waymarks});
export const setEncounterMapImage=(id,imageUrl)=>post('/encounters/'+id+'/image',{image_url:imageUrl});
export const listGMRequests=id=>get('/encounters/'+id+'/roll-requests');
export const requestGMRoll=(id,characterId,kind,label,formula,dc)=>post('/encounters/'+id+'/roll-requests',{
 character_id:characterId,kind,label,formula,dc
});
export const resolveGMRoll=id=>post('/roll-requests/'+id+'/resolve');
export const cancelGMRoll=id=>post('/roll-requests/'+id+'/cancel');
export const adjustCombatantHP=(id,delta)=>post('/combatants/'+id+'/hp',{delta});
export const rollEncounterAction=(id,formula,visibility,kind,target,dc,ability={})=>post('/encounters/'+id+'/rolls',{
 formula,visibility,kind,target_id:target,target_dc:dc,...ability
});
export const applyRolledHP=(id,target)=>post('/rolls/'+id+'/apply-hp',{combatant_id:target});
export const signupForEvent=(id,characterId)=>post('/events/'+id+'/signups',{character_id:characterId});
export const listEventSignups=id=>get('/events/'+id+'/signups');
export const decideEventSignup=(id,approved)=>post('/signups/'+id+'/decide',{approved});
export const withdrawEventSignup=id=>post('/signups/'+id+'/withdraw');
export const addApprovedEventPlayer=id=>post('/signups/'+id+'/add-player');
export const setAdultRPAccess=()=>{throw new Error('This older approval action is unavailable. Use your RP profile to manage the 18+ declaration.');};

export const listEventXpAwards=id=>get('/events/'+id+'/xp');
export const awardEventXp=(eventId,characterId,amount)=>post('/events/'+eventId+'/xp/'+characterId,{amount});
export const previewEventXp=(eventId,characterId,amount)=>post('/events/'+eventId+'/xp-preview/'+characterId,{amount});

export const saveTacticalState=(id,state)=>post('/encounters/'+id+'/tactical',state);


export const listBattleMaps=id=>get('/encounters/'+id+'/maps');
export const battleMapAction=(id,body)=>post('/encounters/'+id+'/maps',body);

export const getDiceMacros=()=>get('/encounters/macros');
export const saveDiceMacros=macros=>post('/encounters/macros',{macros});
export const getCharacterJournal=(id,characterId)=>get('/encounters/'+id+'/journal?characterId='+encodeURIComponent(characterId));
export const saveCharacterJournal=(id,characterId,notes)=>post('/encounters/'+id+'/journal',{characterId,notes});
export const listHandouts=id=>get('/encounters/'+id+'/handouts');
export const handoutAction=(id,body)=>post('/encounters/'+id+'/handouts',body);
export const reorderInitiative=(id,order)=>post('/encounters/'+id+'/reorder',{order});

export const rollSingleInitiative=(id,combatantId)=>post('/encounters/'+id+'/initiative-roll',{combatantId});

export const changeCombatStatus=(id,data)=>post('/encounters/'+id+'/status-effect',data);

export const listCombatConsumables=id=>get('/encounters/'+id+'/consumables');
export const useCombatConsumable=(id,combatantId,materialId)=>post('/encounters/'+id+'/consumables',{combatant_id:combatantId,material_id:materialId});
