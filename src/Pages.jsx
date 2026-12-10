import {useState,useMemo} from 'react';
import {AreaChart,Area,XAxis,YAxis,Tooltip,CartesianGrid,ReferenceLine,BarChart,Bar,Legend,ResponsiveContainer} from 'recharts';
import {FAC,MEDS} from './data.js';
import {FN,MN,hist,addDays} from './engine.js';
const R1=n=>Math.round(n*10)/10,tone=r=>r==='critical'?'#D63A22':r==='warning'?'#E69A0E':'#1E8A5E';
const Pill=({r})=><span className={'pill '+r}>{r==='ok'?'healthy':r}</span>;
export function Command({s,rows,recs,exp,proc,go}){
 const crit=rows.filter(r=>r.risk==='critical').length,first=[...rows].sort((a,b)=>a.days-b.days)[0];
 const kp=[['Warnings',rows.filter(r=>r.risk==='warning').length],['Transfers ready',recs.length],['Expiry flags',exp.filter(e=>e.risk!=='ok').length],['Orders to place',proc.length],['Facilities',FAC.length],['Medicines',MEDS.length]];
 const trend=useMemo(()=>Array.from({length:30},(_,i)=>({d:i-29,idx:R1(FAC.flatMap(f=>MEDS.map(m=>{const h=hist(f.id,m.id);return h[i]/(h.reduce((a,b)=>a+b,0)/30)*100})).reduce((a,b)=>a+b,0)/(FAC.length*MEDS.length))})),[]);
 const cover=MEDS.map(m=>{const r=rows.filter(x=>x.m===m.id);return {n:m.id,cover:R1(r.reduce((a,x)=>a+x.stock+x.inc,0)/r.reduce((a,x)=>a+x.daily,0)),lead:m.lead+(s.sim.med==='ALL'||s.sim.med===m.id?s.sim.delay:0)}});
 const q=[...rows].filter(r=>r.risk!=='ok').sort((a,b)=>a.days-b.days).slice(0,6);
 return <div className="cmd"><div className="mast"><div><span className="eyebrow dk">Network status · {FAC.length} facilities · {MEDS.length} medicines</span><div className="giant" style={{color:crit?tone('critical'):tone('ok')}}>{crit}</div><p className="big">critical {crit===1?'risk':'risks'} right now. {first.risk==='ok'?'Every item has runway beyond its lead time.':<>First to run out: <b>{MN[first.m]}</b> at {FN[first.f]} on <b>{first.out}</b>.</>}</p></div>
  <div className="ribbon">{kp.map(([l,v])=><div key={l}><b>{v}</b><span>{l}</span></div>)}</div></div>
  <div className="g12"><section className="c7"><h3>Risk map <small>days of cover · click a cell to investigate</small></h3>
   <div className="heat" style={{gridTemplateColumns:'150px repeat(4,1fr)'}}><i/>{FAC.map(f=><b key={f.id}>{f.name.split(' ')[0]} {f.name.split(' ')[1]||''}</b>)}
   {MEDS.map(m=><><span key={m.id}>{m.name}</span>{FAC.map(f=>{const r=rows.find(x=>x.f===f.id&&x.m===m.id);return <button key={f.id} className="cell" style={{background:tone(r.risk),opacity:r.risk==='ok'?.72:1}} onClick={()=>go('risk')}>{R1(r.days)}d</button>})}</>)}</div></section>
  <section className="c5"><h3>Priority queue</h3>{q.map(r=><div className="qi" key={r.f+r.m}><div><b>{MN[r.m]}</b><small>{FN[r.f]}</small></div><div className="run"><i style={{width:Math.min(100,r.days/(r.lead*3)*100)+'%',background:tone(r.risk)}}/><u style={{left:'33.3%'}}/></div><em>{R1(r.days)}d</em></div>)}
   {!q.length&&<p className="muted">No active risks.</p>}<h3 style={{marginTop:22}}>Recommended moves</h3>{recs.slice(0,3).map(t=><p key={t.key} className="alert">{t.qty} {MN[t.m]} · {FN[t.from]} → {FN[t.to]} · {t.mins} min</p>)}<button className="b" onClick={()=>go('exchange')}>Resource Exchange →</button></section>
  <section className="c6"><h3>Network demand index <small>30 days, 100 = each item's average</small></h3><ResponsiveContainer width="100%" height={260}><AreaChart data={trend}><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B3D33" stopOpacity=".5"/><stop offset="1" stopColor="#0B3D33" stopOpacity="0"/></linearGradient></defs><CartesianGrid stroke="#CFC6AF" vertical={false}/><XAxis dataKey="d"/><YAxis domain={['auto','auto']}/><Tooltip/><Area dataKey="idx" name="Index" stroke="#0B3D33" strokeWidth={2} fill="url(#g)"/></AreaChart></ResponsiveContainer></section>
  <section className="c6"><h3>Network cover vs lead time <small>days</small></h3><ResponsiveContainer width="100%" height={260}><BarChart data={cover}><CartesianGrid stroke="#CFC6AF" vertical={false}/><XAxis dataKey="n"/><YAxis/><Tooltip/><Legend/><Bar dataKey="cover" name="Cover" fill="#0B3D33"/><Bar dataKey="lead" name="Lead time" fill="#F5B33A"/></BarChart></ResponsiveContainer></section></div></div>}
export function Risk({rows}){
 const [sel,setSel]=useState(null),[fm,setFm]=useState('ALL');
 const list=rows.filter(r=>fm==='ALL'||r.m===fm).sort((a,b)=>a.days-b.days),r=rows.find(x=>x.f+x.m===sel)||list[0];
 const burn=r?Array.from({length:22},(_,t)=>({t,stock:Math.max(0,Math.round(r.stock+r.inc-r.daily*t))})):[];
 return <div><h2>Prediction <em>&amp; Risk</em></h2><p className="lead">Stockout = stock ÷ 14-day weighted-average daily use. Critical: runs out before resupply lands. Warning: cover within 4 days of lead time, or below reorder point.</p>
  <div className="split"><aside><label className="row">Medicine<select value={fm} onChange={e=>setFm(e.target.value)}><option value="ALL">All medicines</option>{MEDS.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
   {list.map(x=><button key={x.f+x.m} className={'ri'+(x===r?' on':'')} onClick={()=>setSel(x.f+x.m)}><div><b>{MN[x.m]}</b><small>{FN[x.f]}</small></div><div className="run"><i style={{width:Math.min(100,x.days/(x.lead*3)*100)+'%',background:tone(x.risk)}}/><u style={{left:'33.3%'}}/></div><em>{R1(x.days)}d</em></button>)}</aside>
  {r&&<div className="detail"><span className="eyebrow dk">{FN[r.f]} · {MN[r.m]} <Pill r={r.risk}/></span><div className="giant" style={{color:tone(r.risk)}}>{R1(r.days)}<small>days left</small></div>
   <p className="big">Predicted stockout <b>{r.out}</b>. {r.why}</p>
   <div className="ribbon">{[['On hand',r.stock],['Daily use',R1(r.daily)],['Safety stock',r.safety],['Reorder point',r.rop],['Lead time',r.lead+'d'],['Incoming',r.inc]].map(([l,v])=><div key={l}><b>{v}</b><span>{l}</span></div>)}</div>
   <h3>Stock burn-down <small>forecast; dashed line = supplier lead time. Confidence: moderate, assumes the last 14 days continue.</small></h3>
   <ResponsiveContainer width="100%" height={250}><AreaChart data={burn}><CartesianGrid stroke="#CFC6AF" vertical={false}/><XAxis dataKey="t" unit="d"/><YAxis/><Tooltip/><ReferenceLine x={r.lead} stroke="#D63A22" strokeDasharray="5 4"/><ReferenceLine y={r.safety} stroke="#E69A0E" strokeDasharray="3 3"/><Area dataKey="stock" stroke={tone(r.risk)} fill={tone(r.risk)} fillOpacity={.18} strokeWidth={2}/></AreaChart></ResponsiveContainer>
   <h3>30-day consumption</h3><ResponsiveContainer width="100%" height={170}><AreaChart data={r.h.map((v,i)=>({day:i-29,use:v}))}><XAxis dataKey="day"/><YAxis/><Tooltip/><ReferenceLine y={r.daily} stroke="#D63A22" strokeDasharray="4 4"/><Area dataKey="use" stroke="#0B3D33" fill="#0B3D33" fillOpacity={.15}/></AreaChart></ResponsiveContainer></div>}</div></div>}
