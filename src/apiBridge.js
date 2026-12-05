import * as original from './supabase.js';
import * as local from './localApi.js';
const useLocal=Boolean(import.meta.env.VITE_ECLIPSE_API_URL);
export const listStatusRequests=(...args)=>(useLocal?local:original).listStatusRequests(...args);
export const requestCharacterStatus=(...args)=>(useLocal?local:original).requestCharacterStatus(...args);
export const decideCharacterStatus=(...args)=>(useLocal?local:original).decideCharacterStatus(...args);
export const cancelCharacterStatus=(...args)=>(useLocal?local:original).cancelCharacterStatus(...args);
export const applyCharacterStatus=(...args)=>(useLocal?local:original).applyCharacterStatus(...args);
export const getMyPreferences=(...args)=>(useLocal?local:original).getMyPreferences(...args);
export const saveMyPreferences=(...args)=>(useLocal?local:original).saveMyPreferences(...args);
export const getMyKinkProfile=(...args)=>(useLocal?local:original).getMyKinkProfile(...args);
export const saveMyKinkProfile=(...args)=>(useLocal?local:original).saveMyKinkProfile(...args);
export const listSharedRPProfiles=(...args)=>(useLocal?local:original).listSharedRPProfiles(...args);
export const readFCSettings=(...args)=>(useLocal?local:original).readFCSettings(...args);
export const writeFCSetting=(...args)=>(useLocal?local:original).writeFCSetting(...args);
export const listEncounters=(...args)=>(useLocal?local:original).listEncounters(...args);
export const createEncounter=(...args)=>(useLocal?local:original).createEncounter(...args);
export const editPlannedEvent=(...args)=>(useLocal?local:original).editPlannedEvent(...args);
export const addCombatant=(...args)=>(useLocal?local:original).addCombatant(...args);
export const editCombatant=(...args)=>(useLocal?local:original).editCombatant(...args);
export const deleteCombatant=(...args)=>(useLocal?local:original).deleteCombatant(...args);
export const encounterTurn=(...args)=>(useLocal?local:original).encounterTurn(...args);
export const archiveEncounter=(id)=>useLocal?local.archiveEncounter(id):Promise.reject(new Error('Scene archives are only available in the Order member portal.'));
export const restoreEncounter=(id)=>useLocal?local.restoreEncounter(id):Promise.reject(new Error('Scene restoration is only available in the Order member portal.'));
export const deleteEncounter=(id)=>useLocal?local.deleteEncounter(id):Promise.reject(new Error('Scene deletion is only available in the Order member portal.'));
export const encounterCheck=(...args)=>(useLocal?local:original).encounterCheck(...args);
export const pauseEncounter=(...args)=>(useLocal?local:original).pauseEncounter(...args);
export const encounterRoll=(...args)=>(useLocal?local:original).encounterRoll(...args);
export const encounterRolls=(...args)=>(useLocal?local:original).encounterRolls(...args);
export const listMonsterTemplates=(...args)=>(useLocal?local:original).listMonsterTemplates(...args);
export const createMonsterTemplate=(...args)=>(useLocal?local:original).createMonsterTemplate(...args);
export const updateMonsterTemplate=(...args)=>useLocal?local.updateMonsterTemplate(...args):Promise.reject(new Error('Editing stat blocks requires the Order member portal.'));
export const deleteMonsterTemplate=(...args)=>useLocal?local.deleteMonsterTemplate(...args):Promise.reject(new Error('Deleting stat blocks requires the Order member portal.'));
export const addMonsterToEncounter=(...args)=>(useLocal?local:original).addMonsterToEncounter(...args);
export const rollAllInitiative=(...args)=>(useLocal?local:original).rollAllInitiative(...args);
export const setEncounterMap=(...args)=>(useLocal?local:original).setEncounterMap(...args);
export const moveEncounterToken=(...args)=>(useLocal?local:original).moveEncounterToken(...args);
export const saveEncounterWaymarks=(...args)=>useLocal?local.saveEncounterWaymarks(...args):Promise.reject(new Error('Waymarks require the Order member portal.'));
export const setEncounterMapImage=(...args)=>(useLocal?local:original).setEncounterMapImage(...args);
export const listGMRequests=(...args)=>(useLocal?local:original).listGMRequests(...args);
export const requestGMRoll=(...args)=>(useLocal?local:original).requestGMRoll(...args);
export const resolveGMRoll=(...args)=>(useLocal?local:original).resolveGMRoll(...args);
export const cancelGMRoll=(...args)=>(useLocal?local:original).cancelGMRoll(...args);
export const adjustCombatantHP=(...args)=>(useLocal?local:original).adjustCombatantHP(...args);
export const rollEncounterAction=(...args)=>(useLocal?local:original).rollEncounterAction(...args);
export const applyRolledHP=(...args)=>(useLocal?local:original).applyRolledHP(...args);
export const signupForEvent=(...args)=>(useLocal?local:original).signupForEvent(...args);
export const listEventSignups=(...args)=>(useLocal?local:original).listEventSignups(...args);
export const decideEventSignup=(...args)=>(useLocal?local:original).decideEventSignup(...args);
export const withdrawEventSignup=(...args)=>(useLocal?local:original).withdrawEventSignup(...args);
export const addApprovedEventPlayer=(...args)=>(useLocal?local:original).addApprovedEventPlayer(...args);
export const setAdultRPAccess=(...args)=>(useLocal?local:original).setAdultRPAccess(...args);

export const listEventXpAwards=(...args)=>useLocal?local.listEventXpAwards(...args):Promise.reject(new Error('Event experience rewards require the Order member portal.'));
export const awardEventXp=(...args)=>useLocal?local.awardEventXp(...args):Promise.reject(new Error('Event experience rewards require the Order member portal.'));
export const previewEventXp=(...args)=>useLocal?local.previewEventXp(...args):Promise.reject(new Error('Event experience rewards require the Order member portal.'));

export const saveTacticalState=(id,state)=>useLocal?local.saveTacticalState(id,state):Promise.reject(new Error('Tactical overlays require the Hydra member portal.'));


export const listBattleMaps=id=>local.listBattleMaps(id);
export const battleMapAction=(id,body)=>local.battleMapAction(id,body);

export const getDiceMacros=(...args)=>local.getDiceMacros(...args);
export const saveDiceMacros=(...args)=>local.saveDiceMacros(...args);
export const getCharacterJournal=(...args)=>local.getCharacterJournal(...args);
export const saveCharacterJournal=(...args)=>local.saveCharacterJournal(...args);
export const listHandouts=(...args)=>local.listHandouts(...args);
export const handoutAction=(...args)=>local.handoutAction(...args);
export const reorderInitiative=(...args)=>local.reorderInitiative(...args);

export const rollSingleInitiative=(...args)=>local.rollSingleInitiative(...args);

export const changeCombatStatus=(id,data)=>useLocal?local.changeCombatStatus(id,data):Promise.reject(new Error('Status controls require the Hydra member portal.'));

export const listCombatConsumables=(...args)=>useLocal?local.listCombatConsumables(...args):Promise.resolve([]);
export const useCombatConsumable=(...args)=>useLocal?local.useCombatConsumable(...args):Promise.reject(new Error('Combat consumables require the household portal.'));
