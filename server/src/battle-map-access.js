import {tacticalView} from './tactical-state.js';
export function fogContains(state,x,y){
 if(x==null||y==null)return false;
 return state.overlays.some(r=>r.kind==='fog'&&!r.hidden&&Number(x)>=Math.min(r.x,r.ex)&&Number(x)<=Math.max(r.x,r.ex)&&Number(y)>=Math.min(r.y,r.ey)&&Number(y)<=Math.max(r.y,r.ey));
}
export function visibleCombatant(c,e,director,owned=false,eligible=false){
 const state=tacticalView(e.tactical_state,true),meta=state.tokens?.[c.id]||{};
 const x=c.pos_x??(c.tile_x==null?null:(Number(c.tile_x)+.5)/e.map_columns),y=c.pos_y??(c.tile_y==null?null:(Number(c.tile_y)+.5)/e.map_rows);
 if(!director&&(meta.hidden||fogContains(state,x,y))&&!owned)return null;
 if(director)return {...c,token_meta:meta};
 return {id:c.id,name:c.name,kind:c.kind,...(owned?{character_id:c.character_id}:{}),pos_x:c.pos_x,pos_y:c.pos_y,tile_x:c.tile_x,tile_y:c.tile_y,initiative:c.initiative,can_move:owned&&eligible&&state.playerMove===true&&e.status==='active',token_meta:{portrait:meta.portrait,size:meta.size,facing:meta.facing},...(owned?{hp:c.hp,max_hp:c.max_hp,conditions:c.conditions}: {})};
}
export function validRaster(data){
 if(typeof data!=='string'||data.length>2800000)return false;
 const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
 if(!m)return false;
 const b=Buffer.from(m[2],'base64');if(b.length<16||b.length>2000000)return false;
 return m[1]==='png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):m[1]==='jpeg'?b[0]===255&&b[1]===216&&b[2]===255:b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';
}
