export const departmentOf=(key,device)=>device.room||(key==='blood'?'laboratory':'examination');
export function builtClinicalDepartments(rooms,departments){
 return Object.entries(departments).filter(([id])=>rooms.some(r=>r.id===id&&Number(r.level)>0));
}
export function clinicalDepartmentSelection(rooms,departments,devices,requestedDepartment,requestedKind){
 const built=builtClinicalDepartments(rooms,departments);
 const department=built.some(([id])=>id===requestedDepartment)?requestedDepartment:built[0]?.[0]||'';
 const available=Object.entries(devices).filter(([key,d])=>department&&departmentOf(key,d)===department);
 const kind=available.some(([key])=>key===requestedKind)?requestedKind:available[0]?.[0]||'';
 return {built,department,available,kind};
}
