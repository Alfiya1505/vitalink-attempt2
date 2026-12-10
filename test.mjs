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
