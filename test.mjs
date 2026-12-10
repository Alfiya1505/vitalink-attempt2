// Engine acceptance check (no browser/deps needed): node test.mjs
import {fresh,reducer} from './src/store.js';import {analyze,redistribute,expiry,procurement,answer,FN} from './src/engine.js';
let s=fresh();const R=(x)=>Math.round(x*10)/10,row=(s,f,m)=>analyze(s).find(r=>r.f===f&&r.m===m),tot=(s,m)=>Object.values(s.inv).reduce((a,f)=>a+f[m].reduce((b,x)=>b+x.qty,0),0);
const ins=row(s,'CG','INS');console.log('1 Insulin @CG',ins.risk,R(ins.days),'days; stockout',ins.out);
const rec=redistribute(s,analyze(s)).find(r=>r.to==='CG'&&r.m==='INS');console.log('2 Rec',rec.from,'->',rec.to,rec.qty,'transit',rec.mins,'min; src after',rec.srcAfter,'safety',rec.srcSafety);
const before=tot(s,'INS');s=reducer(s,{type:'approve',rec});s=reducer(s,{type:'complete',id:'T1'});console.log('3',s.msg.text);
const a=row(s,'CG','INS');console.log('4 CG insulin now',a.risk,R(a.days),'| conserved',tot(s,'INS')===before,'| min batch qty',Math.min(...Object.values(s.inv).flatMap(f=>f.INS.map(b=>b.qty))));
s=reducer(s,{type:'complete',id:'T1'});console.log('5 double-complete blocked:',!s.msg.ok);
console.log('6 Expiry',expiry(s,analyze(s))[0].id,expiry(s,analyze(s))[0].action);
console.log('7 Procurement items',procurement(s,analyze(s)).length);
const c0=analyze(s).filter(r=>r.risk==='critical').length;s=reducer(s,{type:'sim',patch:{demand:2,med:'AMX',fac:'ALL'}});console.log('8 Demand x2 AMX critical',c0,'->',analyze(s).filter(r=>r.risk==='critical').length);
s=reducer(s,{type:'sim',patch:{delay:4,med:'ALL',demand:1}});console.log('9 Delay +4d critical ->',analyze(s).filter(r=>r.risk==='critical').length);
console.log('10 Desk:',answer('risk',s).L.slice(0,2));

const rec0=redistribute(fresh(),analyze(fresh())).find(r=>r.to==='CG'&&r.m==='INS');
let guarded=reducer(fresh(),{type:'approve',rec:{...rec0,qty:rec0.qty+1}});
if(guarded.msg.ok)throw new Error('Forged transfer quantity accepted');
const pick=rec0.picks[0],split=Math.max(1,Math.floor(pick.qty/2));
guarded=reducer(fresh(),{type:'approve',rec:{...rec0,picks:[{...pick,qty:split},{...pick,qty:pick.qty-split}]}});
if(guarded.msg.ok)throw new Error('Duplicate batch picks accepted');
guarded=reducer(fresh(),{type:'sim',patch:{demand:99}});
if(guarded.msg.ok||guarded.sim.demand!==1)throw new Error('Invalid scenario accepted');
guarded=reducer(fresh(),{type:'loss',pct:101});
if(guarded.msg.ok)throw new Error('Invalid stock reduction accepted');
console.log('11 Invalid transfer quantities, duplicate batch picks, scenarios and stock-loss inputs rejected');

const pending=procurement(fresh(),analyze(fresh()))[0];
guarded=reducer(fresh(),{type:'order',p:pending});
const repeated=reducer(guarded,{type:'order',p:pending});
if(!guarded.msg.ok||repeated.msg.ok||guarded.orders.length!==1)throw new Error('Duplicate procurement order was accepted');
console.log('12 Duplicate confirmed procurement prevented');

let history=fresh();
for(let i=0;i<501;i++)history=reducer(history,{type:'reject',rec:rec0});
if(history.transfers.length!==500||history.transfers[0].id!=='T2')throw new Error('Transfer history was not safely bounded');
console.log('13 Old rejected history is pruned while recent history is retained');

const storage=new Map();
globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
const {load,save}=await import('./src/store.js');
storage.set('vitalink-v1','{bad json');
if(Object.keys(load().inv).length!==4||storage.has('vitalink-v1'))throw new Error('Corrupt persistence was not recovered');
save(fresh());
if(Object.keys(load().inv).length!==4||!storage.has('vitalink-v1'))throw new Error('Valid persisted state did not round trip');
storage.set('vitalink-v1',JSON.stringify({...fresh(),inv:{CG:{INS:[{id:'x',qty:-1,exp:20}]}}}));
if(load().inv.CG.INS.some(b=>b.id==='x'))throw new Error('Invalid persisted inventory was restored');
console.log('14 Corrupt and invalid persisted data recover to fresh simulated state');
