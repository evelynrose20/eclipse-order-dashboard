const measurements={Pulse:'bpm','Blood pressure':'mmHg',Temperature:'°C',Respiration:'breaths/min',Oxygenation:'%', 'Aetheric stability':'%', 'Blood reserves':'%', 'Augmentation integrity':'%'};
const observations=new Set(['General appearance','Head and neck','Eyes and ears','Oral health','Cardiovascular','Respiratory','Abdomen','Skin','Musculoskeletal','Neurological','Examination findings']);
const histories=new Set(['Medical history','Surgical history','Allergies','Current medications','Family history','Current sexual health concerns','Previous infections and screening','Previous examinations or treatments','Reproductive health concerns','Patient-reported fertility history','Previous pregnancies and outcomes','Previous reproductive complications','Cycle or hormonal history','Relevant procedures and treatment history','Changes in sexual health','New concerns or symptoms','Screening or treatment follow-up','Changes in reproductive health']);
const shortFields=new Set(['Species and age','Height and weight','Physique (optional)','Diet and sleep','Contraception and prevention']);
export function clinicalField(name){
 if(Object.hasOwn(measurements,name))return {kind:'measurement',unit:measurements[name],placeholder:name==='Blood pressure'?'120/80':'Enter reading'};
 if(name==='Pain assessment')return {kind:'choice',options:['None','Mild','Moderate','Severe','Not assessed','Not applicable','Not disclosed']};
 if(observations.has(name))return {kind:'choice',options:['Normal','Abnormal','Not examined','Not applicable','Not disclosed']};
 if(histories.has(name))return {kind:'choice',options:['None reported','History reported','Unknown','Not disclosed','Not applicable']};
 if(shortFields.has(name))return {kind:'short'};
 return {kind:'notes'};
}
export function decodeClinicalChoice(value='',options=[]){
 const [first,...rest]=value.split('\n');
 return options.includes(first)?{choice:first,detail:rest.join('\n')}:{choice:'',detail:value};
}
export function encodeClinicalChoice(choice,detail){return [choice,detail].filter(Boolean).join('\n')}
