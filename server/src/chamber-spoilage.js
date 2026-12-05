// Project VITA: timed spoilage of both fluids at every storage stage.
export const VITA_SHELF_LIFE_HOURS=72;
export const VITA_MATERIALS={upper:'chamber-breast-milk',lower:'chamber-secondary-fluid'};
export const isVitaMaterial=id=>Object.values(VITA_MATERIALS).includes(id);
export const vitaExpiryDate=value=>value?new Date(new Date(value).getTime()+72*3600000).toISOString():null;
async function logExpired(db,location,material,id,quantity){
 if(Number(quantity)<=0)return;
 await db.execute('INSERT INTO order_vita_spoilage_log(location,material_id,reference_id,quantity) VALUES(?,?,?,?)',
  [location,material,id||null,Math.round(Number(quantity)*10)/10]);
}
// Call after stock is locked when a recipe consumes Workshop material.
export async function consumeVitaLots(db,material,amount){
 if(!isVitaMaterial(material)||amount<=0)return;
 const [lots]=await db.execute('SELECT id,quantity FROM order_chamber_workshop_lots WHERE material_id=? AND quantity>0 ORDER BY expires_at,id FOR UPDATE',[material]);
 let left=amount;
 for(const l of lots){if(left<=0)break;const n=Math.min(left,Number(l.quantity));
  await db.execute('UPDATE order_chamber_workshop_lots SET quantity=quantity-? WHERE id=?',[n,l.id]);left-=n}
}
export async function settleVitaSpoilage(pool){
 const db=await pool.getConnection();
 try{
  await db.beginTransaction();
  const [[machine]]=await db.execute('SELECT upper_volume,lower_volume,upper_expires_at,lower_expires_at FROM order_thrall_chamber WHERE id=1 FOR UPDATE');
  for(const ch of ['upper','lower']){
   const amount=Number(machine?.[ch+'_volume']||0);
   if(amount<=0||!machine[ch+'_expires_at'])continue;
   const [[status]]=await db.execute('SELECT '+ch+'_expires_at<=UTC_TIMESTAMP(3) AS due FROM order_thrall_chamber WHERE id=1');
   if(!status.due)continue;
   const sql='UPDATE order_thrall_chamber SET '+ch+'_volume=0,'+ch+'_expires_at=NULL,'+ch+'_source_character_id=NULL'+(ch==='lower'?",lower_material_type='unclassified'":'')+',revision=revision+1 WHERE id=1';
   await db.execute(sql);
   await logExpired(db,'reservoir',VITA_MATERIALS[ch],null,amount);
  }
  const [batches]=await db.execute('SELECT id,material,quantity FROM order_thrall_chamber_batches WHERE quantity>0 AND expires_at<=UTC_TIMESTAMP(3) FOR UPDATE');
  for(const b of batches){
   await db.execute('UPDATE order_thrall_chamber_batches SET quantity=0 WHERE id=?',[b.id]);
   await logExpired(db,'batch',b.material==='lacteal'?VITA_MATERIALS.upper:VITA_MATERIALS.lower,b.id,b.quantity);
  }
  for(const material of Object.values(VITA_MATERIALS)){
   await db.execute('INSERT IGNORE INTO fc_material_stock(material_id,quantity) VALUES(?,0)',[material]);
   const [[stock]]=await db.execute('SELECT quantity FROM fc_material_stock WHERE material_id=? FOR UPDATE',[material]);
   const [lots]=await db.execute('SELECT id,quantity FROM order_chamber_workshop_lots WHERE material_id=? AND quantity>0 ORDER BY expires_at,id FOR UPDATE',[material]);
   const tracked=lots.reduce((n,l)=>n+Number(l.quantity),0),available=Number(stock.quantity);
   if(tracked>available)await consumeVitaLots(db,material,tracked-available);
   if(tracked<available)await db.execute('INSERT INTO order_chamber_workshop_lots(material_id,quantity,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 72 HOUR))',[material,available-tracked]);
   const [expired]=await db.execute('SELECT id,quantity FROM order_chamber_workshop_lots WHERE material_id=? AND quantity>0 AND expires_at<=UTC_TIMESTAMP(3) FOR UPDATE',[material]);
   const count=expired.reduce((n,l)=>n+Number(l.quantity),0);
   if(count){
    await db.execute('UPDATE order_chamber_workshop_lots SET quantity=0 WHERE material_id=? AND quantity>0 AND expires_at<=UTC_TIMESTAMP(3)',[material]);
    await db.execute('UPDATE fc_material_stock SET quantity=quantity-? WHERE material_id=?',[count,material]);
    await logExpired(db,'workshop',material,null,count);
   }
  }
  await db.commit();
 }catch(e){await db.rollback().catch(()=>{});throw e}finally{db.release()}
}
