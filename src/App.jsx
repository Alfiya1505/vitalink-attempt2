import {useReducer,useEffect,useMemo,useState,Suspense,lazy} from 'react';
import {Catalogue,Network} from './Extra.jsx';
import {Command,Risk} from './Pages.jsx';
import {Exchange,Expiry,Procure,Sim,Desk} from './Modules.jsx';
const Landing=lazy(()=>import('./Landing.jsx'));
import {LineChart,Line,XAxis,YAxis,Tooltip,ReferenceLine,BarChart,Bar,Cell,ResponsiveContainer} from 'recharts';
import {FAC,MEDS} from './data.js';
import {analyze,redistribute,expiry,procurement,answer,FN,MN,NEUTRAL} from './engine.js';
import {reducer,load,save} from './store.js';
const R1=n=>Math.round(n*10)/10;
const Pill=({r})=><span className={'pill '+r}>{r==='ok'?'healthy':r}</span>;
const TABS=[['command','Command Centre'],['risk','Prediction & Risk'],['exchange','Resource Exchange'],['expiry','Expiry'],['catalogue','Medicines'],['network','Network'],['procure','Procurement'],['sim','Simulator'],['desk','Decision Desk']];
const Head=({t,s})=><><h2>{t}</h2><p className="lead">{s}</p></>;

export default function App(){
 const [s,d]=useReducer(reducer,null,load),[tab,go]=useState('command'),[chat,setChat]=useState([]),[view,setView]=useState(location.hash==='#app'?'app':'landing');
 useEffect(()=>save(s),[s]);
 const rows=useMemo(()=>analyze(s),[s]),recs=useMemo(()=>redistribute(s,rows),[s,rows]),exp=useMemo(()=>expiry(s,rows),[s,rows]),proc=useMemo(()=>procurement(s,rows),[s,rows]);
 const P={s,d,rows,recs,exp,proc,go,chat,setChat};
 const enter=()=>{location.hash='app';scrollTo(0,0);setView('app')};
 if(view==='landing')return <Suspense fallback={<div className="loading" role="status">Loading VITALINK story…</div>}><Landing onEnter={enter}/></Suspense>;
 return <div className="shell"><a className="skip" href="#workspace-main">Skip to workspace</a><nav aria-label="Main navigation"><div className="brand"><i aria-hidden="true"/>VITALINK</div><button className="home" onClick={()=>{location.hash='';setView('landing')}}>← Story</button><small>The right medicine. The right place. Before it's needed.</small>
  {TABS.map(([k,l])=><button key={k} aria-current={tab===k?'page':undefined} onClick={()=>go(k)}>{l}</button>)}</nav>
  <main id="workspace-main" tabIndex="-1"><div className="sim-banner">Simulated data only — no real hospital integration or clinical deployment.</div><h1 className="sr">VITALINK healthcare supply intelligence workspace</h1>
   {tab==='command'&&<Command {...P}/>}{tab==='risk'&&<Risk {...P}/>}{tab==='exchange'&&<Exchange {...P}/>}{tab==='expiry'&&<Expiry {...P}/>}
   {tab==='catalogue'&&<Catalogue {...P}/>}{tab==='network'&&<Network {...P}/>}{tab==='procure'&&<Procure {...P}/>}{tab==='sim'&&<Sim {...P}/>}{tab==='desk'&&<Desk {...P}/>}
   {s.msg&&<div className={'toast'+(s.msg.ok?'':' bad')} role="status" aria-live="polite">{s.msg.text}</div>}</main></div>}
