import {initInv} from './data.js';
import {NEUTRAL,validateTransfer,applyTransfer} from './engine.js';
const KEY='vitalink-v1';
export const fresh=()=>({inv:initInv(),transfers:[],orders:[],sim:{...NEUTRAL},msg:null,n:1});
export const load=()=>{try{return {...fresh(),...JSON.parse(localStorage.getItem(KEY)),msg:null}}catch{return fresh()}};
export const save=s=>{try{localStorage.setItem(KEY,JSON.stringify({...s,msg:null}))}catch{}};
export function reducer(s,a){
 const ok=(text,p={})=>({...s,...p,msg:{ok:true,text}}),no=text=>({...s,msg:{ok:false,text}});
 switch(a.type){
  case 'approve':{const r=a.rec,t={id:'T'+s.n,from:r.from,to:r.to,m:r.m,qty:r.qty,picks:r.picks,status:'approved'};
   return ok(`Transfer ${t.id} approved. Complete it to move stock.`,{transfers:[...s.transfers,t],n:s.n+1})}
  case 'reject':{const r=a.rec;return ok('Recommendation rejected.',{transfers:[...s.transfers,{id:'T'+s.n,from:r.from,to:r.to,m:r.m,qty:r.qty,picks:[],status:'rejected'}],n:s.n+1})}
  case 'complete':{const t=s.transfers.find(x=>x.id===a.id),e=validateTransfer(s,t);if(e)return no(e);
   return ok(`Transfer ${t.id} completed. Inventories updated; risks, metrics and recommendations recalculated.`,{inv:applyTransfer(s.inv,t),transfers:s.transfers.map(x=>x.id===t.id?{...x,status:'completed'}:x)})}
  case 'order':{const p=a.p;if(!(p.qty>0))return no('Invalid quantity.');
   return ok(`Order PO${s.n} confirmed: ${p.qty} units from ${p.sup}.`,{orders:[...s.orders,{id:'PO'+s.n,f:p.f,m:p.m,qty:p.qty,sup:p.sup,lead:p.lead,status:'confirmed'}],n:s.n+1})}
  case 'receive':{const o=s.orders.find(x=>x.id===a.id);if(!o||o.status!=='confirmed')return no('Order not receivable.');
   const inv=JSON.parse(JSON.stringify(s.inv));inv[o.f][o.m].push({id:`${o.m}-${o.f}-${o.id}`,qty:o.qty,exp:365});
   return ok(`${o.id} received into stock.`,{inv,orders:s.orders.map(x=>x.id===o.id?{...x,status:'received'}:x)})}
  case 'sim':return {...s,sim:{...s.sim,...a.patch},msg:null};
  case 'loss':{const inv=JSON.parse(JSON.stringify(s.inv));
   Object.keys(inv).forEach(f=>Object.keys(inv[f]).forEach(m=>{if((s.sim.fac==='ALL'||s.sim.fac===f)&&(s.sim.med==='ALL'||s.sim.med===m))inv[f][m].forEach(b=>{b.qty=Math.floor(b.qty*(1-a.pct/100))})}));
   return ok(`Inventory reduced by ${a.pct}% in the selected scope.`,{inv})}
  case 'reset':return {...fresh(),msg:{ok:true,text:'Simulation reset to the original simulated dataset.'}};
  default:return s}}
