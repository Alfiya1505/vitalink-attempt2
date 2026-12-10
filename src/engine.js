import {FAC,MEDS,BASE,TODAY} from './data.js';
export const FN=Object.fromEntries(FAC.map(f=>[f.id,f.name])),MN=Object.fromEntries(MEDS.map(m=>[m.id,m.name]));
const K=FAC.map(f=>f.id),R=n=>Math.round(n*10)/10;
export const NEUTRAL={demand:1,delay:0,med:'ALL',fac:'ALL'};
export const addDays=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+Math.floor(n));return x.toISOString().slice(0,10)};
// 30-day simulated consumption history (deterministic)
export const hist=(f,m)=>{const fi=K.indexOf(f),b=BASE[m][fi],k=fi*2+m.charCodeAt(0);
 return Array.from({length:30},(_,i)=>Math.round(b*(1+.12*Math.sin(i*.9+k))*(f==='CG'&&m==='INS'?1+i*.008:1)))};
// weighted moving average over last 14 days, newest weighted highest
const wma=h=>{let n=0,d=0;h.slice(-14).forEach((v,i)=>{n+=v*(i+1);d+=i+1});return n/d};
export function analyze(st){const rows=[],s=st.sim;
 FAC.forEach(F=>MEDS.forEach(M=>{
  const stock=st.inv[F.id][M.id].filter(b=>b.exp>0).reduce((a,b)=>a+b.qty,0);
  const inc=st.orders.filter(o=>o.f===F.id&&o.m===M.id&&o.status==='confirmed').reduce((a,o)=>a+o.qty,0);
  const h=hist(F.id,M.id),dm=(s.med==='ALL'||s.med===M.id)&&(s.fac==='ALL'||s.fac===F.id)?s.demand:1;
  const daily=Math.max(.1,wma(h)*dm),lead=M.lead+((s.med==='ALL'||s.med===M.id)?s.delay:0);
  const eff=stock+inc,days=eff/daily,safety=Math.ceil(daily*3),rop=Math.ceil(daily*lead+safety);
  let risk='ok',why=`${R(days)} days of cover (incl. ${inc} incoming) vs ${lead}-day resupply lead time.`;
  if(days<lead){risk='critical';why+=' Stock runs out before a new order could arrive.'}
  else if(days<lead+4||eff<rop){risk='warning';why+=eff<rop?` Below reorder point (${rop}).`:' Cover only marginally exceeds lead time.'}
  else why+=' Cover is adequate.';
  rows.push({f:F.id,m:M.id,stock,inc,daily,days,lead,safety,rop,risk,why,out:addDays(TODAY,days),h,unit:M.unit});
 }));return rows};
export const transit=(a,b)=>({CG:{SM:45,LL:70,MC:60},SM:{CG:45,LL:40,MC:75},LL:{CG:70,SM:40,MC:65},MC:{CG:60,SM:75,LL:65}})[a][b];
export function redistribute(st,rows){const out=[];
 rows.filter(r=>r.risk!=='ok').forEach(d=>{
  const need=Math.ceil(d.daily*(d.lead+7)-d.stock-d.inc);if(need<=0)return;
  rows.filter(r=>r.m===d.m&&r.f!==d.f&&r.risk==='ok').forEach(s=>{
   const surplus=Math.floor(s.stock-s.daily*(s.lead+10));if(surplus<=0)return;
   const mins=transit(s.f,d.f);if(mins/1440>=d.days)return; // would arrive too late
   const want=Math.min(need,surplus),useBy=mins/1440+want/d.daily;let left=want;const picks=[];
   for(const b of [...st.inv[s.f][d.m]].filter(b=>b.exp>useBy).sort((a,b)=>a.exp-b.exp)){if(left<=0)break;const q=Math.min(b.qty,left);picks.push({id:b.id,qty:q,exp:b.exp});left-=q}
   const qty=want-left;if(qty<=0)return;
   const nd=(d.stock+d.inc+qty)/d.daily;
   out.push({key:`${s.f}>${d.f}:${d.m}`,from:s.f,to:d.f,m:d.m,qty,picks,mins,need,surplus,srcAfter:s.stock-qty,srcSafety:s.safety,
    destRisk:d.risk,destDays:d.days,newDays:nd,newRisk:nd<d.lead?'critical':nd<d.lead+4?'warning':'ok',unit:d.unit});
  })});
 const hidden=st.transfers.filter(t=>t.status!=='completed').map(t=>`${t.from}>${t.to}:${t.m}`);
 return out.filter(o=>!hidden.includes(o.key)).sort((a,b)=>(b.destRisk==='critical')-(a.destRisk==='critical')||b.qty-a.qty)};
export function validateTransfer(st,t){
 if(!t||t.status!=='approved')return 'Transfer is not in an approved state.';
 if(!FAC.some(f=>f.id===t.from)||!FAC.some(f=>f.id===t.to)||t.from===t.to||!MEDS.some(m=>m.id===t.m)||!Number.isSafeInteger(t.qty)||t.qty<=0||!Array.isArray(t.picks)||!t.picks.length)return 'Transfer details are invalid.';
 if(t.picks.some(p=>!p||typeof p.id!=='string'||!Number.isSafeInteger(p.qty)||p.qty<=0)||new Set(t.picks.map(p=>p.id)).size!==t.picks.length||t.picks.reduce((n,p)=>n+p.qty,0)!==t.qty)return 'Transfer quantities do not match selected batches.';
 for(const p of t.picks){const b=st.inv[t.from][t.m].find(x=>x.id===p.id);if(!b||b.exp!==p.exp||b.exp<=0||b.qty<p.qty)return `Batch ${p.id} no longer has ${p.qty} valid units available.`}
 const r=analyze(st).find(x=>x.f===t.from&&x.m===t.m);
 if(!r||r.stock-t.qty<r.safety)return 'Blocked: transfer would breach source safety stock.';return null}
export function applyTransfer(inv,t){const n=structuredClone(inv);
 t.picks.forEach(p=>{const b=n[t.from][t.m].find(x=>x.id===p.id);b.qty-=p.qty;
  const id=p.id+'-T',e=n[t.to][t.m].find(x=>x.id===id);if(e)e.qty+=p.qty;else n[t.to][t.m].push({id,qty:p.qty,exp:p.exp})});
 n[t.from][t.m]=n[t.from][t.m].filter(b=>b.qty>0);return n}
export function expiry(st,rows){const out=[];
 rows.forEach(r=>{let before=0;[...st.inv[r.f][r.m]].sort((a,b)=>a.exp-b.exp).forEach(b=>{
  const use=Math.min(b.qty,Math.max(0,r.daily*b.exp-before)),waste=Math.round(b.qty-use);before+=b.qty;
  const risk=waste>0?(b.exp<30?'critical':'warning'):'ok';let action='Consume per FEFO; no action needed.',link=null;
  if(waste>0){
   const alt=rows.filter(x=>x.m===r.m&&x.f!==r.f).map(x=>({x,room:Math.floor(x.daily*(b.exp-transit(r.f,x.f)/1440)-x.stock-x.inc)})).filter(a=>a.room>0).sort((a,b)=>b.room-a.room)[0];
   action=alt?`Transfer up to ${Math.min(waste,alt.room)} to ${FN[alt.x.f]} (can consume it before expiry); prioritise this batch (FEFO).`
    :`No other facility can consume it before expiry. Prioritise this batch (FEFO) and hold procurement of ${MN[r.m]} here.`;link=alt?'exchange':'procure'}
  out.push({f:r.f,m:r.m,id:b.id,qty:b.qty,exp:b.exp,date:addDays(TODAY,b.exp),use:Math.round(use),waste,risk,action,link,unit:r.unit})})});
 return out.sort((a,b)=>b.waste-a.waste||a.exp-b.exp)}
export function procurement(st,rows){const out=[],rk={Urgent:0,High:1,Routine:2};
 rows.forEach(r=>{const M=MEDS.find(x=>x.id===r.m);
  const pend=st.transfers.filter(t=>t.status==='approved'&&t.to===r.f&&t.m===r.m).reduce((a,t)=>a+t.qty,0);
  const need=Math.ceil(r.daily*(r.lead+14)+r.safety-r.stock-r.inc-pend);if(need<=0)return;const qty=Math.ceil(need/10)*10;
  out.push({key:r.f+r.m,f:r.f,m:r.m,qty,unit:r.unit,urgency:r.risk==='critical'?'Urgent':r.risk==='warning'?'High':'Routine',
   cover:R((r.stock+r.inc+pend+qty)/r.daily),sup:M.sup,lead:r.lead,
   reason:`Target = ${r.lead}-day lead time + 14 days cover + safety stock at ≈${R(r.daily)}/day, less ${r.stock} on hand${r.inc?`, ${r.inc} incoming`:''}${pend?`, ${pend} in approved transfers`:''}.`})});
 return out.sort((a,b)=>rk[a.urgency]-rk[b.urgency])}
export function answer(q,st){
 const rows=analyze(st),recs=redistribute(st,rows),ex=expiry(st,rows),pr=procurement(st,rows),N=r=>`${MN[r.m]} at ${FN[r.f]}`;
 const bad=rows.filter(r=>r.risk!=='ok').sort((a,b)=>a.days-b.days);let L=[],links=[];
 if(q==='risk'){L=bad.slice(0,5).map(r=>`${N(r)} — ${r.risk}: ${R(r.days)} days left. ${r.why}`);links=[['Open Prediction & Risk','risk']]}
 else if(q==='why'){const w=bad[0];if(w){L=[`${N(w)} is ${w.risk}.`,`${w.stock} ${w.unit} on hand ÷ ≈${R(w.daily)}/day (14-day weighted average) = ${R(w.days)} days; predicted stockout ${w.out}.`,`Lead time ${w.lead} days, safety stock ${w.safety}, reorder point ${w.rop}.`,w.why];
  const t=recs.find(x=>x.to===w.f&&x.m===w.m);if(t)L.push(`Action: transfer ${t.qty} from ${FN[t.from]} (${t.mins} min) → cover rises to ${R(t.newDays)} days.`)}else L=['No facility is currently at risk.'];links=[['Prediction & Risk','risk'],['Resource Exchange','exchange']]}
 else if(q==='surplus'){L=recs.map(t=>`${FN[t.from]} can release ${t.qty} ${MN[t.m]} (surplus ${t.surplus}, stays above safety stock ${t.srcSafety}).`);if(!L.length)L=['No transferable surplus currently matches a predicted shortage.'];links=[['Resource Exchange','exchange']]}
 else if(q==='transfers'){L=recs.slice(0,3).map((t,i)=>`${i+1}. ${t.qty} ${MN[t.m]}: ${FN[t.from]} → ${FN[t.to]}, ${t.mins} min, ${t.destRisk} → ${t.newRisk}.`);if(!L.length)L=['No transfers to prioritise.'];links=[['Resource Exchange','exchange']]}
 else if(q==='proc'){L=pr.slice(0,6).map(p=>`${p.urgency}: ${p.qty} ${MN[p.m]} for ${FN[p.f]} from ${p.sup} (covers ${p.cover} days).`);if(!L.length)L=['No procurement needed.'];links=[['Procurement','procure']]}
 else if(q==='expiry'){L=ex.filter(e=>e.risk!=='ok').slice(0,5).map(e=>`${e.id} (${MN[e.m]}, ${FN[e.f]}): ${e.qty} units expire ${e.date}; ~${e.waste} unused. ${e.action}`);if(!L.length)L=['No batches are expected to expire unused.'];links=[['Expiry','expiry']]}
 else if(q==='delay'){const a=analyze({...st,sim:{...st.sim,delay:st.sim.delay+3,med:'ALL'}}),w=a.filter((r,i)=>r.risk!==rows[i].risk&&r.risk!=='ok');
  L=[`If every supplier is 3 days late, ${w.length} item(s) get worse.`,...w.slice(0,5).map(r=>`${N(r)}: ${r.risk} (${R(r.days)} days vs ${r.lead}-day lead).`)];links=[['Run it in the Simulator','sim']]}
 return {L,links}}
const FK={CG:['city general','mumbai central','general'],SM:['sunrise','bandra'],LL:['lifeline','andheri'],MC:['metro care','thane','metro']};
export const UNSUPPORTED="I can't answer that from the network data. I'm a rule-based assistant working on simulated data (no external AI model is connected). Try stockout risk, medicine availability, a facility's inventory, expiry, transfers, procurement, supplier delays or demand surges, optionally naming a medicine or facility.";
// Free-text questions: keyword intent + medicine/facility detection, answered with the same engines as above.
export function ask(text,st){
 const q=text.toLowerCase(),has=(...w)=>w.some(x=>q.includes(x)),rows=analyze(st),recs=redistribute(st,rows),ex=expiry(st,rows),pr=procurement(st,rows);
 const med=MEDS.find(m=>new RegExp('\\b'+m.name.split(' ')[0].toLowerCase()+'\\b').test(q)),fac=FAC.find(f=>FK[f.id].some(k=>q.includes(k)));
 const N=r=>`${MN[r.m]} at ${FN[r.f]}`,sc=r=>(!med||r.m===med.id)&&(!fac||r.f===fac.id),scT=t=>(!med||t.m===med.id)&&(!fac||t.from===fac.id||t.to===fac.id);
 let L=[],links=[];
 if(med&&fac&&!has('expir','batch','transfer','procure','order','delay')){const r=rows.find(x=>x.m===med.id&&x.f===fac.id),t=recs.find(x=>x.to===r.f&&x.m===r.m),p=pr.find(x=>x.f===r.f&&x.m===r.m);
  L=[`${N(r)} is ${r.risk==='ok'?'healthy':r.risk}.`,`${r.stock} ${r.unit} on hand${r.inc?` + ${r.inc} incoming`:''} ÷ ≈${R(r.daily)}/day = ${R(r.days)} days; predicted stockout ${r.out}.`,r.why,`Lead time ${r.lead} days, safety stock ${r.safety}, reorder point ${r.rop}.`];
  if(t)L.push(`Next action: transfer ${t.qty} from ${FN[t.from]} (${t.mins} min); cover rises to ${R(t.newDays)} days.`);
  if(p)L.push(`Procurement: ${p.qty} ${p.unit} from ${p.sup} would restore ${p.cover} days of cover.`);
  if(!t&&!p&&r.risk==='ok')L.push('Next action: none needed.');links=[['Prediction & Risk','risk']]}
 else if(has('expir','batch','fefo','waste')){L=ex.filter(e=>e.risk!=='ok'&&(!med||e.m===med.id)&&(!fac||e.f===fac.id)).slice(0,5).map(e=>`${e.id} (${MN[e.m]}, ${FN[e.f]}): ${e.qty} units expire ${e.date}; about ${e.waste} unused. ${e.action}`);
  if(!L.length)L=['No matching batch is forecast to expire unused (FEFO usage forecast).'];links=[['Expiry','expiry']]}
 else if(has('transfer','redistribut','surplus','move','send','share')){L=recs.filter(scT).slice(0,5).map(t=>`${t.qty} ${MN[t.m]}: ${FN[t.from]} → ${FN[t.to]}, ${t.mins} min. Destination cover ${R(t.destDays)} → ${R(t.newDays)} days; source keeps ${t.srcAfter} (safety ${t.srcSafety}).`);
  if(!L.length)L=['No feasible transfer matches: either nothing is short, or no facility has surplus that stays above its own safety stock.'];links=[['Resource Exchange','exchange']]}
 else if(has('procure','order','buy','purchas','reorder','supplier')&&!has('delay','late')){L=pr.filter(sc).slice(0,6).map(p=>`${p.urgency}: ${p.qty} ${MN[p.m]} for ${FN[p.f]} from ${p.sup} (${p.lead}-day lead), restores ${p.cover} days. ${p.reason}`);
  if(!L.length)L=['No procurement is needed for that scope.'];links=[['Procurement','procure']]}
 else if(has('delay','late','slow')){const r=answer('delay',st);L=r.L;links=r.links}
 else if(has('resilien','surge','spike','demand','what if','scenario','increase')){
  const a=analyze({...st,sim:{...st.sim,demand:1.5,med:med?med.id:'ALL',fac:fac?fac.id:'ALL'}}),w=a.filter((r,i)=>r.risk!==rows[i].risk&&r.risk!=='ok');
  L=[`If demand rose 50%${med?` for ${med.name}`:''}${fac?` at ${FN[fac.id]}`:''}, ${w.length} item(s) would worsen (days of cover = stock ÷ daily use).`,...w.slice(0,5).map(r=>`${N(r)}: ${r.risk} (${R(r.days)} days vs ${r.lead}-day lead).`)];links=[['Run it in the Simulator','sim']]}
 else if(med){const r=rows.filter(x=>x.m===med.id);L=[`${med.name}: ${r.reduce((a,x)=>a+x.stock,0)} ${med.unit} across the network, supplier ${med.sup}, ${med.lead}-day lead.`,...r.map(x=>`${FN[x.f]}: ${x.stock} on hand, ${R(x.days)} days (${x.risk}).`)];links=[['Medicines','catalogue']]}
 else if(fac){const r=rows.filter(x=>x.f===fac.id),b=r.filter(x=>x.risk!=='ok').sort((a,c)=>a.days-c.days);
  L=[`${fac.name}: ${b.length?`${b.length} item(s) at risk.`:'no items at risk.'}`,...b.slice(0,5).map(x=>`${MN[x.m]}: ${R(x.days)} days vs ${x.lead}-day lead (${x.risk}).`),`Healthy items: ${r.filter(x=>x.risk==='ok').map(x=>MN[x.m]).join(', ')||'none'}.`];links=[['Network Explorer','network']]}
 else if(has('risk','shortage','stockout','run out','running out','critical','lowest','highest')){const r=answer('risk',st);L=r.L;links=r.links}
 else L=[UNSUPPORTED];
 return {L,links}}
