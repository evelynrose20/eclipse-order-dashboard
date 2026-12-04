import {randomUUID} from 'node:crypto';
import {tacticalView} from './tactical-state.js';
const unpack=v=>typeof v==='string'?JSON.parse(v):v;
const ok=body=>({status:200,body});
const fail=(status,error)=>({status,body:{error}});
const nameOf=v=>typeof v==='string'?v.trim().slice(0,100):'';
export function reusableTactical(state){const {tokens,...rest}=state;return {...rest,playerMove:false,overlays:rest.overlays.filter(r=>!r.hidden)};}
const layoutOf=(e,positions)=>({columns:e.map_columns,rows:e.map_rows,style:e.map_style,image:e.map_image_url,marks:unpack(e.waymarks)||{},tactical:tacticalView(e.tactical_state,true),positions});
export async function mapLibrary(pool,e,user,method,b){
 if(method==='GET'){
  const [maps]=await pool.execute('SELECT id,name FROM hydra_battle_maps WHERE encounter_id=? ORDER BY created_at,id',[e.id]);
  const [templates]=await pool.execute('SELECT id,name FROM hydra_map_templates WHERE created_by=? ORDER BY name LIMIT 200',[user.id]);
  return ok({maps,templates});
 }
 if(method!=='POST')return fail(405,'method_not_allowed');
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [[current]]=await conn.execute('SELECT * FROM order_encounters WHERE id=? FOR UPDATE',[e.id]);
  if(!current||current.archived_at){await conn.rollback();return fail(409,'encounter_archived')}
  const [positions]=await conn.execute('SELECT id,pos_x,pos_y,tile_x,tile_y FROM order_combatants WHERE encounter_id=?',[e.id]);
  const name=nameOf(b?.name);
  if(['save','template'].includes(b?.action)){
   if(!name){await conn.rollback();return fail(400,'invalid_map_name')}
   const id=randomUUID(),layout=layoutOf(current,b.action==='save'?positions:[]);
   if(b.action==='template')layout.tactical=reusableTactical(layout.tactical);
   if(b.action==='save')await conn.execute('INSERT INTO hydra_battle_maps(id,encounter_id,name,layout_json) VALUES(?,?,?,?)',[id,e.id,name,JSON.stringify(layout)]);
   else await conn.execute('INSERT INTO hydra_map_templates(id,name,layout_json,created_by) VALUES(?,?,?,?)',[id,name,JSON.stringify(layout),user.id]);
   await conn.commit();return ok({id});
  }
  if(!['load','load_template','new'].includes(b?.action)){await conn.rollback();return fail(400,'invalid_map_action')}
  let target;
  if(b.action==='new')target={columns:16,rows:10,style:'dungeon',image:null,marks:{},tactical:tacticalView(null,true),positions:[]};
  else {
   const [rows]=b.action==='load'?await conn.execute('SELECT layout_json FROM hydra_battle_maps WHERE id=? AND encounter_id=?',[b.id,e.id]):await conn.execute('SELECT layout_json FROM hydra_map_templates WHERE id=? AND created_by=?',[b.id,user.id]);
   if(!rows.length){await conn.rollback();return fail(404,'map_not_found')}
   target=unpack(rows[0].layout_json);if(b.action==='load_template')target.tactical=reusableTactical(target.tactical);
  }
  // Every switch snapshots the current layout before changing it.
  await conn.execute('INSERT INTO hydra_battle_maps(id,encounter_id,name,layout_json) VALUES(?,?,?,?)',[randomUUID(),e.id,name||'Previous battlefield',JSON.stringify(layoutOf(current,positions))]);
  await conn.execute('UPDATE order_encounters SET map_columns=?,map_rows=?,map_style=?,map_image_url=?,waymarks=?,tactical_state=? WHERE id=?',[target.columns,target.rows,target.style,target.image,JSON.stringify(target.marks),JSON.stringify(target.tactical),e.id]);
  await conn.execute('UPDATE order_combatants SET pos_x=NULL,pos_y=NULL,tile_x=NULL,tile_y=NULL WHERE encounter_id=?',[e.id]);
  for(const p of target.positions||[])await conn.execute('UPDATE order_combatants SET pos_x=?,pos_y=?,tile_x=?,tile_y=? WHERE id=? AND encounter_id=?',[p.pos_x,p.pos_y,p.tile_x,p.tile_y,p.id,e.id]);
  await conn.commit();return ok({status:'loaded'});
 }catch(e){await conn.rollback();throw e}finally{conn.release()}
}
