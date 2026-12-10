import {useState,useMemo,useRef,useEffect} from 'react';
import {BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,Legend,ResponsiveContainer} from 'recharts';
import {FAC,MEDS} from './data.js';
import {FN,MN,analyze,answer,ask,NEUTRAL} from './engine.js';
const R1=n=>Math.round(n*10)/10,tone=r=>r==='critical'||r==='Urgent'?'#D63A22':r==='warning'||r==='High'?'#E69A0E':'#1E8A5E';
const Pill=({r})=><span className={'pill '+r}>{r==='ok'?'healthy':r}</span>;
const Rib=({a})=><div className="ribbon wide">{a.map(([l,v])=><div key={l}><b>{v}</b><span>{l}</span></div>)}</div>;
export function Expiry({exp,go}){
 const [all,setAll]=useState(false),bad=exp.filter(e=>e.risk!=='ok'),list=(all?exp:bad).slice(0,48);
 return <div><h2>Expiry <em>intelligence</em></h2><p className="lead">FEFO: the earliest-expiry batch is used first. Unused = quantity above what forecast demand can consume before expiry.</p>
  <Rib a={[['Batches flagged',bad.length],['Units likely unused',bad.reduce((a,e)=>a+e.waste,0)],['Batches tracked',exp.length]]}/>
  <label className="row"><span><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> Show all batches</span></label>
  <div className="cards">{list.map(e=><article key={e.id} className="card" style={{borderTopColor:tone(e.risk)}}><div className="cd"><b style={{color:tone(e.risk)}}>{e.exp}</b><span>days · expires {e.date}</span></div><h4>{MN[e.m]}</h4><small>{FN[e.f]} · {e.id}</small>
   <div className="split2"><i style={{width:e.use/e.qty*100+'%'}}/><u style={{width:e.waste/e.qty*100+'%'}}/></div><small>{e.use} used · {e.waste} unused of {e.qty} {e.unit}</small><p>{e.action}</p>{e.link&&<button className="b alt" onClick={()=>go(e.link)}>Open module →</button>}</article>)}</div>
  {!list.length&&<p className="muted">No batches are expected to expire unused.</p>}</div>}
export function Procure({s,d,proc}){
 return <div><h2>Procurement <em>intelligence</em></h2><p className="lead">Order = lead-time demand + 14 days cover + safety stock − on-hand − incoming − approved transfers. Orders are simulated.</p>
  {s.orders.length>0&&<div className="chips">{s.orders.map(o=><span className="chip" key={o.id}>{o.id} · {o.qty} {MN[o.m]} → {o.f} · {o.status}{o.status==='confirmed'&&<button className="b alt" onClick={()=>d({type:'receive',id:o.id})}>Receive</button>}</span>)}</div>}
  <div className="cols3">{['Urgent','High','Routine'].map(u=><div key={u}><h3><Pill r={u}/> {u} <small>{proc.filter(p=>p.urgency===u).length} items</small></h3>
   {proc.filter(p=>p.urgency===u).map(p=><article className="card" key={p.key} style={{borderTopColor:tone(u)}}><div className="cd"><b>{p.qty}</b><span>{p.unit}</span></div><h4>{MN[p.m]}</h4><small>{FN[p.f]} · {p.sup} · {p.lead}d lead</small><p>Restores <b>{p.cover} days</b> of cover. {p.reason}</p><button className="b" onClick={()=>d({type:'order',p})}>Confirm order</button></article>)}</div>)}</div></div>}
export function Sim({s,d,rows}){
 const base=useMemo(()=>analyze({...s,sim:NEUTRAL}),[s]),cnt=(a,k)=>a.filter(r=>r.risk===k).length,rank={ok:0,warning:1,critical:2},p=x=>d({type:'sim',patch:x});
 const worse=rows.filter((r,i)=>rank[r.risk]>rank[base[i].risk]);
 const data=MEDS.map(m=>({n:m.id,Before:R1(Math.min(...base.filter(r=>r.m===m.id).map(r=>r.days))),After:R1(Math.min(...rows.filter(r=>r.m===m.id).map(r=>r.days)))}));
 return <div><h2>Resilience <em>simulator</em></h2><div className="split"><aside className="panel"><h3>Scenario</h3>
  <label>Medicine<select value={s.sim.med} onChange={e=>p({med:e.target.value})}><option value="ALL">All</option>{MEDS.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
  <label>Facility<select value={s.sim.fac} onChange={e=>p({fac:e.target.value})}><option value="ALL">All</option>{FAC.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
  <label>Demand surge ×{s.sim.demand}<input type="range" min="1" max="3" step=".25" value={s.sim.demand} onChange={e=>p({demand:+e.target.value})}/></label>
  <label>Supplier delay +{s.sim.delay} days<input type="range" min="0" max="10" value={s.sim.delay} onChange={e=>p({delay:+e.target.value})}/></label>
  <button className="b alt" onClick={()=>d({type:'loss',pct:30})}>Cut stock 30% in scope</button><button className="b" onClick={()=>d({type:'reset'})}>Reset everything</button></aside>
  <div><div className="ba"><div><span>Critical</span><b>{cnt(base,'critical')} → <em>{cnt(rows,'critical')}</em></b></div><div><span>Warnings</span><b>{cnt(base,'warning')} → <em>{cnt(rows,'warning')}</em></b></div><div><span>Newly affected</span><b><em>{worse.length}</em></b></div></div>
   <h3>Tightest facility cover per medicine <small>days, before vs after</small></h3><ResponsiveContainer width="100%" height={280}><BarChart data={data}><CartesianGrid stroke="#CFC6AF" vertical={false}/><XAxis dataKey="n"/><YAxis/><Tooltip/><Legend/><Bar dataKey="Before" fill="#0B3D33"/><Bar dataKey="After" fill="#F5B33A"/></BarChart></ResponsiveContainer>
   <h3>Newly affected</h3><div className="cards">{worse.map(r=><article className="card" key={r.f+r.m} style={{borderTopColor:tone(r.risk)}}><Pill r={r.risk}/><h4>{MN[r.m]}</h4><small>{FN[r.f]}</small><p>{R1(r.days)} days vs {r.lead}-day lead. Action: transfer or procure.</p></article>)}{!worse.length&&<p className="muted">No new risks from this scenario.</p>}</div></div></div></div>}
const QS=[['risk','Which medicines are at highest risk?'],['why','Why is the most at-risk item likely to run out?'],['surplus','Where is usable surplus available?'],['transfers','Which transfers should be prioritised?'],['proc','Which medicines need procurement?'],['expiry','Which batches are likely to expire?'],['delay','What if supplier delivery is delayed?']];
export function Desk({s,go,chat,setChat}){
 const [q,setQ]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false),end=useRef(null);
 useEffect(()=>{end.current&&end.current.scrollIntoView({block:'nearest',behavior:'smooth'})},[chat,busy]);
 const send=(text,key)=>{if(busy)return;const t=text.trim();if(!t){setErr('Type a question first.');return}setErr('');setBusy(true);setChat(c=>[...c,{role:'u',t}]);setQ('');
  setTimeout(()=>{let r;try{r=key?answer(key,s):ask(t,s)}catch(e){r={L:['Something went wrong while reading the network data. Please try again.'],links:[]}}setChat(c=>[...c,{role:'a',...r}]);setBusy(false)},350)};
 return <div><h2>Decision <em>desk</em></h2><p className="lead">A rule-based assistant: it reads the same simulated data and engines as every other module. No external AI model is connected.</p>
  <div className="split dk"><aside><h3>Suggested questions</h3>{QS.map(([k,l],i)=><button key={k} className="qb" onClick={()=>send(l,k)}><em>{String(i+1).padStart(2,'0')}</em>{l}</button>)}</aside>
  <div className="chat"><div className="msgs" role="log" aria-live="polite">{!chat.length&&<p className="muted empty">Ask about stockout risk, availability, a facility's inventory, expiry, transfers, procurement, supplier delays or demand surges, or pick a suggestion.</p>}
   {chat.map((m,i)=>m.role==='u'?<div className="msg u" key={i}><span>You</span><p>{m.t}</p></div>:<div className="msg a" key={i}><span>VITALINK · rule-based, simulated data</span><ol>{m.L.map((l,j)=><li key={j}>{l}</li>)}</ol><div className="row">{m.links.map(([l,t])=><button className="b alt" key={t} onClick={()=>go(t)}>{l} →</button>)}</div></div>)}
   {busy&&<div className="msg a"><span>Analysing network data…</span></div>}<div ref={end}/></div>
   <form className="ask" onSubmit={e=>{e.preventDefault();send(q)}}><label htmlFor="ask" className="sr">Ask VITALINK a question</label><input id="ask" type="text" autoComplete="off" maxLength={300} placeholder="Ask VITALINK anything about your medicine network..." value={q} onChange={e=>{setQ(e.target.value);setErr('')}} aria-describedby="askerr"/><button className="b gold" type="submit">Send</button><p id="askerr" role="alert" className="err">{err}</p></form></div></div></div>}
export function Exchange({s,d,recs}){
 const appr=s.transfers.filter(t=>t.status==='approved'),done=s.transfers.filter(t=>t.status==='completed'),A=id=>FAC.find(x=>x.id===id);
 return <div><h2>Resource <em>exchange</em></h2><p className="lead">Surplus = stock above lead time + 10 days of own use. Transfers take nearest-expiry batches that can be used before expiry and never breach source safety stock.</p>
  <Rib a={[['Opportunities',recs.length],['Awaiting completion',appr.length],['Units in motion',appr.reduce((a,t)=>a+t.qty,0)],['Completed',done.length]]}/>
  <div className="xg"><div className="tickets">{recs.map(t=><article className="tk" key={t.key} style={{borderTopColor:tone(t.destRisk)}}>
   <header><Pill r={t.destRisk}/><span>{t.mins} min transit · feasible</span><span>batch expiry {t.picks.map(p=>p.exp+'d').join(', ')}</span></header>
   <div className="lane"><div className="pt"><small>Source</small><b>{FN[t.from]}</b><span>{A(t.from).area}</span><em>leaves {t.srcAfter} · safety {t.srcSafety}</em></div>
    <div className="mid"><strong>{t.qty}</strong><span>{MN[t.m]}</span><i/></div>
    <div className="pt dst"><small>Destination</small><b>{FN[t.to]}</b><span>{A(t.to).area}</span><em>{R1(t.destDays)}d → {R1(t.newDays)}d <Pill r={t.newRisk}/></em></div></div>
   <p className="muted">Surplus available {t.surplus} · destination shortage {t.need} {t.unit}</p>
   <div className="row"><button className="b" onClick={()=>d({type:'approve',rec:t})}>Approve</button><button className="b alt" onClick={()=>d({type:'reject',rec:t})}>Reject</button></div></article>)}
   {!recs.length&&<p className="muted">No feasible transfer right now: no predicted shortage has a matching surplus elsewhere.</p>}</div>
  <aside><section><h3>In motion <small>approved, awaiting completion</small></h3>{appr.map(t=><div className="mv" key={t.id}><span><b>{t.id}</b> {t.qty} {MN[t.m]}<small>{FN[t.from]} → {FN[t.to]}</small></span><button className="b" onClick={()=>d({type:'complete',id:t.id})}>Complete</button></div>)}{!appr.length&&<p className="muted">Nothing approved yet.</p>}</section>
   <section style={{marginTop:22}}><h3>History</h3>{s.transfers.map(t=><p key={t.id} className={'h '+t.status}><b>{t.id}</b> {t.qty} {MN[t.m]} · {t.from} → {t.to} · {t.status}</p>)}{!s.transfers.length&&<p className="muted">No transfers yet.</p>}</section></aside></div></div>}
