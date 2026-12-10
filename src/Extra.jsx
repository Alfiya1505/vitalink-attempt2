import {useState} from 'react';
import {FAC,MEDS} from './data.js';
import {FN,MN,transit} from './engine.js';
import {W,H,XY,PAIRS,nodeLabel,route} from './netlayout.js';
const R1=n=>Math.round(n*10)/10,rank={ok:0,warning:1,critical:2};
const Pill=({r})=><span className={'pill '+r}>{r==='ok'?'healthy':r}</span>;
const worst=a=>a.reduce((w,r)=>rank[r.risk]>rank[w]?r.risk:w,'ok');
export function Catalogue({s,rows}){
 const [sel,setSel]=useState(null),m=MEDS.find(x=>x.id===sel);
 return <div><h2>Medicine <em>intelligence</em></h2><p className="lead">Network stock, consumption and risk per medicine. Select a card to inspect facilities and batches.</p>
  <div className="cards">{MEDS.map(x=>{const r=rows.filter(q=>q.m===x.id),w=worst(r),cov=r.reduce((a,q)=>a+q.stock+q.inc,0)/r.reduce((a,q)=>a+q.daily,0);
   return <button key={x.id} className={'card btn'+(sel===x.id?' on':'')} style={{borderTopColor:w==='critical'?'#D63A22':w==='warning'?'#E69A0E':'#1E8A5E'}} onClick={()=>setSel(x.id)}>
    <div className="cd"><b>{R1(cov)}</b><span>days network cover</span></div><h4>{x.name}</h4><small>{x.cat} · {r.reduce((a,q)=>a+q.stock,0)} {x.unit} · lead {x.lead}d · reorder {r.reduce((a,q)=>a+q.rop,0)}</small>
    <div className="chips4">{r.map(q=><span key={q.f} className={q.risk}>{q.f}<b>{R1(q.days)}d</b></span>)}</div><Pill r={w}/></button>})}</div>
  {m&&<section style={{marginTop:26}}><h3>{m.name} <small>supplier {m.sup}</small></h3><div className="tw"><table><thead><tr><th>Facility</th><th>Stock</th><th>Days left</th><th>Risk</th><th>Batches (qty · days to expiry)</th></tr></thead><tbody>
   {rows.filter(q=>q.m===m.id).map(q=><tr key={q.f}><td>{FN[q.f]}</td><td>{q.stock}</td><td>{R1(q.days)}</td><td><Pill r={q.risk}/></td><td>{s.inv[q.f][m.id].map(b=>`${b.id}: ${b.qty} · ${b.exp}d`).join('  |  ')}</td></tr>)}</tbody></table></div></section>}</div>}
const col=w=>w==='critical'?'#D63A22':w==='warning'?'#E69A0E':'#1E8A5E';
export function Network({s,rows,recs}){
 const [f,setF]=useState('CG'),mine=rows.filter(r=>r.f===f),out=recs.filter(t=>t.from===f),inn=recs.filter(t=>t.to===f),F=FAC.find(x=>x.id===f),w=worst(mine);
 const surplus=mine.filter(r=>r.risk==='ok'&&r.stock-r.daily*(r.lead+10)>0);
 const routes=PAIRS.map(([a,b])=>{const t=recs.find(t=>(t.from===a&&t.to===b)||(t.from===b&&t.to===a));
  return {a,b,t,...route(a,b,t?{rec:true,rev:t.from===b,text:`${t.qty} ${t.m} · ${t.mins} min`}:{})}});
 return <div><h2>Network <em>explorer</em></h2><p className="lead">Ring colour = worst stock risk. Gold arrows are recommended transfers (quantity and transit time on the route); dotted lines are possible links.</p>
  <div className="xg nx"><section className="map"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Facility network map"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E69A0E"/></marker></defs>
   {routes.map(r=><path key={r.a+r.b} d={r.d} fill="none" stroke={r.t?'#E69A0E':'#9C937C'} strokeWidth={r.t?5:1.5} strokeDasharray={r.t?undefined:'2 7'} strokeLinecap="round" className={r.t?'flow':''} markerEnd={r.t?'url(#ar)':undefined}/>)}
   {routes.map(r=><g key={'l'+r.a+r.b}><rect x={r.label.x} y={r.label.y} width={r.label.w} height={r.label.h} rx="12" fill={r.t?'#F5B33A':'#F4EBD8'} stroke={r.t?'#10201B':'#9C937C'}/><text x={r.label.cx} y={r.label.cy+4} textAnchor="middle" fontSize="12" fontWeight={r.t?700:400} fill="#10201B">{r.t?`${r.t.qty} ${r.t.m} · ${r.t.mins} min`:`${transit(r.a,r.b)} min`}</text></g>)}
   {FAC.map(x=>{const r=rows.filter(q=>q.f===x.id),k=worst(r),[cx,cy]=XY[x.id],c=r.filter(q=>q.risk==='critical').length,wn=r.filter(q=>q.risk==='warning').length,L=nodeLabel(x.id),top=L.y<cy,on=f===x.id;
    return <g key={x.id} tabIndex={0} role="button" aria-pressed={on} aria-label={`${x.name}, ${k}${on?', selected':''}`} onClick={()=>setF(x.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setF(x.id)}}} style={{cursor:'pointer'}}>
     {on&&<circle cx={cx} cy={cy} r="62" fill="#F5B33A" fillOpacity=".25" stroke="#10201B" strokeWidth="3"/>}
     <circle cx={cx} cy={cy} r="44" fill="#0B2E27" stroke={col(k)} strokeWidth="8"/><text x={cx} y={cy+8} textAnchor="middle" fontSize="24" fill="#F4EBD8" fontFamily="Georgia,serif">{x.id}</text>
     <text x={cx} y={top?L.y+20:L.y+18} textAnchor="middle" fontSize="16" fontWeight="700" fill="#10201B">{x.name}</text><text x={cx} y={top?L.y+40:L.y+38} textAnchor="middle" fontSize="13" fill="#6B665B">{x.area} · {c} critical · {wn} warning</text></g>})}</svg></section>
   <aside className="fd" style={{borderTopColor:col(w)}}><span className="chip sel">Selected facility</span><h3 className="big">{F.name}</h3><p className="muted">{F.area}</p><div className="ribbon wide"><div><b style={{color:col(w)}}>{mine.filter(r=>r.risk!=='ok').length}</b><span>Items at risk</span></div><div><b>{surplus.length}</b><span>Surplus items</span></div></div>
    <p><b>Sending:</b> {out.map(t=>`${t.qty} ${MN[t.m]} → ${FN[t.to]} (${t.mins} min)`).join('; ')||'nothing recommended'}</p><p><b>Receiving:</b> {inn.map(t=>`${t.qty} ${MN[t.m]} ← ${FN[t.from]} (${t.mins} min)`).join('; ')||'nothing recommended'}</p>
    <p><b>Surplus:</b> {surplus.map(r=>`${MN[r.m]} (${Math.floor(r.stock-r.daily*(r.lead+10))})`).join(', ')||'none'}</p></aside></div>
  <section style={{marginTop:24}}><h3>Inventory runway <small>bar = days of cover, tick = lead time</small></h3><div className="rw">{[...mine].sort((a,b)=>a.days-b.days).map(r=><div className="qi" key={r.m}><div><b>{MN[r.m]}</b><small>{r.stock} {r.unit}</small></div><div className="run"><i style={{width:Math.min(100,r.days/(r.lead*3)*100)+'%',background:col(r.risk)}}/><u style={{left:'33.3%'}}/></div><em>{R1(r.days)}d</em></div>)}</div></section></div>}
