// RP-only persistent condition records. Callers must authorize character access.
export async function listCharacterConditions(db,characterId){
 const [rows]=await db.execute('SELECT * FROM hydra_character_conditions WHERE character_id=? ORDER BY created_at DESC',[characterId]);
 return rows;
}
export async function resolveCharacterCondition(db,characterId,conditionId){
 const [result]=await db.execute('UPDATE hydra_character_conditions SET resolved_at=CURRENT_TIMESTAMP WHERE id=? AND character_id=? AND resolved_at IS NULL',[conditionId,characterId]);
 return result.affectedRows===1;
}
