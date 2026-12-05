import {movementRemaining} from './movement-budget.js';
import {tacticalView} from './tactical-state.js';
export function visibleCombatant(c,e,director,owned=false,eligible=false){
 const state=tacticalView(e.tactical_state,true),meta=state.tokens?.[c.id]||{};
 if(director)return {...c,token_meta:meta};
 return {id:c.id,name:c.name,kind:c.kind,...(owned?{character_id:c.character_id}:{}),pos_x:c.pos_x,pos_y:c.pos_y,tile_x:c.tile_x,tile_y:c.tile_y,initiative:c.initiative,defeated:Number(c.hp)===0,health_percent:Math.max(0,Math.min(100,Math.round(100*Number(c.hp)/Math.max(1,Number(c.max_hp))))),can_move:owned&&eligible&&state.playerMove!==false&&e.status==='active'&&Number(c.hp)>0,token_meta:{portrait:meta.portrait,size:meta.size,facing:meta.facing,...(owned?{mp:meta.mp,maxMp:meta.maxMp,effects:meta.effects,abilities:meta.abilities,vision:meta.vision,actionsRemaining:Math.max(0,1-(meta.actionRound===Number(e.round_number)&&meta.actionTurn===Number(e.turn_index)?meta.actionsUsed||0:0)),moveLimit:meta.moveLimit??30,moveRemaining:movementRemaining(meta,Number(e.round_number),Number(e.turn_index))}:{})},...(owned?{hp:c.hp,max_hp:c.max_hp,conditions:c.conditions}: {})};
}
