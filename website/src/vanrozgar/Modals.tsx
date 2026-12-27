import {ReactNode,useEffect,useState} from 'react';
import {useApp} from './store';
import {S,VIL,nf} from './helpers';

function Shell({children,cls=''}:{children:ReactNode,cls?:string}){
  const a=useApp();const close=()=>a.setModal(null);
  useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape')close()};document.addEventListener('keydown',f);return()=>document.removeEventListener('keydown',f)});
  return <div className="ov" onClick={e=>{if(e.target===e.currentTarget)close()}}><div className={`md${cls}`}><button className="x" aria-label="Close" onClick={close}><i className="ti ti-x"></i></button>{children}</div></div>;
}
const Done=({title,children,chip}:{title:string,children:ReactNode,chip?:ReactNode})=>{
  const a=useApp();
  return <div style={{textAlign:'center',padding:'12px 4px'}}><div className="ic" style={{margin:'0 auto 10px',width:46,height:46,fontSize:26}}><i className="ti ti-circle-check"></i></div><h2>{title}</h2>{chip}<p>{children}</p><button className="b1" style={{width:'100%',justifyContent:'center'}} onClick={()=>a.setModal(null)}>Done</button></div>;
};

/* Gram Sabha to Gram Sabha swap. The lists come from the plants each village has recorded. */
function SwapModal({v,id}:{v?:string,id?:string}){
  const mine=S.Ambaee.map(x=>x[0]),vs=VIL.filter(x=>x!=='Ambaee'&&S[x].length>0);
  const [sv,setSv]=useState(v&&S[v]?.length?v:vs[0]);
  const theirs=S[sv].map(x=>x[0]);
  const [g,setG]=useState(mine[0]),[w,setW]=useState(id&&theirs.includes(id)?id:theirs[0]);
  const [qg,setQg]=useState(''),[qw,setQw]=useState(''),[note,setNote]=useState(''),[er,setEr]=useState(''),[sent,setSent]=useState<any>(null);
  const pickVillage=(x:string)=>{setSv(x);setW(S[x][0][0])};
  const send=()=>{const a=+qg,b=+qw;
    if(!(a>0)||!(b>0))return setEr('Enter an amount greater than zero for both products.');if(g===w)return setEr('Choose two different products to swap.');
    setSent({a,b})};
  if(sent)return <Shell><Done title="Swap offer sent">Your Gram Sabha offers {nf(sent.a)} of {g} for {nf(sent.b)} of {w} from {sv}. The {sv} Gram Sabha will review it. You can follow it under Barter requests.</Done></Shell>;
  return <Shell><h2>Start a swap</h2><div className="sub">Sending as your Gram Sabha</div>
    <label htmlFor="sv">With the Gram Sabha of</label><select id="sv" value={sv} onChange={e=>pickVillage(e.target.value)}>{vs.map(x=><option key={x}>{x}</option>)}</select>
    <label htmlFor="sg">I give</label><div className="row" style={{flexWrap:'nowrap'}}><select id="sg" value={g} onChange={e=>setG(e.target.value)}>{mine.map(x=><option key={x} value={x}>{x}</option>)}</select><input type="number" min="1" placeholder="Amount" style={{maxWidth:120}} value={qg} onChange={e=>setQg(e.target.value)}/></div>
    <label htmlFor="sw">I want</label><div className="row" style={{flexWrap:'nowrap'}}><select id="sw" value={w} onChange={e=>setW(e.target.value)}>{theirs.map(x=><option key={x} value={x}>{x}</option>)}</select><input type="number" min="1" placeholder="Amount" style={{maxWidth:120}} value={qw} onChange={e=>setQw(e.target.value)}/></div>
    <label htmlFor="sn">Note (optional)</label><input id="sn" placeholder="For example: we can pick up on Friday" value={note} onChange={e=>setNote(e.target.value)}/>
    <div className="err">{er}</div><div className="row"><SendCancel label="Send swap offer" onSend={send}/></div></Shell>;
}
function SendCancel({label,onSend}:{label:string,onSend:()=>void}){
  const a=useApp();
  return <><button className="b1" style={{flex:1,justifyContent:'center'}} onClick={onSend}>{label}</button><button className="b2" onClick={()=>a.setModal(null)}>Cancel</button></>;
}

function DrvModal(){
  const [f,setF]=useState({n:'',p:'',t:'',v:'',c:'',l:''}),[er,setEr]=useState(''),[ok,setOk]=useState('');
  const a=useApp();const set=(k:string)=>(e:any)=>setF({...f,[k]:e.target.value});
  const send=()=>{if(!f.n.trim()||!/^[0-9]{10}$/.test(f.p.trim())||!f.t||!f.v.trim()||!(+f.c>0))return setEr('Enter your name, a 10-digit phone number, vehicle type, vehicle number and how much it can carry.');setOk(f.n.trim())};
  if(ok)return <Shell><Done title="Application sent" chip={<span className="chip" style={{background:'var(--tint)',color:'var(--tag)'}}>Waiting for the VanRozgar team</span>}>Thank you, {ok}. The team will check your details and tell you by SMS. You can follow your status on the Deliver with us page.</Done></Shell>;
  return <Shell><h2>Register as a delivery partner</h2><div className="sub">The VanRozgar team checks every application.</div>
    <label htmlFor="dn">Full name</label><input id="dn" value={f.n} onChange={set('n')}/><label htmlFor="dp">Phone number</label><input id="dp" type="tel" placeholder="10 digits" value={f.p} onChange={set('p')}/>
    <div className="row" style={{flexWrap:'nowrap'}}><div style={{flex:1}}><label htmlFor="dt">Vehicle type</label><select id="dt" value={f.t} onChange={set('t')}><option value="">Choose</option><option>Auto</option><option>Pick-up</option><option>Tempo</option><option>Truck</option><option>Other</option></select></div><div style={{flex:1}}><label htmlFor="dv">Vehicle number</label><input id="dv" value={f.v} onChange={set('v')}/></div></div>
    <div className="row" style={{flexWrap:'nowrap'}}><div style={{flex:1}}><label htmlFor="dc">Can carry (kg)</label><input id="dc" type="number" min="1" value={f.c} onChange={set('c')}/></div><div style={{flex:1}}><label htmlFor="dl">Licence number</label><input id="dl" value={f.l} onChange={set('l')}/></div></div>
    <label>Areas you can cover</label><div className="row">{['Deola','Dindori','Trimbakeshwar'].map(x=><span key={x} className="fc" onClick={e=>e.currentTarget.classList.toggle('on')}>{x}</span>)}</div>
    <label>Photos</label><div className="g3">{['Licence','Vehicle papers','Vehicle'].map(t=><button key={t} type="button" style={{border:'1px dashed var(--brl)',borderRadius:10,padding:'10px 4px',textAlign:'center',fontSize:12,color:'var(--mut)',cursor:'pointer'}} onClick={()=>a.toast('Photo upload opens here.')}><i className="ti ti-camera" style={{fontSize:20,display:'block'}}></i>{t}</button>)}</div>
    <div className="err">{er}</div><div className="row"><SendCancel label="Send application" onSend={send}/></div></Shell>;
}

export default function Modals(){
  const {modal:m}=useApp();
  if(!m)return null;
  return m.t==='swap'?<SwapModal v={m.v} id={m.id}/>:<DrvModal/>;
}
