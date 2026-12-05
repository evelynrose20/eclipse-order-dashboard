const ok=body=>({status:200,body}),fail=(status,error)=>({status,body:{error}});
export function equipmentReady(item){return !!item&&Number(item.enabled)===1&&Number(item.room_level)>=Number(item.minimum_room_level)&&Number(item.installed)>0}
export function equipmentChange({action,quantity,installed,stock,roomLevel,minimumLevel,enabled}){
 if(!['install','remove'].includes(action)||!Number.isSafeInteger(quantity)||quantity<1||quantity>100)return null;
 if(action==='install'&&(!enabled||roomLevel<minimumLevel||stock<quantity||installed+quantity>100))return null;
 if(action==='remove'&&(installed<quantity||stock+quantity>100000000))return null;
 const delta=action==='install'?quantity:-quantity;
 return {installed:installed+delta,stock:stock-delta,delta};
}
export async function medicalEquipmentList(db){
 const [items]=await db.query('SELECT e.*,m.name,r.name AS room_name,r.level AS room_level,COALESCE(i.quantity,0) AS installed,COALESCE(s.quantity,0) AS stock FROM hydra_medical_equipment e JOIN fc_materials m ON m.id=e.material_id JOIN hydra_medical_rooms r ON r.id=e.room_id LEFT JOIN hydra_medical_installations i ON i.material_id=e.material_id LEFT JOIN fc_material_stock s ON s.material_id=e.material_id ORDER BY r.name,m.name');
 const [inputs]=await db.query('SELECT i.recipe_id,i.material_id,m.name,i.quantity FROM fc_recipe_inputs i JOIN fc_materials m ON m.id=i.material_id JOIN hydra_medical_equipment e ON e.material_id=i.recipe_id ORDER BY m.name');
 return items.map(i=>({...i,ready:equipmentReady(i),inputs:inputs.filter(x=>x.recipe_id===i.material_id)}));
}
export async function changeMedicalEquipment(db,actor,b){
 if(!['domina','high_command'].includes(actor.account_role))return fail(403,'command_required');
 if(typeof b.material_id!=='string'||b.material_id.length>48)return fail(400,'invalid_equipment');
 const [[item]]=await db.execute('SELECT e.*,r.level AS room_level FROM hydra_medical_equipment e JOIN hydra_medical_rooms r ON r.id=e.room_id WHERE e.material_id=? FOR UPDATE',[b.material_id]);
 if(!item)return fail(404,'equipment_not_found');
 if(b.action==='configure'){
  if(!Number.isSafeInteger(b.minimum_room_level)||b.minimum_room_level<1||b.minimum_room_level>10||typeof b.enabled!=='boolean'||typeof b.capability!=='string'||!b.capability.trim()||b.capability.length>180)return fail(400,'invalid_equipment_blueprint');
  await db.execute('UPDATE hydra_medical_equipment SET minimum_room_level=?,capability=?,enabled=? WHERE material_id=?',[b.minimum_room_level,b.capability.trim(),b.enabled?1:0,item.material_id]);return ok({saved:true});
 }
 await db.execute('INSERT IGNORE INTO hydra_medical_installations(material_id,quantity) VALUES(?,0)',[item.material_id]);
 await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[item.material_id]);
 const [[i]]=await db.execute('SELECT quantity FROM hydra_medical_installations WHERE material_id=? FOR UPDATE',[item.material_id]);
 const [[s]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[item.material_id]);
 const next=equipmentChange({action:b.action,quantity:b.quantity,installed:Number(i.quantity),stock:Number(s.quantity),roomLevel:Number(item.room_level),minimumLevel:Number(item.minimum_room_level),enabled:Number(item.enabled)===1});
 if(!next)return fail(409,'equipment_stock_or_room_requirement');
 await db.execute('UPDATE hydra_medical_installations SET quantity=? WHERE material_id=?',[next.installed,item.material_id]);
 await db.execute('UPDATE fc_material_stock SET quantity=? WHERE material_id=?',[next.stock,item.material_id]);
 await db.execute("INSERT INTO fc_material_ledger(material_id,delta,balance_after,activity,account_id,note) VALUES(?,?,?,'project',?,?)",[item.material_id,-next.delta,next.stock,actor.id,'Infirmary equipment '+b.action]);
 await db.execute('INSERT INTO hydra_medical_equipment_history(material_id,actor_id,action,quantity) VALUES(?,?,?,?)',[item.material_id,actor.id,b.action,b.quantity]);
 return ok({saved:true});
}
