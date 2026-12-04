const qualities=['fine','superior','exceptional','masterwork'];
export function qualityBonus(q){return {superior:1,exceptional:2,masterwork:3}[q]||0}
export async function tagQuality(conn,material,quantity,quality,character=null){
 if(!qualities.includes(quality)||quantity<=0)return;
 if(character)await conn.execute('INSERT INTO character_reserved_quality_stock(character_id,material_id,quality,quantity) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)',[character,material,quality,quantity]);
 else await conn.execute('INSERT INTO fc_material_quality_stock(material_id,quality,quantity) VALUES(?,?,?) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)',[material,quality,quantity]);
}
export function qualityBreakdown(total,rows){
 const result={normal:Math.max(0,Number(total)-rows.reduce((sum,r)=>sum+Number(r.quantity),0))};
 for(const q of qualities)result[q]=Number(rows.find(r=>r.quality===q)?.quantity||0);
 return result;
}
export function withdrawalQualities(total,rows,amount){
 const breakdown=qualityBreakdown(total,rows),result={};let left=amount;
 for(const q of ['normal',...qualities]){const used=Math.min(left,breakdown[q]);if(used>0)result[q]=used;left-=used}
 return result;
}
export async function productionState(pool,accountId){
 const [[shared],[reserved],[jobs],[stages]]=await Promise.all([
  pool.query('SELECT material_id,quality,quantity FROM fc_material_quality_stock WHERE quantity>0'),
  pool.execute('SELECT q.character_id,q.material_id,q.quality,q.quantity FROM character_reserved_quality_stock q JOIN characters c ON c.id=q.character_id WHERE c.player_account_id=? AND q.quantity>0',[accountId]),
  pool.execute('SELECT j.* FROM fc_assembly_jobs j JOIN characters c ON c.id=j.character_id WHERE c.player_account_id=? ORDER BY j.id DESC LIMIT 100',[accountId]),
  pool.execute('SELECT s.* FROM fc_assembly_stages s JOIN fc_assembly_jobs j ON j.id=s.job_id JOIN characters c ON c.id=j.character_id WHERE c.player_account_id=? ORDER BY s.job_id,s.stage_index',[accountId])
 ]);
 return {shared,reserved,jobs:jobs.map(j=>({...j,stages:stages.filter(s=>String(s.job_id)===String(j.id)).map(s=>({...s,result_json:typeof s.result_json==='string'?JSON.parse(s.result_json):s.result_json}))}))};
}
