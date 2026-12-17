import {useApp} from './store';
import {Foot,Pic,prod} from './helpers';
import {useCatalogue} from './catalogue';
import {cost,today} from './requests/common';
import {originOf} from './products';
import {Req} from './requests/mock';

export default function Cart(){
  const a=useApp();
  const {map}=useCatalogue();
  const places=Array.from(new Set(a.cart.map(x=>x.v)));
  const step=(k:string,v:string,d:number)=>a.setCart(c=>c.map(x=>x.k===k&&x.v===v?{...x,n:Math.max(1,x.n+d)}:x));
  const del=(k:string,v:string)=>a.setCart(c=>c.filter(x=>!(x.k===k&&x.v===v)));
  /* TODO: send the requests to the server */
  const send=(v:string)=>{
    if(a.role==='out'){a.toast('Log in to send a request.');location.hash='#/login';return}
    const lines=a.cart.filter(x=>x.v===v),need=new Date(Date.now()+7*864e5).toISOString().slice(0,10);
    a.setReqs(prev=>{let n=Math.max(0,...prev.map(r=>+r.id.slice(3)));
      const add:Req[]=lines.map(x=>({id:'VR-'+String(++n).padStart(4,'0'),p:x.k,v,qty:x.n,st:'pending',d:new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),why:'My own use',how:'Pick up',need:need>today()?need:today()}));
      return [...add.reverse(),...prev]});
    a.setCart(c=>c.filter(x=>x.v!==v));
    a.toast('Request sent to the seller.');location.hash='#/my-requests';
  };
  return <div className="rq-page">
    <h1>Cart</h1><div className="sub">Your items, grouped by where they come from. Each seller gets its own request.</div>
    {places.length?places.map(v=><div key={v} className="rq-card" style={{marginBottom:12}}>
      <h2 style={{fontSize:16}}>{v}</h2>
      {a.cart.filter(x=>x.v===v).map(x=>{const p=map[x.k]||prod(x.k);return <div key={x.k} className="cl">
        <div className="mini" style={{width:56,flex:'0 0 56px'}}><Pic p={p}/></div>
        <div style={{flex:1,minWidth:0}}><a className="nm" href={'#/product/'+p.slug} style={{textDecoration:'none'}}>{p.name}</a><div className="lc">&#8377;{p.price.toLocaleString('en-IN')} · {originOf(p)}</div></div>
        <div className="qs"><button type="button" aria-label="Less" onClick={()=>step(x.k,v,-1)}>&minus;</button><span>{x.n}</span><button type="button" aria-label="More" onClick={()=>step(x.k,v,1)}>+</button></div>
        <div className="nm" style={{minWidth:70,textAlign:'right'}}>{cost(x.k,x.n)}</div>
        <button type="button" className="ib" aria-label={`Remove ${p.name}`} onClick={()=>del(x.k,v)}><i className="ti ti-trash"></i></button></div>})}
      <button type="button" className="b1 rq-full" onClick={()=>send(v)}>Send request</button>
      <div className="rq-hint" style={{textAlign:'center',marginTop:8}}>No payment now. The seller confirms the final amount.</div>
    </div>)
    :<div className="rq-card" style={{textAlign:'center'}}><div style={{color:'var(--mut)',marginBottom:10}}>Your cart is empty.</div><button type="button" className="b1" onClick={()=>{location.hash='#/resources'}}>Browse products</button></div>}
    <Foot/>
  </div>;
}
