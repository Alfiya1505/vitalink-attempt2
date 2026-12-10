// ALL DATA IS SIMULATED. No real facility, patient or supplier data.
export const TODAY='2026-12-10';
export const FAC=[{id:'CG',name:'City General',area:'Mumbai Central'},{id:'SM',name:'Sunrise Medical Centre',area:'Bandra'},{id:'LL',name:'Lifeline Community',area:'Andheri'},{id:'MC',name:'Metro Care',area:'Thane'}];
export const MEDS=[
{id:'INS',name:'Insulin Glargine',cat:'Endocrine',unit:'vials',lead:5,sup:'Novo Distributors'},
{id:'AMX',name:'Amoxicillin 500mg',cat:'Antibiotic',unit:'capsules',lead:4,sup:'Cipla Wholesale'},
{id:'PCM',name:'Paracetamol 500mg',cat:'Analgesic',unit:'tablets',lead:3,sup:'Sun Pharma Supply'},
{id:'MET',name:'Metformin 500mg',cat:'Endocrine',unit:'tablets',lead:4,sup:'Sun Pharma Supply'},
{id:'SAL',name:'Salbutamol Inhaler',cat:'Respiratory',unit:'inhalers',lead:6,sup:'GSK Distribution'},
{id:'ORS',name:'ORS Sachets',cat:'Rehydration',unit:'sachets',lead:2,sup:'Local Medico Hub'},
{id:'ATE',name:'Atenolol 50mg',cat:'Cardiac',unit:'tablets',lead:4,sup:'Cipla Wholesale'},
{id:'OXY',name:'Oxytocin 10IU',cat:'Maternal',unit:'ampoules',lead:7,sup:'Mankind Cold Chain'}];
// daily consumption per facility [CG,SM,LL,MC]
export const BASE={INS:[40,18,15,12],AMX:[120,80,90,60],PCM:[300,200,220,180],MET:[150,90,100,70],SAL:[20,14,16,10],ORS:[80,60,70,90],ATE:[60,40,45,35],OXY:[12,8,6,5]};
// days of stock cover at start
export const COVER={INS:[3.5,33,20,18],AMX:[14,16,55,15],PCM:[20,22,25,18],MET:[16,12,22,19],SAL:[9,12,14,13],ORS:[25,30,28,12],ATE:[11,25,24,26],OXY:[30,20,9,22]};
// explicit batches [qty, daysToExpiry]; AMX at Lifeline: overstock with a short-dated batch
export const OVR={AMXLL:[[2500,12],[2450,200]]};
export const initInv=()=>{const inv={};FAC.forEach((F,fi)=>{inv[F.id]={};MEDS.forEach(M=>{
 const q=Math.round(BASE[M.id][fi]*COVER[M.id][fi]),a=Math.round(q*.6);
 const bs=OVR[M.id+F.id]||[[a,90],[q-a,240]];
 inv[F.id][M.id]=bs.map((b,i)=>({id:`${M.id}-${F.id}-B${i+1}`,qty:b[0],exp:b[1]}))})});return inv};
